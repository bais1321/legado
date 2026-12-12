import { CODIGO_PAIS, DIAS_POR_VENCER, DIAS_SIN_SEGUIMIENTO } from './config.js';

export const MAX = [1, 2, 4, 8, 16];
export const GEN = ['Tú (la persona)', 'Padres', 'Abuelos', 'Bisabuelos', 'Tatarabuelos'];

const dos = n => String(n).padStart(2, '0');
export const hoy = (d = new Date()) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
const utc = s => { const [a, m, d] = s.split('-').map(Number); return Date.UTC(a, m - 1, d); };
export const dias = (desde, hasta) => Math.round((utc(hasta) - utc(desde)) / 864e5);
export const sumarDias = (s, n) => new Date(utc(s) + n * 864e5).toISOString().slice(0, 10);
export const fecha = s => s ? s.slice(0, 10).split('-').reverse().join('/') : '';

export const completas = g => g.filter((n, i) => n >= MAX[i]).length;
// Cada generación vale 20 %, aunque tenga más personas
export const porcentaje = g => Math.round(g.reduce((s, n, i) => s + Math.min(n, MAX[i]) / MAX[i], 0) * 20);
export const estado = p => completas(p.gens) === 5 ? 'cumplio' : p.gens.some(n => n > 0) ? 'avanzando' : 'sin';
export const ESTADOS = { sin: 'Sin avance', avanzando: 'Avanzando', cumplio: 'Cumplió' };

export function alerta(p) {
  if (!p.meta) return null;
  const faltan = dias(hoy(), p.meta.fecha);
  if (faltan < 0) return { tipo: 'vencida', color: 'rojo', faltan, texto: `Meta vencida hace ${-faltan} d` };
  if (faltan <= DIAS_POR_VENCER) return { tipo: 'porvencer', color: 'amarillo', faltan, texto: faltan === 0 ? 'La meta vence hoy' : `Vence en ${faltan} d` };
  return { tipo: 'entiempo', color: 'verde', faltan, texto: `Meta: ${fecha(p.meta.fecha)}` };
}

export const diasSinSeguimiento = p => Math.max(0, dias(p.ultimo || p.creado, hoy()));
export const olvidada = p => estado(p) !== 'cumplio' && diasSinSeguimiento(p) >= DIAS_SIN_SEGUIMIENTO;
export const avanceMes = p => p.mes && p.mes.clave === hoy().slice(0, 7) ? porcentaje(p.gens) - p.mes.inicio : 0;

export const FILTROS = {
  todas: ['Todas', () => true],
  sin: ['Sin avance', p => estado(p) === 'sin'],
  avanzando: ['Avanzando', p => estado(p) === 'avanzando'],
  cumplio: ['Cumplieron', p => estado(p) === 'cumplio'],
  conmeta: ['Con meta', p => !!p.meta],
  porvencer: ['Por vencer', p => alerta(p)?.tipo === 'porvencer'],
  vencida: ['Vencidas', p => alerta(p)?.tipo === 'vencida'],
  sinmeta: ['Sin meta', p => !p.meta && estado(p) !== 'cumplio'],
  olvidada: ['Sin seguimiento', olvidada],
  sinasignar: ['Sin asignar', p => !p.consultor]
};

export function resumen(lista) {
  const r = { total: lista.length };
  for (const k in FILTROS) if (k !== 'todas') r[k] = lista.filter(FILTROS[k][1]).length;
  r.promedio = lista.length ? Math.round(lista.reduce((s, p) => s + porcentaje(p.gens), 0) / lista.length) : 0;
  r.mes = lista.length ? Math.round(lista.reduce((s, p) => s + avanceMes(p), 0) / lista.length) : 0;
  const aTiempo = lista.reduce((s, p) => s + (p.metasCumplidas || 0), 0);
  // Una meta vencida que aún no se reemplaza también cuenta como no cumplida
  const falladas = lista.reduce((s, p) => s + (p.metasTarde || 0) + (p.metasVencidas || 0), 0) + r.vencida;
  r.puntualidad = aTiempo + falladas ? Math.round(aTiempo * 100 / (aTiempo + falladas)) : null;
  return r;
}

