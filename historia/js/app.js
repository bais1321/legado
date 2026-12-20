import { NOMBRE_APP, ADMIN_EMAIL } from './config.js';
import * as L from './logic.js';
import { crearStore, DEMO } from './store.js';
import { pdf, excel } from './reports.js';
import * as C from './card.js';
import * as G from './charts.js';
import { circulos, alTocar } from '../../circulos.js';
import { editarMensaje, abrirWA } from '../../editar-mensaje.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const ui = { filtro: 'todas', buscar: '', consultor: '', marcadas: new Set(), orden: 'promedio', borrador: null, reparto: null, lista: '', logro: null, trato: {}, archivo: null };
let S, rutaAnterior = null, pasos = 0;
const LOGO = '<a href="../" aria-label="Inicio"><img class="logo" src="../icons/icon-192.png" alt="Inicio"></a>';

function aviso(t) {
  const a = $('#aviso'); a.textContent = t; a.className = 'ver';
  clearTimeout(a.t); a.t = setTimeout(() => a.className = '', 3500);
}
const fallo = e => { console.error(e); aviso('No se pudo guardar. Revisa tu internet o tus permisos.'); };
const ir = h => { location.hash = h; };
const volver = () => pasos > 0 ? history.back() : location.replace('#/');

const yo = () => S.estado.usuario;
const activas = () => S.estado.personas.filter(p => p.activo);
const consultoresActivos = () => S.estado.consultores.filter(c => c.activo).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
const nombreC = e => S.estado.consultores.find(c => c.email === e)?.nombre || 'Sin asignar';
// Anotación del historial, con fecha y hora local
const nota = t => ({ f: `${L.hoy()}T${new Date().toTimeString().slice(0, 8)}.${String(Date.now() % 1000).padStart(3, '0')}`, t, a: yo().nombre });

// ---------- Piezas ----------
const barras = g => `<div class="barras" aria-label="${L.completas(g)} de 5 generaciones">${g.map((n, i) =>
  `<i><u class="${n < L.MAX[i] ? 'parcial' : ''}" style="width:${Math.min(100, n * 100 / L.MAX[i])}%"></u></i>`).join('')}</div>`;

function chips(p) {
  const a = L.alerta(p), e = L.estado(p);
  return `<span class="chip ${e === 'cumplio' ? 'verde' : e === 'avanzando' ? 'azul' : ''}">${L.ESTADOS[e]}</span>`
    + (a ? `<span class="chip ${a.color}">${a.texto}</span>` : '')
    + (L.porRevisar(p) ? '<span class="chip rojo">🔎 Revisar meta</span>' : '')
    + (L.olvidada(p) ? `<span class="chip">${L.diasSinSeguimiento(p)} d sin seguimiento</span>` : '');
}

const linkWA = (p, texto, clase) => `<a class="boton wa ${clase}" data-wa="${p.id}" target="_blank" rel="noopener"
  aria-label="WhatsApp a ${esc(p.nombre)}" href="https://wa.me/${p.telefono}?text=${encodeURIComponent(L.mensaje(p, yo().nombre))}">${texto}</a>`;

const nomGen = g => g > 1 ? L.GEN[g - 1] : 'La persona';
const RES = { cumplio: ['Cumplió', 'verde'], avanzo: ['Avanzó', 'amarillo'], nada: ['Sin avance', 'rojo'], reemplazada: ['Cambiada', ''], quitada: ['Quitada', ''] };
const regMeta = (m, fin, res) => ({ gen: m.gen, fecha: m.fecha, ini: m.ini ?? null, fin, res, cierre: L.hoy(), aTiempo: L.hoy() <= m.fecha, t: Date.now() });

// Revisión de una meta que ya llegó a su fecha: tres botones
function revisionMeta(p) {
  const { gen, ini, fecha } = p.meta, max = L.MAX[gen - 1], ahora = p.gens[gen - 1], sug = L.sugerida(p), dif = ini == null ? 0 : ahora - ini;
  const b = (res, cls, txt) => `<button class="res ${cls} ${sug === res ? 'sug' : ''}" data-accion="resultadoMeta" data-id="${p.id}" data-res="${res}">${txt}${sug === res ? '<small>Sugerido</small>' : ''}</button>`;
  return `<div class="revision"><p class="nombre">🔎 ¿Cómo le fue con la meta?</p>
    <p class="menor">${nomGen(gen)} · ${L.dias(L.hoy(), fecha) === 0 ? 'vence hoy' : 'venció el ' + L.fecha(fecha)}. ${ini == null ? `Ahora tiene ${ahora} de ${max}.` : `Empezó con ${ini} y ahora tiene ${ahora} de ${max}.`} Si los círculos no están al día, guarda el avance primero.</p>
    <div class="resultado">${b('cumplio', 'ok', '✅ Cumplió')}${b('avanzo', 'mid', `🟡 Avanzó${dif > 0 ? ' +' + dif : ''}`)}${b('nada', 'nada', '⚪ No hizo nada')}</div></div>`;
}

function metaHtml(p, a, pendientes) {
  const id = p.id, rev = L.porRevisar(p);
  const ult = p.metasHist?.length ? [...p.metasHist].sort((x, y) => y.t - x.t)[0].gen : 0;
  const ops = [...pendientes].sort((x, y) => (y === ult) - (x === ult));
  const plazos = `<p class="menor">Siguiente meta: toca en cuánto tiempo</p>
    <div class="plazos">${[1, 2, 3, 4].map(n => `<button class="claro" data-accion="ponerMeta" data-id="${id}" data-sem="${n}"><b>${n}</b> sem</button>`).join('')}</div>
    <details><summary>Cambiar generación</summary><select id="metaGen">${ops.map(n => `<option value="${n}">${n}. ${nomGen(n)}</option>`).join('')}</select></details>`;
  let h = '';
  if (p.meta) h += `<p class="nombre">✓ ${nomGen(p.meta.gen)} antes del ${L.fecha(p.meta.fecha)}</p><p><span class="chip ${a.color}">${a.texto}</span></p>${rev ? revisionMeta(p) : ''}
    <div class="acciones">${linkWA(p, 'Avisar por WhatsApp', '')}${p.deshacer ? `<button class="claro" data-accion="deshacer" data-id="${id}">↩ Deshacer</button>` : ''}</div>`;
  if (!pendientes.length) h += '<p>🎉 ¡Completó las 5 generaciones!</p>';
  else if (!p.meta) h += plazos;
  else if (!rev) h += `<details><summary>Cambiar meta</summary>${plazos}<button class="peligro" data-accion="quitarMeta" data-id="${id}">Quitar meta</button></details>`;
  return h;
}

