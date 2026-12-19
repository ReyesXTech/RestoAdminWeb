/* Puente de la demo interactiva (pedidos, resumen, productos, clientes).
   Las vistas son los HTML oscuros de referencia; este script añade:
   - el protocolo postMessage con la web (padre),
   - la historia de ejemplo (#1043 · Jenn) y sus actualizaciones,
   - efectos visibles en cada clic: cursor animado, ondas doradas, anillo de foco,
     etiqueta de acción y notas flotantes. */
(function () {
  "use strict";

  const view = document.body.dataset.view || "pedidos";
  const main = document.querySelector("main");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const motionOK = () => !reduceMotion.matches;

  /* ───────────────────────── utilidades ───────────────────────── */
  const post = (message) => {
    try {
      window.parent.postMessage(message, "*");
    } catch (_) {
      /* abierto suelto, sin padre */
    }
  };
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const esc = (value) =>
    String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));
  const formatNumber = (n) => Number(n || 0).toLocaleString("en-US");
  const money = (n) => formatNumber(n) + " CUP";

  function normalizeOrder(raw) {
    const source = raw || {};
    const items = Array.isArray(source.items)
      ? source.items.map((item) => ({
          qty: Number(item.qty) || 1,
          name: String(item.name || "Producto"),
          price: Number(item.price) || 0,
        }))
      : [];
    const computed = items.reduce((sum, item) => sum + item.qty * item.price, 0);
    const total = computed || Number(source.total) || 0;
    return {
      id: String(source.id || "1043"),
      name: String(source.name || "Jenn"),
      address: String(source.address || ""),
      phone: String(source.phone || ""),
      time: String(source.time || ""),
      timeLong: String(source.timeLong || source.time || ""),
      received: String(source.received || "10:30 p.m."),
      zone: String(source.zone || "Vedado"),
      deliveryFee: source.deliveryFee == null ? 100 : Number(source.deliveryFee),
      deliveryBy: String(source.deliveryBy || "Mensajero"),
      note: String(source.note || ""),
      items,
      total,
    };
  }

  /* ───────────────────────── capa de efectos ───────────────────────── */
  const overlay = document.createElement("div");
  overlay.id = "demo-overlay";
  overlay.setAttribute("aria-hidden", "true");
  document.body.appendChild(overlay);

  const toastEl = document.createElement("div");
  toastEl.className = "demo-toast";
  toastEl.setAttribute("role", "status");
  toastEl.setAttribute("aria-live", "polite");
  document.body.appendChild(toastEl);

  let toastTimer = 0;
  function showToast(message, tone) {
    if (!message) return;
    toastEl.textContent = message;
    toastEl.className = "demo-toast is-show" + (tone === "success" ? " demo-toast--success" : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-show"), 2500);
  }
  function hideToast() {
    clearTimeout(toastTimer);
    toastEl.classList.remove("is-show");
  }

  function place(el, x, y) {
    el.style.left = x + "px";
    el.style.top = y + "px";
  }

  /* Onda expansiva dorada + destello + núcleo + etiqueta opcional */
  function burst(x, y, opts) {
    const o = opts || {};
    const frag = document.createDocumentFragment();
    const flash = document.createElement("span");
    flash.className = "demo-flash";
    place(flash, x, y);
    frag.appendChild(flash);

    const ring = document.createElement("span");
    ring.className = "demo-ripple" + (o.strong ? " is-strong" : "");
    place(ring, x, y);
    frag.appendChild(ring);

    const late = document.createElement("span");
    late.className = "demo-ripple--late" + (o.strong ? " is-strong" : "");
    place(late, x, y);
    frag.appendChild(late);

    const core = document.createElement("span");
    core.className = "demo-core";
    place(core, x, y);
    frag.appendChild(core);

    let labelEl = null;
    if (o.label) {
      labelEl = document.createElement("span");
      labelEl.className = "demo-click-label" + (y < 70 ? " is-below" : "");
      labelEl.textContent = o.label;
      labelEl.style.left = x + "px";
      labelEl.style.top = (y < 70 ? y + 28 : y - 16) + "px";
      frag.appendChild(labelEl);
    }
    overlay.appendChild(frag);
    setTimeout(() => {
      flash.remove();
      ring.remove();
      late.remove();
      core.remove();
      if (labelEl) labelEl.remove();
    }, 1500);
  }

  /* Cursor dorado que viaja al punto de clic en los clics automáticos */
  let cursorEl = null;
  function ensureCursor() {
    if (cursorEl) return cursorEl;
    cursorEl = document.createElement("div");
    cursorEl.className = "demo-cursor";
    cursorEl.innerHTML =
      '<svg viewBox="0 0 28 32" aria-hidden="true">' +
      '<path d="M4 2.5 L4 24 L10.2 18.6 L14.4 28.6 L18.6 26.8 L14.6 17 L22.4 16.4 Z" ' +
      'fill="#f7bf59" stroke="#231a08" stroke-width="1.8" stroke-linejoin="round"/>' +
      "</svg>";
    overlay.appendChild(cursorEl);
    return cursorEl;
  }
  function hideCursor() {
    if (!cursorEl) return;
    cursorEl.classList.remove("is-visible", "is-down");
  }

  let clickSeq = 0;
  let sessionSeq = 0;
  function cancelAuto() {
    sessionSeq++;
    clickSeq++;
    hideCursor();
    document.querySelectorAll(".demo-pressed").forEach((el) => el.classList.remove("demo-pressed"));
  }
  function resetAutoState() {
    cancelAuto();
    clickSeq = 0;
    sessionSeq = 0;
  }

  function flashPressed(target) {
    if (!target || !target.classList) return;
    target.classList.remove("demo-pressed");
    void target.offsetWidth;
    target.classList.add("demo-pressed");
    setTimeout(() => target.classList.remove("demo-pressed"), 380);
  }

  /* Anillo de foco alrededor de un elemento (sigue su rect si hay scroll) */
  const rings = new Map();
  const notes = [];

  function removeRing(key) {
    const cleanup = rings.get(key);
    if (cleanup) cleanup();
  }
  function addRing(target, opts) {
    const o = opts || {};
    if (!target) return null;
    if (o.key) removeRing(o.key);
    const padding = o.padding == null ? 4 : o.padding;
    const duration = o.duration || 3400;
    const ring = document.createElement("div");
    ring.className = "demo-ring";
    overlay.appendChild(ring);

    function update() {
      const r = target.getBoundingClientRect();
      const connected = target.isConnected;
      ring.style.display = connected && r.width > 0 && r.height > 0 ? "" : "none";
      ring.style.left = r.left - padding + "px";
      ring.style.top = r.top - padding + "px";
      ring.style.width = r.width + padding * 2 + "px";
      ring.style.height = r.height + padding * 2 + "px";
      const radius = parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0;
      ring.style.borderRadius = radius + padding + "px";
    }
    update();

    const scroller = target.closest("main") || main;
    scroller && scroller.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);

    let timer = 0;
    function cleanup() {
      clearTimeout(timer);
      scroller && scroller.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      ring.remove();
      if (o.key && rings.get(o.key) === cleanup) rings.delete(o.key);
    }
    timer = setTimeout(cleanup, duration);
    if (o.key) rings.set(o.key, cleanup);
    return cleanup;
  }

  function addNote(target, opts) {
    const o = opts || {};
    if (!target) return;
    const note = document.createElement("div");
    note.className = "demo-pop";
    note.innerHTML =
      (o.icon ? '<span class="material-symbols-outlined" aria-hidden="true">' + esc(o.icon) + "</span>" : "") +
      "<span>" + esc(o.text) + "</span>";
    overlay.appendChild(note);

    function update() {
      const r = target.getBoundingClientRect();
      const anchor = o.anchor || "top-right";
      let x;
      let y;
      if (anchor === "top-right") {
        x = r.right - 70;
        y = r.top - 2;
      } else if (anchor === "top-left") {
        x = r.left + 70;
        y = r.top - 2;
      } else if (anchor === "top") {
        x = r.left + r.width / 2;
        y = r.top - 2;
      } else {
        x = r.left + r.width / 2;
        y = r.top - 4;
      }
      x = clamp(x, 80, window.innerWidth - 80);
      y = clamp(y, 20, window.innerHeight - 20);
      note.style.left = x + "px";
      note.style.top = y + "px";
      note.style.display = target.isConnected ? "" : "none";
    }
    update();

    const scroller = target.closest("main") || main;
    const onScroll = () => update();
    scroller && scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const duration = o.duration || 2800;
    setTimeout(() => {
      scroller && scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      note.remove();
      const index = notes.indexOf(note);
      if (index >= 0) notes.splice(index, 1);
    }, duration);
    notes.push(note);
  }

  function clearSpotlights() {
    Array.from(rings.values()).forEach((cleanup) => cleanup());
    rings.clear();
    notes.forEach((note) => note.remove());
    notes.length = 0;
  }

  /* Scroll interno de <main> para dejar el objetivo a la vista (nunca toca la ventana) */
  async function bringIntoView(target) {
    const scroller = target.closest("main") || main;
    if (!scroller) return;
    const r = target.getBoundingClientRect();
    const box = scroller.getBoundingClientRect();
    const padTop = 30;
    const padBottom = 34;
    let delta = 0;
    if (r.top < box.top + padTop) delta = r.top - box.top - padTop;
    else if (r.bottom > box.bottom - padBottom) delta = r.bottom - box.bottom + padBottom;
    if (Math.abs(delta) < 2) return;
    const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    const nextTop = clamp(scroller.scrollTop + delta, 0, maxScroll);
    if (!motionOK()) {
      scroller.scrollTop = nextTop;
      return;
    }
    scroller.scrollTo({ top: nextTop, behavior: "smooth" });
    let last = -1;
    for (let i = 0; i < 12; i++) {
      await sleep(45);
      const current = scroller.scrollTop;
      if (Math.abs(current - last) < 0.6) break;
      last = current;
    }
    await sleep(60);
  }

  /* Clic automático: mueve el cursor, pulsa el objetivo, lanza la onda y ejecuta onPress */
  async function autoClick(target, opts) {
    const o = opts || {};
    if (!target) return false;
    const seq = ++clickSeq;
    if (o.scroll !== false) {
      await bringIntoView(target);
      if (seq !== clickSeq) return false;
    }
    const rect = target.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;
    const x = clamp(rect.left + rect.width / 2, 2, window.innerWidth - 2);
    const y = clamp(rect.top + rect.height / 2, 2, window.innerHeight - 2);

    if (!motionOK()) {
      burst(x, y, { label: o.label || "", strong: true });
      if (o.press !== false) flashPressed(target);
      if (typeof o.onPress === "function") o.onPress();
      return true;
    }

    const cursor = ensureCursor();
    cursor.classList.remove("is-down");
    const startX = clamp(x + 138, 28, window.innerWidth - 40);
    const startY = clamp(y + 96, 28, window.innerHeight - 40);
    cursor.style.transition = "none";
    cursor.style.transform = "translate(" + startX + "px," + startY + "px)";
    cursor.classList.add("is-visible");
    void cursor.offsetWidth;
    cursor.style.transition = "";

    const midX = startX + (x - startX) * 0.55 + 10;
    const midY = Math.min(startY, y) - 28;
    const move = cursor.animate(
      [
        { transform: "translate(" + startX + "px," + startY + "px)" },
        { transform: "translate(" + midX + "px," + midY + "px)", offset: 0.55 },
        { transform: "translate(" + x + "px," + y + "px)" },
      ],
      { duration: 470, easing: "cubic-bezier(0.25, 0.8, 0.3, 1)", fill: "forwards" }
    );
    await Promise.race([move.finished.catch(() => {}), sleep(540)]);
    if (seq !== clickSeq) {
      move.cancel();
      hideCursor();
      return false;
    }
    cursor.style.transform = "translate(" + x + "px," + y + "px)";
    move.cancel();
    cursor.classList.add("is-down");
    if (o.press !== false) flashPressed(target);
    await sleep(100);
    if (seq !== clickSeq) {
      hideCursor();
      return false;
    }
    burst(x, y, { label: o.label || "", strong: true });
    if (typeof o.onPress === "function") o.onPress();
    await sleep(o.hold == null ? 420 : o.hold);
    if (seq === clickSeq) cursor.classList.remove("is-down", "is-visible");
    return true;
  }

  const lastSpotlights = {};
  function shouldSkipSpotlight(key) {
    const now = performance.now();
    if (lastSpotlights[key] && now - lastSpotlights[key] < 900) return true;
    lastSpotlights[key] = now;
    return false;
  }
  function resetSpotlightDedupe() {
    Object.keys(lastSpotlights).forEach((key) => delete lastSpotlights[key]);
  }

  /* Clics reales del visitante: onda en el punto exacto + aviso al padre */
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!event.isTrusted) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      cancelAuto();
      burst(event.clientX, event.clientY, { label: "", strong: false });
      post({ type: "interaction" });
    },
    true
  );

  /* Tema: la demo arranca en claro; el botón de tema alterna y avisa al padre */
  const themeParam = new URLSearchParams(window.location.search).get("theme");
  const isDark = () => document.documentElement.classList.contains("dark");
  function applyTheme(dark) {
    document.documentElement.classList.toggle("dark", !!dark);
  }
  if (themeParam === "dark") applyTheme(true);
  else if (themeParam === "light") applyTheme(false);

  function notifyTheme() {
    post({ type: "theme", dark: isDark() });
  }
  function toggleThemeAndNotify() {
    applyTheme(!isDark());
    notifyTheme();
    showToast(isDark() ? "Modo oscuro activado" : "Modo claro activado");
    return isDark();
  }

  let themeButton = null;
  function neutralizeThemeToggle() {
    const btn = document.getElementById("themeToggle");
    if (!btn) return;
    const clone = btn.cloneNode(true);
    btn.replaceWith(clone);
    themeButton = clone;
    clone.addEventListener("click", () => {
      toggleThemeAndNotify();
    });
  }

  window.addEventListener("message", (event) => {
    const data = event.data || {};
    if (data.type === "theme") applyTheme(!!data.dark);
  });

  function handleChromeClick(event) {
    const navLink = event.target.closest("aside a");
    if (navLink) {
      event.preventDefault();
      const label = navLink.textContent.trim();
      if (navLink.getAttribute("aria-current") !== "page") {
        showToast("Usa las pestañas de la demo para abrir " + label + ".");
      }
      return true;
    }
    const btn = event.target.closest("button");
    if (btn && btn.closest("aside")) {
      showToast("En la demo solo mostramos las vistas principales.");
      return true;
    }
    return false;
  }

  /* Marcadores comunes para el estado vacío del resumen */
  const REFERENCE_ORDERS = {
    yanelis: {
      id: "1042",
      name: "Yanelis Suárez",
      address: "Calle del Farol #14, Reparto Los Jazmines Nuevos, Santa Clara",
      phone: "+53 5 5501011",
      time: "10:00",
      timeLong: "10:00 a.m.",
      received: "08:50 a.m.",
      zone: "Centro histórico",
      deliveryFee: 100,
      deliveryBy: "Mensajero",
      note: "Cliente pidió cubiertos extra",
      total: 900,
      items: [
        { qty: 1, name: "Ajiaco", price: 450 },
        { qty: 2, name: "Refresco de Cola", price: 100 },
        { qty: 1, name: "Flan de Coco", price: 250 },
      ],
    },
    osmany: {
      id: "1041",
      name: "Osmany Calderón",
      address: "Calle de la Ceiba #27, Reparto La Ceiba del Este, Camagüey",
      phone: "+53 5 5501012",
      time: "10:30",
      timeLong: "10:30 a.m.",
      received: "08:20 a.m.",
      zone: "Zona Norte",
      deliveryFee: 200,
      deliveryBy: "Mensajero",
      total: 1620,
      items: [
        { qty: 1, name: "Lechón Asado", price: 1200 },
        { qty: 1, name: "Arroz con Pollo", price: 420 },
      ],
    },
    dayron: {
      id: "1040",
      name: "Dayron Betancourt",
      address: "Calle Los Mameyes #8, Reparto Loma Verde, Holguín",
      phone: "+53 5 5501013",
      time: "08:55",
      timeLong: "08:55 a.m.",
      received: "07:40 a.m.",
      zone: "Centro histórico",
      deliveryFee: 100,
      deliveryBy: "Mensajero",
      total: 1200,
      items: [
        { qty: 1, name: "Pizza de queso", price: 800 },
        { qty: 2, name: "Refresco de Cola", price: 100 },
        { qty: 1, name: "Flan de Coco", price: 200 },
      ],
    },
    jenn: {
      id: "1043",
      name: "Jenn",
      address: "Calle 23 #123, Vedado",
      phone: "+53 5 550 0100",
      time: "22:59",
      timeLong: "10:59 p.m.",
      received: "10:30 p.m.",
      zone: "Vedado",
      deliveryFee: 100,
      deliveryBy: "Mensajero",
      total: 1800,
      items: [
        { qty: 2, name: "Combo Roll Variado", price: 850 },
        { qty: 1, name: "Refresco de Cola", price: 100 },
      ],
    },
  };

  function initPedidos() {
    const sections = Array.from(document.querySelectorAll("main section"));
    const pendingSection = sections[0];
    const readySection = sections[1];
    if (!pendingSection || !readySection) return;
    const pendingBody = pendingSection.querySelector(":scope > div");
    const readyBody = readySection.querySelector(":scope > div");
    const getCountEl = (section) =>
      section.querySelector('[role="status"] span') || section.querySelector('[role="status"]');
    const pendingCountEl = getCountEl(pendingSection);
    const readyCountEl = getCountEl(readySection);
    const modal = document.getElementById("orderModal");

    const snapshot = {
      pendingHTML: pendingBody.innerHTML,
      readyHTML: readyBody.innerHTML,
      pendingCount: pendingCountEl ? pendingCountEl.textContent : "2",
      readyCount: readyCountEl ? readyCountEl.textContent : "1",
      modalHTML: modal ? modal.innerHTML : "",
    };
    const orders = { jenn: null };

    function syncCounts() {
      if (pendingCountEl) pendingCountEl.textContent = String(pendingBody.querySelectorAll("article").length);
      if (readyCountEl) readyCountEl.textContent = String(readyBody.querySelectorAll("article").length);
    }

    function markInitialStates() {
      pendingBody.querySelectorAll("article").forEach((card) => (card.dataset.state = "pending"));
      readyBody.querySelectorAll("article").forEach((card) => (card.dataset.state = "ready"));
    }

    const PENDING_ACTIONS =
      '<button type="button" data-action="ready" aria-label="Marcar listo" class="inline-flex items-center justify-center w-7 h-7 rounded border border-success/40 bg-success-container text-on-success-container hover:bg-success hover:text-on-success transition-colors duration-state-change">' +
      '<span class="material-symbols-outlined text-body-md" aria-hidden="true">check</span></button>' +
      '<button type="button" data-action="edit" aria-label="Editar pedido" class="inline-flex items-center justify-center w-7 h-7 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary dark:hover:border-dark-primary hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-state-change">' +
      '<span class="material-symbols-outlined text-body-md" aria-hidden="true">edit</span></button>' +
      '<button type="button" data-action="cancel" aria-label="Cancelar pedido" class="inline-flex items-center justify-center w-7 h-7 rounded border border-light-error/30 dark:border-dark-error/30 bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container hover:opacity-85 transition-opacity duration-state-change">' +
      '<span class="material-symbols-outlined text-body-md" aria-hidden="true">close</span></button>';

    const READY_ACTIONS =
      '<button type="button" data-action="restore" aria-label="Volver a pendiente" class="inline-flex items-center justify-center w-7 h-7 rounded border border-warning/40 bg-warning-container text-on-warning-container hover:opacity-85 transition-opacity duration-state-change">' +
      '<span class="material-symbols-outlined text-body-md" aria-hidden="true">undo</span></button>' +
      '<button type="button" data-action="cancel" aria-label="Cancelar pedido" class="inline-flex items-center justify-center w-7 h-7 rounded border border-light-error/30 dark:border-dark-error/30 bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container hover:opacity-85 transition-opacity duration-state-change">' +
      '<span class="material-symbols-outlined text-body-md" aria-hidden="true">close</span></button>';

    function jennCardHTML(order) {
      const itemsText = order.items.map((item) => item.qty + " × " + item.name).join(" · ");
      return (
        '<article data-component-id="card-action" data-component-type="card" data-component-variant="action" data-order="jenn" class="demo-order-new p-gutter-md rounded-md bg-light-surface-container-lowest dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant border-l-2 border-l-warning hover:border-light-primary dark:hover:border-dark-primary transition-colors duration-state-change flex flex-col gap-gutter-sm cursor-pointer" onclick="openOrderModal(\'jenn\')">' +
        '<div class="flex items-start justify-between gap-gutter-md">' +
        '<div class="flex flex-col gap-gutter-xs min-w-0">' +
        '<div class="flex items-center gap-gutter-sm flex-wrap">' +
        '<h3 data-design-text-token="title-md" class="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">' + esc(order.name) + "</h3>" +
        '<span class="demo-pill-new">Nuevo · #' + esc(order.id) + "</span>" +
        '<span data-design-text-token="mono-sm" class="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">· ' + esc(money(order.total)) + "</span>" +
        "</div>" +
        '<p data-design-text-token="body-sm" class="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">' + esc(order.address) + "</p>" +
        '<p data-design-text-token="body-sm" class="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant inline-flex items-center gap-gutter-xs text-pretty">' +
        '<span class="material-symbols-outlined text-body-md text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true">shopping_bag</span>' +
        "<span>" + esc(itemsText) + "</span></p>" +
        "</div>" +
        '<div class="flex items-center gap-gutter-xs shrink-0" onclick="event.stopPropagation()">' + PENDING_ACTIONS + "</div>" +
        "</div>" +
        '<div class="pt-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">' +
        '<div class="flex items-center gap-gutter-md">' +
        '<span data-design-text-token="body-sm" class="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant inline-flex items-center gap-gutter-xs">' +
        '<span class="material-symbols-outlined text-body-md" aria-hidden="true">local_shipping</span> Vedado · 100 CUP</span>' +
        '<span data-design-text-token="mono-sm" class="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface px-gutter-sm py-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant tabular-nums">' + esc(order.phone) + "</span>" +
        "</div>" +
        '<div class="flex items-center gap-gutter-xs">' +
        '<span data-design-text-token="label-sm" class="font-label text-label-sm uppercase text-light-on-surface-variant dark:text-dark-on-surface-variant">Entrega</span>' +
        '<span data-design-text-token="mono-sm" class="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">' + esc(order.time) + "</span>" +
        "</div></div></article>"
      );
    }

    function setCardState(card, ready) {
      if (!card) return;
      card.dataset.state = ready ? "ready" : "pending";
      card.classList.remove("demo-order-new");
      const actionBox = card.querySelector("div.shrink-0");
      if (actionBox) actionBox.innerHTML = ready ? READY_ACTIONS : PENDING_ACTIONS;
      card.classList.remove(
        "border-l-warning",
        "border-l-success",
        "hover:border-light-primary",
        "dark:hover:border-dark-primary",
        "hover:border-success"
      );
      if (ready) card.classList.add("border-l-success", "hover:border-success");
      else card.classList.add("border-l-warning", "hover:border-light-primary", "dark:hover:border-dark-primary");
      const pill = card.querySelector(".demo-pill-new");
      if (pill) pill.style.display = ready ? "none" : "";
      card.querySelectorAll("span.font-mono").forEach((el) => {
        const text = el.textContent.trim();
        if (/CUP$/.test(text) || /^\d{1,2}:\d{2}$/.test(text)) {
          el.classList.remove("text-light-primary", "dark:text-dark-primary", "text-success", "dark:text-on-success-container");
          if (ready) el.classList.add("text-success", "dark:text-on-success-container");
          else el.classList.add("text-light-primary", "dark:text-dark-primary");
        }
      });
    }

    function getOrder(key) {
      const raw = key === "jenn" ? orders.jenn : REFERENCE_ORDERS[key];
      return raw ? normalizeOrder(raw) : null;
    }

    function closeModal() {
      if (modal) modal.setAttribute("hidden", "");
    }

    if (modal) {
      modal.addEventListener("click", (event) => {
        if (event.target === modal) closeModal();
      });
    }

    function renderModalBadge(ready) {
      const badge = document.getElementById("modalBadge");
      if (!badge) return;
      badge.className = ready
        ? "inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-success-container border border-success/40 text-on-success-container"
        : "inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-warning-container border border-warning/30 text-on-warning-container";
      badge.innerHTML =
        '<span class="w-1.5 h-1.5 rounded-full ' +
        (ready ? "bg-success dark:bg-on-success-container" : "bg-warning") +
        '" aria-hidden="true"></span><span data-design-text-token="label-sm" class="font-label text-label-sm uppercase">' +
        (ready ? "Listo" : "Pendiente") +
        "</span>";
      const header = document.getElementById("modalHeader");
      if (header) {
        header.classList.toggle("border-t-warning", !ready);
        header.classList.toggle("border-t-success", ready);
      }
    }

    window.openOrderModal = function (key) {
      if (!modal) return;
      const order = getOrder(key) || normalizeOrder(REFERENCE_ORDERS.jenn);
      const card = document.querySelector('article[data-order="' + key + '"]');
      const ready = !!(card && (card.dataset.state === "ready" || readyBody.contains(card)));
      const setText = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
      };
      setText("detailTitle", order.name);
      setText("modalAddress", order.address);
      setText("modalTime", order.timeLong || order.time);
      setText("modalPhone", order.phone);
      setText("modalReceived", order.received);
      setText("modalZone", order.zone);
      setText("modalDeliveryFee", formatNumber(order.deliveryFee) + " CUP");
      setText("modalDeliveryBy", order.deliveryBy);
      setText("modalTotal", money(order.total));
      setText("modalHistoryTime", order.received);
      renderModalBadge(ready);
      const noteEl = document.getElementById("internalNote");
      if (noteEl) noteEl.value = order.note || "";
      const list = document.getElementById("modalItems");
      if (list) {
        list.innerHTML = order.items
          .map(
            (item) =>
              '<tr class="hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors duration-state-change">' +
              '<td class="px-gutter-md py-gutter-sm w-12">' +
              '<span data-design-text-token="mono-sm" class="font-mono text-mono-sm inline-flex items-center justify-center px-gutter-sm py-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-dark-primary tabular-nums">' +
              esc(item.qty) + "x</span></td>" +
              '<td class="px-gutter-sm py-gutter-sm">' +
              '<span data-design-text-token="body-md" class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">' +
              esc(item.name) + "</span></td>" +
              '<td class="px-gutter-md py-gutter-sm text-right">' +
              '<span data-design-text-token="mono-sm" class="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">$' +
              esc(formatNumber(item.qty * item.price)) + ".00</span></td></tr>"
          )
          .join("");
      }
      modal.removeAttribute("hidden");
    };

    function markReady(card) {
      if (!card || card.dataset.state === "ready") return;
      const order = getOrder(card.dataset.order || "jenn");
      clearSpotlights();
      setCardState(card, true);
      readyBody.prepend(card);
      syncCounts();
      card.classList.add("demo-order-ready");
      setTimeout(() => card.classList.remove("demo-order-ready"), 800);
      closeModal();
      if (order) {
        showToast("Pedido #" + order.id + " marcado como listo", "success");
        post({
          type: "order-ready",
          order: {
            id: order.id,
            name: order.name,
            address: order.address,
            phone: order.phone,
            time: order.time,
            timeLong: order.timeLong,
            received: order.received,
            zone: order.zone,
            deliveryFee: order.deliveryFee,
            deliveryBy: order.deliveryBy,
            note: order.note,
            items: order.items,
            total: order.total,
          },
        });
      }
    }

    function restoreCard(card) {
      if (!card || card.dataset.state !== "ready") return;
      const order = getOrder(card.dataset.order || "jenn");
      clearSpotlights();
      setCardState(card, false);
      pendingBody.prepend(card);
      syncCounts();
      closeModal();
      if (order) showToast("Pedido #" + order.id + " devuelto a pendientes");
    }

    function addOrder(raw) {
      const order = normalizeOrder(raw);
      orders.jenn = order;
      if (document.querySelector('article[data-order="jenn"]')) return;
      pendingBody.insertAdjacentHTML("afterbegin", jennCardHTML(order));
      const card = pendingBody.querySelector('article[data-order="jenn"]');
      if (card) card.dataset.state = "pending";
      syncCounts();
      showToast("Nuevo pedido #" + order.id + " · " + order.name);
    }

    function setJennState(raw, ready) {
      const order = normalizeOrder(raw);
      orders.jenn = order;
      let card = document.querySelector('article[data-order="jenn"]');
      const inReady = !!(card && readySection.contains(card));
      if (!card) {
        if (ready) {
          const holder = document.createElement("div");
          holder.innerHTML = jennCardHTML(order).trim();
          card = holder.firstElementChild;
          if (card) {
            setCardState(card, true);
            readyBody.prepend(card);
          }
        } else {
          pendingBody.insertAdjacentHTML("afterbegin", jennCardHTML(order));
          card = pendingBody.querySelector('article[data-order="jenn"]');
          if (card) card.dataset.state = "pending";
        }
        syncCounts();
      } else if (ready && !inReady) {
        setCardState(card, true);
        readyBody.prepend(card);
        syncCounts();
      } else if (!ready && inReady) {
        setCardState(card, false);
        pendingBody.prepend(card);
        syncCounts();
      }
    }

    async function spotlightCard(key, target) {
      const card =
        target === "ready-order"
          ? readyBody.querySelector('article[data-order="jenn"]') || readyBody.querySelector("article")
          : pendingBody.querySelector('article[data-order="jenn"]') || pendingBody.querySelector("article");
      if (!card) return;
      cancelAuto();
      const session = sessionSeq;
      removeRing(key);
      await bringIntoView(card);
      if (session !== sessionSeq) return;
      addRing(card, { key: key, duration: 3400 });
      const clickTarget =
        target === "new-order"
          ? card.querySelector(".demo-pill-new") || card.querySelector("h3") || card
          : card.querySelector("h3") || card;
      const label =
        target === "new-order"
          ? "Nuevo pedido #" + (orders.jenn ? orders.jenn.id : "1043")
          : "Pedido listo";
      await autoClick(clickTarget, { label: label, strong: true, scroll: false, press: false, hold: 440 });
    }

    async function runAutoReady() {
      const card =
        pendingBody.querySelector('article[data-order="jenn"]') || pendingBody.querySelector("article");
      if (!card) return;
      const btn = card.querySelector('[aria-label="Marcar listo"]');
      if (!btn) {
        markReady(card);
        return;
      }
      cancelAuto();
      const session = sessionSeq;
      await bringIntoView(card);
      if (session !== sessionSeq) return;
      await autoClick(btn, {
        label: "Marcar listo",
        strong: true,
        scroll: false,
        press: true,
        hold: 460,
        onPress: () => markReady(card),
      });
    }

    async function runThemeSpotlight() {
      const btn = document.getElementById("themeToggle");
      if (!btn) return;
      cancelAuto();
      const session = sessionSeq;
      removeRing("theme");
      await bringIntoView(btn);
      if (session !== sessionSeq) return;
      addRing(btn, { key: "theme", duration: 3200, padding: 4 });
      await autoClick(btn, {
        label: "Modo oscuro",
        strong: true,
        scroll: false,
        press: true,
        hold: 460,
        onPress: () => {
          applyTheme(true);
          notifyTheme();
          showToast("Modo oscuro activado", "success");
        },
      });
    }

    async function runOrderDetailsSpotlight() {
      const card = document.querySelector('article[data-order="jenn"]') || pendingBody.querySelector("article");
      if (!card) return;
      cancelAuto();
      const session = sessionSeq;
      removeRing("jenn-detail");
      await bringIntoView(card);
      if (session !== sessionSeq) return;
      addRing(card, { key: "jenn-detail", duration: 3600 });
      const clickTarget = card.querySelector("h3") || card;
      await autoClick(clickTarget, {
        label: "Ver detalle",
        strong: true,
        scroll: false,
        press: false,
        hold: 420,
        onPress: () => window.openOrderModal(card.dataset.order || "jenn"),
      });
      if (session !== sessionSeq) return;
      if (!modal || modal.hasAttribute("hidden")) return;
      const dialog = modal.querySelector('[role="dialog"]') || modal.firstElementChild || modal;
      removeRing("order-detail");
      addRing(dialog, { key: "order-detail", duration: 5200, padding: 2 });
      addNote(dialog, {
        text: "Coincide con el chat",
        icon: "check",
        anchor: "top",
        duration: 3000,
      });
    }

    async function runCloseDetailsSpotlight() {
      if (!modal || modal.hasAttribute("hidden")) return;
      removeRing("order-detail");
      cancelAuto();
      const btn = modal.querySelector('button[aria-label="Cerrar detalle"]');
      if (!btn) {
        closeModal();
        return;
      }
      await autoClick(btn, {
        label: "Cerrar detalle",
        strong: true,
        scroll: false,
        press: true,
        hold: 420,
        onPress: () => closeModal(),
      });
    }

    function resetView() {
      resetAutoState();
      clearSpotlights();
      resetSpotlightDedupe();
      hideToast();
      closeModal();
      pendingBody.innerHTML = snapshot.pendingHTML;
      readyBody.innerHTML = snapshot.readyHTML;
      if (pendingCountEl) pendingCountEl.textContent = snapshot.pendingCount;
      if (readyCountEl) readyCountEl.textContent = snapshot.readyCount;
      if (modal) modal.innerHTML = snapshot.modalHTML;
      orders.jenn = null;
      markInitialStates();
      if (main) main.scrollTop = 0;
      hideCursor();
    }

    window.addEventListener("message", (event) => {
      const data = event.data || {};
      if (data.type === "new-order" && data.order) addOrder(data.order);
      else if (data.type === "auto-ready") runAutoReady();
      else if (data.type === "state" && data.order) setJennState(data.order, !!data.ready);
      else if (data.type === "spotlight") {
        if (data.target === "theme") {
          if (!shouldSkipSpotlight("theme")) runThemeSpotlight();
        } else if (data.target === "new-order" || data.target === "ready-order") {
          if (!shouldSkipSpotlight(data.target)) spotlightCard(data.target, data.target);
        } else if (data.target === "order-details") {
          if (!shouldSkipSpotlight("order-details")) runOrderDetailsSpotlight();
        } else if (data.target === "close-details") {
          if (!shouldSkipSpotlight("close-details")) runCloseDetailsSpotlight();
        } else if (data.target === "mark-ready") {
          if (!shouldSkipSpotlight("mark-ready")) runAutoReady();
        }
      } else if (data.type === "reset") resetView();
      else if (data.type === "cancel-auto") cancelAuto();
    });

    document.addEventListener(
      "click",
      (event) => {
        if (!event.isTrusted) return;
        if (handleChromeClick(event)) return;
        const btn = event.target.closest("button");
        if (!btn) return;
        const label = btn.getAttribute("aria-label") || "";
        const card = btn.closest("article");
        if (label === "Marcar listo" && card) {
          markReady(card);
          return;
        }
        if (label === "Volver a pendiente" && card) {
          restoreCard(card);
          return;
        }
        if (label === "Cancelar pedido") {
          showToast("En la demo no se cancelan pedidos.");
          return;
        }
        if (label === "Editar pedido") {
          showToast("Edición no disponible en la demo.");
          return;
        }
        if (btn.closest("#orderModal")) {
          if (/Contactar por WhatsApp/i.test(btn.textContent)) {
            showToast("En la demo: abriría WhatsApp con el cliente.");
          } else if (/Guardar nota/i.test(btn.textContent)) {
            showToast("Nota guardada (demo).", "success");
          } else if (label === "Cerrar detalle" || /^Cerrar$/i.test(btn.textContent)) {
            closeModal();
          }
          return;
        }
        if (/Nuevo pedido/i.test(btn.textContent)) {
          showToast("En la demo el pedido entra por WhatsApp.");
          return;
        }
        if (label === "Contraer menú") {
          showToast("El menú lateral se contrae en el panel real.");
          return;
        }
        if (label === "Cerrar sesión") {
          showToast("En la demo no se cierra sesión.");
        }
      },
      true
    );

    markInitialStates();
    syncCounts();
    post({ type: "frame-ready", view: "pedidos" });
  }

  function initResumen() {
    const kpiCards = Array.from(
      document.querySelectorAll('main section[aria-label="Indicadores principales"] > div')
    );
    const ordersCard = kpiCards[0];
    const revenueCard = kpiCards[1];
    const tables = Array.from(document.querySelectorAll("main table"));
    const productsBody = tables[0] ? tables[0].querySelector("tbody") : null;
    const refreshBtn = Array.from(document.querySelectorAll("main button")).find((btn) =>
      /Actualizar/i.test(btn.textContent)
    );
    const directSpans = (card) =>
      card ? Array.from(card.children).filter((el) => el.tagName === "SPAN") : [];
    const parseDigits = (text) => parseInt(String(text).replace(/[^\d]/g, ""), 10) || 0;

    const ordersSpans = directSpans(ordersCard);
    const revenueSpans = directSpans(revenueCard);
    const baseOrders = ordersSpans[1] ? parseDigits(ordersSpans[1].textContent) : 14;
    const hintMatch = ordersSpans[2]
      ? ordersSpans[2].textContent.match(/(\d+)\s+listos\s*·\s*(\d+)\s+pendientes/)
      : null;
    const baseReady = hintMatch ? Number(hintMatch[1]) : 9;
    const basePending = hintMatch ? Number(hintMatch[2]) : 2;
    const baseRevenue = revenueSpans[1] ? parseDigits(revenueSpans[1].textContent) : 14210;
    const initialProductsHTML = productsBody ? productsBody.innerHTML : "";
    const appliedOrders = [];

    function insertComboRow(qty, amount) {
      if (!productsBody) return;
      const row = document.createElement("tr");
      row.setAttribute("data-demo-row", "combo");
      row.className =
        "demo-row-new hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-state-change";
      row.innerHTML =
        '<td class="px-gutter-lg py-gutter-md"><span class="inline-flex items-center gap-gutter-sm flex-wrap">' +
        '<span data-design-text-token="title-sm" class="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">Combo Roll Variado</span>' +
        '<span class="demo-pill-new">+' + qty + " hoy</span></span></td>" +
        '<td class="px-gutter-lg py-gutter-md text-right"><span data-design-text-token="mono-sm" class="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">' +
        qty + "</span></td>" +
        '<td class="px-gutter-lg py-gutter-md text-right"><span data-design-text-token="mono-sm" class="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">' +
        esc(money(amount)) + "</span></td>";
      let before = null;
      Array.from(productsBody.querySelectorAll("tr")).forEach((existing) => {
        if (before) return;
        const cells = existing.children;
        if (!cells.length) return;
        const value = parseDigits(cells[cells.length - 1].textContent);
        if (value && value < amount) before = existing;
      });
      if (before) productsBody.insertBefore(row, before);
      else productsBody.appendChild(row);
    }

    function render() {
      const orders = baseOrders + appliedOrders.length;
      const ready = baseReady + appliedOrders.length;
      const revenue = appliedOrders.reduce((sum, order) => sum + order.total, baseRevenue);
      if (ordersSpans[1]) ordersSpans[1].textContent = String(orders);
      if (ordersSpans[2]) ordersSpans[2].textContent = ready + " listos · " + basePending + " pendientes";
      if (revenueSpans[1]) revenueSpans[1].textContent = formatNumber(revenue);
      if (revenueSpans[2]) revenueSpans[2].textContent = ready + " pedidos listos";
      if (!productsBody) return;
      productsBody.innerHTML = initialProductsHTML;
      let comboQty = 0;
      let comboAmount = 0;
      appliedOrders.forEach((order) => {
        order.items.forEach((item) => {
          if (/combo\s+roll/i.test(item.name)) {
            comboQty += item.qty;
            comboAmount += item.qty * item.price;
          }
        });
      });
      if (comboQty > 0) insertComboRow(comboQty, comboAmount);
    }

    function applyOrder(raw) {
      const order = normalizeOrder(raw);
      if (appliedOrders.some((existing) => existing.id === order.id)) return false;
      appliedOrders.push(order);
      render();
      showToast("Nueva venta: +" + formatNumber(order.total) + " CUP", "success");
      return true;
    }

    async function runRevenueSpotlight() {
      if (!revenueCard) return;
      cancelAuto();
      const session = sessionSeq;
      removeRing("revenue");
      await bringIntoView(revenueCard);
      if (session !== sessionSeq) return;
      addRing(revenueCard, { key: "revenue", duration: 3600 });
      const lastOrder = appliedOrders[appliedOrders.length - 1];
      if (lastOrder) {
        addNote(revenueCard, {
          text: "+" + formatNumber(lastOrder.total) + " CUP",
          icon: "trending_up",
          anchor: "top-right",
          duration: 2900,
        });
      }
      if (refreshBtn) {
        await autoClick(refreshBtn, {
          label: "Actualizar",
          strong: true,
          scroll: false,
          press: true,
          hold: 380,
          onPress: () => showToast("Resumen actualizado", "success"),
        });
      }
    }

    function resetView() {
      resetAutoState();
      clearSpotlights();
      resetSpotlightDedupe();
      hideToast();
      appliedOrders.length = 0;
      render();
      if (main) main.scrollTop = 0;
      hideCursor();
    }

    window.addEventListener("message", (event) => {
      const data = event.data || {};
      if (data.type === "order-ready" && data.order) applyOrder(data.order);
      else if (data.type === "spotlight" && data.target === "revenue") {
        if (!shouldSkipSpotlight("revenue")) runRevenueSpotlight();
      } else if (data.type === "reset") resetView();
      else if (data.type === "cancel-auto") cancelAuto();
    });

    document.addEventListener(
      "click",
      (event) => {
        if (!event.isTrusted) return;
        if (handleChromeClick(event)) return;
        const btn = event.target.closest("button");
        if (!btn) return;
        if (refreshBtn && btn === refreshBtn) {
          showToast("Resumen actualizado", "success");
          return;
        }
        if (btn.getAttribute("aria-label") === "Cerrar sesión") {
          showToast("En la demo no se cierra sesión.");
        }
      },
      true
    );

    render();
    post({ type: "frame-ready", view: "resumen" });
  }

  function initProductos() {
    const comboRow = document.querySelector('[data-demo-row="combo"]');
    const searchInput = document.getElementById("searchProduct");
    const stateSelect = document.getElementById("filterState");
    const categorySelect = document.getElementById("filterCat");

    function applyFilters() {
      const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
      const stateVal = stateSelect ? stateSelect.value.trim().toLowerCase() : "todos";
      const categoryVal = categorySelect ? categorySelect.value.trim().toLowerCase() : "todas";
      document.querySelectorAll("main table tbody tr").forEach((row) => {
        const cells = row.children;
        if (cells.length < 5) return;
        const name = cells[1].textContent.toLowerCase();
        const category = cells[2].textContent.trim().toLowerCase();
        const state = cells[4].textContent.trim().toLowerCase();
        const matches =
          (!query || name.includes(query)) &&
          (stateVal === "todos" || state === stateVal) &&
          (categoryVal === "todas" || category === categoryVal);
        row.hidden = !matches;
      });
    }

    if (searchInput) searchInput.addEventListener("input", applyFilters);
    if (stateSelect) stateSelect.addEventListener("change", applyFilters);
    if (categorySelect) categorySelect.addEventListener("change", applyFilters);

    function clearFilters() {
      if (searchInput) searchInput.value = "";
      if (stateSelect) stateSelect.selectedIndex = 0;
      if (categorySelect) categorySelect.selectedIndex = 0;
      applyFilters();
    }

    const productModal = document.getElementById("productModal");
    const productModalImg = document.getElementById("productModalImg");
    const productNameInput = document.getElementById("productName");
    const productIngredientsInput = document.getElementById("productIngredients");
    const productDetailsInput = document.getElementById("productDetails");
    const productTagsInput = document.getElementById("productTags");
    const productAllergensInput = document.getElementById("productAllergens");

    const PRODUCT_DETAILS = {
      Ajiaco: { details: "Guiso de papa, boniato, yuca, pollo y alcaparras." },
      "Arroz a la Cubana": { details: "Arroz graneado, plátano maduro y huevo frito." },
      "Arroz con Pollo": { details: "Arroz cocido en caldo con azafrán y pollo." },
      "Bacalao a la Vizcaína": { details: "Bacalao desalado guisado con pimientos y aceitunas." },
      "Café Espresso": { details: "Shot doble de café arábica." },
      "Camarones al Ajillo": { details: "Camarones frescos salteados con ajo laminado y vino blanco." },
      "Combo Roll Variado": { details: "Selección de 12 piezas variadas." },
    };

    function readProduct(row) {
      const cells = row.children;
      if (cells.length < 5) return null;
      const img = row.querySelector("img");
      const spans = cells[1].querySelectorAll("span");
      const nameEl = spans[0] || cells[1];
      return {
        img: img ? img.getAttribute("src") : "",
        name: nameEl.textContent.trim(),
        desc: spans[1] ? spans[1].textContent.trim() : "",
        category: cells[2].textContent.trim(),
        price: cells[3].textContent.trim(),
        state: cells[4].textContent.trim(),
      };
    }

    function openProductModal(row) {
      if (!productModal) {
        if (row) {
          const product = readProduct(row);
          if (product) showToast(product.name + " · " + product.category + " · " + product.price);
        }
        return;
      }
      const product = readProduct(row);
      if (!product) return;
      const meta = PRODUCT_DETAILS[product.name] || {};
      if (productNameInput) productNameInput.value = product.name;
      if (productIngredientsInput) productIngredientsInput.value = product.desc.replace(/^Ingredientes:\s*/i, "");
      if (productDetailsInput) productDetailsInput.value = meta.details || "";
      if (productTagsInput) productTagsInput.value = meta.tags || "";
      if (productAllergensInput) productAllergensInput.value = meta.allergens || "";
      if (productModalImg) {
        productModalImg.src = product.img || "img/products/combo-roll.png?v=2";
        productModalImg.alt = product.name;
      }
      productModal.removeAttribute("hidden");
    }

    function closeProductModal() {
      if (productModal) productModal.setAttribute("hidden", "");
    }

    if (productModal) {
      productModal.addEventListener("click", (event) => {
        if (event.target === productModal) closeProductModal();
      });
    }

    async function runProductSpotlight() {
      const row = comboRow && !comboRow.hidden ? comboRow : Array.from(document.querySelectorAll("main table tbody tr")).find((r) => !r.hidden);
      if (!row) return;
      if (row.hidden) clearFilters();
      cancelAuto();
      const session = sessionSeq;
      const key = row === comboRow ? "combo" : "product";
      removeRing(key);
      await bringIntoView(row);
      if (session !== sessionSeq) return;
      addRing(row, { key, duration: 3600, padding: 3 });
      const nameCell = row.children[1] || row;
      await autoClick(nameCell, {
        label: "Editar producto",
        strong: true,
        scroll: false,
        press: false,
        hold: 420,
        onPress: () => openProductModal(row),
      });
      if (session !== sessionSeq) return;
      if (!productModal || productModal.hasAttribute("hidden")) return;
      const dialog = productModal.querySelector('[role="dialog"]') || productModal.firstElementChild || productModal;
      removeRing("product-detail");
      addRing(dialog, { key: "product-detail", duration: 5200, padding: 2 });
    }

    function resetView() {
      resetAutoState();
      clearSpotlights();
      resetSpotlightDedupe();
      hideToast();
      closeProductModal();
      clearFilters();
      if (main) main.scrollTop = 0;
      hideCursor();
    }

    window.addEventListener("message", (event) => {
      const data = event.data || {};
      if (data.type === "spotlight" && (data.target === "combo" || data.target === "product-open")) {
        if (!shouldSkipSpotlight("product-open")) runProductSpotlight();
      } else if (data.type === "reset") resetView();
      else if (data.type === "cancel-auto") cancelAuto();
    });

    document.addEventListener(
      "click",
      (event) => {
        if (!event.isTrusted) return;
        if (handleChromeClick(event)) return;
        const btn = event.target.closest("button");
        if (btn) {
          const label = btn.getAttribute("aria-label") || "";
          const text = btn.textContent.trim();
          if (btn.closest("#productModal")) {
            if (btn.id === "productModalSave") {
              showToast("Producto actualizado (demo).", "success");
              closeProductModal();
            } else if (btn.id === "productModalPickImage") {
              showToast("Selección de imagen no disponible en la demo.");
            } else {
              closeProductModal();
            }
            return;
          }
          if (/Nuevo Producto/i.test(text)) {
            showToast("En la demo el catálogo se carga desde tu panel.");
            return;
          }
          if (label === "Editar tasas de cambio") {
            showToast("Tasas de cambio: USD $580 · EUR $640.");
            return;
          }
          if (label === "Duplicar") {
            showToast("Producto duplicado (ejemplo de la demo).");
            return;
          }
          if (label === "Editar") {
            openProductModal(btn.closest("tr"));
            return;
          }
          if (label === "Eliminar") {
            showToast("En la demo no se eliminan productos.");
            return;
          }
          if (label === "Cerrar sesión") {
            showToast("En la demo no se cierra sesión.");
            return;
          }
          if (label === "Contraer menú") {
            showToast("El menú lateral se contrae en el panel real.");
          }
          return;
        }
        const link = event.target.closest("main a");
        if (link) {
          event.preventDefault();
          showToast("En la demo este enlace es de ejemplo.");
          return;
        }
        const row = event.target.closest("main table tbody tr");
        if (row) {
          openProductModal(row);
        }
      },
      true
    );

    applyFilters();
    post({ type: "frame-ready", view: "menu" });
  }

  function initHistorial() {
    const firstSection = document.querySelector("main > section");
    const tbody = firstSection ? firstSection.querySelector("table tbody") : null;
    const countEl = firstSection ? firstSection.querySelector('[role="status"] span') : null;
    const snapshot = {
      tbodyHTML: tbody ? tbody.innerHTML : "",
      countText: countEl ? countEl.textContent : "",
    };

    function jennRowHTML(order) {
      return (
        '<tr data-demo-row="jenn" class="demo-row-new hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-state-change">' +
        '<td class="px-gutter-lg py-gutter-md"><div class="flex items-center gap-gutter-sm">' +
        '<span data-design-text-token="title-sm" class="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">' +
        esc(order.name) +
        "</span>" +
        '<span data-component-id="badge-success" data-component-type="badge" data-component-variant="success" role="status" class="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-success-container border border-success/40 text-on-success-container">' +
        '<span class="w-1.5 h-1.5 rounded-full bg-on-success-container" aria-hidden="true"></span>' +
        '<span data-design-text-token="label-sm" class="font-label text-label-sm uppercase">Listo</span></span>' +
        "</div></td>" +
        '<td class="px-gutter-lg py-gutter-md"><span data-design-text-token="body-sm" class="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">' +
        esc(order.address) +
        "</span></td>" +
        '<td class="px-gutter-lg py-gutter-md"><span data-design-text-token="mono-sm" class="font-mono text-mono-sm inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface tabular-nums">' +
        esc(order.phone) +
        "</span></td>" +
        '<td class="px-gutter-lg py-gutter-md"><span data-design-text-token="mono-sm" class="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">' +
        esc(order.timeLong || order.time || "10:59 p.m.") +
        "</span></td>" +
        '<td class="px-gutter-lg py-gutter-md text-right"><span data-design-text-token="mono-sm" class="font-mono text-mono-sm text-success dark:text-on-success-container tabular-nums">$' +
        esc(formatNumber(order.total)) +
        ".00</span></td>" +
        "</tr>"
      );
    }

    function bumpCount(delta) {
      if (!countEl) return;
      const baseMatch = String(snapshot.countText).match(/(\d+)/);
      if (!baseMatch) return;
      countEl.textContent = String(Number(baseMatch[1]) + delta) + " pedidos";
    }

    function applyOrder(raw) {
      if (!tbody) return;
      if (tbody.querySelector('tr[data-demo-row="jenn"]')) return;
      const order = normalizeOrder(raw);
      tbody.insertAdjacentHTML("afterbegin", jennRowHTML(order));
      bumpCount(1);
    }

    async function runHistorySpotlight() {
      const row = document.querySelector('tr[data-demo-row="jenn"]');
      if (!row) return;
      cancelAuto();
      const session = sessionSeq;
      removeRing("history-order");
      await bringIntoView(row);
      if (session !== sessionSeq) return;
      addRing(row, { key: "history-order", duration: 3900, padding: 2 });
      addNote(row, {
        text: "Pedido listo",
        icon: "check",
        anchor: "top-right",
        duration: 2900,
      });
      const target = row.querySelector('[data-design-text-token="title-sm"]') || row;
      await autoClick(target, {
        label: "Pedido #1043 · Listo",
        strong: true,
        scroll: false,
        press: false,
        hold: 480,
        onPress: () => showToast("Pedido #1043 · Jenn · Listo · 1,800 CUP", "success"),
      });
    }

    function resetView() {
      resetAutoState();
      clearSpotlights();
      resetSpotlightDedupe();
      hideToast();
      if (tbody) tbody.innerHTML = snapshot.tbodyHTML;
      if (countEl) countEl.textContent = snapshot.countText;
      if (main) main.scrollTop = 0;
      hideCursor();
    }

    window.addEventListener("message", (event) => {
      const data = event.data || {};
      if (data.type === "order-ready" && data.order) applyOrder(data.order);
      else if (data.type === "spotlight" && data.target === "history-order") {
        if (!shouldSkipSpotlight("history-order")) runHistorySpotlight();
      } else if (data.type === "reset") resetView();
      else if (data.type === "cancel-auto") cancelAuto();
    });

    document.addEventListener(
      "click",
      (event) => {
        if (!event.isTrusted) return;
        if (handleChromeClick(event)) return;
        const btn = event.target.closest("button");
        if (btn) {
          const label = btn.getAttribute("aria-label") || "";
          const text = btn.textContent.trim();
          if (/Limpiar/i.test(text)) {
            const search = document.querySelector('main input[type="search"]');
            const status = document.querySelector("main select");
            if (search) search.value = "";
            if (status) status.selectedIndex = 0;
            showToast("Filtros limpiados", "success");
            return;
          }
          if (label === "Cerrar sesión") {
            showToast("En la demo no se cierra sesión.");
            return;
          }
          if (label === "Contraer menú") {
            showToast("El menú lateral se contrae en el panel real.");
          }
          return;
        }
        const row = event.target.closest("main table tbody tr");
        if (row) {
          const name = row.querySelector('[data-design-text-token="title-sm"]');
          const badge = row.querySelector('[role="status"] span:last-child');
          const total = row.querySelector("td:last-child span");
          showToast(
            (name ? name.textContent.trim() : "Pedido") +
              " · " +
              (badge ? badge.textContent.trim() : "Listo") +
              " · " +
              (total ? total.textContent.trim() : "")
          );
        }
      },
      true
    );

    post({ type: "frame-ready", view: "historial" });
  }

  function initClientes() {
    const jennRow = document.querySelector('[data-demo-row="jenn"]');

    function clientName(row) {
      const el = row ? row.querySelector('[data-design-text-token="title-sm"]') : null;
      return el ? el.textContent.trim() : "";
    }

    function linkAction(link, row) {
      const name = clientName(row) || "cliente";
      const cells = row ? row.children : [];
      const phone = cells[1] ? cells[1].textContent.trim() : "";
      const count = cells[3] ? cells[3].textContent.trim() : "1";
      if (/WhatsApp/i.test(link.textContent)) {
        showToast("En la demo: abriría WhatsApp de " + name + " (" + phone + ").");
      } else {
        showToast("Historial de " + name + " · " + count + " pedido(s).");
      }
    }

    async function runJennSpotlight() {
      if (!jennRow) return;
      cancelAuto();
      const session = sessionSeq;
      removeRing("jenn");
      await bringIntoView(jennRow);
      if (session !== sessionSeq) return;
      addRing(jennRow, { key: "jenn", duration: 3700, padding: 3 });
      addNote(jennRow, {
        text: "Cliente nuevo",
        icon: "person_add",
        anchor: "top-right",
        duration: 2800,
      });
      const hist = Array.from(jennRow.querySelectorAll("a")).find((link) => /Historial/i.test(link.textContent));
      const target = hist || jennRow;
      await autoClick(target, {
        label: "Ver historial",
        strong: true,
        scroll: false,
        press: false,
        hold: 520,
        onPress: () => showToast("Historial de Jenn · pedido #1043 · 1,800 CUP"),
      });
    }

    function resetView() {
      resetAutoState();
      clearSpotlights();
      resetSpotlightDedupe();
      hideToast();
      if (main) main.scrollTop = 0;
      hideCursor();
    }

    window.addEventListener("message", (event) => {
      const data = event.data || {};
      if (data.type === "spotlight" && data.target === "jenn") {
        if (!shouldSkipSpotlight("jenn")) runJennSpotlight();
      } else if (data.type === "reset") resetView();
      else if (data.type === "cancel-auto") cancelAuto();
    });

    document.addEventListener(
      "click",
      (event) => {
        if (!event.isTrusted) return;
        if (handleChromeClick(event)) return;
        const link = event.target.closest("main a");
        if (link) {
          event.preventDefault();
          linkAction(link, link.closest("tr"));
          return;
        }
        const btn = event.target.closest("button");
        if (btn) {
          const text = btn.textContent.trim();
          const label = btn.getAttribute("aria-label") || "";
          if (/Actualizar/i.test(text)) {
            showToast("Clientes actualizados.", "success");
            return;
          }
          if (label === "Cerrar sesión") {
            showToast("En la demo no se cierra sesión.");
            return;
          }
          if (label === "Contraer menú") {
            showToast("El menú lateral se contrae en el panel real.");
          }
          return;
        }
        const row = event.target.closest("main table tbody tr");
        if (row) {
          const cells = row.children;
          const name = clientName(row);
          const phone = cells[1] ? cells[1].textContent.trim() : "";
          const count = cells[3] ? cells[3].textContent.trim() : "";
          showToast(name + " · " + phone + " · " + count + " pedido(s)");
        }
      },
      true
    );

    post({ type: "frame-ready", view: "clientes" });
  }

  neutralizeThemeToggle();
  ({ pedidos: initPedidos, resumen: initResumen, menu: initProductos, clientes: initClientes, historial: initHistorial }[view] || initPedidos)();
})();
