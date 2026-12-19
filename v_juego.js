(function () {
  const el = TB.el;
  dash.calc('partidas_total', { inputs: ['partidas'], title: 'Partidas jugadas a mano', description: 'Cuenta las partidas anotadas por Calidad.', fn: (partidas) => partidas.length });
  dash.calc('capturas_total', { inputs: ['capturas'], title: 'Fotos', description: 'Cuenta las fotos de la galería.', fn: (c) => c.filter((x) => x.tipo !== 'video').length });
  dash.calc('videos_total', { inputs: ['capturas'], title: 'Videos', description: 'Cuenta los videos de la galería.', fn: (c) => c.filter((x) => x.tipo === 'video').length });
  const QUIEN = [['', 'Todos'], ['Usuario', 'Vos'], ['Piloto automático', 'Piloto automático'], ['Agentes jugando', 'Agentes'], ['Editor', 'Editor'], ['Departamentos', 'Departamentos']];
  const clase = (q) => 'tb-quien-c tb-q-' + String(q).split(' ')[0].toLowerCase();
  const mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const segura = (s) => typeof s === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
  const f = { quien: '', tipo: '', elegida: null };

  // Video: el cuadro cambia según dónde pasás el dedo o el mouse (es una muestra: el video entero está en la compu del proyecto).
  const portada = (m, grande) => {
    const img = el('img', { src: m.img, alt: m.titulo, loading: 'lazy' });
    const marco = el('div', { class: 'tb-media-marco' + (grande ? ' tb-media-grande' : '') }, img,
      el('div', { class: 'tb-media-ins' }, el('span', { class: clase(m.quien) }, m.quien === 'Usuario' ? 'Vos' : m.quien), m.tipo === 'video' ? el('span', { class: 'tb-play' }, '▶ ' + mmss(m.dur)) : null));
    if (m.tipo === 'video' && m.frames && m.frames.length) {
      const barra = el('div', { class: 'tb-frames-barra' }, el('span'));
      marco.append(barra);
      const ir = (e) => {
        const r = marco.getBoundingClientRect(), x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        const k = Math.min(m.frames.length - 1, Math.floor(x * m.frames.length));
        if (img.dataset.k !== String(k)) { img.src = m.frames[k]; img.dataset.k = String(k); }
        barra.firstChild.style.width = x * 100 + '%';
      };
      marco.addEventListener('pointermove', ir);
      marco.addEventListener('pointerleave', () => { img.src = m.img; img.dataset.k = ''; barra.firstChild.style.width = '0'; });
    }
    return marco;
  };

  dash.draw('galeria', (box) => {
    const d = dash.data('capturas');
    if (TB.vacio(box, TB.st(d))) return;
    const todos = d.data;
    const cuenta = (q) => todos.filter((c) => !q || c.quien === q).length;
    const chips = el('div', { class: 'tb-filtros' },
      el('div', { class: 'tb-seg-ctl', role: 'group', 'aria-label': 'Quién jugó' }, QUIEN.filter(([q]) => !q || cuenta(q)).map(([q, t]) => el('button', { 'aria-pressed': String(f.quien === q), onclick: () => { f.quien = q; f.elegida = null; dash.draw('galeria'); } }, t + ' ' + cuenta(q)))),
      el('div', { class: 'tb-seg-ctl', role: 'group', 'aria-label': 'Tipo' }, [['', 'Fotos y videos'], ['foto', 'Fotos'], ['video', 'Videos']].map(([t, n]) => el('button', { 'aria-pressed': String(f.tipo === t), onclick: () => { f.tipo = t; f.elegida = null; dash.draw('galeria'); } }, n))));
    const rows = todos.filter((c) => (!f.quien || c.quien === f.quien) && (!f.tipo || c.tipo === f.tipo));
    if (!rows.length) { box.replaceChildren(chips, el('p', { class: 'tb-nada' }, 'No hay nada de este tipo todavía.')); return; }
    const sel = rows.find((c) => c.archivo === f.elegida && c.fecha) || rows[0];
    const info = el('div', { class: 'tb-visor-info' },
      el('b', null, sel.titulo),
      el('span', { class: 'tb-muted' }, [sel.quien === 'Usuario' ? 'Jugado por vos' : sel.quien, sel.escena, TB.fecha(sel.fecha), sel.agente].filter(Boolean).join(' · ')),
      sel.tipo === 'video' ? el('span', { class: 'tb-muted' }, 'Pasá el dedo o el mouse por encima para ver el video cuadro por cuadro. El archivo completo (' + TB.num(sel.mb, 1) + ' MB) está en la compu del proyecto.') : null);
    const visor = el('div', { class: 'tb-visor-g' }, portada(sel, true), info);
    const grid = el('div', { class: 'tb-galeria' }, rows.map((c) => {
      const b = el('button', { class: 'tb-foto', 'aria-pressed': String(c === sel), 'aria-label': c.titulo, onclick: () => { f.elegida = c.archivo; dash.draw('galeria'); if (window.innerWidth < 900) box.scrollIntoView({ behavior: 'smooth', block: 'start' }); } },
        el('span', { class: 'tb-foto-img' }, segura(c.img) ? el('img', { src: c.img, alt: '', loading: 'lazy' }) : null,
          c.tipo === 'video' ? el('span', { class: 'tb-play tb-play-c' }, '▶ ' + mmss(c.dur)) : null, el('span', { class: clase(c.quien) + ' tb-quien-ch' }, c.quien === 'Usuario' ? 'Vos' : c.quien.split(' ')[0])),
        el('span', null, c.titulo));
      return b;
    }));
    box.replaceChildren(chips, visor, grid);
  });

  dash.draw('quien-juega', (box) => {
    const p = dash.data('partidas'), c = dash.data('capturas');
    if (TB.vacio(box, TB.st(p, c))) return;
    const n = (q) => p.data.filter((x) => x.quien === q).length;
    const lista = [['Usuario', 'Vos', 'Videos y partidas que jugaste'], ['Piloto automático', 'Piloto automático', 'Vueltas que juega solo el programa'], ['Agente de Calidad', 'Agentes de Calidad', 'Partidas a mano de los agentes'], ['Dirección', 'Dirección', 'Partidas anotadas por Dirección']];
    box.replaceChildren(...lista.map(([q, t, sub]) => {
      const fotos = c.data.filter((x) => x.quien === q || (q === 'Agente de Calidad' && x.quien === 'Agentes jugando'));
      return el('div', { class: 'tb-quien-tarjeta' }, el('span', { class: clase(q) }, t),
        el('b', { class: 'tb-quien-n' }, n(q) + (q === 'Piloto automático' ? '' : '')),
        el('span', { class: 'tb-muted' }, 'partidas anotadas · ' + fotos.filter((x) => x.tipo === 'video').length + ' videos · ' + fotos.filter((x) => x.tipo !== 'video').length + ' fotos'), el('span', { class: 'tb-muted' }, sub));
    }));
  });

  dash.draw('t-compilaciones', (tb) => {
    const d = dash.data('compilaciones');
    if (TB.vacio(tb, TB.st(d))) return;
    TB.filas(tb, d.data, [
      { f: 'fecha', tipo: 'fecha', cls: 'tb-nowrap' },
      { f: 'resultado', fmt: (v) => TB.chip(v) },
      { f: 'errores', tipo: 'num', cls: 'tb-n' },
      { f: 'log', fmt: (v) => el('span', { class: 'tb-mono tb-muted' }, v) },
    ], { vacio: 'Todavía no hay compilaciones anotadas.' });
  });
  dash.draw('comp-tira', (box) => {
    const d = dash.data('compilaciones');
    if (TB.vacio(box, TB.st(d))) return;
    const r = d.data.slice(0, 30).reverse();
    box.replaceChildren(el('div', { class: 'tb-tira' }, r.map((c) => el('i', { class: 'tb-tira-' + (c.resultado === 'bien' ? 'ok' : 'mal'), title: TB.fecha(c.fecha) + ' · ' + c.resultado }))),
      el('span', { class: 'tb-muted tb-note' }, r.filter((c) => c.resultado === 'bien').length + ' bien y ' + r.filter((c) => c.resultado !== 'bien').length + ' con problemas en las últimas ' + r.length + ' compilaciones'));
  });
  dash.draw('partidas', (ul) => {
    const d = dash.data('partidas');
    if (TB.vacio(ul, TB.st(d))) return;
    if (!d.data.length) { ul.replaceChildren(el('li', { class: 'tb-nada' }, 'Todavía no hay partidas anotadas.')); return; }
    ul.replaceChildren(...d.data.map((p) => {
      const res = p.resultado === 'falla' ? 'falló' : p.resultado;
      return el('li', null, TB.chip(res),
        el('span', { class: 'tb-cuerpo' },
          el('span', { class: 'tb-muted' }, TB.fecha(p.fecha) + ' · etapa ' + p.etapa + ' · ', el('span', { class: clase(p.quien) }, p.quien === 'Usuario' ? 'Vos' : p.quien)),
          el('span', null, p.resumen)));
    }));
  });
})();
