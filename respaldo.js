// Respaldo de datos (solo admin general): baja un JSON completo y un CSV para Excel. 100% gratis, desde el navegador.
import { db } from "./config.js";
import { collection, collectionGroup, getDocs } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const plano = (v) => v && typeof v.toDate === "function" ? v.toDate().toISOString()
  : Array.isArray(v) ? v.map(plano)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plano(x)])) : v;
const bajar = (nombre, texto, tipo) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
  a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
};
const celda = (v) => { const t = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v); return /[",\n;]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };

export async function descargarRespaldo() {
  const fecha = new Date().toISOString().slice(0, 10), datos = { generado: new Date().toISOString() }, fallos = [];
  for (const c of ["users", "cuentas", "admins", "generales", "usuarios", "personas", "historial"]) {
    try { datos[c] = (await getDocs(collection(db, c))).docs.map((d) => ({ id: d.id, ...plano(d.data()) })); }
    catch (e) { fallos.push(c); datos[c] = []; }
  }
  try { datos.pasos = (await getDocs(collectionGroup(db, "pasos"))).docs.map((d) => ({ ruta: d.ref.path, ...plano(d.data()) })); }
  catch (e) { fallos.push("pasos"); datos.pasos = []; }
  bajar("legado-respaldo-" + fecha + ".json", JSON.stringify(datos, null, 1), "application/json");
  // CSV de participantes (abre en Excel; el BOM mantiene las tildes)
  const verif = {};
  datos.pasos.forEach((p) => { const id = p.ruta.split("/")[1]; if (p.verificado) verif[id] = (verif[id] || 0) + 1; });
  const filas = datos.users.map((u) => ({ ...Object.fromEntries(Object.entries(u).filter(([, v]) => v == null || typeof v !== "object")), pasosVerificados: verif[u.id] || 0 }));
  const cols = [...new Set(filas.flatMap((f) => Object.keys(f)))];
  bajar("legado-participantes-" + fecha + ".csv", "\ufeff" + [cols.join(","), ...filas.map((f) => cols.map((c) => celda(f[c])).join(","))].join("\n"), "text/csv;charset=utf-8");
  return fallos.length ? "Respaldo listo, pero sin permiso para: " + fallos.join(", ") : "Respaldo descargado (JSON y CSV). Guárdalo en un lugar privado.";
}
