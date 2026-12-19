(function () {
  const el = TB.el;
  dash.calc('corridas_depto', {
    inputs: ['agentes'],
    title: 'Veces que trabajó cada departamento',
    description: 'Suma, por departamento, las veces que sus agentes empezaron una tarea en los últimos 7 días.',
    fn: (agentes) => {
      const m = new Map();
      for (const a of agentes) m.set(a.depto, (m.get(a.depto) || 0) + (+a.corridas_7d || 0));
      return Array.from(m, ([depto, veces]) => ({ depto, veces }));
    },
  });
  dash.draw('deptos', (box) => {
    const d = dash.data('departamentos');
    if (TB.vacio(box, TB.st(d))) return;
    box.replaceChildren(...d.data.map((x) => {
      const w = 'id=' + x.id;
      const m = (f, txt, props) => el('span', Object.assign({ 'data-source': 'departamentos', 'data-field': f, 'data-where': w }, props || {}), txt);
      return el('div', { class: 'tb-depto', id: 'depto-' + x.id },
        el('h3', null, el('span', { class: 'tb-quien' }, TB.punto(x.nombre), m('nombre', x.nombre)), TB.chip(x.estado, { 'data-source': 'departamentos', 'data-field': 'estado', 'data-where': w })),
        el('div', null, el('b', null, m('responsable', x.responsable)), ' · ', m('rol', x.rol)),
        m('hace', x.hace, { class: 'tb-muted' }),
        x.especialistas ? el('div', null, 'Especialistas: ', m('especialistas', x.especialistas)) : null,
        x.a_pedido ? el('div', { class: 'tb-muted' }, 'Se suman si hace falta: ', m('a_pedido', x.a_pedido)) : null,
        x.tarea_actual ? el('div', null, 'Ahora: ', m('tarea_actual', x.tarea_actual)) : null,
        el('div', { class: 'tb-muted' }, m('tareas_abiertas', TB.num(x.tareas_abiertas)), ' tareas abiertas · ', m('hechas', TB.num(x.hechas)), ' hechas'));
    }));
  });
  let deptoSel = '';
  dash.draw('filtro-depto', (sel) => {
    const d = dash.data('departamentos');
    const rows = d.status === 'ok' ? d.data : [];
    sel.replaceChildren(new Option('Todos los departamentos', ''), ...rows.map((x) => new Option(x.nombre, x.nombre)));
    sel.value = deptoSel;
    sel.onchange = () => { deptoSel = sel.value; dash.draw('tareas'); };
  });
  const COLS = [['pendiente', 'Pendientes'], ['en_curso', 'En curso'], ['revision', 'En revisión'], ['bloqueada', 'Bloqueadas o en pausa'], ['hecha', 'Hechas']];
  dash.draw('tareas', (box) => {
    const d = dash.data('tareas');
    if (TB.vacio(box, TB.st(d))) return;
    const rows = d.data.filter((t) => !deptoSel || t.depto === deptoSel);
    box.replaceChildren(...COLS.map(([est, titulo]) => {
      const suyas = rows.filter((t) => t.estado === est || (est === 'bloqueada' && t.estado === 'pausada'));
      return el('div', { class: 'tb-col' },
        el('h3', null, el('span', null, titulo), el('span', null, String(suyas.length))),
        ...(suyas.length ? suyas.map((t) => {
          const w = 'id=' + t.id;
          return el('div', { class: 'tb-tarea' },
            el('div', { class: 'tb-acciones' }, el('span', { class: 'tb-muted tb-mono' }, t.id), t.estado === 'pausada' || t.estado === 'bloqueada' ? TB.chip(t.estado) : null, t.etapa ? el('span', { class: 'tb-muted' }, 'etapa ' + t.etapa) : null),
            el('b', { 'data-source': 'tareas', 'data-field': 'titulo', 'data-where': w }, t.titulo),
            el('span', { class: 'tb-quien' }, TB.punto(t.depto), el('span', { 'data-source': 'tareas', 'data-field': 'agente', 'data-where': w }, t.agente)),
            t.nota ? el('span', { class: 'tb-muted', 'data-source': 'tareas', 'data-field': 'nota', 'data-where': w }, t.nota) : null);
        }) : [el('span', { class: 'tb-nada' }, '—')]));
    }));
  });
  dash.draw('t-agentes', (tb) => {
    const d = dash.data('agentes');
    if (TB.vacio(tb, TB.st(d))) return;
    TB.filas(tb, d.data, [
      { f: 'nombre', fmt: (v, r) => el('span', null, el('b', null, v), el('br'), el('span', { class: 'tb-muted' }, TB.palabra(r.tipo))) },
      { f: 'depto', fmt: (v) => el('span', { class: 'tb-quien' }, TB.punto(v), v) },
      { f: 'estado', fmt: (v) => TB.chip(v) },
      { f: 'tarea', fmt: (v) => v || '—' },
      { f: 'corridas_7d', tipo: 'num', cls: 'tb-n' },
      { f: 'ultima_actividad', tipo: 'hace', cls: 'tb-nowrap' },
    ]);
  });
  dash.draw('recursos', (box) => {
    const d = dash.data('recursos');
    if (TB.vacio(box, TB.st(d))) return;
    if (!d.data.length) { box.replaceChildren(el('span', { class: 'tb-nada' }, 'Todavía no se midió.')); return; }
    box.replaceChildren(...d.data.map((u) => {
      const w = 'ventana=' + TB.enc(u.ventana);
      const p = +u.usado_pct || 0;
      return el('div', { class: 'tb-hbar' }, el('span', null, u.ventana),
        el('div', { class: 'tb-bar', role: 'img', 'aria-label': u.ventana + ': ' + p + ' % usado' }, el('span', { class: 'tb-seg ' + (p >= 90 ? 'tb-bad' : p >= 70 ? 'tb-warn' : 'tb-ok'), style: 'flex:0 0 ' + Math.min(p, 100) + '%' })),
        el('span', { class: 'tb-n' }, el('span', { 'data-source': 'recursos', 'data-field': 'usado_pct', 'data-where': w }, TB.pct(p, 0)), u.reinicia ? ' · reinicia ' + TB.fecha(u.reinicia) : ''));
    }));
  });
  dash.draw('corridas', (box) => {
    const d = dash.data('corridas_depto');
    if (TB.vacio(box, TB.st(d))) return;
    const rows = d.data || [];
    const max = Math.max(1, ...rows.map((r) => r.veces));
    box.replaceChildren(...rows.map((r) => el('div', { class: 'tb-hbar' },
      el('span', { class: 'tb-quien' }, TB.punto(r.depto), r.depto),
      el('div', { class: 'tb-bar' }, el('span', { class: 'tb-seg', style: 'flex:0 0 ' + (100 * r.veces) / max + '%;background:' + TB.color(r.depto) })),
      el('span', { class: 'tb-n', 'data-source': 'corridas_depto', 'data-field': 'veces', 'data-where': 'depto=' + TB.enc(r.depto) }, TB.num(r.veces)))));
  });
})();
