// Vista «Ahora»: lo que están haciendo las sesiones de Claude en este momento. Solo existe en la copia web;
// los datos llegan cada pocos segundos por cerradura.js (los arma vivo.py en la compu del proyecto).
(function () {
  if (!TB.web) return;
  const el = TB.el;
  const SIN_SENAL_S = 7 * 60; // la compu manda una señal de vida cada 5 minutos
  const aS = (t) => (typeof t === 'number' ? t : Date.parse(t) / 1000) || 0;
  const dura = (s) => {
    s = Math.max(0, Math.round(s));
    if (s < 60) return s + ' s';
    if (s < 3600) return Math.floor(s / 60) + ' min';
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
    return h < 24 ? h + ' h' + (m ? ' ' + m + ' min' : '') : Math.floor(h / 24) + ' d';
  };
  // Los relojes corren solos, sin volver a dibujar nada.
  const reloj = (t, antes) => el('span', { class: 'tb-reloj', 'data-desde': aS(t), 'data-antes': antes || 'hace ' }, (antes || 'hace ') + dura(Date.now() / 1000 - aS(t)));
  const hora = (t) => new Date(aS(t) * 1000).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

  const senal = () => {
    const v = TB.vivo || {};
    if (!v.emitido) return { clase: 'tb-gris', texto: v.falla ? 'Sin conexión con los datos en vivo' : 'Buscando la señal en vivo…' };
    const s = Date.now() / 1000 - aS(v.emitido);
    if (s > SIN_SENAL_S) return { clase: 'tb-gris', texto: 'Sin señal hace ' + dura(s) + ': la compu del proyecto está apagada o sin internet. Esto es lo último que llegó.' };
    const ses = (v.sesiones || []).filter((x) => x.estado === 'trabajando' || x.estado === 'pregunta');
    const ag = ses.reduce((n, x) => n + x.agentes.filter((a) => a.estado === 'trabajando').length, 0);
    return {
      clase: ses.length ? 'tb-vive' : 'tb-ok',
      texto: 'En vivo · última señal hace ' + dura(s) + ' · ' + (ses.length ? ses.length + (ses.length === 1 ? ' sesión trabajando' : ' sesiones trabajando') + (ag ? ' con ' + ag + (ag === 1 ? ' agente' : ' agentes') : '') : 'nadie está trabajando ahora'),
    };
  };
  dash.draw('senal', (p) => {
    const s = senal();
    if (!p.firstChild) p.append(el('i', { class: 'tb-luz' }), el('span'));
    p.firstChild.className = 'tb-luz ' + s.clase;
    if (p.lastChild.textContent !== s.texto) p.lastChild.textContent = s.texto;
  });
  setInterval(() => {
    if (document.hidden) return;
    dash.draw('senal');
    const t = Date.now() / 1000;
    document.querySelectorAll('.tb-reloj').forEach((e) => { e.textContent = e.dataset.antes + dura(t - +e.dataset.desde); });
  }, 1000);

  const ESTADO = { trabajando: ['info', 'trabajando'], pregunta: ['warn', 'te está preguntando'], termino: ['ok', 'terminó, te espera'], parada: ['muted', 'sin actividad'] };
  const chip = (e) => el('span', { class: 'tb-chip tb-' + ESTADO[e][0] }, e === 'trabajando' ? el('i', { class: 'tb-luz tb-vive' }) : null, ESTADO[e][1]);
  const juntar = (pasos) => {
    const r = [];
    for (const p of pasos) {
      const u = r[r.length - 1];
      if (u && u.x === p.x && u.t === p.t && (u.d || '') === (p.d || '')) { u.n++; u.f = p.f; u.h = p.h; u.e = u.e || p.e; } else r.push(Object.assign({ n: 1 }, p));
    }
    return r;
  };
  const CON_FIN = (p) => !['dice', 'plan', 'pedido', 'fin'].includes(p.t);
  const enCurso = (p) => CON_FIN(p) && !p.f;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v); kids.flat().forEach((c) => c && e.append(c)); return e; };
  const filas = (id) => { const d = dash.data(id); return d.status === 'ok' && Array.isArray(d.data) ? d.data : null; };
  const resumen = () => { const r = filas('resumen'); return r && r[0] ? r[0] : null; };
  const esperando = (txt) => el('p', { class: 'tb-nada' }, txt || 'Cargando…');
  const vivas = (v) => (v.sesiones || []);
  const activa = (s) => s.estado === 'trabajando' || s.estado === 'pregunta';
  const barra = (partes, alto) => el('div', { class: 'tb-seg-barra', style: alto ? 'height:' + alto + 'px' : null }, partes.filter((p) => p.n > 0).map((p) => el('span', { style: 'flex:' + p.n + ';background:' + p.c, title: p.t + ': ' + p.n })));
  const spark = (vals, ancho, alto, color) => {
    vals = vals.filter((x) => typeof x === 'number');
    if (vals.length < 2) return el('span', { class: 'tb-muted' }, 'sin historia todavía');
    const mx = Math.max(...vals), mn = Math.min(...vals), r = mx - mn || 1;
    const pts = vals.map((v, i) => [(i / (vals.length - 1)) * ancho, alto - 3 - ((v - mn) / r) * (alto - 6)]);
    return svg('svg', { viewBox: '0 0 ' + ancho + ' ' + alto, class: 'tb-spark', role: 'img' },
      svg('polyline', { points: pts.map((p) => p.join(',')).join(' '), fill: 'none', stroke: color || 'var(--color-ok)', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }),
      svg('circle', { cx: pts[pts.length - 1][0], cy: pts[pts.length - 1][1], r: 3, fill: color || 'var(--color-ok)' }));
  };
  const P = TB.paneles;
  const poner = (box, ...k) => box.replaceChildren(...k.flat().filter((x) => x !== null && x !== undefined && x !== false));

  // ---- Sesiones
  const abiertos = new Map();
  P.registrar({
    movil: true, id: 'sesiones', titulo: 'Sesiones de Claude', w: 8, h: 6, min: [4, 3],
    firma: (c) => JSON.stringify(vivas(c.v).map((s) => [s.id, s.estado, s.paso, s.dijo, s.pregunta, s.plan.length, s.agentes.length, (s.pasos[s.pasos.length - 1] || {}).h])),
    pintar(box, c) {
      if (!c.v.sesiones) return box.replaceChildren(esperando(c.v.falla ? 'No llegan datos en vivo. El resto del tablero muestra la última copia guardada.' : 'Conectando…'));
      if (!c.v.sesiones.length) return box.replaceChildren(esperando('No hubo ninguna sesión en las últimas 3 horas.'));
      box.replaceChildren(...c.v.sesiones.map((s) => {
        const act = activa(s), pasos = juntar(s.pasos).reverse(), ult = pasos.find(CON_FIN) || pasos[0];
        const hechos = s.plan.filter((i) => i.s === 'completed').length, trab = s.agentes.filter((a) => a.estado === 'trabajando').length;
        const det = el('details', { open: abiertos.get(s.id) }, el('summary', null, 'Lo que le pediste'), el('p', { class: 'tb-intro' }, s.pedido));
        det.addEventListener('toggle', () => abiertos.set(s.id, det.open));
        return el('article', { class: 'tb-ses' + (act ? '' : ' tb-apagado'), 'data-ses': s.id },
          el('div', { class: 'tb-ses-top' }, el('b', null, s.titulo), el('span', { class: 'tb-acciones' }, reloj(s.ultimo), chip(s.estado))),
          s.estado === 'pregunta' ? el('div', { class: 'tb-aviso' }, el('b', null, 'Te pregunta: '), s.pregunta) : null,
          act && s.paso ? el('p', { class: 'tb-ahora' }, s.paso) : null,
          ult ? el('p', { class: 'tb-note' }, ult.x + (ult.d ? ': ' + ult.d : ''), act && enCurso(ult) ? reloj(ult.h, ' · lleva ') : null) : null,
          s.plan.length ? el('div', { class: 'tb-plan-mini' }, barra([{ n: hechos, c: 'var(--color-ok)', t: 'hechos' }, { n: s.plan.length - hechos, c: 'var(--color-border-line)', t: 'faltan' }], 6),
            el('span', { class: 'tb-muted' }, 'Plan ' + hechos + ' de ' + s.plan.length + (trab ? ' · ' + trab + (trab === 1 ? ' agente' : ' agentes') + ' trabajando' : ''))) : null,
          s.dijo ? el('p', { class: 'tb-dijo' }, s.dijo) : null,
          s.pedido ? det : null);
      }));
    },
  });

  // ---- Agentes
  P.registrar({
    id: 'agentes', titulo: 'Agentes en acción', w: 4, h: 6, min: [3, 3],
    firma: (c) => JSON.stringify(vivas(c.v).flatMap((s) => s.agentes.map((a) => [a.nombre, a.estado, a.tarea, a.ultimo]))),
    pintar(box, c) {
      const todos = vivas(c.v).flatMap((s) => s.agentes.map((a) => Object.assign({ ses: s.titulo }, a)));
      if (!todos.length) return box.replaceChildren(esperando('Ningún agente trabajando por ahora.'));
      const orden = { trabajando: 0, termino: 1, parada: 2 };
      todos.sort((a, b) => (orden[a.estado] ?? 3) - (orden[b.estado] ?? 3) || aS(b.ultimo) - aS(a.ultimo));
      box.replaceChildren(el('div', { class: 'tb-agentes tb-agentes-c' }, todos.map((a) => {
        const u = a.pasos[a.pasos.length - 1], trabaja = a.estado === 'trabajando';
        return el('div', { class: 'tb-agente' + (trabaja ? '' : ' tb-apagado') },
          el('div', { class: 'tb-agente-top' }, el('b', { class: 'tb-quien' }, TB.punto(a.depto), a.nombre), trabaja ? el('i', { class: 'tb-luz tb-vive', title: 'trabajando' }) : el('span', { class: 'tb-muted' }, a.estado === 'termino' ? 'terminó' : 'sin actividad')),
          a.tarea ? el('div', { class: 'tb-recorte2' }, a.tarea) : null,
          u ? el('div', { class: 'tb-muted tb-recorte' }, u.x + (u.d ? ': ' + u.d : '')) : null,
          el('div', { class: 'tb-muted' }, reloj(a.ultimo), a.desde && trabaja ? reloj(a.desde, ' · lleva ') : null));
      })));
    },
  });

  // ---- Lo que va pasando (todas las sesiones juntas)
  P.registrar({
    movil: true, id: 'feed', titulo: 'Lo que va pasando', w: 4, h: 7, min: [3, 3],
    firma: (c) => vivas(c.v).map((s) => s.pasos.length + ':' + ((s.pasos[s.pasos.length - 1] || {}).h || '')).join('|'),
    pintar(box, c) {
      const todos = vivas(c.v).flatMap((s, i) => juntar(s.pasos).map((p) => Object.assign({ ses: s.titulo, i }, p)));
      todos.sort((a, b) => aS(b.h) - aS(a.h));
      if (!todos.length) return box.replaceChildren(esperando('Todavía no pasó nada.'));
      box.replaceChildren(el('ul', { class: 'tb-lista tb-pasos tb-feed' }, todos.slice(0, 80).map((p) => el('li', { class: 'tb-p-' + p.t + (enCurso(p) ? ' tb-encurso' : '') },
        el('span', { class: 'tb-cuando' }, hora(p.h)),
        el('span', { class: 'tb-cuerpo' },
          el('span', null, p.x, p.n > 1 ? el('span', { class: 'tb-muted' }, ' × ' + p.n) : null, p.e ? el('span', { class: 'tb-fallo' }, ' · falló, sigue probando') : null),
          p.d ? el('span', { class: 'tb-muted' }, p.d) : null,
          el('span', { class: 'tb-fuente tb-f' + (p.i % 4) }, p.ses))))));
    },
  });

  // ---- Plan
  P.registrar({
    id: 'plan', titulo: 'Plan en curso', w: 4, h: 5, min: [3, 3],
    firma: (c) => JSON.stringify(vivas(c.v).map((s) => s.plan)),
    pintar(box, c) {
      const con = vivas(c.v).filter((s) => s.plan.length);
      if (!con.length) return box.replaceChildren(esperando('Ninguna sesión armó un plan todavía.'));
      box.replaceChildren(...con.map((s) => el('div', { class: 'tb-bloque' }, con.length > 1 ? el('h3', null, s.titulo) : null,
        el('ol', { class: 'tb-plan' }, s.plan.map((i) => el('li', { class: 'tb-' + i.s }, i.x))))));
    },
  });

  // ---- Parecido con el original
  P.registrar({
    id: 'parecido', titulo: 'Parecido con el original', w: 4, h: 5, min: [3, 3],
    firma: () => { const r = resumen(), a = filas('parecido'); return JSON.stringify([r && r.parecido_pct, r && r.parecido_comprobado_pct, a && a.map((x) => x.pct)]); },
    pintar(box) {
      const r = resumen(), a = filas('parecido');
      if (!r || !a) return box.replaceChildren(esperando());
      const pct = +r.parecido_pct || 0, L = Math.PI * 70;
      const areas = a.filter((x) => x.grupo === 'area').sort((x, y) => x.pct - y.pct);
      const col = (p) => (p >= 60 ? 'var(--color-ok)' : p >= 30 ? 'var(--color-warn)' : 'var(--color-bad)');
      box.replaceChildren(
        el('div', { class: 'tb-gauge' },
          svg('svg', { viewBox: '0 0 160 92', role: 'img', 'aria-label': 'Parecido ' + TB.num(pct, 1) + ' por ciento' },
            svg('path', { d: 'M10 82 A70 70 0 0 1 150 82', fill: 'none', stroke: 'var(--color-border-line)', 'stroke-width': 12, 'stroke-linecap': 'round' }),
            svg('path', { d: 'M10 82 A70 70 0 0 1 150 82', fill: 'none', stroke: col(pct), 'stroke-width': 12, 'stroke-linecap': 'round', 'stroke-dasharray': (pct / 100) * L + ' ' + L })),
          el('div', { class: 'tb-gauge-n' }, el('b', null, TB.num(pct, 1) + ' %'), el('span', { class: 'tb-muted' }, 'meta 90 %'))),
        el('p', { class: 'tb-note' }, 'Jugado y comprobado: ', el('b', null, TB.num(r.parecido_comprobado_pct, 0) + ' %'), ' de los puntos · ', TB.num(r.parecido_sin_jugar), ' solo leídos en el código'),
        el('div', { class: 'tb-hb' }, areas.map((x) => el('div', { class: 'tb-hb-f', title: x.nombre + ': ' + TB.num(x.pct, 1) + ' % (comprobado ' + TB.num(x.comprobado_pct, 0) + ' %)' },
          el('span', { class: 'tb-recorte' }, x.nombre.split(/[:,]/)[0]),
          el('div', { class: 'tb-hb-b' }, el('span', { style: 'width:' + Math.max(1, x.pct) + '%;background:' + col(x.pct) })),
          el('b', null, TB.num(x.pct, 0))))));
    },
  });

  // ---- Lo último que se vio del juego
  let rot = { i: 0, lista: [], t: 0 };
  const muestra = (box) => {
    const m = rot.lista[rot.i % rot.lista.length];
    const img = box.querySelector('img'), cap = box.querySelector('.tb-media-cap'), ins = box.querySelector('.tb-media-ins');
    if (!img || !m) return;
    img.src = m.img; img.dataset.i = '0';
    cap.replaceChildren(el('b', null, m.titulo), el('span', { class: 'tb-muted' }, TB.hace(m.fecha)));
    ins.replaceChildren(el('span', { class: 'tb-quien-c tb-q-' + String(m.quien).split(' ')[0].toLowerCase() }, m.quien), m.tipo === 'video' ? el('span', { class: 'tb-play' }, '▶ ' + Math.floor(m.dur / 60) + ':' + String(m.dur % 60).padStart(2, '0')) : null);
    box.querySelector('.tb-media-n').textContent = (rot.i % rot.lista.length + 1) + ' / ' + rot.lista.length;
  };
  P.registrar({
    id: 'juego', titulo: 'Lo último que se vio del juego', w: 4, h: 5, min: [3, 3],
    firma: () => { const c = filas('capturas'); return c ? c.length + (c[0] || {}).archivo : dash.data('capturas').status; },
    pintar(box) {
      const c = filas('capturas');
      if (!c) return box.replaceChildren(esperando(dash.data('capturas').status === 'error' ? 'Todavía no hay fotos.' : 'Bajando las fotos…'));
      if (!c.length) return box.replaceChildren(esperando('Todavía no hay fotos ni videos.'));
      rot.lista = c;
      // primero lo que jugó el usuario y los videos: es lo que más interesa
      rot.lista = c.slice().sort((a, b) => (b.quien === 'Usuario') - (a.quien === 'Usuario') || (b.tipo === 'video') - (a.tipo === 'video'));
      rot.i = 0;
      const img = el('img', { alt: '' });
      const marco = el('div', { class: 'tb-media-marco', title: 'Tocá para ver todo', onclick: () => document.querySelector('[data-tab=juego]').click() }, img, el('div', { class: 'tb-media-ins' }));
      marco.addEventListener('pointermove', (e) => {
        const m = rot.lista[rot.i % rot.lista.length];
        if (!m || m.tipo !== 'video' || !m.frames.length) return;
        const r = marco.getBoundingClientRect(), k = Math.min(m.frames.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * m.frames.length)));
        if (img.dataset.i !== String(k)) { img.src = m.frames[k]; img.dataset.i = String(k); }
      });
      const ir = (d) => { rot.i = (rot.i + d + rot.lista.length * 100) % rot.lista.length; rot.t = Date.now(); muestra(box); };
      box.replaceChildren(marco, el('div', { class: 'tb-media-cap' }),
        el('div', { class: 'tb-media-nav' }, el('button', { class: 'tb-mini', 'aria-label': 'Anterior', onclick: () => ir(-1) }, '‹'), el('span', { class: 'tb-muted tb-media-n' }), el('button', { class: 'tb-mini', 'aria-label': 'Siguiente', onclick: () => ir(1) }, '›')));
      muestra(box);
    },
  });
  setInterval(() => {
    if (document.hidden || !rot.lista.length || Date.now() - rot.t < 9000) return;
    const box = document.querySelector('[data-p="juego"] .tb-panel-cuerpo');
    if (!box || !box.querySelector('img') || box.matches(':hover')) return;
    rot.i++; rot.t = Date.now(); muestra(box);
  }, 3000);

  // ---- Tu lista del 17/12
  const SEC = (t) => t.replace(/^[A-Z]\.\s*/, '').replace(/\s*\(.*$/, '');
  P.registrar({
    id: 'pedido', titulo: 'Tu lista del 17/12', w: 4, h: 5, min: [3, 3],
    firma: () => { const p = filas('pedido'); return p ? p.map((x) => x.estado).join() : dash.data('pedido').status; },
    pintar(box) {
      const p = filas('pedido');
      if (!p) return box.replaceChildren(esperando());
      const cuenta = (f) => p.filter(f).length, T = p.length || 1;
      const E = { pendiente: ['var(--color-border-line)', 'pendiente'], en_curso: ['var(--color-warn)', 'en curso'], hecho: ['var(--color-ok)', 'hecho, falta que lo veas'], visto: ['#4e8ff7', 'visto por vos'] };
      const secs = [...new Set(p.map((x) => x.seccion))];
      box.replaceChildren(
        el('p', { class: 'tb-grande' }, el('b', null, cuenta((x) => x.estado === 'hecho' || x.estado === 'visto')), ' de ' + p.length + ' hechos'),
        barra(Object.keys(E).reverse().map((k) => ({ n: cuenta((x) => x.estado === k), c: E[k][0], t: E[k][1] })), 10),
        el('div', { class: 'tb-leyenda' }, Object.entries(E).map(([k, [c, t]]) => el('span', null, el('i', { class: 'tb-dot', style: 'background:' + c }), t + ' ' + cuenta((x) => x.estado === k)))),
        el('div', { class: 'tb-hb' }, secs.map((s) => {
          const mias = p.filter((x) => x.seccion === s), ok = mias.filter((x) => x.estado === 'hecho' || x.estado === 'visto').length;
          return el('div', { class: 'tb-hb-f' }, el('span', { class: 'tb-recorte', title: s }, SEC(s)), el('div', { class: 'tb-hb-b' }, el('span', { style: 'width:' + (100 * ok) / mias.length + '%;background:var(--color-ok)' })), el('b', null, ok + '/' + mias.length));
        })));
    },
  });

  // ---- Salud
  P.registrar({
    id: 'salud', titulo: 'Pruebas y compilación', w: 4, h: 4, min: [3, 3],
    firma: () => { const r = resumen(), p = filas('pruebas'), f = filas('rendimiento'); return JSON.stringify([r, p && p.length, f && f.length]); },
    pintar(box) {
      const r = resumen();
      if (!r) return box.replaceChildren(esperando());
      const pr = (filas('pruebas') || []).slice(-24), rend = (filas('rendimiento') || []).filter((x) => x.fps).reverse();
      const fila = (a, b) => el('div', { class: 'tb-kv' }, el('span', { class: 'tb-muted' }, a), el('span', null, b));
      poner(box,
        fila('Pruebas automáticas', el('span', null, el('b', null, TB.num(r.pruebas_correctas) + ' de ' + TB.num(r.pruebas_total)), ' ', TB.chip(r.pruebas_fallan ? 'mal' : 'bien', null, r.pruebas_fallan ? r.pruebas_fallan + ' fallan' : 'pasan'))),
        spark(pr.map((x) => x.correctas), 240, 30),
        fila('Última compilación', el('span', null, TB.chip(r.compilacion_resultado === 'bien' ? 'bien' : 'mal', null, r.compilacion_resultado || '—'), ' ', el('span', { class: 'tb-muted' }, TB.hace(r.compilacion_fecha)))),
        fila('Cuadros por segundo', rend.length ? el('span', null, el('b', null, TB.num(rend[rend.length - 1].fps)), ' ', el('span', { class: 'tb-muted' }, 'meta 60')) : 'sin medir'),
        rend.length > 1 ? spark(rend.map((x) => x.fps), 240, 30, 'var(--color-warn)') : null,
        fila('Errores abiertos', el('span', null, el('b', null, TB.num(r.errores_abiertos)), r.errores_graves ? el('span', { class: 'tb-fallo' }, ' · ' + r.errores_graves + ' graves') : '')),
        fila('Archivos sin guardar', TB.num(r.archivos_sin_guardar)));
    },
  });

  // ---- Uso del plan
  P.registrar({
    movil: true, id: 'uso', titulo: 'Uso del plan de Claude', w: 4, h: 3, min: [3, 3],
    firma: () => { const r = resumen(); return r && JSON.stringify([r.uso_semanal, r.uso_cinco_horas, r.uso_medido, r.uso_base_dia]); },
    pintar(box) {
      const r = resumen();
      if (!r) return box.replaceChildren(esperando());
      const s = +r.uso_semanal, b = +r.uso_base_dia, viejo = r.uso_medido && Date.now() - Date.parse(r.uso_medido) > 45 * 60000;
      const medidor = (v, tope, c) => el('div', { class: 'tb-medidor' }, el('span', { style: 'width:' + Math.min(100, v) + '%;background:' + c }), tope != null ? el('i', { style: 'left:' + Math.min(100, tope) + '%', title: 'Tope de hoy' }) : null);
      const hoy = isNaN(b) ? null : s - b;
      poner(box,
        el('div', { class: 'tb-kv' }, el('span', { class: 'tb-muted' }, 'Semana'), el('b', null, TB.num(s, 0) + ' %')),
        medidor(s, isNaN(b) ? null : b + 10, s - b > 10 ? 'var(--color-bad)' : 'var(--color-ok)'),
        hoy !== null ? el('p', { class: 'tb-note' }, 'Hoy van ', el('b', null, '+' + TB.num(hoy, 0) + ' puntos'), ' de los 10 que se permiten (desde ' + TB.num(b, 0) + ' %).') : null,
        el('div', { class: 'tb-kv' }, el('span', { class: 'tb-muted' }, 'Últimas 5 horas'), el('b', null, TB.num(r.uso_cinco_horas, 0) + ' %')),
        medidor(+r.uso_cinco_horas, null, 'var(--cds-text-secondary)'),
        el('p', { class: viejo ? 'tb-fallo tb-note' : 'tb-muted tb-note' }, (viejo ? 'Dato viejo · ' : '') + 'medido ' + TB.hace(r.uso_medido) + '. Lo anota una sesión de Claude; la compu no puede leerlo sola.'));
    },
  });

  // ---- Proyecto
  P.registrar({
    id: 'proyecto', titulo: 'El proyecto ahora', w: 4, h: 3, min: [3, 2],
    firma: (c) => JSON.stringify(c.v.proyecto || null),
    pintar(box, c) {
      const p = c.v.proyecto;
      if (!p) return box.replaceChildren(esperando());
      const fila = (a, b) => el('div', { class: 'tb-kv' }, el('span', { class: 'tb-muted' }, a), el('span', { class: 'tb-der' }, b));
      box.replaceChildren(fila('Rama', p.rama || '—'), fila('Último commit', el('span', null, p.commit_texto || '—', p.commit_fecha ? el('span', { class: 'tb-muted' }, ' · ', reloj(p.commit_fecha)) : null)),
        fila('Sin guardar', TB.num(p.sin_guardar) + ' archivos'),
        fila('Unity y el juego', p.unity_desde ? el('span', null, 'en uso', reloj(p.unity_desde, ' · lleva ')) : 'libre'));
    },
  });

  // ---- Decisiones y errores
  P.registrar({
    movil: true, id: 'decisiones', titulo: 'Esperan tu respuesta', w: 4, h: 3, min: [3, 2],
    firma: () => { const d = filas('decisiones'); return d && d.map((x) => x.id + x.estado).join(); },
    pintar(box) {
      const d = filas('decisiones');
      if (!d) return box.replaceChildren(esperando());
      const p = d.filter((x) => x.estado === 'pendiente');
      if (!p.length) return box.replaceChildren(esperando('Nada esperando tu respuesta.'));
      box.replaceChildren(el('ul', { class: 'tb-lista' }, p.map((x) => el('li', null, TB.chip(x.tipo), el('span', { class: 'tb-cuerpo' }, x.titulo)))),
        el('p', { class: 'tb-muted tb-note' }, 'Se responden en el tablero de Claude (Oficina del Director).'));
    },
  });
  P.registrar({
    id: 'errores', titulo: 'Errores abiertos', w: 4, h: 4, min: [3, 2],
    firma: () => { const d = filas('errores'); return d && d.map((x) => x.id + x.estado).join(); },
    pintar(box) {
      const d = filas('errores');
      if (!d) return box.replaceChildren(esperando());
      const ord = { grave: 0, molesta: 1, menor: 2 };
      const a = d.filter((x) => x.estado === 'abierto' || x.estado === 'sin_confirmar').sort((x, y) => (ord[x.gravedad] ?? 3) - (ord[y.gravedad] ?? 3));
      if (!a.length) return box.replaceChildren(esperando('Ningún error abierto.'));
      box.replaceChildren(el('ul', { class: 'tb-lista' }, a.slice(0, 12).map((x) => el('li', null, TB.chip(x.gravedad), el('span', { class: 'tb-cuerpo' }, x.titulo, el('span', { class: 'tb-muted' }, x.id + ' · etapa ' + x.etapa))))));
    },
  });

  const grilla = document.getElementById('paneles-grilla'), barraP = document.getElementById('paneles-barra');
  if (grilla && barraP) P.iniciar(grilla, barraP);
  // El resto de las vistas y los datos en vivo avisan acá cuando algo cambia.
  dash.draw('vivo', () => P.pintar(false));

  // Las tablas de agentes salen de lo que cada uno anota; acá se completan con lo que de verdad está corriendo.
  TB.conVivo = (t) => {
    const ses = ((TB.vivo || {}).sesiones || []);
    const corre = new Map();
    const sumar = (id, tarea) => corre.set(id, (corre.get(id) || []).concat(tarea || []));
    for (const s of ses) {
      if (s.estado === 'trabajando' || s.estado === 'pregunta') sumar('director', s.paso || s.titulo);
      s.agentes.filter((a) => a.estado === 'trabajando').forEach((a) => sumar(a.tipo, a.tarea));
    }
    if (!corre.size) return t;
    const r = Object.assign({}, t), deptos = new Map();
    if (t.agentes) r.agentes = t.agentes.map((a) => {
      if (!corre.has(a.id)) return a;
      const tarea = corre.get(a.id).join(' · ');
      deptos.set(a.depto, (deptos.get(a.depto) || []).concat(tarea));
      return Object.assign({}, a, { estado: 'trabajando', tarea, ultima_actividad: 'ahora' });
    });
    if (t.departamentos) r.departamentos = t.departamentos.map((d) => (deptos.has(d.nombre) ? Object.assign({}, d, { estado: 'trabajando', tarea_actual: deptos.get(d.nombre).join(' · ') }) : d));
    if (t.resumen && t.resumen[0] && r.agentes) r.resumen = [Object.assign({}, t.resumen[0], { agentes_trabajando: r.agentes.filter((a) => a.estado === 'trabajando').length })];
    return r;
  };
})();
