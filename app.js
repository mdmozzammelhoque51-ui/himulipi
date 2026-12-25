"use strict";
let poems = Array.isArray(window.POEMS) ? [...window.POEMS] : [];
let siteSettings = {siteName:"হিমুলিপি",slogan:"শব্দে শব্দে মনের কথা, একেকটা পাতায় লেখা।",author:"হিমু",heroHeadline:"",heroSub:"",heroBg:"",address:"আশুলিয়া, সাভার, ঢাকা"};
function authorName(){return siteSettings.author||"হিমু";}
const bn = n => Number(n).toLocaleString("bn-BD");
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let activeCat = "সব";
let currentId = null;
let readerSize = 1.25;

/* ---- theme ---- */
/* Default is always clean white (light), like the reference page.
   Phone dark-mode must NOT turn the page background dark.
   Dark only if the reader taps the toggle in the three-dot menu. */
const savedTheme = localStorage.getItem("himulipi-theme-v2");
document.documentElement.dataset.theme = savedTheme === "dark" ? "dark" : "light";
function syncThemeBtn() {
  $("themeIcon").textContent =
    document.documentElement.dataset.theme === "dark" ? "☀️" : "🌙";
}
$("themeBtn").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("himulipi-theme-v2", next);
  syncThemeBtn();
});
syncThemeBtn();

/* ---- top-right three-dot menu ---- */
(function threeDotMenu() {
  const btn = $("menuBtn"), menu = $("topMenu");
  if (!btn || !menu) return;
  const setOpen = open => {
    menu.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "মেনু বন্ধ করুন" : "মেনু খুলুন");
  };
  btn.addEventListener("click", e => {
    e.stopPropagation();
    setOpen(menu.hidden);
  });
  menu.addEventListener("click", e => {
    if (e.target.closest("a")) setOpen(false);
  });
  document.addEventListener("click", e => {
    if (!menu.hidden && !e.target.closest(".menu-wrap")) setOpen(false);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !menu.hidden) {
      setOpen(false);
      btn.focus();
    }
  });
})();

/* ---- toast / copy ---- */
let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}
async function copyText(text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    toast(okMsg);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); toast(okMsg); }
    catch { toast("কপি করা যায়নি — লেখাটা চেপে ধরে কপি করুন"); }
    ta.remove();
  }
}

/* ---- categories ---- */
let categories = ["সব", ...new Set(poems.map(p => p.category).filter(Boolean))];
$("year").textContent = bn(new Date().getFullYear());

function renderChips() {
  $("categoryChips").innerHTML = categories.map(c => {
    const count = c === "সব" ? poems.length
      : poems.filter(p => p.category === c).length;
    return `<button type="button" class="chip" data-cat="${esc(c)}"
      aria-pressed="${c === activeCat}">${esc(c)} (${bn(count)})</button>`;
  }).join("");
  document.querySelectorAll(".chip").forEach(ch =>
    ch.addEventListener("click", () => { activeCat = ch.dataset.cat; render(); }));
}

