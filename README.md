# RestoAdmin by Billy — Web de marketing

Landing pública de RestoAdmin, un producto de la marca **Billy** (icono y firma de Billy en la cabecera, el pie y la demo). **No** es la aplicación: explica el producto y capta
solicitudes de demo.

## Estructura

```
index.html                 Página completa (secciones ancladas)
css/styles.css             Estilos del sitio
js/main.js                 Nav, demo, animaciones y formulario
demo/demo.css              Estilos de las vistas mock del panel
demo/shell.js              Sidebar y topbar compartidos por las vistas
demo/pedidos.html          Pedidos + alta de pedido, modal y "marcar listo"
demo/resumen.html          Resumen; se actualiza con postMessage
demo/menu.html             Menú real (mock)
demo/clientes.html         Clientes (mock)
assets/logo.png            Logo
```

## Demo interactiva

La sección `#demo` replica la técnica de base360: un marco de navegador con
**iframes de 1280×750 escalados** (`transform: scale`), pestañas y carga diferida
(`data-src`). No hay video ni backend.

1. El teléfono del padre simula la conversación de WhatsApp.
2. Al confirmar, el padre manda `postMessage` al iframe de Pedidos y el pedido
   aparece en la columna de pendientes.
3. En Pedidos se abre el detalle y se marca listo; el iframe avisa al padre y el
   iframe de Resumen actualiza la venta.
4. El recorrido es automático: chat → Pedidos (pedido nuevo destacado) → cocina
   lo marca listo → Resumen (venta actualizada) → Menú → Clientes. Al tocar una
   pestaña o un pedido pasa a **modo manual**; "Reiniciar" arranca de nuevo.
5. Las vistas entran con crossfade y se resalta lo que cambió: el pedido nuevo,
   la tarjeta de ventas, el combo vendido y el cliente recién registrado.
6. El padre y los iframes se comunican con `postMessage`: `new-order`,
   `auto-ready`, `order-ready`, `spotlight`, `interaction` y `reset`.

Los datos son de ejemplo (`#1043 · Jenn`, menú y clientes). Para cambiarlos,
editar los arrays/HTML de `demo/*.html`.

## Verla en local

Con cualquier servidor estático (los iframes necesitan un origen HTTP, no
`file://`):

```bash
python -m http.server 8080
# o
npx serve .
```

Abrir `http://localhost:8080`.

## Qué cambiar antes de publicar

1. **API del formulario**: en `index.html`, `<meta name="restoadmin-api">` (hoy
   `http://localhost:5000/api/tenant-requests`). Cambiarla por la URL pública HTTPS
   del backend cuando exista; mientras sea localhost el formulario cae a `mailto`.
   El CORS del backend ya permite `https://reyesxtech.github.io`.
2. **Correo de contacto**: `CONTACT_EMAIL` en `js/main.js` (hoy un Gmail temporal).
3. **Promoción vigente**: prueba gratis de 15 días para los primeros 3 restaurantes
   (barra superior, hero, tarjeta de planes, FAQ y contacto). Quitarla o cambiarla
   cuando se llenen las plazas.
4. **Precios**: plan único RestoAdmin $40/mes (todo incluido) y Multi $70/mes
   marcado como “Próximamente” (el panel unificado multi-local aún no existe).
5. **Datos de la demo**: reemplazar los pedidos/menú/clientes de ejemplo si se
   quiere mostrar otro restaurante.

No se incluyeron testimonios para no inventar clientes.

## Publicación

Es estática: Netlify, Vercel, Cloudflare Pages o GitHub Pages. Sin build ni
dependencias.

**Publicada con GitHub Pages**: https://reyesxtech.github.io/RestoAdminWeb/
(Pages configurado en Settings → Pages: rama `main`, carpeta raíz. Cada push a
`main` reconstruye la web automáticamente en ~40 s.)

## Notas

- Paleta noche + dorado; Fraunces (títulos) e Inter (texto).
- El teléfono del hero es HTML/CSS; la demo son iframes con vistas mock.
- Respeta `prefers-reduced-motion`.
