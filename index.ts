import express from "express";
import crypto from "node:crypto";
import { Telegraf } from "telegraf";

const app = express();
app.use(express.json());

const BOT_TOKEN = process.env.BOT_TOKEN || "";
const PORT = Number(process.env.PORT || 3001);

// Verify Telegram Mini App initData on the server before trusting a user identity.
function verifyTelegramInitData(initData: string, botToken: string): Record<string, string> | null {
  if (!initData || !botToken) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");
  const dataCheckString = [...params.entries()].sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`).join("\\n");
  const secretKey = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const calculated = crypto.createHmac("sha256", secretKey).update(dataCheckString).digest("hex");
  const a = Buffer.from(calculated, "hex"), b = Buffer.from(hash, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const authDate = Number(params.get("auth_date") || 0);
  if (!authDate || Date.now() / 1000 - authDate > 86400) return null;
  return Object.fromEntries(params.entries());
}

app.get("/health", (_req, res) => res.json({ ok: true }));

app.post("/api/session", (req, res) => {
  const initData = String(req.body?.initData || "");
  const verified = verifyTelegramInitData(initData, BOT_TOKEN);
  if (!verified) return res.status(401).json({ error: "Invalid Telegram session" });
  const user = JSON.parse(verified.user || "{}");
  return res.json({ ok: true, user: { id: user.id, first_name: user.first_name } });
});

// Starter bot: set BOT_TOKEN and PUBLIC_APP_URL, then run this server.
if (BOT_TOKEN) {
  const bot = new Telegraf(BOT_TOKEN);
  bot.start(ctx => ctx.reply("Открой своё маленькое новогоднее чудо ❤️", {
    reply_markup: { inline_keyboard: [[{ text: "Открыть приложение", web_app: { url: process.env.PUBLIC_APP_URL || "https://example.com" } }]] }
  }));
  bot.launch().catch(err => console.error("Bot launch failed:", err));
  process.once("SIGINT", () => bot.stop("SIGINT"));
  process.once("SIGTERM", () => bot.stop("SIGTERM"));
}

app.listen(PORT, () => console.log(`API listening on :${PORT}`));