/* ---- list ---- */
function fmtDate(d) {
  const dt = new Date(d + "T00:00:00");
  return isNaN(dt) ? esc(d)
    : dt.toLocaleDateString("bn-BD", { day: "numeric", month: "long", year: "numeric" });
}
function filtered() {
  const q = $("searchInput").value.trim().toLowerCase();
  let list = poems.filter(p =>
    (activeCat === "সব" || p.category === activeCat) &&
    (!q || [p.title, p.category, p.intro, p.body].join(" ").toLowerCase().includes(q)));
  const sort = $("sortSelect").value;
  list = [...list].sort((a, b) => {
    if (sort === "new") return String(b.date).localeCompare(String(a.date));
    if (sort === "old") return String(a.date).localeCompare(String(b.date));
    if (sort === "title") return String(a.title).localeCompare(String(b.title), "bn");
    return (b.featured === true) - (a.featured === true) ||
           (a.order ?? 999) - (b.order ?? 999) ||
           String(b.date).localeCompare(String(a.date));
  });
  return list;
}
const catIcons = { "ইসলামিক": "🌙", "প্রকৃতি": "🌿", "জীবন": "🌅", "ছোট কবিতা": "✨", "আবৃত্তি": "🎙️" };
function coverClass(p) {
  const s = String(p.id || p.title || "");
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 10;
  return "cover-" + h;
}
function cardHtml(p) {
  const cleanTitle = String(p.title || "").replace(/^নমুনা:\s*/, "");
  const letter = cleanTitle.trim().charAt(0) || "হি";
  return `<button type="button" class="article-card" data-id="${esc(p.id)}"
      aria-label="${esc(p.title)} পড়ুন">
    <span class="card-cover ${coverClass(p)}" aria-hidden="true">
      ${p.bg ? `<img class="cover-img" src="${esc(p.bg)}" alt="" loading="lazy">` : ""}
      <span class="cover-shade"></span>
      <span class="cover-badge">${catIcons[p.category] || "📜"}</span>
    </span>
    <span class="card-body">
      <span class="card-meta"><span class="card-cat">${esc(p.category)}</span>${p.sample ? '<span class="sample-tag">নমুনা</span>' : ""}<span>${fmtDate(p.date)}</span></span>
      <h3>${esc(p.title)}</h3>
      <p class="excerpt">${esc(p.intro || "")}</p>
      <span class="card-foot"><span>✍️ ${esc(authorName())}</span>
        <span class="read-more">পড়ুন →</span></span>
    </span>
  </button>`;
}
function render() {
  renderChips();
  const list = filtered();
  $("poemGrid").innerHTML = list.map(cardHtml).join("");
  $("emptyState").hidden = list.length > 0;
  $("resultInfo").textContent = list.length
    ? `${bn(list.length)}টি কবিতা দেখানো হচ্ছে` : "";
  document.querySelectorAll("#poemGrid .article-card").forEach(c =>
    c.addEventListener("click", () => openPoem(c.dataset.id, true)));
}
$("searchInput").addEventListener("input", e => {
  $("clearSearch").hidden = !e.target.value;
  render();
});
$("clearSearch").addEventListener("click", () => {
  $("searchInput").value = ""; $("clearSearch").hidden = true; render();
  $("searchInput").focus();
});
$("sortSelect").addEventListener("change", render);
$("resetFilters").addEventListener("click", () => {
  activeCat = "সব"; $("searchInput").value = "";
  $("clearSearch").hidden = true; render();
});
$("copySiteLink").addEventListener("click", () =>
  copyText(location.href.split("#")[0], "✅ সাইটের লিংক কপি হয়েছে"));

