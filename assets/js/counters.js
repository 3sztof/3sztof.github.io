// View and like counters backed by the blog-api Worker (replaces the theme's firebase.js).
// Reuses the theme's element ids and localStorage keys, so existing likes and
// "already viewed" flags carry over from the Firebase version.
(() => {
  const cfg = document.getElementById("counters-config");
  if (!cfg) return;
  const api = cfg.dataset.api;
  const viewId = cfg.dataset.views.replaceAll("/", "-");
  const likeId = cfg.dataset.likes.replaceAll("/", "-");
  let liked = !!localStorage.getItem(likeId);

  const fmt = (n) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const post = (path, body) =>
    fetch(api + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(
      (r) => (r.ok ? r.json() : Promise.reject(r.status)),
    );

  function show(node, value) {
    node.innerText = fmt(value);
    node.className = ""; // drop the theme's loading placeholder classes
  }

  function nodesFor(id) {
    return [...document.querySelectorAll("span[id^='views_'], span[id^='likes_']")].filter((n) => n.id.replaceAll("/", "-") === id);
  }

  function updateButton() {
    document.querySelectorAll("#button_likes_heart").forEach((el) => (el.style.display = liked ? "" : "none"));
    document.querySelectorAll("#button_likes_emtpty_heart").forEach((el) => (el.style.display = liked ? "none" : ""));
    document.querySelectorAll("#button_likes_text").forEach((el) => (el.innerText = liked ? "" : "\xa0Like"));
  }

  async function load() {
    const nodes = [...document.querySelectorAll("span[id^='views_'], span[id^='likes_']")];
    const ids = [...new Set(nodes.map((n) => n.id.replaceAll("/", "-")))];
    if (!ids.length) return;
    const counts = await fetch(`${api}/counters?ids=${encodeURIComponent(ids.join(","))}`).then((r) => r.json());
    nodes.forEach((n) => show(n, counts[n.id.replaceAll("/", "-")] ?? 0));
  }

  async function recordView() {
    if (localStorage.getItem(viewId)) return;
    const { value } = await post("/views", { id: viewId });
    localStorage.setItem(viewId, true);
    nodesFor(viewId).forEach((n) => show(n, value));
  }

  async function toggleLike() {
    liked = !liked;
    liked ? localStorage.setItem(likeId, true) : localStorage.removeItem(likeId);
    updateButton();
    try {
      const { value } = await post("/likes", { id: likeId, delta: liked ? 1 : -1 });
      nodesFor(likeId).forEach((n) => show(n, value));
    } catch {
      liked = !liked;
      liked ? localStorage.setItem(likeId, true) : localStorage.removeItem(likeId);
      updateButton();
    }
  }

  if (liked) updateButton();
  document.getElementById("button_likes")?.addEventListener("click", toggleLike);
  window.process_article = toggleLike;
  load()
    .then(recordView)
    .catch((e) => console.warn("counters unavailable", e));
})();
