# Cancha Tolosa

## Supabase
1. Ejecutá `supabase/setup.sql` en SQL Editor. Asume ids `uuid`; si tus tablas ya tienen columnas obligatorias, políticas o tipos distintos, ajustalo antes.
2. Revisá que no queden políticas viejas más permisivas (se suman a las nuevas).
3. `avatars`: la política debe permitir subir y actualizar bajo la carpeta `<user_id>/` (las fotos del Vestuario van a `<user_id>/clasificados/`).
4. Authentication > URL Configuration: poné la URL de Vercel y `https://TU-APP.vercel.app/perfil` como redirect.
5. Primer admin: `update profiles set rol='admin' where id='TU-UUID';`
6. Canchas y turnos se cargan desde el Table Editor.

## Local
Copiá `.env.example` a `.env.local`, completalo y corré `npm install && npm run dev`.

## GitHub y Vercel
1. Creá un repo vacío y corré:
   `git init && git add . && git commit -m "v1" && git branch -M main && git remote add origin URL && git push -u origin main`
2. En Vercel: Add New > Project > importá el repo.
3. En Environment Variables cargá `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, y hacé Deploy.