export const porGeneracion = lista => MAX.map((max, i) => ({
  completa: lista.filter(p => p.gens[i] >= max).length,
  proceso: lista.filter(p => p.gens[i] > 0 && p.gens[i] < max).length,
  pendiente: lista.filter(p => !p.gens[i]).length
}));

const urgencia = p => ({ vencida: 0, porvencer: 1 })[alerta(p)?.tipo] ?? (estado(p) === 'cumplio' ? 3 : 2);
export const nombreDe = p => `${p.nombre} ${p.apellido}`.trim();
export const ordenar = lista => [...lista].sort((a, b) => urgencia(a) - urgencia(b) || nombreDe(a).localeCompare(nombreDe(b), 'es'));
export const normal = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function telefono(texto) {
  const t = String(texto || '').trim();
  let n = t.replace(/\D/g, '');
  if (n.startsWith('00')) n = n.slice(2);
  else if (!t.startsWith('+') && n.length === 8) n = CODIGO_PAIS + n;
  return n.length >= 10 && n.length <= 15 ? n : '';
}

function partirNombre(completo) {
  const w = completo.trim().split(/\s+/);
  const corte = w.length >= 4 ? 2 : 1;
  return [w.slice(0, corte).join(' '), w.slice(corte).join(' ')];
}

// Acepta: "Nombre, Apellido, Teléfono" (o pegado desde Excel) y "Nombre Apellido 55551234"
export function leerLista(texto) {
  return texto.split('\n').map(l => l.trim()).filter(Boolean).map(linea => {
    let c = linea.split(/[\t,;]/).map(x => x.trim()).filter(Boolean);
    if (c.length === 1) {
      const m = linea.match(/^(.*?)[\s:-]+(\+?[\d\s()-]{8,})$/);
      if (m) c = [m[1], m[2]];
    }
    const tel = telefono(c.at(-1));
    const partes = c.slice(0, -1);
    const [nombre, apellido] = partes.length >= 2 ? [partes[0], partes.slice(1).join(' ')] : partirNombre(partes[0] || '');
    return { linea, nombre, apellido, telefono: tel, ok: !!(nombre && apellido && tel) };
  });
}

// Reparte las personas sin asignar, dando siempre a quien tiene menos
export function repartir(personas, consultores) {
  const carga = new Map(consultores.map(c => [c.email, personas.filter(p => p.consultor === c.email).length]));
  const libres = personas.filter(p => !p.consultor);
  for (let i = libres.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [libres[i], libres[j]] = [libres[j], libres[i]];
  }
  if (!carga.size) return [];
  return libres.map(p => {
    const min = Math.min(...carga.values());
    const opciones = [...carga].filter(([, n]) => n === min);
    const [email] = opciones[Math.floor(Math.random() * opciones.length)];
    carga.set(email, min + 1);
    return { id: p.id, consultor: email };
  });
}

export function mensaje(p, quien) {
  const a = alerta(p);
  const saludo = `Hola ${p.nombre}, ¿cómo estás? Te saluda ${quien}. `;
  const g = p.meta ? `la generación ${p.meta.gen} (${GEN[p.meta.gen - 1] === GEN[0] ? 'tus datos' : GEN[p.meta.gen - 1].toLowerCase()})` : '';
  if (estado(p) === 'cumplio') return saludo + '¡Felicidades! Completaste tus 5 generaciones en FamilySearch. 🎉';
  if (a?.tipo === 'vencida') return saludo + `La fecha de tu meta de completar ${g} en FamilySearch era el ${fecha(p.meta.fecha)}. ¿Te ayudo y ponemos una nueva fecha?`;
  if (a?.tipo === 'porvencer') return saludo + `Te recuerdo que tu meta de completar ${g} en FamilySearch vence el ${fecha(p.meta.fecha)}. ¿Necesitas ayuda?`;
  if (a) return saludo + `Tu meta es completar ${g} en FamilySearch antes del ${fecha(p.meta.fecha)}. ¡Tú puedes!`;
  return saludo + '¿Qué te parece si ponemos una meta para avanzar en tu historia familiar en FamilySearch?';
}
