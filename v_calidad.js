(function () {
  const el = TB.el;
  dash.draw('pruebas-chart', (box) => {
    const d = dash.data('pruebas');
    if (TB.vacio(box, TB.st(d))) return;
    const rows = d.data.filter((r) => r.total !== null && r.total !== undefined);
    if (!rows.length) { box.replaceChildren(el('p', { class: 'tb-nada' }, 'Todavía no hay corridas anotadas.')); return; }
    TB.barras(box, rows, {
      aria: 'Pruebas que pasan y fallan en cada corrida',
      relleno: 0.5,
      etiqueta: (r) => TB.dia(r.fecha),
      total: (r) => TB.num(r.total),
      series: [
        { v: (r) => r.correctas, color: 'var(--color-ok)', tip: (r) => TB.fecha(r.fecha) + ': pasan ' + TB.num(r.correctas) + ' de ' + TB.num(r.total) },
        { v: (r) => r.fallan, color: 'var(--color-bad)', tip: (r) => TB.fecha(r.fecha) + ': fallan ' + TB.num(r.fallan) },
      ],
    });
  });
  dash.draw('fallas', (ul) => {
    const d = dash.data('pruebas_fallas');
    if (TB.vacio(ul, TB.st(d))) return;
    if (!d.data.length) { ul.replaceChildren(el('li', { class: 'tb-nada' }, 'Ninguna: pasaron todas.')); return; }
    ul.replaceChildren(...d.data.map((f, i) => el('li', null, TB.chip('grave', null, 'falla'), el('span', { class: 'tb-mono', 'data-source': 'pruebas_fallas', 'data-field': 'prueba', 'data-row': String(i) }, f.prueba))));
  });
  dash.draw('t-rendimiento', (tb) => {
    const d = dash.data('rendimiento');
    if (TB.vacio(tb, TB.st(d))) return;
    TB.filas(tb, d.data, [
      { f: 'fecha', tipo: 'fecha', cls: 'tb-nowrap' },
      { f: 'escena' },
      { f: 'fps', tipo: 'fps', cls: 'tb-n' },
      { f: 'triangulos', cls: 'tb-n', fmt: (v, r) => el('span', { style: r.tope_triangulos && v > r.tope_triangulos ? 'color:var(--color-bad)' : null }, TB.corto(v)) },
      { f: 'mallas', cls: 'tb-n', fmt: (v, r) => el('span', { style: r.tope_mallas && v > r.tope_mallas ? 'color:var(--color-bad)' : null }, TB.num(v)) },
      { f: 'fuente', cls: 'tb-muted' },
    ], { vacio: 'Todavía no hay mediciones.' });
  });
  dash.draw('t-revisiones', (tb) => {
    const d = dash.data('revisiones');
    if (TB.vacio(tb, TB.st(d))) return;
    TB.filas(tb, d.data, [
      { f: 'fecha', tipo: 'dia', cls: 'tb-nowrap' },
      { f: 'alcance', fmt: (v, r) => el('span', null, v, el('br'), el('span', { class: 'tb-muted' }, r.agente)) },
      { f: 'veredicto', fmt: (v) => TB.chip(v) },
      { f: 'hallazgos', tipo: 'num', cls: 'tb-n' },
    ], { vacio: 'Todavía no hay revisiones.' });
  });
  let filtro = 'abiertos';
  document.querySelectorAll('#errores-filtro button').forEach((b) => b.addEventListener('click', () => {
    filtro = b.getAttribute('data-filtro');
    document.querySelectorAll('#errores-filtro button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    dash.draw('t-errores');
  }));
  const GRAV = { grave: 0, molesta: 1, menor: 2 };
  const ABIERTOS = ['abierto', 'sin_confirmar'];
  dash.draw('t-errores', (tb) => {
    const d = dash.data('errores');
    if (TB.vacio(tb, TB.st(d))) return;
    const rows = d.data.filter((e) => filtro === 'todos' || (filtro === 'abiertos' ? ABIERTOS.includes(e.estado) : !ABIERTOS.includes(e.estado)))
      .sort((a, b) => (GRAV[a.gravedad] ?? 3) - (GRAV[b.gravedad] ?? 3));
    TB.filas(tb, rows, [
      { f: 'gravedad', fmt: (v) => TB.chip(v) },
      { f: 'titulo' },
      { f: 'estado', fmt: (v) => TB.chip(v) },
      { f: 'etapa', cls: 'tb-n', fmt: (v) => v || '—' },
      { f: 'depto', fmt: (v) => el('span', { class: 'tb-quien' }, TB.punto(v), v) },
    ], { vacio: 'No hay errores en esta lista.' });
  });
})();
