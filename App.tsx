import { useEffect, useMemo, useState } from "react";
import { Gift, House, Trophy, Heart, Lock, Sparkles, Snowflake, Star, ChevronRight } from "lucide-react";

declare global {
  interface Window { Telegram?: { WebApp?: { ready: () => void; expand: () => void; HapticFeedback?: { impactOccurred: (s: string) => void }; initDataUnsafe?: { user?: { id?: number; first_name?: string } } } } }
}

type Tab = "home" | "achievements" | "gifts";
const achievements = [
  { id: "first", icon: "❄️", title: "Первый снег", desc: "Открыть своё зимнее приключение", secret: false },
  { id: "tree", icon: "🎄", title: "Новогоднее чудо", desc: "Заглянуть на главную страницу", secret: false },
  { id: "gift", icon: "🎁", title: "Любопытная", desc: "Открыть первый подарок", secret: false },
  { id: "letter", icon: "💌", title: "Тайное письмо", desc: "Найти особенное послание", secret: true },
  { id: "star", icon: "⭐", title: "Поймать звезду", desc: "Отыскать спрятанную звезду", secret: true },
  { id: "final", icon: "👑", title: "Главное чудо", desc: "Завершить приключение", secret: true },
];

const storageKey = "winter-wonder-progress-v1";

