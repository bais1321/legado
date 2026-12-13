// Iconos y gráficas dibujadas en SVG (sin librerías)
const trazo = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONO = {
  personas: trazo('<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 010 8M18 15c3 1 4 3 4 6"/>'),
  consultores: trazo('<circle cx="12" cy="7" r="4"/><path d="M4 21c0-4 4-7 8-7s8 3 8 7M9 18l2 2 4-4"/>'),
  estadisticas: trazo('<path d="M4 20V11M10 20V4M16 20v-7M22 20H2"/>'),
  avanzando: trazo('<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'),
  sin: trazo('<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>'),
  cumplio: trazo('<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>'),
  conmeta: trazo('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>'),
  porvencer: trazo('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>'),
  vencida: trazo('<path d="M12 3l10 18H2zM12 10v5M12 18h.01"/>')
};

export const medidor = partes => `<div class="medidor">${partes.map(([w, c]) => `<i style="width:${w}%;background:${c}"></i>`).join('')}</div>`;

export function anillo(partes, centro, etiqueta) {
  const total = partes.reduce((s, [, n]) => s + n, 0);
  let inicio = 0;
  const arcos = partes.map(([, n, color]) => {
    const w = total ? n * 100 / total : 0;
    const a = w ? `<circle cx="21" cy="21" r="15.915" fill="none" stroke="${color}" stroke-width="5" stroke-dasharray="${w} ${100 - w}" stroke-dashoffset="${25 - inicio}"/>` : '';
    inicio += w;
    return a;
  }).join('');
  return `<div class="anillo"><svg viewBox="0 0 42 42" role="img" aria-label="${partes.map(([t, n]) => `${t}: ${n}`).join(', ')}">
    <circle cx="21" cy="21" r="15.915" fill="none" stroke="#8884" stroke-width="5"/>${arcos}
    <text x="21" y="21.5" text-anchor="middle" fill="currentColor" font-size="7.5" font-weight="800">${centro}</text>
    <text x="21" y="26.5" text-anchor="middle" fill="#a89da1" font-size="3.2">${etiqueta}</text></svg>
    <div>${partes.map(([t, n, c]) => `<div class="leyenda"><i style="background:${c}"></i>${t} <b>${n}</b></div>`).join('')}</div></div>`;
}

// valores: [[etiqueta, número], …]
export function area(valores) {
  const max = Math.max(1, ...valores.map(v => v[1]));
  const x = i => 22 + i * 316 / (valores.length - 1), y = n => 108 - n * 90 / max;
  const linea = valores.map(([, n], i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(n).toFixed(1)}`).join(' ');
  return `<svg class="area" viewBox="0 0 360 130" role="img" aria-label="${valores.map(([t, n]) => `${t}: ${n}`).join(', ')}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e00b2c" stop-opacity=".65"/><stop offset="1" stop-color="#e00b2c" stop-opacity="0"/></linearGradient></defs>
    <path d="${linea} L338 108 L22 108 Z" fill="url(#g)"/><path d="${linea}" fill="none" stroke="#ff3b57" stroke-width="2.5" stroke-linejoin="round"/>
    <text x="2" y="${y(max) + 3}" fill="#a89da1" font-size="9">${max}</text><text x="8" y="111" fill="#a89da1" font-size="9">0</text>
    ${valores.map(([t], i) => i % 2 ? '' : `<text x="${x(i)}" y="124" text-anchor="middle" fill="#a89da1" font-size="9">${t}</text>`).join('')}</svg>`;
}
