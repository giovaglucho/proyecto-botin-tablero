(function () {
  const el = TB.el;
  const NS = 'http://www.w3.org/2000/svg';
  const ESTADOS = [['igual', 'Igual', 'var(--color-ok)'], ['parecido', 'Parecido', '#6cc04a'], ['distinto', 'Distinto', 'var(--color-warn)'], ['roto', 'Roto', 'var(--color-bad)'], ['falta', 'Falta', 'color-mix(in srgb,var(--color-fg) 22%,transparent)']];
  const col = (p) => (p >= 60 ? 'var(--color-ok)' : p >= 30 ? 'var(--color-warn)' : 'var(--color-bad)');
  const dias = (s) => Math.max(0, Math.round((Date.now() - new Date(s + (String(s).length === 10 ? 'T12:00:00' : ''))) / 86400000));
  const COLORES = ['#4e8ff7', '#e8c33d', '#2fb39a', '#f08a3c', '#e0559a', '#6cc04a', '#9a7cf0', '#e5604f'];

  dash.draw('kn-kpis', (box) => {
    const a = dash.data('documentos'), h = dash.data('historia'), m = dash.data('memoria'), c = dash.data('capas'), p = dash.data('parecido');
    if (TB.vacio(box, TB.st(a, h, m, c, p))) return;
    const lineas = c.data.reduce((n, x) => n + (+x.lineas || 0), 0), pts = p.data.filter((x) => x.grupo === 'estado').reduce((n, x) => n + x.puntos, 0);
    const k = (t, n, sub) => el('article', { class: 'tb-card' }, el('h3', { class: 'tb-kpi-label' }, t), el('p', { class: 'tb-kpi-num' }, n), el('p', { class: 'tb-kpi-sub' }, sub));
    box.replaceChildren(k('Documentos', TB.num(a.data.length), TB.num(a.data.filter((x) => dias(x.actualizado) <= 3).length) + ' cambiaron en los últimos 3 días'),
      k('Puntos de parecido', TB.num(pts), 'cosas concretas que se miden'),
      k('Líneas de código del juego', TB.corto(lineas), TB.num(c.data.reduce((n, x) => n + (+x.archivos || 0), 0)) + ' archivos en ' + c.data.length + ' capas'),
      k('Decisiones y memorias', TB.num(h.data.length) + ' · ' + TB.num(m.data.length), 'decisiones tomadas · cosas que Claude recuerda'));
  });

  dash.draw('kn-parecido', (box) => {
    const d = dash.data('parecido'), pe = dash.data('parecido_peores');
    if (TB.vacio(box, TB.st(d, pe))) return;
    const est = d.data.filter((x) => x.grupo === 'estado'), tot = est.reduce((n, x) => n + x.puntos, 0) || 1;
    const areas = d.data.filter((x) => x.grupo === 'area'), momentos = d.data.filter((x) => x.grupo === 'momento');
    const barra = el('div', { class: 'tb-seg-barra', style: 'height:16px' }, ESTADOS.map(([k, t, c]) => { const n = (est.find((x) => x.id === k) || {}).puntos || 0; return n ? el('span', { style: 'flex:' + n + ';background:' + c, title: t + ': ' + n }) : null; }));
    const leyenda = el('div', { class: 'tb-leyenda' }, ESTADOS.map(([k, t, c]) => el('span', null, el('i', { class: 'tb-dot', style: 'background:' + c }), t + ' ' + ((est.find((x) => x.id === k) || {}).puntos || 0))));
    const tarjeta = (a) => el('div', { class: 'tb-area', title: a.nombre },
      el('div', { class: 'tb-area-pct', style: 'color:' + col(a.pct) }, TB.num(a.pct, 0) + '%'),
      el('b', { class: 'tb-area-n' }, a.nombre.split(/[:,]/)[0]),
      el('div', { class: 'tb-hb-b' }, el('span', { style: 'width:' + Math.max(1, a.pct) + '%;background:' + col(a.pct) })),
      el('span', { class: 'tb-muted' }, a.puntos + ' puntos · jugado ' + TB.num(a.comprobado_pct, 0) + '%'));
    const ord = { falta: 'Falta', roto: 'Roto', distinto: 'Distinto', parecido: 'Parecido', igual: 'Igual' };
    box.replaceChildren(barra, leyenda,
      el('h3', { class: 'tb-sub' }, 'Por momento de juego'),
      el('div', { class: 'tb-areas' }, momentos.map(tarjeta)),
      el('h3', { class: 'tb-sub' }, 'Por área'),
      el('div', { class: 'tb-areas' }, areas.slice().sort((x, y) => x.pct - y.pct).map(tarjeta)),
      el('h3', { class: 'tb-sub' }, 'Lo que más suma si se arregla'),
      el('ul', { class: 'tb-lista' }, pe.data.map((p) => el('li', null, TB.chip(p.estado === 'falta' || p.estado === 'roto' ? 'mal' : 'atención', null, ord[p.estado]),
        el('span', { class: 'tb-cuerpo' }, p.tema, el('span', { class: 'tb-muted' }, p.id + ' · ' + p.area + (p.comprobado === 'codigo' ? ' · solo leído en el código' : ''))),
        el('b', { class: 'tb-suma' }, '+' + TB.num(p.suma, 1))))));
  });

  dash.draw('capas-barra', (box) => {
    const d = dash.data('capas');
    if (TB.vacio(box, TB.st(d))) return;
    const tot = d.data.reduce((n, x) => n + (+x.lineas || 0), 0) || 1;
    box.replaceChildren(el('div', { class: 'tb-seg-barra', style: 'height:22px' }, d.data.map((c, i) => el('span', { style: 'flex:' + Math.max(1, c.lineas) + ';background:' + COLORES[i % 8], title: c.capa + ': ' + TB.num(c.lineas) + ' líneas' }))),
      el('div', { class: 'tb-leyenda' }, d.data.map((c, i) => el('span', null, el('i', { class: 'tb-dot', style: 'background:' + COLORES[i % 8] }), c.capa + ' ' + TB.num((100 * c.lineas) / tot, 0) + ' %'))));
  });
  dash.draw('capas', (box) => {
    const d = dash.data('capas');
    if (TB.vacio(box, TB.st(d))) return;
    const partes = [];
    d.data.forEach((c, i) => {
      if (i > 0 && i < 6) partes.push(el('span', { class: 'tb-flecha', 'aria-hidden': 'true' }, '←'));
      partes.push(el('div', { class: 'tb-capa' },
        el('b', null, c.capa), el('span', { class: 'tb-muted' }, c.que_es),
        el('span', null, TB.num(c.archivos), ' archivos · ', TB.num(c.lineas), ' líneas'),
        c.usa ? el('span', { class: 'tb-muted' }, 'Usa: ', c.usa) : el('span', { class: 'tb-muted' }, 'No depende de otra capa')));
    });
    box.replaceChildren(...partes);
  });

  dash.draw('docs-dias', (box) => {
    const d = dash.data('documentos');
    if (TB.vacio(box, TB.st(d))) return;
    const por = {};
    d.data.forEach((x) => { por[x.actualizado] = (por[x.actualizado] || 0) + 1; });
    const ks = Object.keys(por).sort(), mx = Math.max(...Object.values(por));
    box.replaceChildren(el('p', { class: 'tb-note' }, 'Documentos que cambiaron cada día'), el('div', { class: 'tb-dias' }, ks.map((k) => el('div', { class: 'tb-dia', title: TB.dia(k) + ': ' + por[k] },
      el('span', { style: 'height:' + (100 * por[k]) / mx + '%' }), el('i', null, TB.dia(k))))));
  });
  let q = '', dueno = '';
  document.querySelectorAll('#docs-buscar').forEach((inp) => inp.addEventListener('input', () => { q = inp.value.trim().toLowerCase(); dash.draw('docs'); }));
  dash.draw('docs', (box) => {
    const d = dash.data('documentos');
    if (TB.vacio(box, TB.st(d))) return;
    const duenos = [...new Set(d.data.map((x) => x.depto))];
    const rows = d.data.filter((x) => (!dueno || x.depto === dueno) && (!q || (x.archivo + ' ' + x.titulo + ' ' + x.resumen).toLowerCase().includes(q)));
    const maxL = Math.max(1, ...d.data.map((x) => +x.lineas || 0));
    const chips = el('div', { class: 'tb-seg-ctl', role: 'group', 'aria-label': 'Dueño' }, [''].concat(duenos).map((n) => el('button', { 'aria-pressed': String(dueno === n), onclick: () => { dueno = n; dash.draw('docs'); } }, n ? n + ' ' + d.data.filter((x) => x.depto === n).length : 'Todos ' + d.data.length)));
    box.replaceChildren(chips, rows.length ? el('div', { class: 'tb-docs' }, rows.map((x) => {
      const dd = dias(x.actualizado), fresco = dd <= 1 ? 'hoy' : dd <= 4 ? 'esta semana' : 'más viejo';
      return el('article', { class: 'tb-doc' },
        el('div', { class: 'tb-doc-top' }, el('span', { class: 'tb-mono tb-muted' }, x.archivo.replace(/^docs\//, '').replace(/\.md$/, '')), el('span', { class: 'tb-fresco tb-fresco-' + (dd <= 1 ? 'a' : dd <= 4 ? 'b' : 'c'), title: 'Cambió ' + TB.hace(x.actualizado) }, fresco)),
        el('b', null, String(x.titulo).replace(/`/g, '')), x.guardado === 'no' ? TB.chip('no', null, 'sin guardar') : null,
        el('span', { class: 'tb-muted tb-doc-res' }, x.resumen),
        el('div', { class: 'tb-doc-pie' }, el('span', { class: 'tb-hb-b' }, el('span', { style: 'width:' + (100 * (+x.lineas || 0)) / maxL + '%;background:#4e8ff7' })), el('span', { class: 'tb-muted' }, TB.num(x.lineas) + ' líneas · ' + x.depto)));
    })) : el('p', { class: 'tb-nada' }, 'Ningún documento coincide.'));
  });

  dash.draw('historia', (box) => {
    const d = dash.data('historia');
    if (TB.vacio(box, TB.st(d))) return;
    box.replaceChildren(...d.data.slice().reverse().map((h) => el('div', { class: 'tb-hito' },
      el('div', { class: 'tb-hito-fecha' }, TB.fecha(h.fecha)), el('i', { class: 'tb-hito-punto' }),
      el('div', { class: 'tb-hito-cuerpo' }, el('b', null, h.tema), el('span', null, h.decision), el('span', { class: 'tb-muted' }, h.fuente)))));
  });

  dash.draw('memoria', (box) => {
    const d = dash.data('memoria');
    if (TB.vacio(box, TB.st(d))) return;
    const tipos = { 'cómo trabajar': 'Cómo trabajamos', 'dónde está': 'Dónde está cada cosa', proyecto: 'Del proyecto' };
    box.replaceChildren(...Object.keys(tipos).filter((t) => d.data.some((m) => m.tipo === t)).map((t) => el('div', { class: 'tb-bloque' },
      el('h3', null, tipos[t], el('span', { class: 'tb-muted' }, ' · ' + d.data.filter((m) => m.tipo === t).length)),
      el('div', { class: 'tb-memorias' }, d.data.filter((m) => m.tipo === t).map((m) => el('div', { class: 'tb-memoria', title: m.descripcion }, el('b', null, m.nombre.replace(/-/g, ' ')), el('span', { class: 'tb-muted tb-recorte2' }, m.descripcion)))))));
  });
})();
