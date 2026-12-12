// Árbol genealógico de 3 generaciones (conversos)
import { esc, waLink, hoy } from "./data.js";
import * as card from "./arbol-card.js";
export const MAX = [1, 2, 4];
const GEN = ["La persona", "Padres", "Abuelos"];
export const esArbol = (n) => /árbol/i.test(n || "");
const gensDe = (a) => a?.gens || [0, 0, 0];
export const completo = (a) => gensDe(a).every((n, i) => n >= MAX[i]);
export const estado = (p) => (completo(p) ? "cumplio" : p.gens.some(Boolean) ? "avanzando" : "sin");
export const nombreDe = (p) => p.nombre;
const f = (s) => s.slice(0, 10).split("-").reverse().join("/");

const estadoGen = (x, max) => x >= max ? ["ok", "✅ Lista"] : x ? ["proc", "🟡 En proceso"] : ["pend", "⏳ Pendiente"];

export function arbolHtml(a, n, admin) {
  const g = gensDe(a), m = a?.meta, pct = Math.round((g.reduce((s, x, i) => s + x / MAX[i], 0) / 3) * 100);
  const d = (act) => `data-a="${act}" data-n="${n}"`;
  const nombres = [admin ? "La persona" : "Tú", "Padres", "Abuelos"];
  const listas = g.filter((x, i) => x >= MAX[i]).length;
  let h = `<div class="card arbol"><b>🌳 ${admin ? "Árbol genealógico" : "Mi árbol"} · ${pct}%</b><div class="bar"><i style="width:${pct}%"></i></div><div class="hint">${listas} de 3 generaciones listas${admin ? " · Toca un número para marcarlo. Se guarda solo." : ""}</div>` +
    g.map((x, i) => {
      const [clase, texto] = estadoGen(x, MAX[i]);
      const puntos = Array.from({ length: MAX[i] }, (_, k) => {
        const si = k < x, dentro = si ? "✓" : k + 1;
        return admin ? `<button class="punto${si ? " si" : ""}" ${d("arbGen")} data-i="${i}" data-v="${si ? k : k + 1}" aria-pressed="${si}" aria-label="${nombres[i]} ${k + 1}">${dentro}</button>` : `<span class="punto${si ? " si" : ""}">${dentro}</span>`;
      }).join("");
      return `<div class="gen ${clase}"><div class="gen-t"><span><small>Generación ${i + 1}</small>${nombres[i]}</span><em>${texto}</em></div><div class="puntos">${puntos}</div><div class="hint">${x} de ${MAX[i]}</div>` +
        (admin ? `<button class="btn sec sm" ${d("arbGen")} data-i="${i}" data-v="${x >= MAX[i] ? 0 : MAX[i]}">${x >= MAX[i] ? "↩ Desmarcar generación" : "✓ Marcar toda lista"}</button>` : "") + "</div>";
    }).join("");
  h += m ? `<div class="aviso">🎯 Completar la generación ${m.gen} antes del <b>${f(m.fecha)}</b>${g[m.gen - 1] >= MAX[m.gen - 1] ? " · ✅ Cumplida" : m.fecha < hoy() ? " · ⚠️ Vencida" : ""}</div>` : '<div class="hint">Sin meta activa.</div>';
  if (admin) h += `<label>Nueva meta</label><select id="arbG">${GEN.map((t, i) => `<option value="${i + 1}">${i + 1}. ${t}</option>`).join("")}</select>
    <select id="arbS">${[1, 2, 3, 4].map((s) => `<option value="${s}">${s} semana(s)</option>`).join("")}</select>
    <button class="btn sec" ${d("arbMeta")}>Poner meta</button>${m ? `<button class="btn ghost" ${d("arbSinMeta")}>Quitar meta</button>` : ""}
    <label>Nota</label><input id="arbN" maxlength="300"><button class="btn sec" ${d("arbNota")}>Agregar nota</button>
    ${(a?.notas || []).slice().reverse().map((x) => `<div class="hint">${f(x.f)} · ${esc(x.a)}: ${esc(x.t)}</div>`).join("")}
    <button class="btn wa" ${d("arbWa")}>💬 Enviar mensaje del árbol</button>`;
  if (g.some(Boolean)) h += `<button class="btn gold" ${d("arbFelicita")}>🎉 Imagen de felicitación</button>`;
  return h + "</div>";
}

export function mensajeArbol(u, a) {
  const m = a?.meta, base = `Hola ${u.nombre.split(" ")[0]} 👋 `;
  if (completo(a)) return base + "¡Felicidades! Completaste tus 3 generaciones en FamilySearch 🎉";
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
