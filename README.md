# RestoAdmin — Web de marketing

Landing pública del negocio. **No** es la aplicación: es la página que explica el
producto y capta solicitudes de demo.

## Estructura

```
index.html          Página completa (secciones ancladas)
css/styles.css      Estilos (paleta, tipografía, responsive)
js/main.js          Nav, animaciones y formulario
assets/logo.png     Logo
```

## Verla en local

Con cualquier servidor estático. Por ejemplo:

```bash
python -m http.server 8080
# o
npx serve .
```

Luego abrir `http://localhost:8080`.

## Qué cambiar antes de publicar

1. **Correo de contacto**: en `js/main.js`, constante `CONTACT_EMAIL`
   (ahora es un Gmail temporal). Cámbialo por el correo del negocio.
2. **Dominio**: cuando exista, actualizar los enlaces si se mueve de host.
3. **Precios**: están como referencia ($19 / $39 / $79). Ajustar a la propuesta real.
4. **Testimonios**: no se incluyeron para no inventar clientes. Añadir cuando existan.

## Publicación (cuando toque)

Es estática: sirve para Netlify, Vercel, Cloudflare Pages o GitHub Pages.
Sin build, sin dependencias.

## Notas de diseño

- Paleta noche + dorado, tipografía Fraunces (títulos) e Inter (texto).
- Todo el mockup (móvil y panel) es HTML/CSS: no hay imágenes externas que se rompan.
- Respeta `prefers-reduced-motion`.
