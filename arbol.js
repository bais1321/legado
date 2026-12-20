// Árbol genealógico de 3 generaciones (conversos)
import { esc, waLink, hoy } from "./data.js";
import * as card from "./arbol-card.js";
import { circulos } from "./circulos.js";
export const MAX = [1, 2, 4];
const GEN = ["La persona", "Padres", "Abuelos"];
export const esArbol = (n) => /árbol/i.test(n || "");
const gensDe = (a) => a?.gens || [0, 0, 0];
export const completo = (a) => gensDe(a).every((n, i) => n >= MAX[i]);
export const estado = (p) => (completo(p) ? "cumplio" : p.gens.some(Boolean) ? "avanzando" : "sin");
export const nombreDe = (p) => p.nombre;
// Meta cuya fecha ya llegó y su generación sigue incompleta: toca revisar cómo le fue
export const porRevisar = (a) => !!a?.meta && gensDe(a)[a.meta.gen - 1] < MAX[a.meta.gen - 1] && a.meta.fecha <= hoy();
// Guarda una copia para poder deshacer, y cierra la meta anotándola en el historial de metas
export function respaldo(a) { a.metaAnt = a.meta ?? null; a.metasAnt = [...(a.metas || [])]; }
export function cerrarMeta(a, res) {
  const m = a.meta; if (!m) return;
  (a.metas ??= []).push({ gen: m.gen, fecha: m.fecha, ini: m.ini ?? null, fin: a.gens[m.gen - 1], res, cierre: hoy(), aTiempo: hoy() <= m.fecha, t: Date.now() });
  a.meta = null;
}
const RES = { cumplio: "✅ Cumplió", avanzo: "🟡 Avanzó", nada: "⚪ Sin avance", reemplazada: "↔ Cambiada", quitada: "✕ Quitada" };
const f = (s) => s.slice(0, 10).split("-").reverse().join("/");

