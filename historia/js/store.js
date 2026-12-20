// Guarda los datos en Firebase. Si config.js no está lleno, usa un modo demostración.
import { firebaseConfig, ADMIN_EMAIL, APPCHECK_SITE_KEY } from './config.js';
import { hoy, sumarDias } from './logic.js';

export const DEMO = firebaseConfig.apiKey === 'PEGA_AQUI';
const V = 'https://www.gstatic.com/firebasejs/10.12.2/';

export const nueva = d => ({
  nombre: d.nombre, apellido: d.apellido, telefono: d.telefono, consultor: d.consultor || '', activo: true,
  gens: [0, 0, 0, 0, 0], meta: null, historial: [], ultimo: null, creado: hoy(),
  metasCumplidas: 0, metasTarde: 0, metasVencidas: 0, metasAvanzo: 0, metasNada: 0, metasHist: [], mes: null, deshacer: null
});

export async function crearStore(alCambiar, alError) {
  return DEMO ? demo(alCambiar) : firebase(alCambiar, alError);
}

async function firebase(alCambiar, alError) {
  const [{ initializeApp }, A, F] = await Promise.all(
    ['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(f => import(V + f)));
  const app = initializeApp(firebaseConfig);
  if (APPCHECK_SITE_KEY) {
    try { const AC = await import(V + 'firebase-app-check.js'); AC.initializeAppCheck(app, { provider: new AC.ReCaptchaEnterpriseProvider(APPCHECK_SITE_KEY), isTokenAutoRefreshEnabled: true }); } catch (e) { console.warn('App Check', e); }
  }
  const auth = A.getAuth(app);
  let db;
  try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); } catch (e) { db = F.getFirestore(app); }
  const estado = { usuario: null, personas: [], consultores: [], listo: false, rechazo: '' };
  let bajas = [];

  A.onAuthStateChanged(auth, async u => {
    bajas.forEach(f => f()); bajas = [];
    Object.assign(estado, { usuario: null, personas: [], consultores: [], listo: !u });
    if (!u) return location.replace('../');
    estado.rechazo = '';
    const email = u.email.toLowerCase();
    let admin = email === ADMIN_EMAIL.toLowerCase() && u.emailVerified;
    if (!admin && u.emailVerified) { try { admin = (await F.getDoc(F.doc(db, 'generales', email))).exists(); } catch (e) { admin = false; } }
    const rechazar = () => { estado.rechazo = `El correo ${email} no está autorizado.`; location.replace('../'); };
    const fallo = e => { if (e.code === 'permission-denied') rechazar(); else alError(e); };
    const lista = s => s.docs.map(d => ({ id: d.id, ...d.data() }));
    let escuchando = false;
    const escucharPersonas = () => {
      if (escuchando) return;
      escuchando = true;
      const col = F.collection(db, 'personas');
      const q = admin ? col : F.query(col, F.where('consultor', '==', email), F.where('activo', '==', true));
      bajas.push(F.onSnapshot(q, s => { estado.personas = lista(s); estado.listo = true; alCambiar(); }, fallo));
    };
    if (admin) {
      estado.usuario = { email, nombre: u.displayName || 'Administrador', admin };
      bajas.push(F.onSnapshot(F.collection(db, 'usuarios'), s => {
        estado.consultores = lista(s).map(c => ({ ...c, email: c.id })); alCambiar();
      }, fallo));
      escucharPersonas();
    } else {
      bajas.push(F.onSnapshot(F.doc(db, 'usuarios', email), d => {
        if (!d.exists() || !d.data().activo) return rechazar();
        estado.usuario = { email, nombre: d.data().nombre, admin };
        estado.consultores = [{ email, ...d.data() }];
        escucharPersonas(); alCambiar();
      }, fallo));
    }
  });

  // En lotes, porque Firebase admite un máximo de 500 escrituras juntas
  const lotes = async (items, fn) => {
    for (let i = 0; i < items.length; i += 400) {
      const b = F.writeBatch(db);
      items.slice(i, i + 400).forEach(x => fn(b, x));
      await b.commit();
    }
  };
  const ref = id => F.doc(db, 'personas', id);
  const traducir = c => {
    const out = {};
    for (const [k, v] of Object.entries(c.set || {})) out[k] = v;
    for (const k of c.sumar || []) out[k] = F.increment(1);
    if (c.historial?.length) out.historial = F.arrayUnion(...c.historial);
    if (c.hist?.length) out.metasHist = F.arrayUnion(...c.hist);
    return out;
  };

  return {
    estado,
    entrar: () => A.signInWithPopup(auth, new A.GoogleAuthProvider()),
    salir: () => A.signOut(auth),
    agregar: filas => lotes(filas, (b, f) => b.set(F.doc(F.collection(db, 'personas')), nueva(f))),
    cambiar: (id, c) => F.updateDoc(ref(id), traducir(c)),
    cambiarVarias: cambios => lotes(cambios, (b, x) => b.update(ref(x.id), traducir(x))),
    guardarConsultor: (email, datos) => F.setDoc(F.doc(db, 'usuarios', email), datos, { merge: true }),
    borrarConsultor: email => F.deleteDoc(F.doc(db, 'usuarios', email))
  };
}

