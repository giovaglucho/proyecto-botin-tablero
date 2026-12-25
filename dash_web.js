// Versión web del tablero: hace las veces del motor de tableros de claude.ai (dash.draw, dash.data, dash.calc...)
// para que las mismas vistas (comun.js y v_*.js) anden en GitHub Pages. Los datos llegan de cerradura.js.
(function () {
  window.TB = window.TB || {};
  TB.web = true;
  TB.enlaceClaude = 'https://claude.ai/artifact/3q3TKcPF45ify725k5x5LK';
  const datos = { respuestas: [] }; // las respuestas se guardan en el tablero de Claude; acá no hay
  const huellas = {};
  let estado = 'loading';
  let completo = false; // false mientras todavía faltan bajar tablas pesadas (fotos, texturas)
  const calcs = {};
  const dibujos = {};
  const montados = new Map();
  function data(id) {
    const c = calcs[id];
    if (c) {
      const ins = c.inputs.map(data);
      if (ins.some((i) => i.status === 'error')) return { status: 'error', data: null };
      if (ins.some((i) => i.status !== 'ok')) return { status: 'loading', data: null };
      try { return { status: 'ok', data: c.fn(...ins.map((i) => i.data)) }; } catch (e) { console.error('cálculo ' + id, e); return { status: 'error', data: null }; }
    }
    if (estado !== 'ok') return { status: estado, data: null };
    if (!(id in datos)) return { status: completo ? 'error' : 'loading', data: null };
    return { status: 'ok', data: datos[id] };
  }
  const visible = (el) => { const s = el.closest('.tb-view'); return !s || !s.hidden; };
  function pintar(nombre, soloVisibles, filtro) {
    const def = dibujos[nombre];
    if (!def) return;
    document.querySelectorAll('[data-draw="' + nombre + '"]').forEach((el) => {
      if ((soloVisibles && !visible(el)) || (filtro && !filtro(el))) return;
      try {
        if (typeof def === 'function') def(el);
        else {
          if (!montados.has(el)) montados.set(el, def.mount ? def.mount(el) : undefined);
          def.update(el, montados.get(el));
        }
      } catch (e) { console.error('dibujo ' + nombre, e); }
    });
  }
  const pintarTodo = (soloVisibles) => Object.keys(dibujos).forEach((n) => pintar(n, soloVisibles));
  window.dash = {
    colors: ['#4e8ff7', '#e8c33d', '#2fb39a', '#f08a3c', '#e0559a', '#6cc04a', '#9a7cf0', '#e5604f'],
    draw(nombre, def) {
      if (def === undefined) { pintar(nombre); return; }
      dibujos[nombre] = def;
      pintar(nombre);
    },
    data,
    calc(id, c) { calcs[id] = c; },
    setLink(id) { history.replaceState(null, '', '#' + id); },
    // Lo usa cerradura.js:
    // Cambia solo las tablas que de verdad son distintas y vuelve a dibujar solo lo que depende de ellas.
    actualizar(tablas, todo) {
      const firmas = {};
      const nuevas = new Set(Object.keys(tablas).filter((k) => { firmas[k] = JSON.stringify(tablas[k]); return firmas[k] !== huellas[k]; }));
      const primera = estado !== 'ok' || (todo && !completo);
      nuevas.forEach((k) => { datos[k] = tablas[k]; huellas[k] = firmas[k]; });
      estado = 'ok';
      completo = completo || !!todo;
      if (primera) { pintarTodo(false); return; }
      if (!nuevas.size) return;
      for (let sumo = true; sumo;) {
        sumo = false;
        for (const [id, c] of Object.entries(calcs)) if (!nuevas.has(id) && c.inputs.some((i) => nuevas.has(i))) { nuevas.add(id); sumo = true; }
      }
      Object.keys(dibujos).forEach((n) => pintar(n, false, (el) => {
        const de = el.closest('[data-source]');
        return !de || de.dataset.source.split(/\s+/).some((i) => nuevas.has(i));
      }));
    },
    fallo() { estado = 'error'; pintarTodo(false); },
  };
  // Al abrir una pestaña o cambiar el ancho, se vuelve a dibujar lo visible (los gráficos usan el ancho real).
  document.querySelectorAll('.tb-view').forEach((s) => new MutationObserver(() => { if (!s.hidden) pintarTodo(true); })
    .observe(s, { attributes: true, attributeFilter: ['hidden'] }));
  let espera = null;
  window.addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(() => pintarTodo(true), 200); });
})();
