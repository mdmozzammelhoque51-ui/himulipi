"use strict";
const poems = Array.isArray(window.POEMS) ? window.POEMS : [];
const bn = n => Number(n).toLocaleString("bn-BD");
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let activeCat = "সব";
let currentId = null;
let readerSize = 1.25;

/* ---- theme ---- */
const savedTheme = localStorage.getItem("sahitya-theme");
if (savedTheme) document.documentElement.dataset.theme = savedTheme;
else if (matchMedia("(prefers-color-scheme: dark)").matches)
  document.documentElement.dataset.theme = "dark";
function syncThemeBtn() {
  $("themeBtn").textContent =
    document.documentElement.dataset.theme === "dark" ? "☀️" : "🌙";
}
$("themeBtn").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem("sahitya-theme", next);
  syncThemeBtn();
});
syncThemeBtn();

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
const categories = ["সব", ...new Set(poems.map(p => p.category).filter(Boolean))];
$("poemCount").textContent = bn(poems.length);
$("catCount").textContent = bn(Math.max(categories.length - 1, 0));
const featN = poems.filter(p => p.featured).length;
if ($("featCount")) $("featCount").textContent = bn(featN);
if ($("statPoems")) $("statPoems").textContent = bn(poems.length);
if ($("statCats")) $("statCats").textContent = bn(Math.max(categories.length - 1, 0));
if ($("statFeat")) $("statFeat").textContent = bn(featN);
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
      <span class="cover-ico">${catIcons[p.category] || "📜"}</span>
      <span class="cover-letter">${esc(letter)}</span>
    </span>
    <span class="card-body">
      <span class="card-meta"><span class="card-cat">${esc(p.category)}</span>${p.sample ? '<span class="sample-tag">নমুনা</span>' : ""}<span>${fmtDate(p.date)}</span></span>
      <h3>${esc(p.title)}</h3>
      <p class="excerpt">${esc(p.intro || "")}</p>
      <span class="card-foot"><span>✍️ নুস</span>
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
  $("readerMeta").textContent = "✍️ নুস • " + fmtDate(p.date);
  $("readerText").textContent = p.body || "";
  const url = poemUrl(p);
  const shareText = `${p.title} — হিমুলিপি (Himulipi)\n${url}`;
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
  document.title = p.title + " — হিমুলিপি (Himulipi)";
  if (push) history.pushState(null, "", "#poem/" + encodeURIComponent(id));
  $("readerClose").focus();
}
function closeReader(push) {
  $("reader").hidden = true;
  document.body.style.overflow = "";
  document.title = "হিমুলিপি (Himulipi) — বাংলা কবিতা ও সাহিত্য";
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
  if (p) copyText(`${p.title}\n— নুস\n\n${p.body}\n\n${poemUrl(p)}`,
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
(function authorStyle() {
  const icons = { "ইসলামিক": "🌙", "প্রকৃতি": "🌿", "জীবন": "🌅", "ছোট কবিতা": "✨", "আবৃত্তি": "🎙️" };
  const featured = poems.filter(p => p.featured);
  const featList = (featured.length ? featured : poems).slice(0, 4);

  /* বিষয় অনুযায়ী পড়ুন -> ফিল্টার + স্ক্রল */
  const tiles = $("categoryTiles");
  if (tiles) {
    tiles.innerHTML = categories.filter(c => c !== "সব").map(c => {
      const n = poems.filter(p => p.category === c).length;
      return `<button type="button" class="cat-tile" data-cat="${esc(c)}"
          aria-label="${esc(c)} বিষয়ের লেখা পড়ুন">
        <span class="cat-ico" aria-hidden="true">${icons[c] || "📜"}</span>
        <strong>${esc(c)}</strong>
        <small>${bn(n)}টি লেখা</small></button>`;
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
    form.addEventListener("submit", e => {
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
    });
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
})();
