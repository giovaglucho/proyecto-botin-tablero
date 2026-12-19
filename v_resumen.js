(function () {
  const el = TB.el;
  dash.draw('frase', (p) => {
    const d = dash.data('resumen');
    if (TB.vacio(p, TB.st(d))) return;
    const x = d.data[0] || {};
    const m = (f, txt) => el('b', { 'data-source': 'resumen', 'data-field': f, 'data-row': '0' }, txt);
    const n = +x.decisiones_pendientes || 0;
    p.replaceChildren(
      'Vamos por la etapa ', m('etapa_actual', TB.num(x.etapa_actual)), ' de ', m('etapas_total', TB.num(x.etapas_total)), ', ',
      el('span', { 'data-source': 'resumen', 'data-field': 'etapa_nombre', 'data-row': '0' }, String(x.etapa_nombre || '').toLowerCase()),
      '. Andan ', m('andan', TB.num(x.andan)), ' de las ', m('total_cosas', TB.num(x.total_cosas)), ' cosas del plan, ',
      'hay ', m('decisiones_pendientes', TB.num(n)), n === 1 ? ' decisión esperando tu respuesta' : ' decisiones esperando tu respuesta',
      ' y la salud del proyecto está en ', m('salud', TB.palabra(x.salud)), '.'
    );
  });
  dash.draw('barra-avance', (box) => {
    const d = dash.data('resumen');
    if (TB.vacio(box, TB.st(d))) return;
    const x = d.data[0] || {};
    const seg = (n, cls, txt) => (n > 0 ? el('span', { class: 'tb-seg ' + cls, style: 'flex-grow:' + n, 'data-tip': txt + ': ' + n }) : null);
    box.style.position = 'relative';
    box.replaceChildren(el('div', { class: 'tb-bar', role: 'img', 'aria-label': x.andan + ' andan, ' + x.a_medias + ' a medias y ' + x.faltan + ' faltan' },
      seg(x.andan, 'tb-ok', 'Andan'), seg(x.a_medias, 'tb-warn', 'A medias'), seg(x.faltan, 'tb-gris', 'Faltan')));
    TB.tips(box);
  });
  dash.draw('etapas', (box) => {
    const d = dash.data('etapas');
    if (TB.vacio(box, TB.st(d))) return;
    const seg = (n, cls, txt, e) => (n > 0 ? el('span', { class: 'tb-seg ' + cls, style: 'flex-grow:' + n, 'data-tip': 'Etapa ' + e.n + ' · ' + txt + ': ' + n }) : null);
    box.replaceChildren(...d.data.map((e) => {
      const w = 'n=' + e.n;
      return el('div', { class: 'tb-etapa' + (e.estado === 'en_curso' ? ' tb-actual' : '') },
        el('div', { class: 'tb-etapa-head' },
          el('span', { class: 'tb-etapa-n' }, 'Etapa ' + e.n),
          el('span', { class: 'tb-etapa-nombre', 'data-source': 'etapas', 'data-field': 'nombre', 'data-where': w }, e.nombre),
          el('span', { class: 'tb-etapa-cuenta' }, el('b', { 'data-source': 'etapas', 'data-field': 'andan', 'data-where': w }, TB.num(e.andan)), ' de ', el('span', { 'data-source': 'etapas', 'data-field': 'total', 'data-where': w }, TB.num(e.total)))),
        el('div', { class: 'tb-bar', role: 'img', 'aria-label': 'Etapa ' + e.n + ': ' + e.andan + ' andan, ' + e.a_medias + ' a medias, ' + e.faltan + ' faltan' },
          seg(e.andan, 'tb-ok', 'andan', e), seg(e.a_medias, 'tb-warn', 'a medias', e), seg(e.faltan, 'tb-gris', 'faltan', e)));
    }));
    TB.tips(box);
  });
  let etapaSel = null;
  const etapaElegida = () => {
    if (etapaSel) return etapaSel;
    const r = dash.data('resumen');
    return (r.status === 'ok' && r.data[0] && +r.data[0].etapa_actual) || 1;
  };
  document.querySelectorAll('#hitos-etapas button').forEach((b) => b.addEventListener('click', () => {
    etapaSel = +b.getAttribute('data-etapa');
    dash.draw('hitos');
    dash.draw('hitos-titulo');
  }));
  dash.draw('hitos-titulo', (p) => {
    const d = dash.data('etapas');
    if (TB.vacio(p, TB.st(d))) return;
    const n = etapaElegida();
    document.querySelectorAll('#hitos-etapas button').forEach((b) => b.setAttribute('aria-pressed', String(+b.getAttribute('data-etapa') === n)));
    const e = d.data.find((x) => +x.n === n);
    p.replaceChildren('Etapa ' + n + ': ', e ? el('span', { 'data-source': 'etapas', 'data-field': 'nombre', 'data-where': 'n=' + n }, e.nombre) : '—', e && e.resumen ? '. ' + e.resumen : '');
  });
  dash.draw('hitos', (ul) => {
    const d = dash.data('hitos');
    if (TB.vacio(ul, TB.st(d))) return;
    const n = etapaElegida();
    const items = d.data.filter((h) => +h.etapa === n);
    if (!items.length) { ul.replaceChildren(el('li', { class: 'tb-nada' }, 'Esta etapa no tiene cosas cargadas.')); return; }
    ul.replaceChildren(...items.map((h) => {
      const w = 'orden=' + h.orden;
      return el('li', null, TB.chip(h.estado, { 'data-source': 'hitos', 'data-field': 'estado', 'data-where': w }),
        el('span', { class: 'tb-cuerpo', 'data-source': 'hitos', 'data-field': 'item', 'data-where': w }, h.item));
    }));
  });
  dash.draw('tope', (box) => {
    const d = dash.data('resumen');
    if (TB.vacio(box, TB.st(d))) return;
    const x = d.data[0] || {};
    if (!x.triangulos || !x.tope_triangulos) { box.replaceChildren(); return; }
    const p = x.triangulos / x.tope_triangulos;
    box.replaceChildren(el('div', { class: 'tb-bar', role: 'img', 'aria-label': 'La ciudad usa ' + Math.round(p * 100) + ' % del tope de triángulos' },
      el('span', { class: 'tb-seg ' + (p > 1 ? 'tb-bad' : 'tb-ok'), style: 'flex:0 0 ' + Math.min(p, 1) * 100 + '%' })));
  });
  dash.draw('actividad', (ul) => {
    const d = dash.data('actividad');
    if (TB.vacio(ul, TB.st(d))) return;
    const rows = d.data.slice(0, 14);
    if (!rows.length) { ul.replaceChildren(el('li', { class: 'tb-nada' }, 'Todavía no hay actividad anotada.')); return; }
    ul.replaceChildren(...rows.map((a, i) => el('li', null,
      el('span', { class: 'tb-cuando' }, TB.hace(a.fecha)),
      el('span', { class: 'tb-cuerpo' },
        el('span', { class: 'tb-quien' }, TB.punto(a.depto), a.agente + ' · ' + a.depto, a.tipo === 'commit' ? TB.chip('commit') : null),
        el('span', { 'data-source': 'actividad', 'data-field': 'texto', 'data-row': String(i) }, a.texto)))));
  });
  const NIVEL = { alto: 0, medio: 1, bajo: 2 };
  dash.draw('t-riesgos', (tb) => {
    const d = dash.data('riesgos');
    if (TB.vacio(tb, TB.st(d))) return;
    const rows = d.data.filter((r) => r.estado !== 'cerrado').sort((a, b) => (NIVEL[a.nivel] ?? 3) - (NIVEL[b.nivel] ?? 3));
    TB.filas(tb, rows, [{ f: 'nivel', fmt: (v) => TB.chip(v) }, { f: 'titulo' }, { f: 'depto', fmt: (v) => el('span', { class: 'tb-quien' }, TB.punto(v), v) }, { f: 'mitigacion', cls: 'tb-muted' }], { vacio: 'No hay riesgos abiertos.' });
  });
})();
