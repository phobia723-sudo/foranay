import { useEffect, useMemo, useState } from "react";
import { Gift, Heart, Home, LockKeyhole, Moon, Sparkles, Star, Trophy } from "lucide-react";

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData: string;
        ready: () => void;
        expand: () => void;
        setHeaderColor?: (color: string) => void;
        setBackgroundColor?: (color: string) => void;
        HapticFeedback?: { impactOccurred: (style: "light" | "medium" | "heavy") => void };
        initDataUnsafe?: { user?: { first_name?: string } };
      };
    };
  }
}

type Tab = "home" | "achievements" | "gifts";
const STORAGE_KEY = "foranay-progress-v1";
const achievements = [
  { id: "welcome", icon: "✨", title: "Первый шаг", description: "Открой своё маленькое чудо." },
  { id: "star", icon: "⭐", title: "Поймать звезду", description: "Найди спрятанную звёздочку на главной." },
  { id: "gift", icon: "🎁", title: "Любопытное сердце", description: "Открой свой первый подарок." },
  { id: "all", icon: "💫", title: "Коллекционер чудес", description: "Открой все подарки." },
];
const gifts = [
  { id: "letter", icon: "💌", title: "Тёплые слова", subtitle: "Небольшое письмо", content: "Пусть в новом году будет больше поводов улыбаться, больше уютных вечеров и людей, рядом с которыми спокойно и тепло. Ты заслуживаешь самого доброго. ❤️" },
  { id: "wish", icon: "🌟", title: "Загадай желание", subtitle: "Оно уже близко", content: "Закрой глаза на секунду, загадай самое важное желание и сохрани его в сердце. Пусть у него найдётся дорога к исполнению." },
  { id: "hug", icon: "🧸", title: "Объятие", subtitle: "На случай холода", content: "Отправляю тебе большое виртуальное объятие. Пусть оно согревает даже на расстоянии. 🤍" },
  { id: "magic", icon: "❄️", title: "Немного магии", subtitle: "Секретный сюрприз", content: "Самые красивые чудеса часто начинаются с маленьких вещей. Замечай их — и пусть их будет много." },
];

function readProgress(): { opened: string[]; earned: string[] } {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      opened: Array.isArray(value.opened) ? value.opened : [],
      earned: Array.isArray(value.earned) ? value.earned : ["welcome"],
    };
  } catch {
    return { opened: [], earned: ["welcome"] };
  }
}

