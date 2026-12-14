// Newsletter signup: load Turnstile only when the visitor submits, run it invisibly,
// and open a dialog only if Cloudflare asks for an interactive check.
(() => {
  const form = document.getElementById("subscribe-form");
  if (!form) return;
  const dialog = document.getElementById("subscribe-check");
  const box = document.getElementById("subscribe-turnstile");
  let widget = null;
  let loading = null;

  const loadTurnstile = () =>
    (loading ??= new Promise((resolve, reject) => {
      window.onTurnstileLoad = resolve;
      const s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad";
      s.async = true;
      s.onerror = () => { loading = null; reject(); };
      document.head.appendChild(s);
    }));

  const closeDialog = () => dialog.open && dialog.close();

  // Busy state: the spam check and the request take a few seconds, so show that something is happening.
  const submit = form.querySelector('button[type="submit"]');
  const label = submit.querySelector("[data-label]");
  const idle = label.textContent;
  const status = document.getElementById("subscribe-status");
  const busy = (on, message = "") => {
    submit.disabled = on;
    submit.setAttribute("aria-busy", String(on));
    label.textContent = on ? "Sending…" : idle;
    status.textContent = on ? message : "";
  };
  // Coming back with the Back button can restore the page in its busy state.
  window.addEventListener("pageshow", () => busy(false));

  dialog.querySelector("[data-close]").addEventListener("click", () => {
    closeDialog();
    busy(false);
    if (widget !== null) window.turnstile.reset(widget);
  });

  form.addEventListener("submit", async (e) => {
    if (form.dataset.verified) {
      busy(true, "Sending your confirmation email…");
      return;
    }
    busy(true, "Running a quick spam check. This can take a few seconds…");
    e.preventDefault();
    try {
      await loadTurnstile();
    } catch {
      busy(false);
      alert("The spam check couldn't load. Please try again, or subscribe via RSS.");
      return;
    }
    if (widget === null) {
      widget = window.turnstile.render(box, {
        sitekey: form.dataset.sitekey,
        appearance: "interaction-only",
        execution: "execute",
        "before-interactive-callback": () => dialog.showModal(),
        callback: () => {
          closeDialog();
          form.dataset.verified = "1";
          form.requestSubmit();
        },
        "error-callback": () => {
          closeDialog();
          busy(false);
          alert("The spam check failed. Please try again.");
        },
        "expired-callback": () => delete form.dataset.verified,
      });
    } else {
      window.turnstile.reset(widget);
    }
    window.turnstile.execute(widget);
  });

  // Header "Subscribe" button: show the footer signup box in a modal, then put it back on close.
  // Moving the box (instead of copying it) keeps one form, one Turnstile widget and unique ids.
  const signup = document.getElementById("newsletter-signup");
  const modal = document.getElementById("subscribe-modal");
  const spot = document.createComment("subscribe box");
  modal.querySelector("[data-close]").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (e) => e.target === modal && modal.close());
  modal.addEventListener("close", () => spot.parentNode && spot.replaceWith(signup));
  document.querySelectorAll("[data-subscribe-jump]").forEach((link) =>
    link.addEventListener("click", (e) => {
      e.preventDefault();
      if (modal.open) return;
      signup.replaceWith(spot);
      modal.append(signup);
      modal.showModal();
      form.querySelector('input[type="email"]').focus();
    }),
  );
})();
