# RestoAdmin — Web de marketing

Landing pública del negocio. **No** es la aplicación: explica el producto y capta
solicitudes de demo.

## Estructura

```
index.html                     Página completa (secciones ancladas)
css/styles.css                 Estilos (paleta, tipografía, responsive)
js/main.js                     Nav, demo, animaciones y formulario
assets/logo.png                Logo
assets/demo-restoadmin.mp4     Demo real del panel (H.264, principal, ~150 KB)
assets/demo-restoadmin.webm    Respaldo del video (VP9, ~1.1 MB)
assets/demo-poster.png         Portada del video
```

## Demo real

La sección `#demo` no es un mockup: es una **grabación del panel real** (pedido de
WhatsApp → detalle → cocina lo marca listo → Resumen). Las pestañas hacen `seek` al
video en los momentos reales; el botón “Ver completo” abre el MP4.

Si se vuelve a grabar, reemplazar los tres assets manteniendo los nombres y los
tiempos de los capítulos en `data-time` (0.4, 3.2, 5.9, 7.6 s).

## Verla en local

Con cualquier servidor estático. Por ejemplo:

```bash
python -m http.server 8080
# o
npx serve .
```

Luego abrir `http://localhost:8080`.

## Qué cambiar antes de publicar

1. **API del formulario**: en `js/main.js`, `API_URL` (hoy apunta a
   `http://localhost:5000/api/tenant-requests`). Cambiarla por el dominio real y
   permitir CORS en el backend. Si falla, el formulario cae a `mailto`.
2. **Correo de contacto**: `CONTACT_EMAIL` (hoy un Gmail temporal).
3. **Precios**: son de referencia ($19 / $39 / $79); ajustar a la propuesta real.
4. **Dominio**: actualizar `og:url`/canonical cuando exista.

No se incluyeron testimonios para no inventar clientes.

## Publicación

Es estática: Netlify, Vercel, Cloudflare Pages o GitHub Pages. Sin build ni
dependencias. El video se sirve desde `assets/`.

## Notas

- Paleta noche + dorado; Fraunces (títulos) e Inter (texto).
- El teléfono del hero es HTML/CSS; la demo es video real.
- Respeta `prefers-reduced-motion` (la demo no se autoplaya).
