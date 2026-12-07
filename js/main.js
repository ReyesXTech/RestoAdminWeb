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

  // ── Formulario: abre el correo con los datos listos ──
  // Cambia CONTACT_EMAIL por el correo real del negocio cuando lo tengas.
  const CONTACT_EMAIL = "rafa.ale.reyes.trabajo@gmail.com";
  const form = document.getElementById("demoForm");
  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const data = new FormData(form);
      const restaurante = String(data.get("restaurante") || "").trim();
      const subject = `Solicitud de demo — ${restaurante || "RestoAdmin"}`;
      const body = [
        `Nombre: ${data.get("nombre") || ""}`,
        `Restaurante: ${restaurante}`,
        `WhatsApp: ${data.get("telefono") || ""}`,
        "",
        `Mensaje: ${data.get("mensaje") || "(sin mensaje)"}`,
      ].join("\n");

      window.location.href =
        `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      const note = form.querySelector(".form__note");
      if (note) note.textContent = "Se abrió tu correo. Si no, escríbenos a " + CONTACT_EMAIL;
    });
  }
})();
