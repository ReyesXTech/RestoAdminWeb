/* RestoAdmin — landing
   Interacciones mínimas: nav, menú móvil, animación de aparición y formulario. */

(function () {
  "use strict";

  // ── Nav: fondo al hacer scroll ──
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 24);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // ── Scrollspy: la URL refleja la sección visible ──
  // Usa replaceState para no crear entradas en el historial ni mover el scroll.
  const spySections = Array.from(document.querySelectorAll("main section[id]"));
  if (spySections.length && window.history && typeof history.replaceState === "function") {
    let spyTick = false;
    let spyLock = null;
    let spyLockUntil = 0;
    const initialId = location.hash.slice(1);
    if (initialId && spySections.some((section) => section.id === initialId)) {
      spyLock = initialId;
      spyLockUntil = performance.now() + 1500;
    }
    const releaseSpyLock = () => {
      spyLock = null;
    };
    const syncUrlWithSection = () => {
      spyTick = false;
      const line = window.innerHeight * 0.35;
      let current = spySections[0];
      for (const section of spySections) {
        if (section.getBoundingClientRect().top <= line) current = section;
        else break;
      }
      // Al final de la página, la última sección siempre manda.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = spySections[spySections.length - 1];
      }
      // Mientras un enlace del menú va en camino, no pisamos su destino.
      if (spyLock && performance.now() < spyLockUntil) {
        if (current.id === spyLock) spyLock = null;
        else return;
      } else {
        spyLock = null;
      }
      const base = location.pathname + location.search;
      const target = base + (current.id === "inicio" ? "" : "#" + current.id);
      if (base + location.hash !== target) history.replaceState(null, "", target);
    };
    const requestSpy = () => {
      if (spyTick) return;
      spyTick = true;
      window.requestAnimationFrame(syncUrlWithSection);
    };
    document.addEventListener("click", (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      const id = link.getAttribute("href").slice(1);
      if (!id || !spySections.some((section) => section.id === id)) return;
      spyLock = id;
      spyLockUntil = performance.now() + 1500;
    });
    window.addEventListener("hashchange", () => {
      const id = location.hash.slice(1);
      if (!id || !spySections.some((section) => section.id === id)) return;
      spyLock = id;
      spyLockUntil = performance.now() + 1500;
    });
    window.addEventListener("wheel", releaseSpyLock, { passive: true });
    window.addEventListener("touchstart", releaseSpyLock, { passive: true });
    window.addEventListener("keydown", releaseSpyLock);
    window.addEventListener("pointerdown", releaseSpyLock, true);
    window.addEventListener("scroll", requestSpy, { passive: true });
    window.addEventListener("resize", requestSpy);
    // Espera al load para no pisar un #seccion con el que se abrió la página.
    if (document.readyState === "complete") requestSpy();
    else window.addEventListener("load", requestSpy, { once: true });
  }

  // ── Menú móvil ──
  const toggle = document.getElementById("navToggle");
  if (toggle) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    });
  }
  document.querySelectorAll(".nav__links a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      toggle?.setAttribute("aria-expanded", "false");
    });
  });

  // ── Aparición al hacer scroll ──
  const revealElements = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    revealElements.forEach((el) => observer.observe(el));
  } else {
    revealElements.forEach((el) => el.classList.add("is-visible"));
  }

  // ── Año del footer ──
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // ── Formulario: envía la solicitud al backend ──
  // La URL del backend se configura en <meta name="restoadmin-api"> (index.html).
  // Mientras apunte a localhost, desde la web publicada no será accesible y el
  // formulario cae a mailto como respaldo. Cambia también CONTACT_EMAIL.
  const apiMeta = document.querySelector('meta[name="restoadmin-api"]');
  const API_URL =
    (apiMeta && apiMeta.content) || "http://localhost:5000/api/tenant-requests";
  const CONTACT_EMAIL = "rafa.ale.reyes.trabajo@gmail.com";
  const form = document.getElementById("demoForm");
  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const data = new FormData(form);
      const payload = {
        restaurantName: String(data.get("restaurante") || "").trim(),
        contactName: String(data.get("nombre") || "").trim(),
        email: String(data.get("email") || "").trim(),
        phone: String(data.get("telefono") || "").trim(),
        message: String(data.get("mensaje") || "").trim() || null,
      };

      const note = form.querySelector(".form__note");
      const button = form.querySelector('button[type="submit"]');
      if (button) button.disabled = true;

      try {
        const response = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) throw new Error("HTTP " + response.status);

        form.reset();
        if (note) {
          note.textContent = "¡Solicitud enviada! Te contactamos en menos de 24 h.";
          note.classList.add("form__ok");
        }
      } catch {
        // Si el backend no está accesible (por ejemplo, la web aún no tiene
        // dominio ni CORS), se abre el correo con los datos como respaldo.
        const subject = `Solicitud de demo — ${payload.restaurantName || "RestoAdmin"}`;
        const body = [
          `Nombre: ${payload.contactName}`,
          `Restaurante: ${payload.restaurantName}`,
          `Email: ${payload.email}`,
          `WhatsApp: ${payload.phone}`,
          "",
          `Mensaje: ${payload.message || "(sin mensaje)"}`,
        ].join("\n");

        window.location.href =
          `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

        if (note) note.textContent = "No se pudo enviar desde aquí. Se abrió tu correo; si no, escríbenos a " + CONTACT_EMAIL;
      } finally {
        if (button) button.disabled = false;
      }
    });
  }

  // ── Demo interactiva: flujo guiado por la app (tema, chat, pedido, historial, clientes y productos) ──
  const demo = document.getElementById("demo-app");
  if (demo) {
    const viewport = document.getElementById("demoViewport");
    const frames = {};
    demo.querySelectorAll(".demo__frame").forEach((frame) => {
      frames[frame.dataset.view] = frame;
    });
    const tabs = Array.from(demo.querySelectorAll(".demo__tab"));
    const caption = document.getElementById("demoCaption");
    const url = document.getElementById("demoUrl");
    const badge = document.getElementById("demoBadge");
    const chat = document.getElementById("demoChat");
    const chatStatus = document.getElementById("demoChatStatus");
    const resetBtn = document.getElementById("demoReset");
    const modeLabel = document.getElementById("demoMode");

    const order = {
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
      note: "",
      total: 1800,
      items: [
        { qty: 2, name: "Combo Roll Variado", price: 850 },
        { qty: 1, name: "Refresco de Cola", price: 100 },
      ],
    };

    const state = { created: false, ready: false, dark: false };
    const paths = {
      pedidos: "pedidos",
      resumen: "resumen",
      historial: "historial",
      clientes: "clientes",
      menu: "productos",
    };
    const captions = {
      pedidos: "El panel arranca en modo claro. Toca el icono de tema para pasarlo a oscuro.",
      resumen: "El resumen del día muestra la venta cuando un pedido pasa a listo.",
      historial: "El pedido listo queda en el Historial con su cliente, dirección, teléfono y total.",
      clientes: "Cada cliente que escribe queda con su teléfono, dirección e historial.",
      menu: "El bot responde con este menú: toca un producto para editarlo como en el panel.",
    };
    let active = "pedidos";
    let session = false;
    let inView = false;
    let runToken = 0;
    let autoFlow = true;
    let timers = [];
    let viewToken = 0;
    let pendingSpotlights = {};

    const setScale = () => {
      if (!viewport) return;
      viewport.style.setProperty("--demo-scale", (viewport.clientWidth / 1280).toFixed(4));
    };
    if (viewport && "ResizeObserver" in window) {
      new ResizeObserver(setScale).observe(viewport);
    }
    setScale();

    const post = (view, message) => {
      const frame = frames[view];
      if (frame && frame.contentWindow) frame.contentWindow.postMessage(message, "*");
    };
    const broadcast = (message) => {
      Object.values(frames).forEach((frame) => {
        if (frame && frame.contentWindow) frame.contentWindow.postMessage(message, "*");
      });
    };
    const ensure = (view) => {
      const frame = frames[view];
      if (frame && !frame.getAttribute("src")) {
        const base = frame.dataset.src;
        frame.src = base + (base.includes("?") ? "&" : "?") + "theme=" + (state.dark ? "dark" : "light");
      }
    };
    const sendTheme = (view) => post(view, { type: "theme", dark: state.dark });
    const sendState = (view) => {
      if (view === "pedidos" && state.created) {
        post("pedidos", { type: "state", order, ready: state.ready });
      }
      if (view === "resumen" && state.ready) {
        post("resumen", { type: "order-ready", order });
      }
      if (view === "historial" && state.ready) {
        post("historial", { type: "order-ready", order });
      }
    };
    const later = (fn, ms) => {
      const id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    };
    const clearTimers = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    const setMode = (text, manual) => {
      if (!modeLabel) return;
      modeLabel.textContent = text;
      modeLabel.classList.toggle("is-manual", !!manual);
    };
    const cancelFramesAuto = () => {
      Object.values(frames).forEach((frame) => {
        if (frame && frame.contentWindow) {
          frame.contentWindow.postMessage({ type: "cancel-auto" }, "*");
        }
      });
    };
    const stopAuto = (message) => {
      autoFlow = false;
      runToken++;
      clearTimers();
      cancelFramesAuto();
      if (chat) chat.querySelectorAll(".bubble--typing").forEach((el) => el.remove());
      if (chatStatus) chatStatus.textContent = "en línea";
      setMode("● Manual", true);
      if (message && caption) caption.textContent = message;
    };
    const spotlight = (view, target) => {
      pendingSpotlights[view] = target;
      post(view, { type: "spotlight", target });
      later(() => post(view, { type: "spotlight", target }), 750);
    };
    const revealFrame = (view, token) => {
      if (token !== viewToken) return;
      const next = frames[view];
      const previous = frames[active];
      if (previous && previous !== next) {
        previous.classList.remove("is-active");
        previous.setAttribute("aria-hidden", "true");
      }
      next.classList.add("is-active");
      next.removeAttribute("aria-hidden");
      active = view;
      sendTheme(view);
      sendState(view);
      if (pendingSpotlights[view]) {
        const target = pendingSpotlights[view];
        delete pendingSpotlights[view];
        post(view, { type: "spotlight", target });
      }
    };
    const select = (view, userClick) => {
      if (userClick) stopAuto();
      const next = frames[view];
      if (!next) return;
      ensure(view);
      tabs.forEach((tab) => {
        const on = tab.dataset.view === view;
        tab.classList.toggle("is-active", on);
        tab.setAttribute("aria-selected", String(on));
      });
      if (url) url.textContent = "panel.restoadmin.app/" + paths[view];
      if (caption) caption.textContent = captions[view];
      if (userClick && view === "pedidos" && badge) badge.hidden = true;

      const token = ++viewToken;
      if (next.dataset.loaded === "true") {
        revealFrame(view, token);
      } else {
        next.addEventListener(
          "load",
          () => {
            next.dataset.loaded = "true";
            revealFrame(view, token);
          },
          { once: true },
        );
      }
    };

    Object.entries(frames).forEach(([name, frame]) => {
      if (frame.getAttribute("src")) frame.dataset.loaded = "true";
    });
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => select(tab.dataset.view, true));
    });

    window.addEventListener("message", (event) => {
      const data = event.data || {};

      if (data.type === "frame-ready" && data.view) {
        sendTheme(data.view);
        sendState(data.view);
        if (pendingSpotlights[data.view]) {
          const target = pendingSpotlights[data.view];
          delete pendingSpotlights[data.view];
          post(data.view, { type: "spotlight", target });
        }
      }

      if (data.type === "theme") {
        const wasDark = state.dark;
        state.dark = !!data.dark;
        broadcast({ type: "theme", dark: state.dark });
        if (state.dark && !wasDark && autoFlow && session && !state.created) {
          if (caption) caption.textContent = "Modo oscuro activado. Jenn escribe por WhatsApp y el pedido entra al panel.";
          later(() => {
            if (!autoFlow || !session) return;
            runChat();
          }, 900);
        }
      }

      if (data.type === "interaction") {
        stopAuto("Modo manual: explora las pestañas y manipula el pedido.");
      }

      if (data.type === "order-ready") {
        const wasReady = state.ready;
        const readyOrder = data.order || order;
        state.ready = true;
        post("resumen", { type: "order-ready", order: readyOrder });
        post("historial", { type: "order-ready", order: readyOrder });
        if (!wasReady) notifyReady(readyOrder);

        if (autoFlow && session) {
          if (caption) caption.textContent = "Pedido listo: pasa a la columna Listos y la IA avisa a Jenn por WhatsApp.";
          later(() => {
            if (!autoFlow) return;
            spotlight("pedidos", "ready-order");
          }, 600);
          later(() => {
            if (!autoFlow || !session) return;
            select("historial");
            if (caption) caption.textContent = "El pedido listo ya aparece en el Historial.";
            spotlight("historial", "history-order");
          }, 3000);
          later(() => {
            if (!autoFlow || !session) return;
            select("clientes");
            if (caption) caption.textContent = "Jenn quedó registrada en Clientes con su teléfono, dirección e historial.";
            spotlight("clientes", "jenn");
          }, 7200);
          later(() => {
            if (!autoFlow || !session) return;
            select("menu");
            if (caption) caption.textContent = "El menú se gestiona desde Productos: abre un producto para editarlo.";
            spotlight("menu", "product-open");
          }, 11400);
          later(() => {
            if (!autoFlow || !session) return;
            autoFlow = false;
            setMode("● Recorrido completo", true);
          }, 16200);
        }
      }
    });

    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    let chatMinutes = 22 * 60 + 28;
    const chatTime = () => {
      const total = chatMinutes++;
      const h24 = Math.floor(total / 60) % 24;
      const m = total % 60;
      const suffix = h24 >= 12 ? "p.m." : "a.m.";
      const h12 = h24 % 12 || 12;
      return h12 + ":" + String(m).padStart(2, "0") + " " + suffix;
    };
    const setChatStatus = (text) => {
      if (chatStatus) chatStatus.textContent = text;
    };
    const addSystemNotice = (className, text) => {
      if (!chat) return;
      const el = document.createElement("div");
      el.className = className;
      el.textContent = text;
      chat.appendChild(el);
    };
    const addBubble = (from, content) => {
      if (!chat) return;
      const isOut = from === "out";
      const hasImage = !!(content && content.image);
      const text = typeof content === "string" ? content : content && content.text ? content.text : "";
      const bubble = document.createElement("div");
      bubble.className = "bubble bubble--" + (isOut ? "out" : "in") + (hasImage ? " bubble--media" : "");
      if (hasImage) {
        const img = document.createElement("img");
        img.className = "bubble__img";
        img.src = content.image.src;
        img.alt = content.image.alt || "";
        img.loading = "eager";
        img.decoding = "async";
        bubble.appendChild(img);
      }
      if (text) {
        const textEl = document.createElement("div");
        textEl.className = "bubble__text";
        textEl.textContent = text;
        bubble.appendChild(textEl);
      }
      const meta = document.createElement("span");
      meta.className = "bubble__meta";
      const time = document.createElement("span");
      time.className = "bubble__time";
      time.textContent = chatTime();
      meta.appendChild(time);
      if (isOut) {
        const ticks = document.createElement("span");
        ticks.className = "bubble__ticks";
        ticks.setAttribute("aria-label", "entregado");
        ticks.textContent = "✓✓";
        meta.appendChild(ticks);
      }
      bubble.appendChild(meta);
      chat.appendChild(bubble);
      chat.scrollTop = chat.scrollHeight;
    };
    const typing = async (token) => {
      if (!chat) return;
      const bubble = document.createElement("div");
      bubble.className = "bubble bubble--in bubble--typing";
      for (let i = 0; i < 3; i++) bubble.appendChild(document.createElement("span"));
      chat.appendChild(bubble);
      chat.scrollTop = chat.scrollHeight;
      setChatStatus("escribiendo…");
      await wait(620);
      bubble.remove();
      if (token === runToken) setChatStatus("en línea");
    };
    const notifyReady = async (readyOrder) => {
      if (!chat) return;
      const token = runToken;
      const bubble = document.createElement("div");
      bubble.className = "bubble bubble--in bubble--typing";
      for (let i = 0; i < 3; i++) bubble.appendChild(document.createElement("span"));
      chat.appendChild(bubble);
      chat.scrollTop = chat.scrollHeight;
      setChatStatus("escribiendo…");
      await wait(620);
      bubble.remove();
      if (token !== runToken) return;
      setChatStatus("en línea");
      addBubble("in", "¡Listo! Tu pedido #" + (readyOrder.id || "1043") + " ya está listo 🍣");
    };

    const script = [
      { from: "out", text: "Hola, ¿tienen combos para 2?" },
      { from: "in", text: "¡Claro! Combo Roll Variado a 850 CUP. ¿Te preparo 2 y un refresco?" },
      { from: "out", text: "Sí, 2 combos y 1 refresco de cola." },
      { from: "in", text: "Perfecto. ¿Me confirmas nombre, teléfono, dirección y hora de entrega?" },
      { from: "out", text: "Jenn, +53 5 550 0100, Calle 23 #123, Vedado, para las 10:59 p.m." },
      { from: "in", text: "Listo, Jenn: 2 Combos Roll Variado + 1 Refresco de Cola. Total 1,800 CUP. ¿Confirmo?" },
      { from: "out", text: "Sí, dale." },
      { from: "in", text: "¡Perfecto! Este es tu pedido:" },
      {
        from: "in",
        image: {
          src: "demo/img/products/combo-roll.png?v=2",
          alt: "Combo Roll Variado",
          caption: "2× Combo Roll Variado · 850 CUP c/u",
        },
      },
      {
        from: "in",
        image: {
          src: "demo/img/products/refresco-cola.png?v=1",
          alt: "Refresco de Cola",
          caption: "1× Refresco de Cola · 100 CUP",
        },
      },
      { from: "in", text: "Pedido #1043 confirmado 🍣 Recibido 10:30 p.m. Te aviso cuando esté listo." },
    ];

    const runChat = async () => {
      const token = ++runToken;
      if (!chat) return;
      chat.innerHTML = "";
      chatMinutes = 22 * 60 + 28;
      setChatStatus("en línea");
      addSystemNotice("wa-day", "HOY");
      addSystemNotice("wa-e2e", "🔒 Los mensajes están cifrados de extremo a extremo.");
      await wait(450);
      for (const message of script) {
        if (token !== runToken || !autoFlow) return;
        if (message.from === "in") {
          if (message.image) {
            await wait(320);
          } else {
            await typing(token);
          }
          if (token !== runToken || !autoFlow) return;
        }
        if (message.image) {
          addBubble("in", { text: message.image.caption, image: message.image });
        } else {
          addBubble(message.from, message.text);
        }
        await wait(message.image ? 360 : 700);
      }
      if (token !== runToken || !autoFlow) return;
      onCreated();
    };

    const onCreated = () => {
      if (state.created) return;
      state.created = true;
      ensure("pedidos");
      post("pedidos", { type: "new-order", order });
      select("pedidos");
      if (badge) badge.hidden = false;
      if (caption) caption.textContent = "El pedido de Jenn ya está en el panel. Toca la tarjeta para ver sus detalles.";
      spotlight("pedidos", "new-order");
      later(() => {
        if (!autoFlow || !session) return;
        spotlight("pedidos", "order-details");
      }, 3000);
      later(() => {
        if (!autoFlow || !session) return;
        post("pedidos", { type: "spotlight", target: "close-details" });
      }, 6600);
      later(() => {
        if (!autoFlow || !session) return;
        post("pedidos", { type: "spotlight", target: "mark-ready" });
      }, 7800);
    };

    // Deja la demo como al principio y en pausa, sin tocar el scroll de la página.
    const resetDemo = () => {
      session = false;
      runToken++;
      clearTimers();
      pendingSpotlights = {};
      autoFlow = true;
      state.created = false;
      state.ready = false;
      state.dark = false;
      broadcast({ type: "theme", dark: false });
      cancelFramesAuto();
      Object.keys(frames).forEach((view) => {
        if (frames[view] && frames[view].dataset.loaded === "true") {
          post(view, { type: "reset" });
        }
      });
      if (badge) badge.hidden = true;
      if (chat) chat.innerHTML = "";
      if (chatStatus) chatStatus.textContent = "en línea";
      setMode("● Automático", false);
      select("pedidos");
      if (caption) caption.textContent = "El panel arranca en modo claro. Toca el icono de tema para pasarlo a oscuro.";
    };

    const startDemo = () => {
      resetDemo();
      session = true;
      later(() => {
        if (!autoFlow || !session) return;
        spotlight("pedidos", "theme");
      }, 1100);
    };

    if (resetBtn) resetBtn.addEventListener("click", startDemo);

    // Solo se reproduce mientras la demo está a la vista y la pestaña activa.
    // Al salir de la vista se reinicia y se pausa; al volver empieza de nuevo.
    const demoObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        if (!entry.isIntersecting) {
          inView = false;
          if (session) resetDemo();
        } else if (entry.intersectionRatio >= 0.3) {
          if (!inView) inView = true;
          if (!session && !document.hidden) startDemo();
        }
      },
      { threshold: [0, 0.3] },
    );
    demoObserver.observe(demo);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (session) resetDemo();
      } else if (inView && !session) {
        startDemo();
      }
    });

    resetDemo();
  }
})();
