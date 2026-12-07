// Games of the Day — reads the public Supabase bucket "gotd" and shows every
// image whose file name contains today's Arizona date (e.g. ...-2026-12-08-...).
(function () {
  const SUPABASE_URL = "https://vwfhurjqtczfopjasceo.supabase.co";
  const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Zmh1cmpxdGN6Zm9wamFzY2VvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk3MjI5MDcsImV4cCI6MjA5NTI5ODkwN30.DV1f8Mqi9gPS9vPSwco1-Auvnb2b3xXta8Ai-5vVWYU";
  const BUCKET = "gotd";

  function azToday() {
    const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Phoenix", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
    const g = t => p.find(x => x.type === t).value;
    return g("year") + "-" + g("month") + "-" + g("day");
  }
  function pretty(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  }
  // conference picks / all-games first, honorable mentions after
  const weight = n => /hon/i.test(n) ? 2 : /con/i.test(n) ? 1 : 0;

  async function list(today) {
    const r = await fetch(SUPABASE_URL + "/storage/v1/object/list/" + BUCKET, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ prefix: "", limit: 1000, sortBy: { column: "name", order: "asc" } })
    });
    if (!r.ok) return [];
    return (await r.json())
      .filter(f => f.name && f.name.includes(today) && /\.(png|jpe?g|webp)$/i.test(f.name))
      .sort((a, b) => weight(a.name) - weight(b.name) || a.name.localeCompare(b.name))
      .map(f => SUPABASE_URL + "/storage/v1/object/public/" + BUCKET + "/" + encodeURIComponent(f.name));
  }

  async function load() {
    const slots = document.querySelectorAll("[data-gotd]");
    if (!slots.length) return;
    const today = azToday();
    let urls = [];
    try { urls = await list(today); } catch (e) {}

    slots.forEach(el => {
      const box = el.querySelector("[data-gotd-imgs]");
      const date = el.querySelector("[data-gotd-date]");
      const empty = el.querySelector("[data-gotd-empty]");
      const link = el.getAttribute("data-gotd-link");
      if (date) date.textContent = pretty(today);
      if (urls.length) {
        if (box) {
          box.dataset.count = urls.length;
          box.innerHTML = urls.map(u =>
            '<a href="' + (link || u) + '"' + (link ? '' : ' target="_blank" rel="noopener"') + '>' +
            '<img src="' + u + '" alt="Games of the Day, ' + pretty(today) + '" loading="lazy"></a>').join("");
        }
        if (empty) empty.hidden = true;
        el.hidden = false;
        document.querySelectorAll("[data-gotd-show]").forEach(x => x.hidden = false);
      } else {
        if (empty) empty.hidden = false;
        if (el.hasAttribute("data-gotd-hide-empty")) el.hidden = true;
      }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load); else load();
})();
