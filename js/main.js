/* RestoAdmin — landing
   Interacciones mínimas: nav, menú móvil, animación de aparición y formulario. */

(function () {
  "use strict";

  // ── Nav: fondo al hacer scroll ──
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 24);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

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
  // Cambia API_URL y CONTACT_EMAIL cuando la web tenga su dominio definitivo.
  const API_URL = "http://localhost:5000/api/tenant-requests";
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

    // ── Demo real: video del panel con capítulos ──
  const demoVideo = document.getElementById("demoVideo");
  if (demoVideo) {
    const tabs = Array.from(document.querySelectorAll(".demo__tab"));
    const caption = document.getElementById("demoCaption");
    const progress = document.getElementById("demoProgress");
    const playBtn = document.getElementById("demoPlay");
    const captions = [
      "Un pedido real: llega por WhatsApp y entra al panel con nombre, dirección y detalle.",
      "El detalle completo: productos, total, dirección y nota interna del equipo.",
      "Cocina lo marca listo. El pedido sale de pendientes y queda en el historial.",
      "El resumen real: ventas, ticket promedio y los platos más vendidos del día.",
    ];
    let active = 0;

    const setActive = (index) => {
      active = index;
      tabs.forEach((tab, i) => {
        const on = i === index;
        tab.classList.toggle("is-active", on);
        tab.setAttribute("aria-selected", String(on));
      });
      if (caption) caption.textContent = captions[index];
    };

    const seek = (tab, index) => {
      const time = Number(tab.dataset.time) || 0;
      demoVideo.currentTime = time;
      demoVideo.play().catch(() => {});
      setActive(index);
    };

    tabs.forEach((tab, index) => tab.addEventListener("click", () => seek(tab, index)));

    const update = () => {
      const duration = demoVideo.duration;
      if (progress) progress.style.width = duration ? (demoVideo.currentTime / duration) * 100 + "%" : "0%";
    };

    demoVideo.addEventListener("timeupdate", () => {
      update();
      let next = 0;
      tabs.forEach((tab, i) => {
        if (demoVideo.currentTime >= Number(tab.dataset.time)) next = i;
      });
      if (next !== active) setActive(next);
    });

    demoVideo.addEventListener("loadedmetadata", update);
    demoVideo.addEventListener("play", () => {
      if (playBtn) playBtn.textContent = "Pausar";
    });
    demoVideo.addEventListener("pause", () => {
      if (playBtn) playBtn.textContent = "Reproducir";
    });

    if (playBtn) {
      playBtn.addEventListener("click", () => {
        if (demoVideo.paused) demoVideo.play().catch(() => {});
        else demoVideo.pause();
      });
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      demoVideo.autoplay = false;
      demoVideo.pause();
      if (playBtn) playBtn.textContent = "Reproducir";
    }

    update();
  }
})();
