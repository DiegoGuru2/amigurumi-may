# Amigurumi May — Tejidos con amor

Sitio web comercial y catálogo artesanal de **Amigurumi May**, construido con **Astro**, **TypeScript** y **Tailwind CSS v4**, con paleta y detalles botánicos inspirados directamente en el logotipo oficial de la marca.

## Comandos principales

```powershell
cd amigurumi-may
npm run dev      # Servidor de desarrollo en http://localhost:4321
npm run check    # Verificación de tipos TypeScript y plantillas Astro
npm run build    # Compilación de producción en ./dist
npm run preview  # Vista previa local del build de producción
```

## Personalización rápida

- **Número de WhatsApp, redes y horarios:** edita `src/lib/site.ts`.
- **Productos, precios, categorías y galería:** edita `src/lib/products.ts`.
  - Si un producto tiene `price: null`, mostrará automáticamente **"Consultar precio"**.
- **Colores y tipografías:** definidos en `src/styles/global.css`.
- **Imágenes:** ubicadas en `public/logo/`, `public/images/products/` y `public/images/editorial/`.

## Próximas fases preparadas

- **Fase 3 (Base de datos e imágenes):** los tipos y contratos de `src/lib/database.ts` ya están listos para conectar **Cloudflare D1** y **Cloudinary** (`npx astro add cloudflare`).
- **Fase 4 (Panel administrativo):** rutas privadas `/admin`, `/admin/productos`, `/admin/categorias` y `/admin/pedidos`.