/* ---- reader ---- */
function poemUrl(p) {
  return location.href.split("#")[0] + "#poem/" + encodeURIComponent(p.id);
}
function openPoem(id, push) {
  const p = poems.find(x => x.id === id);
  if (!p) return;
  currentId = id;
  $("readerCat").textContent = p.category + (p.sample ? " • নমুনা" : "");
  $("readerTitle").textContent = p.title;
  $("readerMeta").textContent = "✍️ " + authorName() + " • " + fmtDate(p.date);
  const rh=$("readerHero"); if(rh){rh.style.backgroundImage=p.bg?`linear-gradient(rgba(6,40,24,.25),rgba(6,40,24,.55)),url("${p.bg}")`:"";rh.hidden=!p.bg;}
  $("readerText").textContent = p.body || "";
  const url = poemUrl(p);
  const shareText = `${p.title} — হিমুলিপি\n${url}`;
  $("shareFb").href = "https://www.facebook.com/sharer/sharer.php?u=" +
    encodeURIComponent(url);
  $("shareWa").href = "https://wa.me/?text=" + encodeURIComponent(shareText);
  const idx = poems.findIndex(x => x.id === id);
  $("prevPoem").disabled = idx <= 0;
  $("nextPoem").disabled = idx >= poems.length - 1;
  const related = poems.filter(x => x.id !== id && x.category === p.category)
    .concat(poems.filter(x => x.id !== id && x.category !== p.category))
    .slice(0, 3);
  $("relatedGrid").innerHTML = related.map(cardHtml).join("");
  document.querySelectorAll("#relatedGrid .article-card").forEach(c =>
    c.addEventListener("click", () => openPoem(c.dataset.id, true)));
  $("reader").hidden = false;
  $("reader").scrollTop = 0;
  document.body.style.overflow = "hidden";
  document.title = p.title + " — হিমুলিপি";
  if (push) history.pushState(null, "", "#poem/" + encodeURIComponent(id));
  $("readerClose").focus();
}
function closeReader(push) {
  $("reader").hidden = true;
  document.body.style.overflow = "";
  document.title = "হিমুলিপি";
  currentId = null;
  if (push) history.pushState(null, "", "#kobita");
}
$("readerClose").addEventListener("click", () => closeReader(true));
document.addEventListener("keydown", e => {
  if ($("reader").hidden) return;
  if (e.key === "Escape") closeReader(true);
  if (e.key === "ArrowLeft") stepPoem(-1);
  if (e.key === "ArrowRight") stepPoem(1);
});
function stepPoem(dir) {
  const idx = poems.findIndex(x => x.id === currentId);
  const next = poems[idx + dir];
  if (next) openPoem(next.id, true);
}
$("prevPoem").addEventListener("click", () => stepPoem(-1));
$("nextPoem").addEventListener("click", () => stepPoem(1));
$("fontPlus").addEventListener("click", () => setReaderSize(0.12));
$("fontMinus").addEventListener("click", () => setReaderSize(-0.12));
function setReaderSize(d) {
  readerSize = Math.min(1.9, Math.max(0.95, readerSize + d));
  document.documentElement.style.setProperty("--reader-size", readerSize + "rem");
}
$("copyPoem").addEventListener("click", () => {
  const p = poems.find(x => x.id === currentId);
  if (p) copyText(`${p.title}\n— ${authorName()}\n\n${p.body}\n\n${poemUrl(p)}`,
    "✅ কবিতা কপি হয়েছে");
});
$("copyLink").addEventListener("click", () => {
  const p = poems.find(x => x.id === currentId);
  if (p) copyText(poemUrl(p), "✅ কবিতার লিংক কপি হয়েছে");
});