function demo(alCambiar) {
  const CLAVE = 'demo-historia';
  const consultores = [
    { email: 'ana@demo.com', nombre: 'Ana López', activo: true },
    { email: 'carlos@demo.com', nombre: 'Carlos Pérez', activo: true }];
  const crear = (i, nombre, apellido, c, gens, metaDias) => ({
    id: 'p' + i, ...nueva({ nombre, apellido, telefono: '5025555000' + i, consultor: c }), gens,
    creado: sumarDias(hoy(), -30), ultimo: sumarDias(hoy(), -i * 3),
    meta: metaDias === undefined ? null : { gen: gens.findIndex((n, k) => n < [1, 2, 4, 8, 16][k]) + 1, fecha: sumarDias(hoy(), metaDias) }
  });
  const a = 'ana@demo.com', c = 'carlos@demo.com';
  let datos = { consultores, personas: [
    crear(1, 'María', 'García', a, [1, 2, 3, 0, 0], -4), crear(2, 'José', 'Hernández', a, [1, 2, 4, 3, 0], 2),
    crear(3, 'Lucía', 'Morales', a, [1, 2, 4, 8, 16]), crear(4, 'Pedro', 'Ramírez', a, [0, 0, 0, 0, 0]),
    crear(5, 'Sofía', 'Castillo', c, [1, 1, 0, 0, 0], 20), crear(6, 'Diego', 'Méndez', c, [0, 0, 0, 0, 0], 12),
    crear(7, 'Elena', 'Juárez', '', [0, 0, 0, 0, 0])] };
  try { datos = JSON.parse(sessionStorage.getItem(CLAVE)) || datos; } catch {}
  const estado = { usuario: null, personas: [], consultores: [], listo: true, rechazo: '' };
  let quien = null;
  try { quien = sessionStorage.getItem(CLAVE + '-u'); } catch {}

  const publicar = () => {
    const admin = quien === 'admin';
    estado.usuario = quien ? { email: quien, admin, nombre: admin ? 'Byron' : datos.consultores.find(x => x.email === quien).nombre } : null;
    estado.personas = structuredClone(admin ? datos.personas : datos.personas.filter(p => p.consultor === quien && p.activo));
    estado.consultores = structuredClone(datos.consultores);
    try { sessionStorage.setItem(CLAVE, JSON.stringify(datos)); sessionStorage.setItem(CLAVE + '-u', quien || ''); } catch {}
    alCambiar();
  };
  const aplicar = (id, c) => {
    const p = datos.personas.find(x => x.id === id);
    Object.assign(p, c.set);
    for (const k of c.sumar || []) p[k] = (p[k] || 0) + 1;
    p.historial.push(...(c.historial || []));
    if (c.hist?.length) p.metasHist = [...(p.metasHist || []), ...c.hist];
  };
  setTimeout(publicar);
  return {
    estado,
    entrar: async q => { quien = q; publicar(); },
    salir: async () => { quien = null; publicar(); },
    agregar: async filas => { filas.forEach((f, i) => datos.personas.push({ id: 'n' + Date.now() + i, ...nueva(f) })); publicar(); },
    cambiar: async (id, c) => { aplicar(id, c); publicar(); },
    cambiarVarias: async cs => { cs.forEach(x => aplicar(x.id, x)); publicar(); },
    guardarConsultor: async (email, d) => {
      const x = datos.consultores.find(y => y.email === email);
      x ? Object.assign(x, d) : datos.consultores.push({ email, ...d });
      publicar();
    },
    borrarConsultor: async email => { datos.consultores = datos.consultores.filter(y => y.email !== email); publicar(); }
  };
}
