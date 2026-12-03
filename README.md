# Muro del campus (Supabase + Vite)

## 1. Base de datos
1. Crea un proyecto en https://supabase.com (plan gratuito).
2. SQL Editor > New query > pega `supabase/schema.sql` > Run.
3. (Opcional) pega y ejecuta `supabase/seed.sql` para tener post-its de ejemplo.

## 2. Llave
1. Copia `.env.example` como `.env`.
2. En Supabase > Project Settings > API copia **Project URL** y la llave **anon / publishable**.
3. Pégalas en `.env`. Nunca uses la llave `service_role`.

## 3. Probar en tu computador
    npm install
    npm run dev

## 4. Publicar en Vercel
1. Sube esta carpeta a un repositorio de GitHub (el `.env` NO se sube: ya está en `.gitignore`).
2. En vercel.com > Add New > Project, importa el repositorio. Vercel detecta Vite solo
   (Build: `npm run build`, Output: `dist`).
3. Antes de pulsar Deploy, abre "Environment Variables" y agrega:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy. Si cambias las variables después, haz un Redeploy (se incorporan al compilar).

Sin GitHub: instala la CLI (`npm i -g vercel`), corre `vercel` en esta carpeta y agrega las variables con
`vercel env add VITE_SUPABASE_URL` y `vercel env add VITE_SUPABASE_ANON_KEY`, luego `vercel --prod`.

## Otras opciones de publicación
    npm run build
Sube la carpeta `dist` a Netlify Drop (app.netlify.com/drop), Cloudflare Pages o GitHub Pages.
Las variables del `.env` se incorporan al hacer `npm run build`, así que haz el build con tu `.env` ya lleno.
Si conectas un repositorio en Netlify/Cloudflare, agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en sus variables de entorno.