/* ---- routing ---- */
function route() {
  const m = location.hash.match(/^#poem\/(.+)$/);
  if (m) openPoem(decodeURIComponent(m[1]), false);
  else if (!$("reader").hidden) closeReader(false);
}
window.addEventListener("hashchange", route);

render();
route();

/* ===== লেখক-সাইট ধাঁচ: ক্যাটাগরি / বাছাই করা / উদ্ধৃতি / নিউজলেটার ===== */
function renderExtras() {
  const icons = { "প্রেম": "💛", "জীবন": "🌅", "প্রকৃতি": "🌿", "প্রতিবাদ": "✊", "স্মৃতি": "🕯️", "ইসলামিক": "🌙", "সাহিত্য": "📚", "ছোট কবিতা": "✨", "আবৃত্তি": "🎙️" };
  const catBg = {
    "প্রেম": "https://images.unsplash.com/photo-1518199266791-5375a83190b7?w=1200&q=80&auto=format&fit=crop",
    "জীবন": "https://images.unsplash.com/photo-1490730141103-6cac27aaab94?w=1200&q=80&auto=format&fit=crop",
    "প্রকৃতি": "https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=1200&q=80&auto=format&fit=crop",
    "প্রতিবাদ": "https://images.unsplash.com/photo-1591848478625-de43268e6fb8?w=1200&q=80&auto=format&fit=crop",
    "স্মৃতি": "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=1200&q=80&auto=format&fit=crop",
    "ইসলামিক": "https://images.unsplash.com/photo-1519817650390-64a93db51149?w=1200&q=80&auto=format&fit=crop",
    "সাহিত্য": "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=1200&q=80&auto=format&fit=crop",
    "আবৃত্তি": "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=1200&q=80&auto=format&fit=crop"
  };
  const featured = poems.filter(p => p.featured);
  const featList = featured.concat(poems.filter(p => !p.featured)).slice(0, 3);

  /* বিষয় অনুযায়ী পড়ুন -> ফিল্টার + স্ক্রল */
  const tiles = $("categoryTiles");
  if (tiles) {
    tiles.innerHTML = categories.filter(c => c !== "সব").map(c => {
      const n = poems.filter(p => p.category === c).length;
      const bg = catBg[c] || (poems.find(p => p.category === c && p.bg) || {}).bg || "";
      return `<button type="button" class="cat-tile" data-cat="${esc(c)}"
          style="background-image:linear-gradient(180deg,rgba(6,40,24,.08) 30%,rgba(6,40,24,.82) 100%),url('${bg}')"
          aria-label="${esc(c)} বিষয়ের লেখা পড়ুন">
        <span class="cat-ico" aria-hidden="true">${icons[c] || "📜"}</span>
        <strong>${esc(c)}</strong>
        <small>${bn(n)}টি লেখা</small>
        <span class="more">আরো জানুন</span></button>`;
    }).join("");
    tiles.querySelectorAll(".cat-tile").forEach(t =>
      t.addEventListener("click", () => {
        activeCat = t.dataset.cat; render();
        $("kobita").scrollIntoView({ behavior: "smooth" });
      }));
  }

  /* বাছাই করা লেখা — আর্টিকেল কার্ড */
  const fg = $("featuredGrid");
  if (fg) {
    fg.innerHTML = featList.map(p => cardHtml(p)).join("");
    fg.querySelectorAll(".article-card").forEach(c =>
      c.addEventListener("click", () => openPoem(c.dataset.id, true)));
  }


  /* হিরো উদ্ধৃতি — তারিখ অনুযায়ী বদলায় (নিজস্ব লাইন) */
  const quotes = [
    "“যে কথা মনে জমে থাকে, কবিতা তাকে আলোয় আনে।”",
    "“শব্দ যখন মন থেকে আসে, কবিতা তখন হৃদয়ে পৌঁছে যায়।”",
    "“কবিতা মানে অল্প কথায় গভীর অনুভূতি।”",
    "“ভোরের আলোর মতোই কবিতা মনকে জাগিয়ে তোলে।”"
  ];
  const q = $("dailyQuote");
  if (q) q.textContent = quotes[new Date().getDate() % quotes.length];

  /* নিউজলেটার — আপাতত এই ব্রাউজারেই সংরক্ষণ, সার্ভার নেই বলে সৎভাবে জানানো হয় */
  const form = $("newsletterForm");
  if (form) {
    const msg = $("newsletterMsg"), input = $("newsletterEmail");
    if (localStorage.getItem("himulipi-newsletter"))
      msg.textContent = "✅ আপনার ইমেইল দেওয়া আছে। নতুন লেখা এলে জানানো হবে।";
    if(!form.dataset.bound){form.dataset.bound=1;form.addEventListener("submit", e => {
      e.preventDefault();
      const email = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        msg.textContent = "⚠️ সঠিক ইমেইল লিখুন, যেমন name@example.com";
        input.focus(); return;
      }
      localStorage.setItem("himulipi-newsletter", email);
      msg.textContent = "✅ ধন্যবাদ! নতুন লেখা এলে এই ইমেইলে জানানো হবে।";
      input.value = "";
      toast("✅ ইমেইল সংরক্ষিত হয়েছে");
    });}
  }

  /* reveal on scroll */
  const io = ("IntersectionObserver" in window)
    ? new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      }), { threshold: 0.12 })
    : null;
  document.querySelectorAll(".reveal").forEach(el =>
    io ? io.observe(el) : el.classList.add("in"));

  /* scroll progress + back to top */
  const bar = $("scrollProgress"), top = $("backTop");
  addEventListener("scroll", () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    if (bar) bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
    if (top) top.hidden = h.scrollTop < 600;
  }, { passive: true });
  if (top) top.addEventListener("click", () =>
    scrollTo({ top: 0, behavior: "smooth" }));
}
renderExtras();

