(() => {
  "use strict";
  const KEY = "foranay-html-progress-v1";
  const gifts = [
    {id:"words", icon:"🎁", name:"Тёплые слова", note:"Открой, когда захочется улыбнуться", title:"Ты — настоящее чудо", text:"Пусть рядом всегда будут люди, с которыми тепло даже в самый холодный день. Ты заслуживаешь заботы, радости и самых добрых слов."},
    {id:"wish", icon:"🎀", name:"Загадай желание", note:"Одно маленькое желание", title:"Пусть сбудется", text:"Загадай самое сокровенное желание. Пусть новый год принесёт смелость сделать первый шаг к нему и приятные сюрпризы по дороге."},
    {id:"hug", icon:"❤️", name:"Объятие", note:"Большое виртуальное объятие", title:"Обнимаю крепко", text:"Представь самое уютное объятие. Пусть оно напомнит: ты не один(одна), ты важен(важна), и впереди много хорошего."},
    {id:"magic", icon:"💜", name:"Немного магии", note:"Для особенного момента", title:"Немного волшебства", text:"Пусть каждый день найдётся хотя бы одна маленькая причина улыбнуться: красивый снег, любимая песня или доброе сообщение."}
  ];
  const achievements = [
    {id:"first", icon:"⭐", title:"Первый шаг", desc:"Открой приложение", done:()=>true},
    {id:"star", icon:"🌟", title:"Поймать звезду", desc:"Найди спрятанную звезду", done:s=>s.star},
    {id:"heart", icon:"💛", title:"Любопытное сердце", desc:"Открой все подарки", done:s=>s.opened.length===gifts.length},
    {id:"collector", icon:"🔒", title:"Коллекционер чудес", desc:"Собери все достижения", done:s=>s.star&&s.opened.length===gifts.length}
  ];
  const fresh = () => ({star:false, opened:[]});
  let state;
  try { state = {...fresh(), ...JSON.parse(localStorage.getItem(KEY) || "{}")}; }
  catch { state = fresh(); }
  if (!Array.isArray(state.opened)) state.opened = [];
  const $ = id => document.getElementById(id);
  const tg = window.Telegram?.WebApp;
  if (tg) { tg.ready(); tg.expand(); }

  function save(){ localStorage.setItem(KEY, JSON.stringify(state)); render(); }
  function toast(message){ const el=$("toast"); el.textContent=message; el.classList.remove("show"); void el.offsetWidth; el.classList.add("show"); }
  function go(id){
    document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===id));
    document.querySelectorAll(".bottom-nav button").forEach(b=>b.classList.toggle("active",b.dataset.go===id));
    window.scrollTo({top:0,behavior:"smooth"});
  }
  document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
  $("secretStar").addEventListener("click",()=>{
    if(state.star){toast("Звёздочка уже найдена ✨");return;}
    state.star=true;save();toast("Ты нашёл(ла) спрятанную звезду! +1 достижение ⭐");
  });

  function renderGifts(){
    $("giftGrid").innerHTML = gifts.map(g=>{
      const opened=state.opened.includes(g.id);
      return `<button class="gift-tile ${opened?"opened":""}" data-gift="${g.id}">
        <span>${opened?"✨":g.icon}</span><strong>${g.name}</strong><small>${opened?"Уже открыто":g.note}</small>
      </button>`;
    }).join("");
    $("giftGrid").querySelectorAll("[data-gift]").forEach(btn=>btn.addEventListener("click",()=>openGift(btn.dataset.gift)));
  }
  function openGift(id){
    const gift=gifts.find(g=>g.id===id); if(!gift)return;
    if(!state.opened.includes(id)){state.opened.push(id);save();toast("Подарок открыт 💝");}
    $("letterTitle").textContent=gift.title;$("letterText").textContent=gift.text;$("letterCard").hidden=false;
    $("letterCard").scrollIntoView({behavior:"smooth",block:"nearest"});
    renderGifts();
  }
  function renderAchievements(){
    $("achievementList").innerHTML=achievements.map(a=>{
      const earned=a.done(state);
      return `<div class="achievement ${earned?"earned":""}">
        <div class="achievement-icon">${earned?a.icon:"🔒"}</div>
        <div class="achievement-copy"><strong>${a.title}</strong><span>${a.desc}</span></div>
        <div class="earned-mark">${earned?"✓":"—"}</div>
      </div>`;
    }).join("");
  }
  function render(){
    $("starCount").textContent=state.star?"1":"0";
    $("giftProgress").textContent=`${state.opened.length} / ${gifts.length}`;
    $("progressBar").style.width=`${state.opened.length/gifts.length*100}%`;
    $("progressText").textContent=state.opened.length===4?"Все подарки открыты — ты собрал(а) чудо!":"Впереди ещё столько маленьких чудес";
    renderGifts();renderAchievements();
  }

  // Gentle decorative snowfall.
  for(let i=0;i<34;i++){
    const flake=document.createElement("i");
    const size=2+Math.random()*3;
    flake.style.cssText=`left:${Math.random()*100}%;width:${size}px;height:${size}px;opacity:${.25+Math.random()*.55};animation-duration:${8+Math.random()*14}s;animation-delay:${-Math.random()*18}s`;
    $("snow").appendChild(flake);
  }
  render();
})();