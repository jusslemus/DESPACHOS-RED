# Despachos RED

Aplicación web para consultar y autorizar solicitudes de traslado. El frontend usa Vite, JavaScript y Supabase.

## Inicio local

1. Instala Node.js y ejecuta `npm install`.
2. Copia `.env.example` como `.env` y completa la URL y la clave publishable o anon de Supabase. No uses claves secret ni service_role.
3. Ejecuta `npm run dev` y abre la dirección indicada por Vite.
4. Inicia sesión con un usuario activo que tenga perfil en Supabase.

Vite incluye la URL y clave publicable en los archivos que se envían al navegador. Las claves privadas y contraseñas nunca deben ponerse allí. `.env` se excluye de Git.

## Estado

La aplicación consulta Supabase y envía decisiones a la función `resolver_solicitud`; requiere las tablas, políticas y función configuradas en el proyecto. La base aún debe probarse con perfiles y datos de prueba. No existe integración con SAP ni SAN: no se despacha, bloquea ni cierra ningún documento en esos sistemas. La seguridad depende de la configuración y pruebas de permisos en Supabase.

`index.html`, `src/main.js` y `css/styles.css` forman la aplicación Vite. `despachos-red.html` y `js/app.js` conservan el prototipo original desconectado.