const historialMetas = p => (p.metasHist || []).length ? `<h2>Historial de metas</h2><div class="carta"><ul class="historial">${[...p.metasHist].sort((x, y) => y.t - x.t).map(m => {
  const [t, c] = RES[m.res] || ['Cerrada', ''], dif = m.ini == null ? 0 : m.fin - m.ini;
  return `<li><span class="chip ${c}">${t}${m.res === 'avanzo' && dif > 0 ? ' +' + dif : ''}${m.res === 'cumplio' && m.aTiempo === false ? ' (tarde)' : ''}</span> ${esc(nomGen(m.gen))} · ${m.ini == null ? '' : m.ini + ' → '}${m.fin} de ${L.MAX[m.gen - 1]}
    <div class="menor">Meta del ${L.fecha(m.fecha)} · cerrada el ${L.fecha(m.cierre)}</div></li>`;
}).join('')}</ul></div>` : '';

const fila = (p, marcar) => `<div class="carta fila">
  ${marcar ? `<input type="checkbox" class="marca" data-marca="${p.id}" ${ui.marcadas.has(p.id) ? 'checked' : ''} aria-label="Seleccionar">` : ''}
  <a class="enlace crece" href="#/persona/${p.id}">
    <div class="nombre">${esc(L.nombreDe(p))}</div>
    ${barras(p.gens)}
    <div class="menor">${L.completas(p.gens)}/5 generaciones · ${L.porcentaje(p.gens)}%${yo().admin ? ' · ' + esc(nombreC(p.consultor)) : ''}</div>
    ${chips(p)}
  </a>${marcar ? '' : linkWA(p, '💬', 'redondo')}</div>`;

function tarjetas(lista) {
  const r = L.resumen(lista);
  const pestanas = L.PESTANAS.map(([k, t]) => `<button role="tab" aria-selected="${ui.filtro === k}" class="pest ${ui.filtro === k ? 'on' : ''} ${k === 'revisar' && r.revisar ? 'alerta' : ''}" data-filtro="${k}">${t}<b>${k === 'todas' ? r.total : r[k]}</b></button>`).join('');
  return `<div class="pestanas" role="tablist">${pestanas}</div>
    <div class="resumen">${[['conmeta', r.conmeta, 'Con meta', ''], ['porvencer', r.porvencer, 'Por vencer', 'amarillo'], ['vencida', r.vencida, 'Vencidas', 'rojo']].map(([k, n, t, c]) =>
    `<button class="dato ${c} ${ui.filtro === k ? 'activo' : ''}" data-filtro="${k}"><span class="icono">${G.ICONO[k]}</span><b>${n}</b><span>${t}</span></button>`).join('')}
    <div class="dato ancho"><span class="etiqueta">Avance general</span><b>${r.promedio}%</b>${G.medidor([[r.promedio, 'var(--rojo)']])}</div></div>`;
}

function filtradas(base) {
  const q = L.normal(ui.buscar);
  return L.ordenar(base.filter(L.FILTROS[ui.filtro][1]).filter(p => L.normal(L.nombreDe(p)).includes(q)));
}
const pintarLista = (base, marcar) => {
  const l = filtradas(base);
  return l.length ? l.map(p => fila(p, marcar)).join('') : '<p class="vacio">No hay personas para mostrar.</p>';
};
let baseLista = [], modoMarcar = false;
function listado(base, marcar = false) {
  baseLista = base; modoMarcar = marcar;
  const opciones = Object.entries(L.FILTROS).filter(([k]) => yo().admin || k !== 'sinasignar');
  return `<input type="search" id="buscar" placeholder="Buscar por nombre" value="${esc(ui.buscar)}">
    <details ${L.PESTANAS.some(([k]) => k === ui.filtro) ? '' : 'open'}><summary>Más filtros</summary><select id="filtro" aria-label="Mostrar">${opciones.map(([k, [t]]) => `<option value="${k}" ${ui.filtro === k ? 'selected' : ''}>${t}</option>`).join('')}</select></details>
    <div id="lista" style="margin-top:10px">${pintarLista(base, marcar)}</div>`;
}

