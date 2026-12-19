# RestoAdmin by Billy — Web de marketing

Landing pública de RestoAdmin, un producto de la marca **Billy** (icono y firma de Billy en la cabecera, el pie y la demo). **No** es la aplicación: explica el producto y capta
solicitudes de demo.

## Estructura

```
index.html                 Página completa (secciones ancladas)
css/styles.css             Estilos del sitio
js/main.js                 Nav, scrollspy de la URL, demo, animaciones y formulario
demo/bridge.css            Ajustes de encaje (1280×750) y efectos de clic de la demo
demo/bridge.js             Lógica de la demo: postMessage, pedido #1043 y clics guiados
demo/tailwind.css          Tailwind compilado localmente para las 4 vistas (sin CDN)
demo/fonts.css             @font-face de las fuentes e iconos locales
demo/fonts/                Fuentes woff2 (Fraunces, Inter, Poppins, Playfair, Source Code Pro, Material Symbols)
demo/pedidos.html          Pedidos en modo oscuro (Tailwind): modal y "marcar listo"
demo/resumen.html          Resumen en modo oscuro; se actualiza con postMessage
demo/productos.html        Productos / Menú en modo oscuro (Tailwind)
demo/clientes.html         Clientes en modo oscuro (Tailwind)
demo/img/                  Logos y fotos de producto usados por las vistas
assets/logo.png            Logo
```

## Demo interactiva

La sección `#demo` replica la técnica de base360: un marco de navegador con
**iframes de 1280×750 escalados** (`transform: scale`), pestañas y carga diferida
(`data-src`). No hay video ni backend.

Las cuatro vistas son páginas HTML oscuras del panel con clases de **Tailwind**
y fuentes locales (`demo/tailwind.css` se compila estáticamente en el repo y
`demo/fonts/` guarda las fuentes e iconos; no se carga nada de CDNs externos).
`bridge.css` las encaja al iframe de 750 px de alto (solo scrollea el `<main>`
interno) y `bridge.js` añade el modo oscuro forzado, el protocolo con la web y
las interacciones de la demo.

1. El teléfono del padre simula la conversación de WhatsApp.
2. Al confirmar, el padre manda `postMessage` al iframe de Pedidos y el pedido
   aparece en la columna de pendientes.
3. En Pedidos se abre el detalle y se marca listo; el iframe avisa al padre y el
   iframe de Resumen actualiza la venta.
4. El recorrido es automático: chat → Pedidos (pedido nuevo destacado) → cocina
   lo marca listo → Resumen (venta actualizada) → Menú → Clientes. Al tocar una
   pestaña o un pedido pasa a **modo manual**; "Reiniciar" arranca de nuevo.
5. Las vistas entran con crossfade y cada clic deja un efecto visible: cursor
   animado, ondas doradas, anillo de foco, etiqueta de acción y notas flotantes.
   También se resalta lo que cambió: el pedido nuevo, la tarjeta de ventas, el
   combo vendido y el cliente recién registrado. Los clics reales del visitante
   lanzan la misma onda en el punto exacto.
6. El padre y los iframes se comunican con `postMessage`: `frame-ready`,
   `new-order`, `auto-ready`, `state`, `order-ready`, `spotlight`, `interaction`,
   `cancel-auto` y `reset`.

Los datos son de ejemplo (`#1043 · Jenn`, productos y clientes). Están en el
HTML de cada vista y en las constantes de `demo/bridge.js`.

La demo se reproduce solo cuando `#demo-app` está al menos un 30 % a la vista y
la pestaña del navegador está activa. Al salir de la vista o cambiar de pestaña
se reinicia al principio y queda en pausa; al volver arranca de nuevo. Tocar una
pestaña o un pedido pasa a **modo manual** y cancela también el chat y las
animaciones automáticas en curso. Los resaltados desplazan únicamente el
`<main>` interno de su iframe (nunca la ventana ni el scroll de la página), y la
leyenda/pestañas reservan su altura para que la sección no cambie de tamaño
durante la animación.

## URL y scrollspy

La URL se mantiene sincronizada con la sección visible (`#ventajas`,
`#demo`, `#precios`, `#faq`, `#contacto`); en `#inicio` se
deja limpia, sin hash. Se actualiza con `history.replaceState`, así que hacer
scroll no crea entradas nuevas en el historial, no mueve el scroll y al
recargar o compartir el enlace se abre en la sección correspondiente. Los
enlaces del menú, la barra de promoción y los CTA siguen siendo anclas normales.

## Verla en local

Con cualquier servidor estático (los iframes necesitan un origen HTTP, no
`file://`):

```bash
python -m http.server 8080
# o
npx serve .
```

Abrir `http://localhost:8080`.

Las vistas de la demo y la landing usan CSS y fuentes locales (`demo/tailwind.css`,
`demo/fonts.css` y `demo/fonts/`), así que se ven igual sin conexión a CDNs
externos. Si se cambian clases en los HTML o en `bridge.js`, hay que regenerar
`demo/tailwind.css` con Tailwind.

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
5. **Datos de la demo**: reemplazar los pedidos/productos/clientes de ejemplo si se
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
- El teléfono del hero es HTML/CSS; la demo son iframes con vistas oscuras del
  panel (Tailwind) y efectos de clic.
- Respeta `prefers-reduced-motion`.
