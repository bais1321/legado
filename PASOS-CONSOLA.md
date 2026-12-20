# Pasos que tú haces en Firebase / Google Cloud / GitHub (orden recomendado)

## 1. Reglas (Firebase → Firestore → Reglas)
Pega el contenido de `firestore.rules` (ya incluye lo de tus campos nuevos y la colección `generales`) y Publica.

## 2. Subir el código a GitHub
Sube TODO el contenido de la carpeta (incluye `firebase-config.js`, `sw.js`, `editar-mensaje.js`, `tutorial.js`, `respaldo.js`).
No subas la carpeta `respaldo-privado` al repo público si ya vas a usarla en uno privado (puedes borrarla del público).

## 3. Restringir la llave (Google Cloud Console)
APIs y servicios → Credenciales → tu "Browser key" → Restricciones de aplicaciones: "Sitios web" →
agrega `https://bais1321.github.io/*` y `https://legado-e7a79.firebaseapp.com/*` → Guardar.
Prueba que la página siga entrando antes de seguir.

## 4. App Check (protege tu base de datos)
a) https://www.google.com/recaptcha/admin → crea clave reCAPTCHA **v3**, dominios: `bais1321.github.io`.
b) Firebase → App Check → tu app web → reCAPTCHA v3 → pega la clave SECRETA.
c) Pega la clave de SITIO en `firebase-config.js` (`APPCHECK_SITE_KEY`) y sube a GitHub.
d) Espera 1–2 días viendo en App Check → Firestore que casi todas las solicitudes salgan "verificadas".
e) Solo entonces pulsa "Aplicar" (enforce) en Firestore. Si lo aplicas antes, la app deja de funcionar.

## 5. Segundo admin general (opcional)
Firestore → crear colección `generales` → documento con ID = correo en minúsculas → campo `activo: true`.
Esa persona debe tener el correo verificado.

## 6. Uso del plan gratis
Firebase → Uso y facturación: el plan Spark no cobra ni tiene alertas de presupuesto; si se llega al tope diario,
Firestore deja de responder hasta el día siguiente. Revisa la pestaña "Uso" de Firestore de vez en cuando.
