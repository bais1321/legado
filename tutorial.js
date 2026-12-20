// Guía corta para consultores. Se abre sola la primera vez y luego con "❓ Cómo se usa".
const PASOS = [
  ["👋 Bienvenido", "Eres consultor: acompañas a los conversos en su camino hacia el templo. Tú verificas sus pasos y les escribes por WhatsApp."],
  ["🧭 Seguimiento de conversos", "En tu inicio toca «Seguimiento de conversos». Arriba ves los pendientes: 🙋 piden ayuda, ✋ esperan verificación y 💬 mensajes por enviar."],
  ["✅ Verificar un paso", "Toca el nombre de la persona. Revisa los datos del paso que sigue y toca el botón para marcarlo como cumplido."],
  ["💬 Mensajes de WhatsApp", "Antes de enviar cualquier mensaje verás el texto y podrás cambiarlo. Cada felicitación se envía una sola vez."],
  ["🙋 Pedidos de ayuda", "Toca «Atender por WhatsApp»: la ayuda queda a tu nombre para que nadie más le escriba. Al terminar, toca «Resuelta»."],
  ["🌳 Historia familiar", "Desde tu inicio también puedes entrar a «Historia familiar de miembros», para marcar sus generaciones y ponerles metas."],
  ["🙌 Listo", "Puedes volver a ver esta guía en cualquier momento con el botón «❓ Cómo se usa»."]
];
const K = "legado-tutorial-";
let estilo = false;

export function tutorialSiPrimera(uid) {
  try { if (localStorage.getItem(K + uid)) return; localStorage.setItem(K + uid, "1"); } catch (e) { return; }
  mostrarTutorial();
}

export function mostrarTutorial() {
  if (document.querySelector(".tu-fondo")) return;
  if (!estilo) {
    estilo = true;
    const s = document.createElement("style");
    s.textContent = `.tu-fondo{position:fixed;inset:0;z-index:9998;background:#000b;display:flex;align-items:center;justify-content:center;padding:16px}
.tu-caja{width:100%;max-width:460px;background:var(--sf,#fff);color:var(--ink,#111);border-radius:22px;padding:22px;box-shadow:0 10px 40px #0009}
.tu-caja h3{margin:0 0 8px;font-size:22px}.tu-caja p{margin:0;font-size:17px;line-height:1.45}.tu-pt{margin:16px 0;text-align:center;font-size:13px;color:var(--mut,#666)}
.tu-bot{display:flex;gap:10px}.tu-bot button{flex:1;padding:14px;border:0;border-radius:14px;font:inherit;font-weight:700;cursor:pointer;background:var(--line,#eee);color:var(--ink,#111)}
.tu-bot .tu-sig{background:var(--g2,#e00b2c);color:#fff}`;
    document.head.appendChild(s);
  }
  const f = document.createElement("div");
  f.className = "tu-fondo"; f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true");
  f.innerHTML = '<div class="tu-caja"><h3></h3><p></p><div class="tu-pt"></div><div class="tu-bot"><button type="button" class="tu-ant">Atrás</button><button type="button" class="tu-sig">Siguiente</button></div></div>';
  let i = 0, cerrado = false;
  const pintar = () => {
    f.querySelector("h3").textContent = PASOS[i][0];
    f.querySelector("p").textContent = PASOS[i][1];
    f.querySelector(".tu-pt").textContent = (i + 1) + " de " + PASOS.length;
    f.querySelector(".tu-ant").style.visibility = i ? "visible" : "hidden";
    f.querySelector(".tu-sig").textContent = i === PASOS.length - 1 ? "Entendido" : "Siguiente";
  };
  const atras = () => cerrar(true);
  function cerrar(desdeAtras) {
    if (cerrado) return;
    cerrado = true;
    removeEventListener("popstate", atras);
    f.remove();
    if (!desdeAtras && history.state && history.state.tuModal) history.back();
  }
  history.pushState({ tuModal: 1 }, "", location.href);
  addEventListener("popstate", atras);
  f.querySelector(".tu-ant").onclick = () => { if (i) { i--; pintar(); } };
  f.querySelector(".tu-sig").onclick = () => { if (i < PASOS.length - 1) { i++; pintar(); } else cerrar(false); };
  pintar();
  document.body.appendChild(f);
}
