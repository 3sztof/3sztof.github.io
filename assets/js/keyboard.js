// Keyboard navigation for power users:
//   Cmd/Ctrl+K  command menu (pages, actions, posts from the search index)
//   Alt+1..9    jump to a top menu item; holding Alt shows the numbers
//   ?           list of all shortcuts (also opened from the footer button)
(() => {
  const config = JSON.parse(document.getElementById("kb-config").textContent);
  const palette = document.getElementById("kb-palette");
  const input = document.getElementById("kb-input");
  const list = document.getElementById("kb-list");
  const help = document.getElementById("kb-help");
  const isMac = /Mac|iPhone|iPad/.test(navigator.userAgentData?.platform ?? navigator.platform);

  if (isMac) {
    document.querySelectorAll("[data-mod]").forEach((el) => (el.textContent = "⌘"));
    document.querySelectorAll("[data-alt]").forEach((el) => (el.textContent = "⌥ Option"));
  }

  const isTyping = (el) => el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
  const go = (url) => (window.location.href = url);

  // ---- Shortcut list ----
  const openHelp = () => {
    if (palette.open) palette.close();
    if (!help.open) help.showModal();
  };
  help.querySelector("[data-close]").addEventListener("click", () => help.close());
  document.getElementById("kb-help-button").addEventListener("click", openHelp);

  // ---- Command menu ----
  const click = (id) => () => document.getElementById(id)?.click();
  const actions = [
    { title: "Search the full text of all posts", run: click("search-button") },
    { title: "Toggle dark mode", run: click("appearance-switcher") },
    {
      title: "Subscribe by email",
      run: () => {
        const email = document.querySelector('#subscribe-form input[type="email"]');
        email?.scrollIntoView({ behavior: "smooth", block: "center" });
        email?.focus({ preventScroll: true });
      },
    },
    { title: "RSS feed", run: () => go(new URL("index.xml", document.baseURI || location.origin).href) },
    { title: "Copy link to this page", run: () => navigator.clipboard?.writeText(location.href) },
    { title: "Back to top", run: () => window.scrollTo({ top: 0, behavior: "smooth" }) },
    { title: "Keyboard shortcuts", run: openHelp },
  ].map((a) => ({ ...a, kind: "Action" }));
  const pages = config.pages.map((p) => ({ title: p.title, kind: "Page", run: () => go(p.url) }));

  const kinds = { posts: "Post", til: "TIL", speaking: "Talk", music: "Music" };
  let content = [];
  let loading = null;
  const loadContent = () =>
    (loading ??= fetch(config.index)
      .then((r) => r.json())
      .then((data) => {
        content = data
          // Skip section list pages such as /posts/ itself.
          .filter((d) => kinds[d.type] && d.permalink.split("/").filter(Boolean).length > 1)
          .map((d) => ({ title: d.title, kind: kinds[d.type], run: () => go(d.permalink) }));
        if (palette.open) render();
      })
      .catch(() => (loading = null)));

  let results = [];
  let active = 0;

  const match = (query) => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [...pages, ...actions, ...content.filter((c) => c.kind === "Post").slice(0, 5)];
    return [...pages, ...actions, ...content]
      .map((item) => {
        const hay = `${item.title} ${item.kind}`.toLowerCase();
        if (!terms.every((t) => hay.includes(t))) return null;
        return { item, score: item.title.toLowerCase().startsWith(terms[0]) ? 0 : 1 };
      })
      .filter(Boolean)
      .sort((a, b) => a.score - b.score)
      .slice(0, 50)
      .map((r) => r.item);
  };

  const setActive = (i) => {
    if (!results.length) return input.removeAttribute("aria-activedescendant");
    active = (i + results.length) % results.length;
    list.querySelectorAll("li").forEach((li, n) => li.setAttribute("aria-selected", n === active));
    const li = list.children[active];
    input.setAttribute("aria-activedescendant", li.id);
    li.scrollIntoView({ block: "nearest" });
  };

  const render = () => {
    results = match(input.value);
    list.replaceChildren(
      ...results.map((item, n) => {
        const li = document.createElement("li");
        li.id = `kb-opt-${n}`;
        li.setAttribute("role", "option");
        const title = document.createElement("span");
        title.textContent = item.title;
        const kind = document.createElement("span");
        kind.className = "kb-kind";
        kind.textContent = item.kind;
        li.append(title, kind);
        li.addEventListener("mousemove", () => active !== n && setActive(n));
        li.addEventListener("click", () => runItem(n));
        return li;
      })
    );
    if (!results.length) {
      const li = document.createElement("li");
      li.className = "kb-empty";
      li.textContent = "No matches. Press / for full-text search.";
      list.append(li);
    }
    setActive(0);
  };

  const runItem = (n) => {
    const item = results[n];
    if (!item) return;
    palette.close();
    item.run();
  };

  const openPalette = () => {
    if (help.open) help.close();
    input.value = "";
    render();
    palette.showModal();
    input.focus();
    loadContent();
  };

  input.addEventListener("input", render);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive(active + (e.key === "ArrowDown" ? 1 : -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      runItem(active);
    }
  });
  // Clicking the backdrop closes either dialog.
  for (const d of [palette, help]) d.addEventListener("click", (e) => e.target === d && d.close());

  // ---- Alt+number menu jumps ----
  const menuLinks = () => {
    const links = [];
    config.jumps.forEach((url, n) => {
      const a = [...document.querySelectorAll(`.main-menu a[href="${CSS.escape(url)}"]`)].find((el) => el.offsetParent !== null);
      if (a) links.push([n + 1, a]);
    });
    return links;
  };
  for (const [n, a] of menuLinks()) {
    const badge = document.createElement("span");
    badge.className = "kb-badge";
    badge.setAttribute("aria-hidden", "true");
    badge.textContent = n;
    // The site title link truncates (overflow: hidden), which would clip a badge inside it.
    if (getComputedStyle(a).overflow === "visible") {
      a.classList.add("kb-has-badge");
      a.append(badge);
    } else {
      badge.classList.add("kb-badge-after");
      a.after(badge);
    }
    if (n === 1 && !a.title) a.title = `Home (${isMac ? "⌥" : "Alt+"}1)`;
  }

  let altTimer = null;
  const hideBadges = () => {
    clearTimeout(altTimer);
    altTimer = null;
    document.documentElement.classList.remove("kb-alt");
  };

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      palette.open ? palette.close() : openPalette();
      return;
    }

    if (e.key === "Alt" && !e.ctrlKey && !e.metaKey) {
      // Short delay so the badges don't flash during other Alt shortcuts.
      if (!altTimer) altTimer = setTimeout(() => document.documentElement.classList.add("kb-alt"), 200);
      return;
    }

    // event.code is the physical key, so Option+1 on a Mac (which types "¡") still works.
    // Backquote (the ` ~ key left of 1) is an alias for 1, the home page.
    const digit = e.code === "Backquote" ? [null, "1"] : /^Digit([1-9])$/.exec(e.code);
    if (digit && e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      const url = config.jumps[Number(digit[1]) - 1];
      hideBadges();
      if (url) {
        e.preventDefault();
        go(url);
      }
      return;
    }
    hideBadges();

    if (e.key === "?" && !e.ctrlKey && !e.metaKey && !e.altKey && !isTyping(document.activeElement)) {
      e.preventDefault();
      help.open ? help.close() : openHelp();
    }
  });
  document.addEventListener("keyup", (e) => e.key === "Alt" && hideBadges());
  window.addEventListener("blur", hideBadges);
  document.addEventListener("visibilitychange", hideBadges);
})();