export default function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [progress, setProgress] = useState(readProgress);
  const [selectedGift, setSelectedGift] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [apiStatus, setApiStatus] = useState<"idle" | "ok" | "error" | "demo">("idle");

  const telegram = window.Telegram?.WebApp;
  const firstName = telegram?.initDataUnsafe?.user?.first_name;
  const openedCount = progress.opened.length;
  const percent = Math.round((openedCount / gifts.length) * 100);

  useEffect(() => {
    telegram?.ready();
    telegram?.expand();
    telegram?.setHeaderColor?.("#10182d");
    telegram?.setBackgroundColor?.("#10182d");
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }, [progress]);

  useEffect(() => {
    const initData = telegram?.initData;
    const apiUrl = (import.meta as ImportMeta & { env: { VITE_API_URL?: string } }).env.VITE_API_URL;
    if (!initData) {
      setApiStatus("demo");
      return;
    }
    if (!apiUrl) {
      setApiStatus("demo");
      return;
    }
    fetch(`${apiUrl.replace(/\/$/, "")}/api/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData }),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Telegram session rejected");
        return response.json();
      })
      .then(() => setApiStatus("ok"))
      .catch(() => setApiStatus("error"));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const earned = useMemo(() => {
    const ids = new Set(progress.earned);
    if (openedCount > 0) ids.add("gift");
    if (openedCount === gifts.length) ids.add("all");
    return ids;
  }, [progress.earned, openedCount]);

  function updateProgress(opened: string[], extraEarned: string[] = []) {
    const nextEarned = Array.from(new Set([...progress.earned, ...extraEarned]));
    setProgress({ opened, earned: nextEarned });
  }

  function openGift(id: string) {
    const opened = Array.from(new Set([...progress.opened, id]));
    updateProgress(opened, ["gift", ...(opened.length === gifts.length ? ["all"] : [])]);
    setSelectedGift(id);
    telegram?.HapticFeedback?.impactOccurred("light");
  }

  function findStar() {
    if (earned.has("star")) {
      setToast("Ты уже нашёл эту звёздочку ✨");
      return;
    }
    updateProgress(progress.opened, ["star"]);
    setToast("Ты нашёл спрятанную звезду! +1 достижение");
    telegram?.HapticFeedback?.impactOccurred("medium");
  }

  const activeGift = gifts.find((gift) => gift.id === selectedGift);

  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="snowfall" aria-hidden="true">
        {Array.from({ length: 22 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, width: `${2 + (i % 3)}px`, height: `${2 + (i % 3)}px`, opacity: 0.25 + (i % 5) * 0.12, animationDuration: `${8 + (i % 8)}s`, animationDelay: `${-(i % 11)}s` }} />
        ))}
      </div>

      <header className="topbar">
        <div className="brand-mark"><Sparkles size={17} /></div>
        <div><div className="brand">МАЛЕНЬКОЕ ЧУДО</div><div className="brand-sub">НОВОГОДНЯЯ ИСТОРИЯ</div></div>
        <div className="top-count"><Heart size={14} /> {earned.size} / {achievements.length}</div>
      </header>

      <main>
        {tab === "home" && (
          <section className="home-view">
            <div className="eyebrow"><span /> ТОЛЬКО ДЛЯ ТЕБЯ <span /></div>
            <h1>Маленькое<br /><em>новогоднее</em><br />чудо</h1>
            <p className="lead">{firstName ? `${firstName}, ` : ""}здесь спрятано немного тепла, несколько подарков и одно большое пожелание.</p>
            <div className="hero-art">
              <div className="halo" /><div className="moon"><Moon size={25} /></div>
              <button className="hidden-star" onClick={findStar} aria-label="Найти спрятанную звезду"><Star size={18} fill="currentColor" /></button>
              <span className="ornament ornament-a">✧</span><span className="ornament ornament-b">✦</span>
              <div className="tree-emoji">🎄</div><div className="snow-ground" />
            </div>
            <div className="progress-card">
              <div className="progress-head"><span>ТВОИ ОТКРЫТИЯ</span><strong>{openedCount} / {gifts.length}</strong></div>
              <div className="progress-track"><div style={{ width: `${percent}%` }} /></div>
              <div className="progress-foot">Каждый подарок — маленькая частичка праздника.</div>
            </div>
            <button className="primary-btn" onClick={() => setTab("gifts")}><Gift size={17} /> Открыть подарки <span>→</span></button>
            <div className="tiny-note"><LockKeyhole size={12} /> ТВОЯ МАЛЕНЬКАЯ ВСЕЛЕННАЯ</div>
          </section>
        )}

        {tab === "achievements" && (
          <section className="sub-view">
            <div className="eyebrow"><span /> ТВОИ МОМЕНТЫ <span /></div>
            <h2>Личные <em>достижения</em></h2>
            <p className="sub-lead">Каждая маленькая находка становится частью истории.</p>
            <div className="achievement-list">
              {achievements.map((item) => {
                const isEarned = earned.has(item.id);
                return <div className={`achievement ${isEarned ? "earned" : ""}`} key={item.id}>
                  <div className="achievement-icon">{item.icon}</div>
                  <div className="achievement-copy"><strong>{item.title}</strong><span>{item.description}</span></div>
                  {isEarned && <span className="earned-mark">✓</span>}
                </div>;
              })}
            </div>
          </section>
        )}

        {tab === "gifts" && (
          <section className="sub-view">
            <div className="eyebrow"><span /> СЮРПРИЗЫ <span /></div>
            <h2>Твои <em>подарки</em></h2>
            <p className="sub-lead">Выбирай любой — внутри спрятано что-то доброе.</p>
            <div className="gift-grid">
              {gifts.map((gift) => {
                const isOpened = progress.opened.includes(gift.id);
                return <button className={`gift-tile ${isOpened ? "opened" : ""}`} key={gift.id} onClick={() => openGift(gift.id)}>
                  <span>{gift.icon}</span><strong>{gift.title}</strong><small>{isOpened ? "Можно открыть снова" : gift.subtitle}</small>
                </button>;
              })}
            </div>
            {activeGift && <div className="letter-card" key={activeGift.id}>
              <div className="letter-icon">{activeGift.icon}</div><h3>{activeGift.title}</h3>
              <p>{activeGift.content}</p><span>С теплом и заботой ♥</span>
            </div>}
            {openedCount > 0 && <button className="outline-btn" onClick={() => setSelectedGift(null)}>Скрыть подарок</button>}
          </section>
        )}
      </main>

      <nav className="bottom-nav" aria-label="Основная навигация">
        <button className={tab === "home" ? "active" : ""} onClick={() => setTab("home")}><Home /><span>Главная</span></button>
        <button className={tab === "achievements" ? "active" : ""} onClick={() => setTab("achievements")}><Trophy /><span>Достижения</span><i>{earned.size}</i></button>
        <button className={tab === "gifts" ? "active" : ""} onClick={() => setTab("gifts")}><Gift /><span>Подарки</span>{openedCount > 0 && <i>{openedCount}</i>}</button>
      </nav>
      {toast && <div className="toast"><Sparkles size={14} />{toast}</div>}
      {apiStatus === "error" && <div className="api-warning">Не удалось проверить Telegram-сессию. Обнови приложение или проверь адрес API.</div>}
    </div>
  );
}