export function arbolHtml(a, n, admin) {
  const g = gensDe(a), m = a?.meta, rev = porRevisar(a), pct = Math.round((g.reduce((s, x, i) => s + x / MAX[i], 0) / 3) * 100);
  const d = (act) => `data-a="${act}" data-n="${n}"`;
  let h = `<div class="card arbol"><b>🌳 Mi árbol · ${pct}%</b><div class="bar"><i style="width:${pct}%"></i></div>` +
    g.map((x, i) => `<div class="dato"><span>${i + 1}. ${GEN[i]}</span><b>${x} de ${MAX[i]}</b></div>${circulos(x, MAX[i], admin && ((k) => `${d("arbGen")} data-i="${i}" data-k="${k}"`))}`).join("");
  const sig = g.findIndex((x, i) => x < MAX[i]);
  h += m ? `<div class="aviso">✓ ${GEN[m.gen - 1]} antes del <b>${f(m.fecha)}</b>${g[m.gen - 1] >= MAX[m.gen - 1] ? " · ✅ Cumplida" : m.fecha < hoy() ? " · ⚠️ Vencida" : ""}</div>` : '<div class="hint">Sin meta activa.</div>';
  if (admin && m) h += `<button class="btn wa" ${d("arbWa")}>💬 Avisar por WhatsApp</button>`;
  if (admin && a?.metaAnt !== undefined) h += `<button class="btn ghost" ${d("arbDeshacer")}>↩ Deshacer</button>`;
  if (admin && rev) {
    const ini = m.ini, ahora = g[m.gen - 1], dif = ini == null ? 0 : ahora - ini, sug = ini == null ? "" : ahora > ini ? "avanzo" : "nada";
    const b = (r, cls, t) => `<button class="btn res ${cls}${sug === r ? " sug" : ""}" ${d("arbRes")} data-r="${r}">${t}${sug === r ? "<small>Sugerido</small>" : ""}</button>`;
    h += `<div class="revision"><b>🔎 ¿Cómo le fue con la meta?</b><div class="hint">${GEN[m.gen - 1]} · ${m.fecha === hoy() ? "vence hoy" : "venció el " + f(m.fecha)}. ${ini == null ? `Ahora tiene ${ahora} de ${MAX[m.gen - 1]}.` : `Empezó con ${ini} y ahora tiene ${ahora} de ${MAX[m.gen - 1]}.`} Si los círculos no están al día, márcalos primero.</div>
      ${b("cumplio", "ok", "✅ Cumplió")}${b("avanzo", "mid", `🟡 Avanzó${dif > 0 ? " +" + dif : ""}`)}${b("nada", "nada", "⚪ No hizo nada")}</div>`;
  }
  const ult = a?.metas?.length ? [...a.metas].sort((x, y) => y.t - x.t)[0].gen - 1 : -1;
  const pend = GEN.map((t, i) => [t, i]).filter(([, i]) => g[i] < MAX[i]).sort((x, y) => (y[1] === ult) - (x[1] === ult));
  if (admin && sig >= 0 && !rev) h += `${m ? "<details><summary>Cambiar meta</summary>" : ""}<div class="hint">Siguiente meta: toca en cuánto tiempo</div>
    <div class="plazos">${[1, 2, 3, 4].map((s) => `<button class="btn sec" ${d("arbMeta")} data-s="${s}">${s} sem</button>`).join("")}</div>
    <details><summary>Cambiar generación</summary><select id="arbG">${pend.map(([t, i]) => `<option value="${i + 1}">${i + 1}. ${t}</option>`).join("")}</select></details>
    ${m ? `<button class="btn ghost" ${d("arbSinMeta")}>Quitar meta</button></details>` : ""}`;
  if (admin && a?.metas?.length) h += `<details><summary>Historial de metas (${a.metas.length})</summary>${[...a.metas].sort((x, y) => y.t - x.t).map((x) => `<div class="hint">${RES[x.res] || "Cerrada"}${x.res === "avanzo" && x.ini != null && x.fin > x.ini ? " +" + (x.fin - x.ini) : ""}${x.res === "cumplio" && x.aTiempo === false ? " (tarde)" : ""} · ${GEN[x.gen - 1]} · ${x.ini == null ? "" : x.ini + " → "}${x.fin} de ${MAX[x.gen - 1]}<br>Meta del ${f(x.fecha)} · cerrada el ${f(x.cierre)}</div>`).join("")}</details>`;
  if (admin) h += `<label>Nota</label><input id="arbN" maxlength="300"><button class="btn sec" ${d("arbNota")}>Agregar nota</button>
    ${(a?.notas || []).slice().reverse().map((x) => `<div class="hint">${f(x.f)} · ${esc(x.a)}: ${esc(x.t)}</div>`).join("")}
    <button class="btn wa" ${d("arbWa")}>💬 Enviar mensaje del árbol</button>`;
  if (g.some(Boolean)) h += `<button class="btn gold" ${d("arbFelicita")}>🎉 Imagen de felicitación</button>`;
  return h + "</div>";
}

export function mensajeArbol(u, a) {
  const m = a?.meta, base = `Hola ${u.nombre.split(" ")[0]} 👋 `;
  if (completo(a)) return base + "¡Felicidades! Completaste tus 3 generaciones en FamilySearch 🎉";
  if (m && porRevisar(a)) return base + `La fecha de tu meta de completar la generación ${m.gen} ${m.fecha === hoy() ? "es hoy" : "era el " + f(m.fecha)}. ¿Cómo te fue? ¿Pudiste avanzar? Si quieres, ponemos una nueva meta.`;
  if (!m) return base + "¿Ponemos una meta para avanzar en tu árbol genealógico?";
  return base + `Tu meta es completar la generación ${m.gen} antes del ${f(m.fecha)}. ¿Necesitas ayuda?`;
}

export async function felicitar(nombre, a, trato) {
  const p = { nombre, gens: gensDe(a) }, c = document.createElement("canvas");
  card.dibujar(c, p, card.logros(p)[0][0], trato);
  const blob = await new Promise((ok) => c.toBlob(ok, "image/png"));
  const file = new File([blob], "felicitacion.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
  const l = document.createElement("a"); l.href = URL.createObjectURL(blob); l.download = file.name; l.click();
}
