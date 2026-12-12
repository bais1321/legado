// Imagen y textos de felicitación
import { NOMBRE_APP } from './config.js';
import * as L from './logic.js';

const ORDINAL = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta'];
const DE = ['tus datos', 'tus padres', 'tus abuelos', 'tus bisabuelos', 'tus tatarabuelos'];

// Logros disponibles según lo que la persona lleva guardado
export function logros(p) {
  if (L.estado(p) === 'cumplio') return [['todas', 'Las 5 generaciones']].concat(p.gens.map((_, i) => [String(i), `Generación ${i + 1}`]));
  const hechas = p.gens.map((n, i) => n >= L.MAX[i] ? [String(i), `Generación ${i + 1} completa`] : null).filter(Boolean).reverse();
  return L.estado(p) === 'sin' ? [] : [...hechas, ['avance', 'Por haber avanzado']];
}

export function textos(p, logro, trato) {
  const quien = `${trato} ${L.nombreDe(p)}`;
  if (logro === 'todas') return { quien, motivo: 'Te felicitamos por haber completado las cinco generaciones de tu árbol genealógico.', cierre: '¡Gracias por tu esfuerzo y dedicación!' };
  const motivo = logro === 'avance'
    ? 'Te felicitamos por haber avanzado en tu árbol genealógico.'
    : `Te felicitamos por haber completado la ${ORDINAL[logro]} generación (${DE[logro]}) de tu árbol genealógico.`;
  return { quien, motivo, cierre: L.estado(p) === 'cumplio' ? '¡Gracias por tu esfuerzo y dedicación!' : 'Te invitamos a seguir adelante. ¡Tú puedes!' };
}

export function dibujar(canvas, p, logro, trato) {
  const t = textos(p, logro, trato), c = canvas.getContext('2d'), W = 1080;
  canvas.width = W; canvas.height = 1350;
  const circulo = (x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, 1350);
  const brillo = c.createRadialGradient(540, 200, 20, 540, 200, 760);
  brillo.addColorStop(0, '#ffe3e7'); brillo.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = brillo; c.fillRect(0, 0, W, 1350);
  c.strokeStyle = '#7a1b2c'; c.lineWidth = 4; c.strokeRect(48, 48, W - 96, 1254);

  // Arbolito genealógico
  const puntos = [[540, 330], [440, 240], [640, 240], [385, 145], [495, 145], [585, 145], [695, 145]];
  c.strokeStyle = '#8a4a55'; c.lineWidth = 8;
  [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]].forEach(([a, b]) => { c.beginPath(); c.moveTo(...puntos[a]); c.lineTo(...puntos[b]); c.stroke(); });
  puntos.forEach(([x, y], i) => circulo(x, y, i ? 28 : 36, i ? '#111111' : '#e00b2c'));

  // Escribe un texto centrado, en varias líneas y reduciendo la letra si no cabe
  const escribir = (texto, y, tam, color, peso = '400') => {
    const fuente = () => c.font = `${peso} ${tam}px system-ui, -apple-system, Roboto, sans-serif`;
    fuente();
    while (tam > 24 && texto.split(' ').some(w => c.measureText(w).width > 860)) { tam -= 2; fuente(); }
    c.fillStyle = color; c.textAlign = 'center';
    let linea = '';
    for (const w of texto.split(' ')) {
      const prueba = linea ? `${linea} ${w}` : w;
      if (c.measureText(prueba).width > 860 && linea) { c.fillText(linea, 540, y); y += tam * 1.3; linea = w; }
      else linea = prueba;
    }
    c.fillText(linea, 540, y);
    return y + tam * 1.3;
  };
  escribir('¡Felicidades!', 500, 108, '#ff2b49', '800');
  let y = escribir(t.quien, 615, 56, '#111111', '700');
  y = escribir(t.motivo, y + 40, 44, '#333333');
  escribir(t.cierre, y + 40, 42, '#b50d26', '600');

  p.gens.forEach((n, i) => {
    const x = 260 + i * 140, lleno = n >= L.MAX[i];
    circulo(x, 1135, 44, lleno ? '#e00b2c' : n ? '#ff9aa6' : '#2d2528');
    c.fillStyle = lleno ? '#fff' : n ? '#3a0710' : '#a89da1'; c.font = '700 40px system-ui, sans-serif'; c.textAlign = 'center';
    c.fillText(String(i + 1), x, 1149);
  });
  escribir('Tus 5 generaciones', 1225, 30, '#a89da1');
  escribir(NOMBRE_APP, 1265, 26, '#a89da1');
}
