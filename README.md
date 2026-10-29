# RAE Marketing Services

React/Vite en Cloudflare Pages. D1 guarda solicitudes, permisos y operaciones; R2 guarda banners y archivos privados. Clerk gestiona las contraseñas de clientes y Resend envía invitaciones y accesos temporales.

## Desarrollo

```powershell
npm ci
npm run build
npx wrangler d1 migrations apply DB --local
npm run dev:api
# En otra terminal:
npm run dev
```

Web: http://127.0.0.1:5174. API local: http://127.0.0.1:8788. La base y los archivos locales están separados de producción.

## Acceso

- `/apps`: landing, registro e inicio de sesión de Clerk.
- `/portal`: aplicaciones autorizadas para el negocio autenticado.
- `/admin`: contraseña ADMIN_PASSWORD, comprobada en el servidor, con sesión HttpOnly de una hora.
- El administrador aprueba solicitudes, elige de 1 a 365 días de prueba y asigna módulos. Cada petición privada comprueba el usuario, negocio, permisos y vencimiento.
- Las invitaciones permiten elegir la contraseña en Clerk. Los correos de aprobación incluyen un enlace temporal de un solo uso; las contraseñas no se guardan en D1 ni se muestran al admin.
- El banner inicial se conserva en R2. El editor permite subir una imagen de hasta 10 MB o indicar una URL HTTPS.

## Configuración y publicación

Los secretos locales están en `.dev.vars`, la clave pública en `.env.local` y las credenciales de despliegue en `.env.cloudflare`. Todos están excluidos de Git. Solo la clave pública de Clerk llega al navegador.

`wrangler.jsonc` contiene los enlaces a D1/R2 y las variables públicas. Los secretos de producción se configuran en Pages mediante `scripts/deploy.py`. El remitente de Resend debe pertenecer a un dominio verificado.

```powershell
npm run check
npm test
python scripts/check-local.py
npm run build
npm run deploy
```

Producción: https://raemarketingservices.com. `www` y el dominio de Pages redirigen al dominio principal conservando la ruta y la consulta. Los registros de correo no se modifican al publicar. `dns-web-backup.json` conserva el CNAME web anterior.

Las claves de Clerk suministradas corresponden a una instancia de prueba. Para quitar el modo de desarrollo, sustituye la clave pública y el secreto por los de una instancia de producción, y vuelve a publicar.


## Google Analytics

El tag GA4 `G-KVSCGGE2JC` está en `index.html` y solo registra el dominio de producción. Usa medición mejorada de cambios del historial para las rutas SPA; no añadir otro evento manual de página vista. Las URL iniciales se envían sin parámetros ni fragmentos.

Admin → Visitas consulta Google Analytics Data API desde el servidor, con períodos de hoy y últimos 7, 30 o 365 días. Sin credenciales muestra pendiente de conexión.

Para conectar: obtener el ID numérico en GA4 → Administrar → Configuración de la propiedad → Detalles de la propiedad. En Google Cloud, habilitar Google Analytics Data API, crear una cuenta de servicio y su clave JSON. Añadir su `client_email` como Lector en GA4 → Administrar → Gestión de accesos a la propiedad. Guardar el JSON completo como secreto `GA_SERVICE_ACCOUNT_JSON` en Cloudflare Pages y el ID como variable `GA_PROPERTY_ID`. Añadir GA_PROPERTY_ID también a `wrangler.jsonc` → vars para conservarlo al publicar. Nunca incluir la clave JSON en código o variables VITE_. Para despliegues con scripts/deploy.py mantener el secreto también en .dev.vars (JSON en una sola línea, archivo ignorado).

Edad/género requieren datos demográficos disponibles, Google Signals y suficiente tráfico para superar los umbrales de privacidad. No se infieren atributos de visitantes. Verificación: `node scripts/check-analytics.mjs`.


## Inicio de sesión y perfil

Google está habilitado en la instancia actual de Clerk (oauth_google). SignIn/SignUp nativos gestionan OAuth y la vinculación de cuentas. Todos los inicios de sesión y registros redirigen a /perfil. Esta ruta muestra UserProfile de Clerk y el estado de acceso al negocio; la aprobación de aplicaciones sigue comprobándose en el servidor. La instancia sigue usando claves de desarrollo: al migrar a producción configurar el cliente OAuth de Google en Clerk siguiendo https://clerk.com/docs/guides/configure/auth-strategies/social-connections/google. Google requiere un navegador externo compatible para autenticarse.
