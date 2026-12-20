import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig, ADMIN_EMAIL, APPCHECK_SITE_KEY } from "./firebase-config.js";

export { ADMIN_EMAIL };
export const app = initializeApp(firebaseConfig);
if (APPCHECK_SITE_KEY) {
  try { initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(APPCHECK_SITE_KEY), isTokenAutoRefreshEnabled: true }); }
  catch (e) { console.warn("App Check no se pudo iniciar", e); }
}
export const auth = getAuth(app);
// Guarda los datos en el teléfono: funciona sin internet y gasta menos lecturas del plan gratis
let _db;
try { _db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
catch (e) { _db = getFirestore(app); }
export const db = _db;
auth.languageCode = "es"; // correos de Firebase en español