function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [openedGifts, setOpenedGifts] = useState<string[]>([]);
  const [unlocked, setUnlocked] = useState<string[]>([]);
  const [showLetter, setShowLetter] = useState(false);
  const [starFound, setStarFound] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    tg?.ready(); tg?.expand();
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
      setOpenedGifts(saved.openedGifts || []);
      setUnlocked(saved.unlocked || []);
      setStarFound(Boolean(saved.starFound));
    } catch { /* start with fresh local progress */ }
    unlock("first");
  }, []);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify({ openedGifts, unlocked, starFound }));
  }, [openedGifts, unlocked, starFound]);

  function ping() {
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred("light");
  }
  function notify(message: string) {
    setToast(message); window.setTimeout(() => setToast(""), 2400);
  }
  function unlock(id: string) {
    setUnlocked(old => old.includes(id) ? old : [...old, id]);
  }
  function openGift(id: string) {
    if (openedGifts.includes(id)) return;
    ping();
    setOpenedGifts(old => [...old, id]);
    unlock("gift");
    if (id === "letter") { unlock("letter"); setShowLetter(true); }
    else notify("Подарок открыт! ✨");
  }
  function findStar() {
    if (starFound) return;
    ping(); setStarFound(true); unlock("star"); notify("Ты нашла спрятанную звёздочку! ⭐");
  }
  function finish() {
    unlock("final"); ping(); notify("Главное чудо найдено! ❤️");
  }

  const count = unlocked.length;
  const progress = Math.round(count / achievements.length * 100);
  const displayName = window.Telegram?.WebApp?.initDataUnsafe?.user?.first_name || "Ты";

  const visibleAchievements = useMemo(() => achievements.map(a => ({
    ...a, earned: unlocked.includes(a.id), hidden: a.secret && !unlocked.includes(a.id)
  })), [unlocked]);

  return <div className="app-shell">
    <div className="ambient ambient-one" /><div className="ambient ambient-two" />
    <Snowfall />
    <header className="topbar">
      <div className="brand-mark"><Snowflake size={17} /></div>
      <div><div className="brand">МАЛЕНЬКОЕ ЧУДО</div><div className="brand-sub">НОВОГОДНЯЯ ИСТОРИЯ</div></div>
      <div className="top-count"><Trophy size={14}/>{count}/{achievements.length}</div>
    </header>

    <main>
      {tab === "home" && <section className="home-view">
        <div className="eyebrow"><span /> ЗИМНЯЯ СКАЗКА <span /></div>
        <h1>С Новым<br/><em>годом, {displayName}!</em></h1>
        <p className="lead">Для тебя приготовлено маленькое приключение,<br className="desktop"/> полное тёплых моментов и волшебства.</p>
        <div className="hero-art">
          <div className="halo" />
          <div className="moon">✦</div>
          <div className="tree-emoji">🎄</div>
          <div className="snow-ground" />
          <button className="hidden-star" onClick={findStar} aria-label="Найти звезду"><Star size={19} fill="currentColor"/></button>
          <div className="ornament ornament-a">✧</div><div className="ornament ornament-b">✦</div>
        </div>
        <div className="progress-card">
          <div className="progress-head"><span>ТВОЯ КОЛЛЕКЦИЯ</span><strong>{count} из {achievements.length}</strong></div>
          <div className="progress-track"><div style={{width: `${progress}%`}} /></div>
          <div className="progress-foot">Каждое открытие приближает к сюрпризу</div>
        </div>
        <button className="primary-btn" onClick={() => { ping(); setTab("gifts"); }}>Начать приключение <ChevronRight size={18}/></button>
        <p className="tiny-note"><Sparkles size={12}/> Здесь спрятано кое-что особенное</p>
      </section>}

      {tab === "achievements" && <section className="sub-view">
        <div className="eyebrow"><span/> ТВОИ НАГРАДЫ <span/></div>
        <h2>Коллекция<br/><em>чудес</em></h2>
        <p className="sub-lead">Некоторые секреты откроются только самым внимательным.</p>
        <div className="achievement-list">
          {visibleAchievements.map(a => <article className={`achievement ${a.earned ? "earned" : ""}`} key={a.id}>
            <div className="achievement-icon">{a.hidden ? <Lock size={21}/> : a.icon}</div>
            <div className="achievement-copy"><strong>{a.hidden ? "Секретное достижение" : a.title}</strong><span>{a.hidden ? "Попробуй найти его сама…" : a.desc}</span></div>
            {a.earned && <span className="earned-mark">✓</span>}
          </article>)}
        </div>
      </section>}

      {tab === "gifts" && <section className="sub-view">
        <div className="eyebrow"><span/> МАЛЕНЬКИЕ СЮРПРИЗЫ <span/></div>
        <h2>Подарки<br/><em>для тебя</em></h2>
        <p className="sub-lead">Выбирай коробочку — вдруг внутри именно то, что нужно сегодня.</p>
        <div className="gift-grid">
          <button className={`gift-tile ${openedGifts.includes("warmth") ? "opened" : ""}`} onClick={() => openGift("warmth")}><span>🎁</span><strong>{openedGifts.includes("warmth") ? "Тёплые слова" : "Подарок № 1"}</strong><small>{openedGifts.includes("warmth") ? "Пусть рядом будет тепло" : "Нажми, чтобы открыть"}</small></button>
          <button className={`gift-tile ${openedGifts.includes("letter") ? "opened" : ""}`} onClick={() => openGift("letter")}><span>{openedGifts.includes("letter") ? "💌" : "🎀"}</span><strong>{openedGifts.includes("letter") ? "Тайное письмо" : "Подарок № 2"}</strong><small>{openedGifts.includes("letter") ? "Послание найдено" : "Внутри кое-что личное"}</small></button>
        </div>
        {showLetter && <div className="letter-card"><div className="letter-icon">💌</div><h3>Маленькое послание</h3><p>Пусть новый год будет бережным к тебе, щедрым на радость и полным моментов, которые хочется запомнить. Ты заслуживаешь самого светлого. ❤️</p><span>С теплом ✨</span></div>}
        <button className="outline-btn" onClick={finish}><Star size={16}/> Завершить приключение</button>
      </section>}
    </main>

    <nav className="bottom-nav">
      <button className={tab === "home" ? "active" : ""} onClick={() => setTab("home")}><House/><span>Главная</span></button>
      <button className={tab === "achievements" ? "active" : ""} onClick={() => setTab("achievements")}><Trophy/><span>Ачивки</span>{count > 0 && <i>{count}</i>}</button>
      <button className={tab === "gifts" ? "active" : ""} onClick={() => setTab("gifts")}><Gift/><span>Подарки</span></button>
    </nav>
    {toast && <div className="toast"><Heart size={15} fill="currentColor"/>{toast}</div>}
  </div>;
}

function Snowfall() {
  const flakes = Array.from({length: 34}, (_, i) => <i key={i} style={{left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * -1.7}s`, animationDuration: `${8 + (i % 7)}s`, opacity: .25 + (i % 5) * .12, width: `${2 + i % 3}px`, height: `${2 + i % 3}px`}}/>);
  return <div className="snowfall" aria-hidden="true">{flakes}</div>;
}

export default App;
