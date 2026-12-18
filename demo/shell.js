(function () {
  "use strict";

  const view = document.body.dataset.view || "pedidos";
  const activeId = view === "menu" ? "productos" : view;

  const icons = {
    pedidos:
      "M9 2h6a2 2 0 0 1 2 2v1h2a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2V4a2 2 0 0 1 2-2zm0 2v1h6V4H9zM5 7v13h14V7H5z",
    resumen: "M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z",
    cancelados:
      "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3.5 12.1-1.4 1.4L12 13.4l-2.1 2.1-1.4-1.4 2.1-2.1-2.1-2.1 1.4-1.4 2.1 2.1 2.1-2.1 1.4 1.4-2.1 2.1 2.1 2.1z",
    historial:
      "M12 2a10 10 0 1 0 10 10h-2a8 8 0 1 1-8-8v3l4-4-4-4v3zm-1 5v6l5 3 1-1.7-4-2.3V7h-2z",
    clientes:
      "M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13zm8 0c-.3 0-.6 0-1 .1 1.2.8 2 1.9 2 3.4V19h6v-2.5c0-2.3-4.7-3.5-7-3.5z",
    productos:
      "M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z",
    usuarios:
      "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-3.3 0-8 1.7-8 5v1h16v-1c0-3.3-4.7-5-8-5z",
    auditoria:
      "M12 1 3 5v6c0 5.5 3.8 10.7 9 12 5.2-1.3 9-6.5 9-12V5l-9-4zm-1 15-4-4 1.4-1.4L11 13.2l4.6-4.6L17 10l-6 6z",
    ayuda:
      "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 17h-2v-2h2v2zm2.1-7.7-.9.9c-.7.7-1.2 1.3-1.2 2.8h-2v-.5c0-1.1.5-2.1 1.2-2.8l1.2-1.3c.4-.4.6-.9.6-1.4a2 2 0 1 0-4 0H8a4 4 0 1 1 8 0c0 .9-.4 1.7-1 2.3z",
  };

  const items = [
    ["pedidos", "Pedidos"],
    ["resumen", "Resumen"],
    ["cancelados", "Pedidos Cancelados"],
    ["historial", "Historial"],
    ["clientes", "Clientes"],
    ["productos", "Productos"],
    ["usuarios", "Usuarios"],
    ["auditoria", "Auditoría"],
    ["ayuda", "Ayuda"],
  ];

  const nav = items
    .map(([id, label]) => {
      const active = id === activeId ? " active" : "";
      return `<div class="side-item${active}">
        <svg class="side-ico" viewBox="0 0 24 24" fill="currentColor"><path d="${icons[id]}"/></svg>
        <span>${label}</span>
      </div>`;
    })
    .join("");

  const sidebar = document.getElementById("app-sidebar");
  if (sidebar) {
    sidebar.innerHTML = `
      <div class="brand">
        <img src="../assets/logo.png" alt="" />
        <strong>RestoAdmin</strong>
        <span class="brand-by">by Billy</span>
      </div>
      <div class="side-nav">${nav}</div>
      <div class="side-foot">
        <div>⚙ Ajustes</div>
        <div class="muted side-brand">
          <img src="../assets/billy-light.png" alt="" />
          <span>Billy · +53 5949 7049</span>
        </div>
      </div>`;
  }

  const topbar = document.getElementById("app-topbar");
  if (topbar) {
    topbar.innerHTML = `
      <span class="tenant">🍣 Rey Sushi</span>
      <div class="user"><strong>admin</strong>Administrador</div>`;
  }

  // Desplaza solo el panel interno (.content) del iframe; nunca la ventana
  // ni la página que contiene la demo, para no alterar el scroll del visitante.
  window.scrollInsideFrame = (el) => {
    if (!el) return;
    const scroller = el.closest(".content");
    if (!scroller) return;
    const rect = el.getBoundingClientRect();
    const box = scroller.getBoundingClientRect();
    const top = scroller.scrollTop + rect.top - box.top - (box.height - rect.height) / 2;
    scroller.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  };
})();
