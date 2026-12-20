// Ventana para revisar y cambiar un mensaje de WhatsApp antes de enviarlo.
// Funciona con el gesto "atrás" del teléfono: lo cierra sin salir de la página.
let estilo = false;
function css() {
  if (estilo) return;
  estilo = true;
  const s = document.createElement("style");
  s.textContent = `.em-fondo{position:fixed;inset:0;z-index:9999;background:#000a;display:flex;align-items:flex-end;justify-content:center;padding:12px}
.em-caja{width:100%;max-width:520px;background:var(--sf,#fff);color:var(--ink,#111);border-radius:20px;padding:18px;box-shadow:0 10px 40px #0008}
.em-caja h3{margin:0 0 4px;font-size:18px}.em-caja p{margin:0 0 10px;font-size:13px;color:var(--mut,#666)}
.em-caja textarea{width:100%;box-sizing:border-box;min-height:150px;padding:12px;border-radius:12px;border:1px solid var(--line,#ddd);background:var(--bg,#fff);color:inherit;font:inherit;font-size:16px;resize:vertical}
.em-bot{display:flex;gap:10px;margin-top:12px}.em-bot button{flex:1;padding:14px;border:0;border-radius:14px;font:inherit;font-weight:700;cursor:pointer}
.em-ok{background:#128c4a;color:#fff}.em-no{background:var(--line,#eee);color:var(--ink,#111)}`;
  document.head.appendChild(s);
}

// Devuelve { texto, w } al enviar (w = pestaña ya abierta dentro del toque), o null si cancela
export function editarMensaje(texto, para = "") {
  css();
  return new Promise((listo) => {
    const f = document.createElement("div");
    f.className = "em-fondo"; f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true");
    f.innerHTML = '<div class="em-caja"><h3>Revisa el mensaje</h3><p></p><textarea aria-label="Mensaje"></textarea><div class="em-bot"><button class="em-no" type="button">Cancelar</button><button class="em-ok" type="button">Enviar por WhatsApp</button></div></div>';
    f.querySelector("p").textContent = (para ? "Para " + para + ". " : "") + "Puedes cambiar el texto antes de enviarlo.";
    const ta = f.querySelector("textarea");
    ta.value = texto;
    let cerrado = false;
    const atras = () => cerrar(null, true);
    function cerrar(r, desdeAtras) {
      if (cerrado) return;
      cerrado = true;
      removeEventListener("popstate", atras);
      f.remove();
      if (!desdeAtras && history.state && history.state.emModal) history.back();
      listo(r);
    }
    history.pushState({ emModal: 1 }, "", location.href);
    addEventListener("popstate", atras);
    f.querySelector(".em-no").onclick = () => cerrar(null);
    f.querySelector(".em-ok").onclick = () => {
      const t = ta.value.trim();
      if (!t) return ta.focus();
      const w = window.open("", "_blank");
      cerrar({ texto: t, w });
    };
    f.addEventListener("click", (e) => { if (e.target === f) cerrar(null); });
    document.body.appendChild(f);
    ta.focus();
  });
}

export function abrirWA(r, url) {
  if (r.w) r.w.location.href = url; else location.href = url;
}