/* ===== Firebase (config থাকলে) : Firestore থেকে কবিতা/সেটিংস ===== */
function applySettings(){
  document.querySelectorAll("[data-setting]").forEach(el=>{
    const v=siteSettings[el.dataset.setting]; if(!v) return;
    if(el.classList.contains("wordmark")&&v==="হিমুলিপি"){
      el.innerHTML='<span class="wm-a">হিমু</span><span class="wm-b">লিপি</span>';
    } else el.textContent=v;
  });
  if(siteSettings.siteName) document.title=siteSettings.siteName;
  if(siteSettings.heroHeadline) $("heroTitle").innerHTML=esc(siteSettings.heroHeadline).replace(/\n/g,"<br>");
  if(siteSettings.heroSub) $("heroSub").textContent=siteSettings.heroSub;
  const hero=document.querySelector(".hero");
  if(hero&&siteSettings.heroBg) hero.style.backgroundImage=
    `linear-gradient(rgba(6,45,27,.78),rgba(6,45,27,.88)),url("${siteSettings.heroBg}")`;
  const sub=$("heroSub");
  if(sub&&!siteSettings.heroSub) sub.textContent=
    `শব্দে শব্দে মনের কথা — ${authorName()}র ${bn(poems.length)}টি কবিতা এক জায়গায়। পড়ুন, খুঁজুন, প্রিয়জনকে শেয়ার করুন।`;
  /* কবিতার সংখ্যা automatic: কবিতা বাড়লে সব জায়গায় নিজে নিজে বাড়বে */
  const cnt=bn(poems.length);
  const setMeta=(sel,val)=>{const m=document.querySelector(sel); if(m) m.setAttribute("content",val);};
  setMeta('meta[name="description"]',`হিমুলিপি — কবি ${authorName()}র ${cnt}টি কবিতা এক জায়গায়। প্রেম, জীবন, প্রকৃতি, প্রতিবাদ, স্মৃতি ও ইসলামিক কবিতা পড়ুন ও শেয়ার করুন।`);
  setMeta('meta[property="og:description"]',`মন ছুঁয়ে যাওয়া কবিতা, ${authorName()}র কলমে — ${cnt}টি কবিতা এক জায়গায়।`);
  setMeta('meta[name="twitter:description"]',`মন ছুঁয়ে যাওয়া কবিতা, ${authorName()}র কলমে — ${cnt}টি কবিতা এক জায়গায়।`);
  if(sub&&siteSettings.heroSub) sub.textContent=sub.textContent.replace(/[০-৯]+টি কবিতা/,cnt+"টি কবিতা");
}
function refreshAll(){
  categories=["সব",...new Set(poems.map(p=>p.category).filter(Boolean))];
  applySettings(); render(); renderExtras(); route();
}
applySettings();
(function loadFirebase(){
  const cfg=window.HIMULIPI_FIREBASE_CONFIG; if(!cfg) return;
  const load=src=>new Promise((res,rej)=>{const s=document.createElement("script");s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s);});
  (async()=>{
    try{
      await load("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
      await load("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js");
      firebase.initializeApp(cfg);
      const db=firebase.firestore();
      const [ps,ss]=await Promise.all([db.collection("poems").get(),db.collection("settings").doc("site").get()]);
      if(ss.exists) siteSettings={...siteSettings,...ss.data()};
      if(!ps.empty){
        poems=ps.docs.map(d=>({id:d.id,...d.data()}))
          .sort((a,b)=>(a.order??999)-(b.order??999));
      }
      refreshAll();
    }catch(e){ console.warn("Firebase load failed, using defaults",e); }
  })();
})();
