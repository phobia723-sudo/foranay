import "dotenv/config";
import express from "express";
import cors from "cors";
import crypto from "node:crypto";
import { Telegraf, Markup } from "telegraf";

const app = express();
const PORT = Number(process.env.PORT || 3001);
const BOT_TOKEN = process.env.BOT_TOKEN || "";
const PUBLIC_APP_URL = process.env.PUBLIC_APP_URL || "";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || PUBLIC_APP_URL)
  .split(",").map((value) => value.trim()).filter(Boolean);
const MAX_AUTH_AGE_SECONDS = Number(process.env.MAX_AUTH_AGE_SECONDS || 86400);

app.disable("x-powered-by");
app.use(cors({
  origin(origin, callback) {
    // No Origin is typical for health checks and server-to-server requests.
    if (!origin || ALLOWED_ORIGINS.length === 0 || ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS"));
  },
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type"],
}));
app.use(express.json({ limit: "32kb" }));

function verifyTelegramInitData(initData: string, botToken: string): Record<string, string> | null {
  if (!initData || !botToken) return null;
  try {
    const params = new URLSearchParams(initData);
    const receivedHash = params.get("hash");
    if (!receivedHash || !/^[a-f0-9]{64}$/i.test(receivedHash)) return null;
    params.delete("hash");

    const dataCheckString = [...params.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join("\n");

    const secretKey = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
    const calculatedHash = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
    const received = Buffer.from(receivedHash, "hex");
    const calculated = Buffer.from(calculatedHash, "hex");
    if (received.length !== calculated.length || !crypto.timingSafeEqual(received, calculated)) return null;

    const authDate = Number(params.get("auth_date") || 0);
    const now = Math.floor(Date.now() / 1000);
    if (!Number.isFinite(authDate) || authDate <= 0 || authDate > now + 60 || now - authDate > MAX_AUTH_AGE_SECONDS) return null;

    return Object.fromEntries(params.entries());
  } catch {
    return null;
  }
}

app.get("/health", (_req, res) => res.json({ ok: true, service: "foranay-api" }));

app.post("/api/session", (req, res) => {
  const initData = typeof req.body?.initData === "string" ? req.body.initData : "";
  const verified = verifyTelegramInitData(initData, BOT_TOKEN);
  if (!verified) return res.status(401).json({ ok: false, error: "Invalid or expired Telegram session" });

  let user: { id?: number; first_name?: string; username?: string } = {};
  try {
    user = JSON.parse(verified.user || "{}");
  } catch {
    return res.status(401).json({ ok: false, error: "Invalid Telegram user payload" });
  }
  if (!user.id) return res.status(401).json({ ok: false, error: "Telegram user is missing" });

  return res.json({ ok: true, user: { id: user.id, first_name: user.first_name || "", username: user.username || "" } });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Request error:", err.message);
  res.status(403).json({ ok: false, error: "Request rejected" });
});

const server = app.listen(PORT, () => console.log(`API listening on :${PORT}`));

let bot: Telegraf | undefined;
if (BOT_TOKEN) {
  if (!PUBLIC_APP_URL || !/^https:\/\//i.test(PUBLIC_APP_URL)) {
    console.error("PUBLIC_APP_URL must be a public HTTPS URL. Bot will not start.");
  } else {
    bot = new Telegraf(BOT_TOKEN);
    const appButton = Markup.inlineKeyboard([
      Markup.button.webApp("Открыть приложение ✨", PUBLIC_APP_URL),
    ]);
    bot.start(async (ctx) => {
      await ctx.reply("Привет! Здесь тебя ждёт маленькое новогоднее чудо ❤️", appButton);
    });
    bot.command("app", async (ctx) => ctx.reply("Открывай своё приложение ✨", appButton));
    bot.command("help", async (ctx) => ctx.reply("Команды:\n/start — приветствие и кнопка приложения\n/app — открыть приложение\n/help — эта подсказка", appButton));
    bot.on("text", async (ctx) => {
      if (!ctx.message.text.startsWith("/")) {
        await ctx.reply("Я рядом ❤️ Нажми кнопку, чтобы открыть маленькое новогоднее чудо.", appButton);
      }
    });
    bot.launch().then(() => console.log("Telegram bot started")).catch((error: unknown) => {
      console.error("Telegram bot failed to start:", error);
      process.exitCode = 1;
    });
  }
} else {
  console.warn("BOT_TOKEN is not set; API is running without Telegram bot.");
}

async function shutdown(signal: string) {
  console.log(`${signal} received; shutting down`);
  if (bot) await bot.stop(signal);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));
