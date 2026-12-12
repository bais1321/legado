// Reportes en PDF y respaldo en Excel
import { NOMBRE_APP } from './config.js';
import * as L from './logic.js';

const NEGRO = [14, 9, 11], ROJO = [224, 11, 44], ROSA = [255, 154, 166], GRIS = [232, 226, 228];

function barra(doc, y, etiqueta, partes, total, texto) {
  doc.setFontSize(9).setTextColor(40).text(etiqueta, 14, y + 4);
  doc.setFillColor(...GRIS).rect(60, y, 100, 5, 'F');
  let x = 60;
  for (const [n, color] of partes) {
    const w = total ? n * 100 / total : 0;
    if (w) doc.setFillColor(...color).rect(x, y, w, 5, 'F');
    x += w;
  }
  doc.text(texto, 164, y + 4);
  return y + 8;
}

export function pdf(titulo, personas, consultores) {
  const doc = new window.jspdf.jsPDF();
  const r = L.resumen(personas);
  const nombreC = e => consultores.find(c => c.email === e)?.nombre || 'Sin asignar';
  doc.setFillColor(...NEGRO).rect(0, 0, 210, 27, 'F');
  doc.setFillColor(...ROJO).rect(0, 27, 210, 1.5, 'F');
  doc.setFontSize(17).setTextColor(255).text(titulo, 14, 14);
  doc.setFontSize(9).setTextColor(...ROSA).text(`${NOMBRE_APP} · ${L.fecha(L.hoy())}`, 14, 21);
  doc.setFontSize(10).setTextColor(40).text(
    `Personas: ${r.total}   Avance promedio: ${r.promedio}%   Con meta: ${r.conmeta}   Por vencer: ${r.porvencer}   Vencidas: ${r.vencida}`, 14, 32);
  let y = 38;
  y = barra(doc, y, 'Cumplieron', [[r.cumplio, ROJO]], r.total, String(r.cumplio));
  y = barra(doc, y, 'Avanzando', [[r.avanzando, ROSA]], r.total, String(r.avanzando));
  y = barra(doc, y, 'Sin avance', [[r.sin, [150, 160, 170]]], r.total, String(r.sin));
  doc.setFontSize(12).setTextColor(...ROJO).text('Por generación (rojo: completa, rosado: en proceso)', 14, y + 8);
  y += 12;
  L.porGeneracion(personas).forEach((g, i) => {
    y = barra(doc, y, `${i + 1}. ${i ? L.GEN[i] : 'La persona'}`, [[g.completa, ROJO], [g.proceso, ROSA]], r.total, `${g.completa} / ${g.proceso}`);
  });
  const tabla = (head, body) => {
    doc.autoTable({ startY: y + 6, head: [head], body, styles: { fontSize: 8 }, headStyles: { fillColor: NEGRO } });
    y = doc.lastAutoTable.finalY;
  };
  if (consultores.length > 1) {
    tabla(['Consultor', 'Personas', 'Avance', 'Este mes', 'Metas a tiempo', 'Vencidas'],
      consultores.map(c => ({ c, r: L.resumen(personas.filter(p => p.consultor === c.email)) }))
        .sort((a, b) => b.r.promedio - a.r.promedio)
        .map(({ c, r }) => [c.nombre, r.total, r.promedio + '%', (r.mes > 0 ? '+' : '') + r.mes + '%', r.puntualidad === null ? '—' : r.puntualidad + '%', r.vencida]));
  }
  tabla(['Persona', 'Consultor', 'Gen. completas', 'Avance', 'Estado', 'Meta'],
    L.ordenar(personas).map(p => [L.nombreDe(p), nombreC(p.consultor), `${L.completas(p.gens)}/5`, L.porcentaje(p.gens) + '%',
      L.ESTADOS[L.estado(p)], p.meta ? `${L.fecha(p.meta.fecha)}${L.alerta(p).tipo === 'vencida' ? ' (vencida)' : ''}` : '—']));
  doc.save(`reporte-${L.hoy()}.pdf`);
}

export function excel(personas, consultores) {
  const X = window.XLSX, libro = X.utils.book_new();
  const hoja = (nombre, filas) => X.utils.book_append_sheet(libro, X.utils.json_to_sheet(filas), nombre);
  const nombreC = e => consultores.find(c => c.email === e)?.nombre || '';
  hoja('Personas', personas.map(p => ({
    Nombre: p.nombre, Apellido: p.apellido, WhatsApp: p.telefono, Consultor: nombreC(p.consultor), Activa: p.activo ? 'Sí' : 'No',
    ...Object.fromEntries(p.gens.map((n, i) => [`Gen ${i + 1} (de ${L.MAX[i]})`, n])),
    'Avance %': L.porcentaje(p.gens), Estado: L.ESTADOS[L.estado(p)], 'Fecha meta': p.meta ? L.fecha(p.meta.fecha) : '',
    'Último seguimiento': L.fecha(p.ultimo)
  })));
  hoja('Historial', personas.flatMap(p => p.historial.map(h => ({ Persona: L.nombreDe(p), Fecha: L.fecha(h.f), Detalle: h.t, Autor: h.a }))));
  hoja('Consultores', consultores.map(c => ({ Nombre: c.nombre, Correo: c.email, Activo: c.activo ? 'Sí' : 'No' })));
  X.writeFile(libro, `respaldo-${L.hoy()}.xlsx`);
}
