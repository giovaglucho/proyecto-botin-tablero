(function () {
  const el = TB.el;
  // En la versión web (GitHub Pages) no hay dónde guardar respuestas: se responde en el tablero de Claude.
  const EN_WEB = !!TB.web;
  dash.calc('decisiones_cuenta', {
    inputs: ['decisiones', 'respuestas'],
    title: 'Decisiones por estado',
    description: 'Cuenta las decisiones que esperan tu respuesta, las que ya respondiste en el tablero y las aprobadas o rechazadas.',
    fn: (decisiones, respuestas) => {
      const resp = new Set((respuestas || []).map((r) => r.decision || r.id));
      const pend = decisiones.filter((d) => d.estado === 'pendiente');
      return [{
        esperan: pend.filter((d) => !resp.has(d.id)).length,
        respondidas: pend.filter((d) => resp.has(d.id)).length,
        aprobadas: decisiones.filter((d) => d.estado === 'aprobada').length,
        rechazadas: decisiones.filter((d) => d.estado === 'rechazada').length,
      }];
    },
  });
  const TIPO = { hito: 'Hito', decision: 'Decisión', propuesta: 'Propuesta' };
  const notas = {};
  const enviando = {};
  async function responder(id, estado) {
    enviando[id] = true;
    dash.draw('pendientes');
    let ok = true;
    try {
      const db = await claude.use('db');
      if (!db) throw new Error('sin base');
      await db.doc('data/direccion/respuestas/' + id).set({ decision: id, estado: estado, nota: String(notas[id] || '').slice(0, 2000), fecha: new Date().toISOString() });
    } catch (e) {
      ok = false;
    }
    enviando[id] = false;
    document.querySelectorAll('#no-guardado').forEach((p) => { p.hidden = ok; });
    dash.draw('pendientes');
  }
  dash.draw('pendientes', (box) => {
    const d = dash.data('decisiones');
    const r = dash.data('respuestas');
    if (TB.vacio(box, TB.st(d))) return;
    const resp = new Map((r.status === 'ok' && Array.isArray(r.data) ? r.data : []).map((x) => [x.decision || x.id, x]));
    const pend = d.data.filter((x) => x.estado === 'pendiente');
    if (!pend.length) { box.replaceChildren(el('p', { class: 'tb-nada' }, 'No hay nada esperando tu respuesta.')); return; }
    box.replaceChildren(...pend.map((x) => {
      const w = 'id=' + x.id;
      const ya = resp.get(x.id);
      const cabeza = [
        el('div', { class: 'tb-acciones' }, TB.chip(x.tipo, { 'data-source': 'decisiones', 'data-field': 'tipo', 'data-where': w }, TIPO[x.tipo] || x.tipo), el('span', { class: 'tb-muted' }, x.id + ' · propone ' + x.propone + ' · ' + TB.fecha(x.fecha))),
        el('h3', { 'data-source': 'decisiones', 'data-field': 'titulo', 'data-where': w }, x.titulo),
        el('p', { 'data-source': 'decisiones', 'data-field': 'detalle', 'data-where': w }, x.detalle),
      ];
      if (EN_WEB) {
        return el('div', { class: 'tb-dec', id: 'dec-' + x.id }, ...cabeza,
          el('div', { class: 'tb-acciones' }, el('a', { class: 'tb-btn', href: TB.enlaceClaude + '#dec-' + x.id, target: '_blank', rel: 'noopener' }, 'Responder en Claude')));
      }
      const ta = el('textarea', { placeholder: 'Nota para Dirección (opcional)', 'aria-label': 'Nota para Dirección sobre ' + x.titulo });
      ta.value = notas[x.id] !== undefined ? notas[x.id] : (ya && ya.nota) || '';
      ta.addEventListener('input', () => { notas[x.id] = ta.value; });
      const btn = (estado, txt, cls) => el('button', { class: 'tb-btn ' + cls, disabled: enviando[x.id] ? true : null, onclick: () => responder(x.id, estado) }, txt);
      return el('div', { class: 'tb-dec', id: 'dec-' + x.id }, ...cabeza,
        ya ? el('p', null, TB.chip(ya.estado === 'aprobada' ? 'aprobada' : 'rechazada', { 'data-source': 'respuestas', 'data-field': 'estado', 'data-where': w }, ya.estado === 'aprobada' ? 'Aprobaste' : 'Rechazaste'), ' ', el('span', { class: 'tb-muted' }, TB.fecha(ya.fecha) + '. Dirección lo aplica en el próximo paso. Podés cambiar tu respuesta.')) : null,
        ta,
        el('div', { class: 'tb-acciones' }, btn('aprobada', 'Aprobar', 'tb-si'), btn('rechazada', 'Rechazar', 'tb-no'), enviando[x.id] ? el('span', { class: 'tb-muted' }, 'Guardando…') : null));
    }));
  });
  dash.draw('t-historial', (tb) => {
    const d = dash.data('decisiones');
    if (TB.vacio(tb, TB.st(d))) return;
    const rows = d.data.filter((x) => x.estado !== 'pendiente').sort((a, b) => String(b.fecha_respuesta).localeCompare(String(a.fecha_respuesta)));
    TB.filas(tb, rows, [
      { f: 'fecha_respuesta', tipo: 'fecha', cls: 'tb-nowrap' },
      { f: 'tipo', fmt: (v) => TIPO[v] || v },
      { f: 'titulo' },
      { f: 'estado', fmt: (v) => TB.chip(v) },
      { f: 'respuesta', cls: 'tb-muted' },
    ], { vacio: 'Todavía no hay decisiones cerradas.' });
  });
})();
