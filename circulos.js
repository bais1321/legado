// Un círculo por persona, agrupados por generación (lo usan conversos y miembros)
// n = marcados, max = total. attr(k) = atributos del botón; sin attr es solo lectura
export function circulos(n, max, attr) {
  const uno = (k) => {
    const cls = `cir${k <= n ? " on" : ""}`;
    return attr
      ? `<button type="button" class="${cls}" ${attr(k)} aria-pressed="${k <= n}" aria-label="Persona ${k} de ${max}">${k}</button>`
      : `<span class="${cls}">${k}</span>`;
  };
  const todos = Array.from({ length: max }, (_, i) => uno(i + 1));
  // Desde 8 personas se separan en dos lados (como en el árbol: mamá y papá)
  const lados = max > 4 ? [todos.slice(0, max / 2), todos.slice(max / 2)] : [todos];
  return `<div class="circ${max > 4 ? " lados" : ""}" style="--col:${Math.min(max, 4)}">${lados.map((l) => `<div>${l.join("")}</div>`).join("")}</div>`;
}
// Tocar un círculo marca hasta ahí; tocar el último marcado lo quita
export const alTocar = (n, k) => (n === k ? k - 1 : k);