const opcionesConsultor = (sel, vacio = 'Sin asignar') => `<option value="">${vacio}</option>` +
  consultoresActivos().map(c => `<option value="${esc(c.email)}" ${c.email === sel ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('');

// ---------- Vistas ----------
const V = {};

V.inicio = () => {
  const l = activas();
  if (!yo().admin) return { titulo: `Hola, ${yo().nombre.split(' ')[0]}`, pestana: 'personas', html: tarjetas(l) + listado(l) };
  const inactivas = S.estado.personas.filter(p => !p.activo).length;
  return { titulo: NOMBRE_APP, pestana: 'personas', html: `<div class="acciones">
    <a class="boton" href="#/agregar">+ Agregar</a><a class="boton claro" href="#/asignar">Asignar consultor</a>
    <a class="boton claro" href="#/seleccionar">Seleccionar varias</a></div>${tarjetas(l)}${listado(l)}
    ${inactivas ? `<p><a href="#/inactivas">Ver desactivadas (${inactivas})</a></p>` : ''}` };
};

V.seleccionar = () => ({ titulo: 'Asignar varias', admin: true, html: `<div class="carta">
  <div id="cuantas" class="nombre">${ui.marcadas.size} seleccionadas</div>
  <label for="destino">Asignar a</label><select id="destino">${opcionesConsultor('', 'Sin asignar (quitar)')}</select>
  <div class="acciones"><button data-accion="asignarMarcadas">Asignar</button><button class="claro" data-accion="marcarTodas">Marcar las visibles</button></div></div>
  ${listado(activas(), true)}` });

V.inactivas = () => ({ titulo: 'Desactivadas', admin: true, html: S.estado.personas.filter(p => !p.activo).map(p =>
  `<div class="carta fila"><div class="crece">${esc(L.nombreDe(p))}</div><button class="claro" data-accion="reactivar" data-id="${p.id}">Reactivar</button></div>`).join('') || '<p class="vacio">No hay desactivadas.</p>' });

V.persona = id => {
  const p = S.estado.personas.find(x => x.id === id);
  if (!p) return { titulo: 'Persona', html: '<p class="vacio">No se encontró esta persona.</p>' };
  if (ui.borrador?.id !== id) ui.borrador = { id, gens: [...p.gens], base: [...p.gens] };
  // Si otro teléfono guardó algo, se muestra al instante sin borrar lo que yo estoy marcando
  const b = ui.borrador;
  b.gens = b.gens.map((n, i) => n === b.base[i] ? p.gens[i] : n);
  b.base = [...p.gens];
  const g = ui.borrador.gens, cambios = g.join() !== p.gens.join(), a = L.alerta(p);
  const pendientes = p.gens.map((n, i) => n < L.MAX[i] ? i + 1 : 0).filter(Boolean);
  return { titulo: L.nombreDe(p), html: `
  <div class="carta">${barras(p.gens)}<div class="menor">${L.completas(p.gens)}/5 generaciones · ${L.porcentaje(p.gens)}% · ${esc(nombreC(p.consultor))}</div>${chips(p)}
    <div class="acciones">${linkWA(p, 'Enviar WhatsApp', '')}
    ${C.logros(p).length ? `<a class="boton claro" href="#/felicitar/${id}">🎉 Felicitar</a>` : ''}
    ${yo().admin ? `<a class="boton claro" href="#/editar/${id}">✏️ Editar datos</a>` : ''}</div></div>
  ${p.deshacer ? `<div class="carta"><div class="menor">Último cambio: ${esc(p.deshacer.que)}</div><div class="acciones"><button class="claro" data-accion="deshacer" data-id="${id}">↩ Deshacer</button></div></div>` : ''}
  <h2>Generaciones en FamilySearch</h2>
  ${g.map((n, i) => `<div class="carta"><div class="fila"><div class="crece nombre">${i + 1}. ${i ? L.GEN[i] : 'La persona'}</div>
    <span class="chip ${n >= L.MAX[i] ? 'verde' : n ? 'azul' : ''}">${n >= L.MAX[i] ? 'Completa' : n ? 'En proceso' : 'Pendiente'}</span></div>
    ${circulos(n, L.MAX[i], k => `data-gen="${i}" data-k="${k}"`)}
    <div class="menor" style="text-align:center">${n} de ${L.MAX[i]}</div></div>`).join('')}
  <div class="acciones"><button data-accion="guardarAvance" data-id="${id}" ${cambios ? '' : 'disabled'}>Guardar avance</button></div>
  <h2>Meta</h2><div class="carta">${metaHtml(p, a, pendientes)}</div>
  ${historialMetas(p)}
  <h2>Notas e historial</h2><div class="carta"><textarea id="textoNota" maxlength="500" placeholder="Ej.: Lo visité, necesita ayuda con sus bisabuelos"></textarea>
    <div class="acciones"><button class="claro" data-accion="guardarNota" data-id="${id}">Agregar nota</button></div>
    <ul class="historial">${[...p.historial].sort((x, y) => y.f.localeCompare(x.f)).map(h => `<li>${esc(h.t)}<div class="menor">${L.fecha(h.f)} · ${esc(h.a)}</div></li>`).join('')}</ul></div>` };
};

V.editar = id => {
  const p = S.estado.personas.find(x => x.id === id);
  if (!p) return { titulo: 'Editar', admin: true, html: '' };
  return { titulo: 'Editar persona', admin: true, html: `<form data-form="editar" data-id="${id}" class="carta">
    <label>Nombre</label><input id="nombre" required value="${esc(p.nombre)}">
    <label>Apellido</label><input id="apellido" required value="${esc(p.apellido)}">
    <label>WhatsApp</label><input id="tel" type="tel" required value="+${esc(p.telefono)}">
    <label>Consultor</label><select id="consultorP">${opcionesConsultor(p.consultor)}</select>
    <div class="acciones"><button>Guardar</button><button type="button" class="peligro" data-accion="desactivarP" data-id="${id}">Desactivar</button></div></form>` };
};

V.felicitar = id => {
  const p = S.estado.personas.find(x => x.id === id);
  const lista = p ? C.logros(p) : [];
  if (!lista.length) return { titulo: 'Felicitar', html: '<p class="vacio">Todavía no hay avance guardado para felicitar.</p>' };
  if (ui.logro?.id !== id || !lista.some(([k]) => k === ui.logro.k)) ui.logro = { id, k: lista[0][0] };
  const trato = ui.trato[id] || 'Hermano(a)', t = C.textos(p, ui.logro.k, trato);
  const texto = `¡Felicidades, ${t.quien}! ${t.motivo} ${t.cierre}`;
  return { titulo: 'Felicitar', html: `<label for="logro">Motivo</label><select id="logro">${lista.map(([k, n]) => `<option value="${k}" ${k === ui.logro.k ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <label for="trato">Trato</label><select id="trato">${['Hermano(a)', 'Hermano', 'Hermana'].map(x => `<option ${x === trato ? 'selected' : ''}>${x}</option>`).join('')}</select>
    <canvas id="imagen" style="width:100%;margin-top:12px;border-radius:12px" role="img" aria-label="${esc(texto)}"></canvas>
    <div class="acciones"><button data-accion="compartir" data-id="${id}">Compartir imagen</button><button class="claro" data-accion="descargar">Descargar imagen</button></div>
    <p class="menor">Al compartir, elige WhatsApp y después el contacto.</p>
    <div class="acciones"><a class="boton wa" data-wa="${id}" target="_blank" rel="noopener" href="https://wa.me/${p.telefono}?text=${encodeURIComponent(texto)}">Enviar solo el texto a su número</a></div>` };
};

function prepararImagen(id) {
  const canvas = $('#imagen'), p = S.estado.personas.find(x => x.id === id);
  ui.archivo = null;
  if (!canvas) return;
  C.dibujar(canvas, p, ui.logro.k, ui.trato[id] || 'Hermano(a)');
  canvas.toBlob(b => { ui.archivo = new File([b], 'felicitacion.png', { type: 'image/png' }); });
}

V.agregar = () => {
  const filas = ui.lista ? L.leerLista(ui.lista) : [];
  return { titulo: 'Agregar personas', admin: true, html: `
  <form data-form="una" class="carta"><div class="nombre">Una persona</div>
    <label>Nombre</label><input id="nombre" required><label>Apellido</label><input id="apellido" required>
    <label>WhatsApp</label><input id="tel" type="tel" required placeholder="5555 1234">
    <label>Consultor</label><select id="consultorP">${opcionesConsultor('')}</select>
    <div class="acciones"><button>Agregar</button></div></form>
  <div class="carta"><div class="nombre">Varias a la vez</div>
    <p class="menor">Una persona por línea: <b>Nombre, Apellido, Número</b>. También puedes copiar 3 columnas desde Excel.</p>
    <textarea id="masiva" rows="7" placeholder="Juan, Pérez, 55551234&#10;María José, López García, 44442222">${esc(ui.lista)}</textarea>
    <div class="acciones"><button class="claro" data-accion="revisarLista">Revisar lista</button></div>
    ${filas.length ? revision(filas) : ''}</div>` };
};

function clasificar(filas) {
  const clave = p => L.normal(`${p.nombre}|${p.apellido}|${p.telefono}`);
  const ya = new Set(S.estado.personas.map(clave));
  return filas.map(f => {
    if (!f.ok) return { ...f, error: 'Falta nombre, apellido o número válido' };
    const k = clave(f);
    if (ya.has(k)) return { ...f, error: 'Ya existe' };
    ya.add(k);
    return f;
  });
}
function revision(filas) {
  const c = clasificar(filas), ok = c.filter(f => !f.error).length;
  return `<ul class="historial">${c.map(f => `<li>${f.error
    ? `<span class="chip rojo">${f.error}</span><div class="menor">${esc(f.linea)}</div>`
    : `<b>${esc(f.nombre)}</b> · ${esc(f.apellido)}<div class="menor">+${f.telefono}</div>`}</li>`).join('')}</ul>
    <div class="acciones"><button data-accion="agregarLista" ${ok ? '' : 'disabled'}>Agregar ${ok} personas</button></div>`;
}

V.asignar = () => {
  const libres = activas().filter(p => !p.consultor).length, cs = consultoresActivos();
  if (!cs.length) return { titulo: 'Asignar consultor', admin: true, html: '<p class="vacio">Primero agrega consultores.<br><br><a class="boton" href="../#/roles">Asignar admin secundario</a></p>' };
  if (!libres) return { titulo: 'Asignar consultor', admin: true, html: '<p class="vacio">Todas las personas ya tienen consultor.</p>' };
  if (!ui.reparto || ui.reparto.length !== libres) ui.reparto = L.repartir(activas(), cs);
  return { titulo: 'Asignar consultor', admin: true, html: `<p>${libres} personas sin asignar. Así quedaría el reparto al azar:</p>
    ${cs.map(c => { const nuevas = ui.reparto.filter(x => x.consultor === c.email).length, antes = activas().filter(p => p.consultor === c.email).length;
      return `<div class="carta fila"><div class="crece">${esc(c.nombre)}<div class="menor">Tiene ${antes} · quedará con ${antes + nuevas}</div></div><span class="chip azul">+${nuevas}</span></div>`; }).join('')}
    <div class="acciones"><button data-accion="confirmarReparto">Confirmar</button><button class="claro" data-accion="otroReparto">Mezclar otra vez</button></div>` };
};

V.consultores = () => ({ titulo: 'Consultores', admin: true, pestana: 'consultores', html: `
  <div class="acciones"><a class="boton" href="../#/roles">+ Asignar admin secundario</a></div>
  ${[...S.estado.consultores].sort((a, b) => b.activo - a.activo || a.nombre.localeCompare(b.nombre, 'es')).map(c => {
    const r = L.resumen(activas().filter(p => p.consultor === c.email));
    return `<a class="enlace carta" href="#/consultor/${encodeURIComponent(c.email)}"><div class="nombre">${esc(c.nombre)}</div>
      <div class="menor">${r.total} personas · avance ${r.promedio}%</div>
      ${c.activo ? '' : '<span class="chip">Desactivado</span>'}${r.vencida ? `<span class="chip rojo">${r.vencida} vencidas</span>` : ''}${r.porvencer ? `<span class="chip amarillo">${r.porvencer} por vencer</span>` : ''}</a>`;
  }).join('') || '<p class="vacio">Aún no hay consultores.</p>'}` });

V['consultor-nuevo'] = () => ({ titulo: 'Nuevo consultor', admin: true, html: `<form data-form="consultor" class="carta">
  <label>Nombre y apellido</label><input id="nombre" required>
  <label>Correo de Google (con el que iniciará sesión)</label><input id="correo" type="email" required autocapitalize="none">
  <div class="acciones"><button>Autorizar consultor</button></div></form>` });

V.consultor = email => {
  const c = S.estado.consultores.find(x => x.email === email);
  if (!c) return { titulo: 'Consultor', admin: true, html: '' };
  const l = activas().filter(p => p.consultor === email);
  return { titulo: c.nombre, admin: true, html: `<p class="menor">${esc(email)}</p>${tarjetas(l)}${listado(l)}
    <div class="acciones"><button class="claro" data-accion="pdfConsultor" data-id="${esc(email)}">Reporte PDF</button>
    <button class="${c.activo ? 'peligro' : 'claro'}" data-accion="alternarC" data-id="${esc(email)}">${c.activo ? 'Desactivar consultor' : 'Reactivar consultor'}</button></div>` };
};

V['editar-consultor'] = email => {
  const c = S.estado.consultores.find(x => x.email === email);
  if (!c) return { titulo: 'Editar consultor', admin: true, html: '' };
  return { titulo: 'Editar consultor', admin: true, html: `<form data-form="editarConsultor" data-id="${esc(email)}" class="carta">
    <label>Nombre y apellido</label><input id="nombre" required value="${esc(c.nombre)}">
    <label>Correo de Google</label><input id="correo" type="email" required autocapitalize="none" value="${esc(email)}">
    <p class="menor">Si cambias el correo, sus personas pasan al correo nuevo.</p>
    <div class="acciones"><button>Guardar</button></div></form>` };
};

// Anotaciones de seguimiento por día (sin contar las asignaciones)
function actividad(lista, n = 13) {
  const cuenta = {};
  lista.forEach(p => p.historial.forEach(h => {
    if (!h.t.startsWith('Asignado a')) cuenta[h.f.slice(0, 10)] = (cuenta[h.f.slice(0, 10)] || 0) + 1;
  }));
  return Array.from({ length: n }, (_, i) => {
    const d = L.sumarDias(L.hoy(), i - n + 1);
    return [L.fecha(d).slice(0, 5), cuenta[d] || 0];
  });
}

V.estadisticas = () => {
  const admin = yo().admin, l = activas(), r = L.resumen(l);
  const dias = actividad(l), total = dias.reduce((s, d) => s + d[1], 0);
  const ranking = consultoresActivos().map(c => ({ c, r: L.resumen(l.filter(p => p.consultor === c.email)) }))
    .sort((a, b) => (b.r[ui.orden] ?? -1) - (a.r[ui.orden] ?? -1));
  const gens = L.porGeneracion(l);
  return { titulo: 'Estadísticas', pestana: 'estadisticas', admin: true, html: `
  <div class="resumen"><div class="dato"><span class="icono">${G.ICONO.avanzando}</span><b>${r.promedio}%</b><span>Avance general</span></div>
    <div class="dato"><span class="icono">${G.ICONO.porvencer}</span><b>${r.mes > 0 ? '+' : ''}${r.mes}%</b><span>Este mes</span></div>
    <div class="dato"><span class="icono">${G.ICONO.conmeta}</span><b>${r.puntualidad === null ? '—' : r.puntualidad + '%'}</b><span>Metas a tiempo</span></div></div>
  <div class="carta"><div class="menor">Metas cerradas</div><div>✅ ${r.cumplidas} cumplidas · 🟡 ${r.avanzo} avanzaron · ⚪ ${r.nada} sin avance</div></div>
  <div class="carta brillo"><div class="menor">Actividad de seguimiento · 13 días</div><div class="grande">${total}</div>${G.area(dias)}</div>
  <h2>Estado de las <em>personas</em></h2>
  <div class="carta">${G.anillo([['Cumplieron', r.cumplio, '#e00b2c'], ['Avanzando', r.avanzando, '#ff9aa6'], ['Sin avance', r.sin, '#5a5155']], r.total, 'personas')}</div>
  <h2>Avance por <em>generación</em></h2>
  <div class="carta roja"><div class="etiqueta">Personas que completaron cada una</div><div class="columnas">${gens.map((g, i) =>
    `<div><b>${g.completa}</b><i style="height:${l.length ? g.completa * 120 / l.length : 0}px"></i>Gen ${i + 1}</div>`).join('')}</div></div>
  <div class="carta">${gens.map((g, i) => `<div class="menor">${i + 1}. ${i ? L.GEN[i] : 'La persona'}: ${g.completa} completas · ${g.proceso} en proceso · ${g.pendiente} pendientes</div>`).join('')}</div>
  ${admin ? `<h2>Trabajo por <em>consultor</em></h2><label for="orden">Ordenar por</label><select id="orden">${[['promedio', 'Avance total'], ['mes', 'Avance de este mes'], ['puntualidad', 'Metas cumplidas a tiempo']]
    .map(([k, t]) => `<option value="${k}" ${ui.orden === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
  <div style="margin-top:10px">${ranking.map(({ c, r }, i) => `<a class="enlace carta ${i ? '' : 'brillo'}" href="#/consultor/${encodeURIComponent(c.email)}">
    <div class="nombre">${i + 1}. ${esc(c.nombre)}</div>${G.medidor([[r.promedio, 'var(--rojo)']])}
    <div class="menor">${r.total} personas · avance ${r.promedio}% · mes ${r.mes > 0 ? '+' : ''}${r.mes}% · a tiempo ${r.puntualidad === null ? '—' : r.puntualidad + '%'}</div></a>`).join('')}</div>` : ''}
  <div class="acciones"><button data-accion="pdf">Descargar PDF</button>${admin ? '<button class="claro" data-accion="excel">Respaldo en Excel</button>' : ''}</div>` };
};

// ---------- Dibujo y navegación ----------
function entrada() {
  $('#barra').innerHTML = `<div class="titulo">${LOGO}<h1>${NOMBRE_APP}</h1></div>${DEMO ? '<div class="demo">Modo demostración: datos inventados</div>' : ''}`;
  $('#menu').innerHTML = '';
  $('#menu').hidden = true;
  $('#vista').innerHTML = `<div class="portada"><span class="chip azul">Historia familiar y FamilySearch</span>
    <h2>Cada generación <em>cuenta</em></h2><p>Acompaña, pon metas y celebra el avance de cada persona.</p>
    ${S.estado.rechazo ? `<p class="chip rojo">${esc(S.estado.rechazo)}</p>` : ''}
    <div class="acciones">${DEMO ? '<button data-demo="admin">Entrar como administrador</button><button class="claro" data-demo="ana@demo.com">Entrar como consultora</button>'
    : '<button data-accion="entrar">Entrar con Google</button>'}</div></div>`;
}

function pintar() {
  if (!S) return;
  if (!S.estado.usuario) {
    if (S.estado.listo) entrada();
    return;
  }
  if (!S.estado.listo) return;
  const hash = location.hash.slice(2);
  const [nombre, param] = hash.split('/');
  const vista = V[nombre] || V.inicio;
  const nuevaRuta = hash !== rutaAnterior;
  // Conservar lo que se está escribiendo cuando llegan datos nuevos
  const guardado = nuevaRuta ? [] : [...document.querySelectorAll('#vista input[id]:not([type=checkbox]), #vista textarea[id], #vista select[id]')]
    .map(e => ({ id: e.id, valor: e.value, foco: e === document.activeElement, ini: e.selectionStart, fin: e.selectionEnd,
      // Solo se conserva lo que yo modifiqué; lo demás toma el dato más reciente
      tocado: e.tagName === 'SELECT' ? !e.options[e.selectedIndex]?.defaultSelected : e.value !== e.defaultValue }));
  if (nuevaRuta) {
    if (!['persona', 'editar', 'felicitar'].includes(nombre)) ui.borrador = null;
    if (nombre !== 'seleccionar') ui.marcadas.clear();
  }
  let r = vista(param && decodeURIComponent(param));
  if (r.admin && !yo().admin) r = V.inicio();
  const menu = yo().admin
    ? [['', 'personas', 'Personas'], ['consultores', 'consultores', 'Consultores'], ['estadisticas', 'estadisticas', 'Estadísticas']]
    : [];
  $('#menu').hidden = !r.pestana || !menu.length;
  $('#menu').innerHTML = r.pestana && menu.length ? menu.map(([h, k, t]) => `<a href="#/${h}" class="${r.pestana === k ? 'activa' : ''}">${G.ICONO[k]}${t}</a>`).join('') : '';
  $('#barra').innerHTML = `<div class="titulo">
    ${hash ? '<button data-accion="volver" aria-label="Atrás">←</button>' : LOGO}<h1>${esc(r.titulo)}</h1><button data-accion="salir">Salir</button></div>
    ${DEMO ? '<div class="demo">Modo demostración: datos inventados</div>' : ''}${navigator.onLine ? '' : '<div class="demo">Sin internet: los datos se actualizarán al reconectar</div>'}`;
  $('#vista').innerHTML = r.html;
  for (const { id, valor, foco, ini, fin, tocado } of guardado) {
    const e = document.getElementById(id);
    if (!e) continue;
    // En las listas, restaurar solo si la opción todavía existe
    if (tocado && (e.tagName !== 'SELECT' || [...e.options].some(o => o.value === valor))) e.value = valor;
    if (foco) { e.focus(); if (ini != null) e.setSelectionRange(ini, fin); }
  }
  const act = document.querySelector('.pest.on');
  if (act) act.parentElement.scrollLeft = act.offsetLeft - (act.parentElement.clientWidth - act.offsetWidth) / 2;
  if (nombre === 'felicitar') prepararImagen(param);
  if (nuevaRuta) scrollTo(0, 0);
  rutaAnterior = hash;
}

function datosFormulario() {
  const nombre = $('#nombre').value.trim(), apellido = $('#apellido').value.trim(), tel = L.telefono($('#tel').value);
  if (!nombre || !apellido) return aviso('Escribe nombre y apellido.');
  if (!tel) return aviso('El número de WhatsApp no es válido.');
  return { nombre, apellido, telefono: tel, consultor: $('#consultorP').value };
}
// Copia de cómo estaba antes, para poder revertir el último cambio
const foto = (p, que) => ({ que, gens: p.gens, meta: p.meta, mes: p.mes || null,
  metasCumplidas: p.metasCumplidas || 0, metasTarde: p.metasTarde || 0, metasVencidas: p.metasVencidas || 0,
  metasAvanzo: p.metasAvanzo || 0, metasNada: p.metasNada || 0, metasHist: p.metasHist || [] });
const reasignar = (id, email) => ({ id, set: { consultor: email }, historial: [nota(`Asignado a: ${nombreC(email)}`)] });

const A = {
  volver,
  entrar: () => S.entrar().catch(e => { console.error(e); aviso('No se pudo iniciar sesión. Abre la página en Chrome o Safari.'); }),
  salir: () => { Object.assign(ui, { filtro: 'todas', buscar: '', borrador: null, reparto: null, lista: '' }); location.replace('#/'); S.salir(); },
  guardarAvance(id) {
    const p = S.estado.personas.find(x => x.id === id), g = [...ui.borrador.gens], mes = L.hoy().slice(0, 7);
    const detalle = g.map((n, i) => n !== p.gens[i] ? `gen. ${i + 1}: ${p.gens[i]} → ${n} de ${L.MAX[i]}` : '').filter(Boolean).join(', ');
    const c = { set: { gens: g, ultimo: L.hoy(), deshacer: foto(p, `avance (${detalle})`) }, historial: [nota(`Avance (${detalle})`)], sumar: [], hist: [] };
    if (p.mes?.clave !== mes) c.set.mes = { clave: mes, inicio: L.porcentaje(p.gens) };
    if (p.meta && g[p.meta.gen - 1] >= L.MAX[p.meta.gen - 1]) {
      const tarde = L.hoy() > p.meta.fecha;
      c.set.meta = null;
      c.sumar.push(tarde ? 'metasTarde' : 'metasCumplidas');
      c.hist.push(regMeta(p.meta, g[p.meta.gen - 1], 'cumplio'));
      c.historial.push(nota(`Meta de gen. ${p.meta.gen} cumplida ${tarde ? 'después de la fecha' : 'a tiempo'} (${L.fecha(p.meta.fecha)})`));
    }
    ui.borrador = null;
    // Dejar preparado el motivo de la felicitación según lo recién logrado
    const nuevas = g.map((n, i) => n >= L.MAX[i] && p.gens[i] < L.MAX[i] ? i : -1).filter(i => i >= 0);
    const subio = g.some((n, i) => n > p.gens[i]);
    ui.logro = subio ? { id, k: g.every((n, i) => n >= L.MAX[i]) ? 'todas' : nuevas.length ? String(nuevas.at(-1)) : 'avance' } : null;
    S.cambiar(id, c).catch(fallo);
    aviso(subio ? 'Avance guardado. Ya puedes felicitarle con 🎉' : 'Avance guardado');
  },
  ponerMeta(id, sem) {
    const p = S.estado.personas.find(x => x.id === id);
    if (L.porRevisar(p)) return aviso('Primero revisa cómo le fue con la meta anterior.');
    const gen = Number($('#metaGen').value), semanas = Number(sem);
    const meta = { gen, fecha: L.sumarDias(L.hoy(), semanas * 7), ini: p.gens[gen - 1] };
    const c = { set: { meta, ultimo: L.hoy(), deshacer: foto(p, `nueva meta de gen. ${gen}`) }, historial: [], sumar: [], hist: [] };
    if (p.meta) {
      c.historial.push(nota(`Meta anterior de gen. ${p.meta.gen} (${L.fecha(p.meta.fecha)}) reemplazada`));
      c.hist.push(regMeta(p.meta, p.gens[p.meta.gen - 1], 'reemplazada'));
    }
    c.historial.push(nota(`Nueva meta: gen. ${gen} antes del ${L.fecha(meta.fecha)}`));
    S.cambiar(id, c).catch(fallo);
    aviso('Meta guardada');
  },
  quitarMeta(id) {
    const p = S.estado.personas.find(x => x.id === id);
    if (!p.meta || !confirm('¿Quitar esta meta? No contará como incumplida.')) return;
    S.cambiar(id, { set: { meta: null, deshacer: foto(p, 'se quitó la meta') }, historial: [nota(`Meta de gen. ${p.meta.gen} quitada`)], hist: [regMeta(p.meta, p.gens[p.meta.gen - 1], 'quitada')] }).catch(fallo);
  },
  deshacer(id) {
    const p = S.estado.personas.find(x => x.id === id);
    if (!p.deshacer || !confirm(`¿Deshacer: ${p.deshacer.que}?`)) return;
    const { que, ...antes } = p.deshacer;
    ui.borrador = null;
    S.cambiar(id, { set: { ...antes, deshacer: null }, historial: [nota(`Se deshizo: ${que}`)] }).catch(fallo);
    aviso('Cambio deshecho');
  },
  // Revisión de una meta que llegó a su fecha: cumplió, avanzó o no hizo nada
  resultadoMeta(id, res) {
    const p = S.estado.personas.find(x => x.id === id);
    if (!p?.meta || !L.porRevisar(p)) return;
    if (ui.borrador?.id === id && ui.borrador.gens.join() !== p.gens.join()) return aviso('Primero toca "Guardar avance" para registrar los círculos.');
    const { gen, ini } = p.meta, max = L.MAX[gen - 1], i = gen - 1, g = [...p.gens], mes = L.hoy().slice(0, 7);
    const dif = ini == null ? 0 : g[i] - ini;
    if (res === 'cumplio') {
      if (g[i] < max && !confirm(`¿Marcar la generación ${gen} completa (${max} de ${max})?`)) return;
      g[i] = max;
    }
    const tarde = L.hoy() > p.meta.fecha, txt = { cumplio: 'cumplió', avanzo: 'avanzó' + (dif > 0 ? ' +' + dif : ''), nada: 'no hizo nada' }[res];
    const c = { set: { meta: null, ultimo: L.hoy(), deshacer: foto(p, `revisión de la meta de gen. ${gen} (${txt})`) },
      historial: [nota(`Revisión de la meta de gen. ${gen} (${L.fecha(p.meta.fecha)}): ${txt}`)], hist: [regMeta(p.meta, g[i], res)],
      sumar: res === 'cumplio' ? [tarde ? 'metasTarde' : 'metasCumplidas'] : ['metasVencidas', res === 'avanzo' ? 'metasAvanzo' : 'metasNada'] };
    if (res === 'cumplio') {
      c.set.gens = g;
      if (p.mes?.clave !== mes) c.set.mes = { clave: mes, inicio: L.porcentaje(p.gens) };
      ui.logro = { id, k: g.every((n, k) => n >= L.MAX[k]) ? 'todas' : String(i) };
    }
    ui.borrador = null;
    S.cambiar(id, c).catch(fallo);
    aviso(res === 'cumplio' ? '¡Meta cumplida! Ya puedes felicitarle con 🎉' : 'Resultado guardado. Ahora puedes poner una nueva meta.');
  },
  compartir(id) {
    if (!ui.archivo) return aviso('Espera un momento y vuelve a tocar.');
    if (!navigator.canShare?.({ files: [ui.archivo] })) return aviso('Este navegador no permite compartir. Usa "Descargar imagen".');
    navigator.share({ files: [ui.archivo] })
      .then(() => S.cambiar(id, { set: { ultimo: L.hoy() }, historial: [nota('Se compartió una imagen de felicitación')] }).catch(fallo))
      .catch(e => { if (e.name !== 'AbortError') aviso('No se pudo compartir. Usa "Descargar imagen".'); });
  },
  descargar() {
    if (!ui.archivo) return;
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(ui.archivo), download: ui.archivo.name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  guardarNota(id) {
    const t = $('#textoNota').value.trim();
    if (!t) return;
    $('#textoNota').value = '';
    S.cambiar(id, { set: { ultimo: L.hoy() }, historial: [nota(t)] }).catch(fallo);
  },
  revisarLista() { ui.lista = $('#masiva').value; pintar(); },
  agregarLista() {
    const filas = clasificar(L.leerLista(ui.lista)).filter(f => !f.error);
    ui.lista = ''; $('#masiva').value = '';
    S.agregar(filas).catch(fallo);
    aviso(`Agregadas: ${filas.length}`);
    volver();
  },
  marcarTodas() { filtradas(baseLista).forEach(p => ui.marcadas.add(p.id)); pintar(); },
  asignarMarcadas() {
    if (!ui.marcadas.size) return aviso('Marca al menos una persona.');
    const email = $('#destino').value, n = ui.marcadas.size;
    if (!confirm(`¿Asignar ${n} personas a ${nombreC(email)}?`)) return;
    S.cambiarVarias([...ui.marcadas].map(id => reasignar(id, email))).catch(fallo);
    ui.marcadas.clear(); aviso(`Asignadas: ${n}`); volver();
  },
  otroReparto() { ui.reparto = L.repartir(activas(), consultoresActivos()); pintar(); },
  confirmarReparto() {
    const cambios = ui.reparto.map(x => reasignar(x.id, x.consultor));
    ui.reparto = null;
    S.cambiarVarias(cambios).catch(fallo);
    aviso(`Asignadas: ${cambios.length}`); volver();
  },
  desactivarP(id) {
    if (!confirm('¿Desactivar a esta persona? Su historial se conserva.')) return;
    S.cambiar(id, { set: { activo: false }, historial: [nota('Persona desactivada')] }).catch(fallo);
    location.replace('#/');
  },
  reactivar(id) { S.cambiar(id, { set: { activo: true }, historial: [nota('Persona reactivada')] }).catch(fallo); },
  alternarC(email) {
    const c = S.estado.consultores.find(x => x.email === email);
    const suyas = activas().filter(p => p.consultor === email);
    if (c.activo && !confirm(`¿Desactivar a ${c.nombre}? Ya no podrá entrar y sus ${suyas.length} personas quedarán sin asignar.`)) return;
    if (c.activo && suyas.length) S.cambiarVarias(suyas.map(p => reasignar(p.id, ''))).catch(fallo);
    S.guardarConsultor(email, { nombre: c.nombre, activo: !c.activo }).catch(fallo);
  },
  pdf: () => reporte(yo().admin ? 'Reporte general' : `Reporte de ${yo().nombre}`, activas(), yo().admin ? consultoresActivos() : S.estado.consultores),
  pdfConsultor: email => reporte(`Reporte de ${nombreC(email)}`, activas().filter(p => p.consultor === email), S.estado.consultores.filter(c => c.email === email)),
  excel: () => { try { excel(S.estado.personas, S.estado.consultores); } catch (e) { console.error(e); aviso('No se pudo crear el Excel.'); } }
};
function reporte(...args) {
  try { pdf(...args); } catch (e) { console.error(e); aviso('No se pudo crear el PDF. Revisa tu internet.'); }
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-accion],[data-filtro],[data-gen],[data-wa],[data-demo]');
  if (!t) return;
  const d = t.dataset;
  if (d.demo) return void S.entrar(d.demo);
  if (d.accion) return void A[d.accion](d.id, d.sem ?? d.res);
  if (d.filtro) { ui.filtro = d.filtro; return pintar(); }
  if (d.gen !== undefined) {
    const i = Number(d.gen), g = ui.borrador.gens;
    g[i] = alTocar(g[i], Number(d.k));
    return pintar();
  }
  // WhatsApp: se abre el enlace y se anota el contacto
  if (d.wa) {
    e.preventDefault();
    const u = new URL(t.href), p = S.estado.personas.find(x => x.id === d.wa);
    editarMensaje(u.searchParams.get('text') || '', p ? p.nombre : '').then(r => {
      if (!r) return;
      abrirWA(r, 'https://wa.me' + u.pathname + '?text=' + encodeURIComponent(r.texto));
      setTimeout(() => S.cambiar(d.wa, { set: { ultimo: L.hoy() }, historial: [nota('Se abrió WhatsApp para escribirle')] }).catch(fallo), 500);
    });
  }
});

// Deslizar a los lados sobre la lista cambia de pestaña
let toque = null;
document.addEventListener('touchstart', e => {
  const t = e.touches[0];
  toque = e.target.closest('#lista') && document.querySelector('.pestanas') ? { x: t.clientX, y: t.clientY } : null;
}, { passive: true });
document.addEventListener('touchend', e => {
  if (!toque) return;
  const t = e.changedTouches[0], dx = t.clientX - toque.x, dy = t.clientY - toque.y;
  toque = null;
  if (Math.abs(dx) < 70 || Math.abs(dy) > 45 || Math.abs(dx) < Math.abs(dy) * 2) return;
  const ks = L.PESTANAS.map(([k]) => k), i = ks.indexOf(ui.filtro), j = i + (dx < 0 ? 1 : -1);
  if (i < 0 || j < 0 || j >= ks.length) return;
  ui.filtro = ks[j]; pintar();
}, { passive: true });

document.addEventListener('input', e => {
  if (e.target.id === 'buscar') { ui.buscar = e.target.value; $('#lista').innerHTML = pintarLista(baseLista, modoMarcar); }
  if (e.target.id === 'masiva') ui.lista = '';
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'filtro') { ui.filtro = t.value; pintar(); }
  if (t.id === 'orden') { ui.orden = t.value; pintar(); }
  if (t.id === 'logro') { ui.logro.k = t.value; pintar(); }
  if (t.id === 'trato') { ui.trato[location.hash.split('/')[2]] = t.value; pintar(); }
  if (t.dataset.marca) {
    t.checked ? ui.marcadas.add(t.dataset.marca) : ui.marcadas.delete(t.dataset.marca);
    $('#cuantas').textContent = `${ui.marcadas.size} seleccionadas`;
  }
});

document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target.dataset.form;
  if (f === 'consultor') {
    const email = $('#correo').value.trim().toLowerCase(), nombre = $('#nombre').value.trim();
    if (!nombre) return aviso('Escribe el nombre.');
    if (email === ADMIN_EMAIL.toLowerCase()) aviso('Ese es tu correo de administrador; igual podrás asignarte personas.');
    S.guardarConsultor(email, { nombre, activo: true }).catch(fallo);
    return volver();
  }
  if (f === 'editarConsultor') {
    const antes = e.target.dataset.id, email = $('#correo').value.trim().toLowerCase(), nombre = $('#nombre').value.trim();
    if (!nombre) return aviso('Escribe el nombre.');
    const c = S.estado.consultores.find(x => x.email === antes);
    if (email === antes) { S.guardarConsultor(email, { nombre, activo: c.activo }).catch(fallo); return volver(); }
    if (S.estado.consultores.some(x => x.email === email)) return aviso('Ya hay un consultor con ese correo.');
    const suyas = S.estado.personas.filter(p => p.consultor === antes);
    // Primero se crea el nuevo y se pasan las personas; al final se borra el anterior
    S.guardarConsultor(email, { nombre, activo: c.activo })
      .then(() => S.cambiarVarias(suyas.map(p => ({ id: p.id, set: { consultor: email } }))))
      .then(() => S.borrarConsultor(antes)).catch(fallo);
    aviso('Consultor actualizado');
    return location.replace('#/consultores');
  }
  const d = datosFormulario();
  if (!d) return;
  if (f === 'una') {
    S.agregar([d]).catch(fallo);
    e.target.reset();
    return aviso(`${d.nombre} fue agregado`);
  }
  const id = e.target.dataset.id, p = S.estado.personas.find(x => x.id === id);
  const { consultor, ...set } = d;
  const c = consultor !== p.consultor ? reasignar(id, consultor) : { set: {} };
  S.cambiar(id, { ...c, set: { ...c.set, ...set } }).catch(fallo);
  volver();
});

// Gesto / botón "atrás" del teléfono: cada pantalla queda en el historial
let indice = history.state?.i ?? 0;
history.replaceState({ i: indice }, '');
pasos = indice;
addEventListener('hashchange', () => {
  if (history.state?.i === undefined) history.replaceState({ i: indice + 1 }, '');
  indice = pasos = history.state.i;
  pintar();
});
addEventListener('online', pintar);
addEventListener('offline', pintar);
// Actualiza las alertas si la app quedó abierta de un día para otro
document.addEventListener('visibilitychange', () => { if (!document.hidden) pintar(); });

crearStore(pintar, fallo).then(s => { S = s; pintar(); })
  .catch(e => { console.error(e); $('#vista').innerHTML = '<p class="vacio">No se pudo conectar. Revisa tu internet y vuelve a abrir.</p>'; });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
