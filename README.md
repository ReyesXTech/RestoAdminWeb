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
demo/tailwind.css          Tailwind compilado localmente para las 5 vistas y modales (sin CDN)
demo/fonts.css             @font-face de las fuentes e iconos locales
demo/fonts/                Fuentes woff2 (Fraunces, Inter, Poppins, Playfair, Source Code Pro, Material Symbols)
demo/pedidos.html          Pedidos: modal real de detalle y "marcar listo" (arranca en claro)
demo/resumen.html          Resumen; se actualiza con postMessage
demo/historial.html        Historial de pedidos; recibe el pedido listo por postMessage
demo/productos.html        Productos: fotos reales, buscador, filtros y modal "Editar Platillo"
demo/clientes.html         Clientes
demo/img/                  Isotipo oficial de RestoAdmin, Billy y fotos reales de producto
assets/restoadmin-icon-*   Favicon e iconos dorados del dashboard
assets/logo.png            Logo
```

## Demo interactiva

La sección `#demo` replica la técnica de base360: un marco de navegador con
**iframes de 1280×750 escalados** (`transform: scale`), pestañas y carga diferida
(`data-src`). No hay video ni backend.

Las vistas son páginas HTML del panel con clases de **Tailwind** y fuentes
locales (`demo/tailwind.css` se compila estáticamente en el repo y `demo/fonts/`
guarda las fuentes e iconos; no se carga nada de CDNs externos). `bridge.css` las
encaja al iframe de 750 px de alto (solo scrollea el `<main>` interno) y
`bridge.js` añade el tema claro/oscuro, el protocolo con la web y las
interacciones de la demo.

El recorrido automático muestra lo que se puede hacer con el panel:

1. La demo arranca en **Pedidos en modo claro** y toca el icono de tema (arriba a
   la derecha) para pasar todo el panel a **modo oscuro**.
2. El teléfono de la derecha reproduce un chat de WhatsApp oscuro realista (con
   estado, horas, ticks, aviso de cifrado y compositor). Jenn pide 2 combos y un
   refresco, confirma nombre, teléfono, dirección, hora y total; el bot le envía
   las **fotos reales** de los productos del pedido (tomadas del dashboard).
3. El pedido `#1043` entra en Pedidos y se abre su detalle real del dashboard
   (entrega, teléfono, resumen, envío, nota e historial), que coincide con lo
   dicho en el chat; después se cierra.
4. Se marca como listo: pasa a la columna Listos y la IA avisa a Jenn en el chat.
5. El pedido listo aparece en **Historial**, luego Jenn queda registrada en
   **Clientes** y por último se abre el modal **Editar Platillo** de un producto
   en **Productos**, con los datos reales del dashboard.
6. Las vistas entran con crossfade y cada clic se señala con un contorno amarillo
   discreto sobre el elemento tocado (sin cursor animado, ondas, etiquetas ni
   carteles flotantes). Los avisos de acción se muestran como toast inferior y los
   scrolls internos de vistas y modales llevan barra fina personalizada.
7. El padre y los iframes se comunican con `postMessage`: `frame-ready`, `theme`,
   `new-order`, `auto-ready`, `state`, `order-ready`, `spotlight`, `interaction`,
   `cancel-auto` y `reset`. El tema también viaja en la URL (`?theme=dark/light`)
   de los iframes que se cargan por primera vez después del cambio.

También se puede usar el botón de tema de cualquier vista (cambia y sincroniza
las demás) y la pestaña Resumen sigue disponible en modo manual con la venta
actualizada.

El restaurante de ejemplo es **Almendro Restaurante**. Los datos de la demo
(`#1043 · Jenn`, productos y clientes) salen del dashboard real, incluidas las
fotos de los productos y las descripciones del modal **Editar Platillo**. Están
en el HTML de cada vista y en las constantes de `demo/bridge.js`.

La demo se reproduce solo cuando `#demo-app` está al menos un 30 % a la vista y
la pestaña del navegador está activa. Al salir de la vista o cambiar de pestaña
se reinicia al principio y queda en pausa; al volver arranca de nuevo. Tocar una
pestaña o un pedido pasa a **modo manual** y cancela también el chat y las
animaciones automáticas en curso. Los resaltados desplazan únicamente el
`<main>` interno de su iframe (nunca la ventana ni el scroll de la página), los
scrolls internos (main, tablas y modales) usan una barra fina adaptada al tema
claro u oscuro, y la leyenda/pestañas reservan su altura para que la sección no
cambie de tamaño durante la animación.

En anchos de hasta 900 px el mockup del teléfono del hero (con sus tarjetas
flotantes) se oculta: al pasar a una columna el hero muestra solo el texto y las
acciones, y el contenido continúa directo con la sección siguiente.

## Idioma del sitio (ES / EN)

El sitio es bilingüe español/inglés. El idioma se decide en este orden:

1. **URL:** `?lang=es` o `?lang=en` (tiene prioridad y se guarda).
2. **Preferencia guardada** en `localStorage` (`restoadmin-language`).
3. **Iframe de la demo:** si está dentro de un iframe, toma el idioma del padre.
4. **Navegador:** `navigator.languages`; si empieza por `es` → español, si empieza
   por `en` → inglés.
5. **Por defecto:** español.

El selector **ES / EN** está en la navegación (y en el menú móvil). Al cambiarlo se
traducen textos, `placeholder`, `title`, `aria-label`, `alt`, título y meta
description, y se actualiza la URL con `?lang=`. La preferencia queda guardada y la
demo (iframes, chat, avisos y modales) recibe el idioma por `postMessage`.

La traducción usa `js/i18n.js` (motor) y `js/i18n-data.js` (diccionario generado).
No se traducen datos del restaurante/menú ni nombres propios (productos, clientes,
direcciones, precios): solo la interfaz y los textos de la demo.

## Escala en computadora

En pantallas mayores de 1440 px el sitio aplica una escala uniforme (`zoom`)
calculada en el `<head>` como `ancho / 1440` (≈1.33× en una pantalla de 1920 px),
antes de pintar, para que no se vea pequeño y centrado. Como escala todo el
conjunto a la vez, conserva las proporciones de tarjetas, teléfono, demo, botones
y formulario. En tablet y móvil `zoom` queda en 1. La página reajusta la escala al
redimensionar la ventana.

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
