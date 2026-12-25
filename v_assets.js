(function () {
  const el = TB.el;
  dash.draw('assets-barras', (box) => {
    const d = dash.data('assets_tipos');
    if (TB.vacio(box, TB.st(d))) return;
    const max = Math.max(1, ...d.data.map((r) => +r.cantidad || 0));
    box.replaceChildren(...d.data.map((r) => el('div', { class: 'tb-hbar' }, el('span', null, r.tipo),
      el('div', { class: 'tb-bar', 'data-tip': r.tipo + ': ' + TB.num(r.cantidad) }, el('span', { class: 'tb-seg', style: 'flex:0 0 ' + (100 * (+r.cantidad || 0)) / max + '%;background:' + dash.colors[0] })),
      el('span', { class: 'tb-n', 'data-source': 'assets_tipos', 'data-field': 'cantidad', 'data-where': 'tipo=' + TB.enc(r.tipo) }, TB.num(r.cantidad)))));
    TB.tips(box);
  });
  dash.draw('t-assets-tipos', (tb) => {
    const d = dash.data('assets_tipos');
    if (TB.vacio(tb, TB.st(d))) return;
    TB.filas(tb, d.data, [{ f: 'tipo' }, { f: 'tamano_mb', tipo: 'mb', cls: 'tb-n' }, { f: 'nuevos_7d', tipo: 'num', cls: 'tb-n' }, { f: 'registrados', tipo: 'num', cls: 'tb-n' }]);
  });
  dash.draw('t-assets-recientes', (tb) => {
    const d = dash.data('assets_recientes');
    if (TB.vacio(tb, TB.st(d))) return;
    TB.filas(tb, d.data.slice(0, 60), [
      { f: 'ruta', fmt: (v) => el('span', { class: 'tb-mono' }, String(v).replace(/^src\/Assets\//, '')) },
      { f: 'tipo' },
      { f: 'fecha', tipo: 'dia', cls: 'tb-nowrap' },
      { f: 'registrado', fmt: (v) => TB.chip(v) },
    ]);
  });
  let q = '';
  document.querySelectorAll('#texturas-buscar').forEach((inp) => inp.addEventListener('input', () => { q = inp.value.trim().toLowerCase(); dash.draw('texturas'); }));
  const segura = (s) => typeof s === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
  dash.draw('texturas', (box) => {
    const d = dash.data('texturas');
    if (TB.vacio(box, TB.st(d))) return;
    const rows = d.data.filter((t) => !q || String(t.nombre).toLowerCase().includes(q));
    if (!rows.length) { box.replaceChildren(el('p', { class: 'tb-nada' }, 'Ninguna textura con ese nombre.')); return; }
    box.replaceChildren(...rows.map((t) => el('figure', { class: 'tb-tex', style: 'margin:0' },
      segura(t.img) ? el('img', { src: t.img, alt: t.nombre, loading: 'lazy' }) : null,
      el('figcaption', { 'data-source': 'texturas', 'data-field': 'nombre', 'data-where': 'nombre=' + TB.enc(t.nombre) }, String(t.nombre).replace(/_/g, ' ')))));
  });
})();
