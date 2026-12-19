// Motor de paneles de la pestaña «Ahora» (solo web): se arrastran por el título, se agrandan desde la esquina,
// se ocultan con la ✕ y se vuelven a sumar desde «Paneles». El orden y los tamaños quedan guardados en este aparato.
(function () {
  if (!TB.web) return;
  const el = TB.el;
  const EN_CEL = window.matchMedia('(max-width: 760px)').matches;
  const LLAVE = EN_CEL ? 'tb-paneles-cel-v1' : 'tb-paneles-v1';
  const COLS = 12, FILA = 64, GAP = 12;
  const defs = [];
  const estado = { orden: [], ocultos: [], tam: {} };
  try { Object.assign(estado, JSON.parse(localStorage.getItem(LLAVE) || '{}')); } catch (e) { /* guardado roto: se usa el de fábrica */ }
  let primeraVez = !localStorage.getItem(LLAVE);
  const guardar = () => { try { localStorage.setItem(LLAVE, JSON.stringify(estado)); } catch (e) { /* sin lugar: no pasa nada */ } };
  const movil = () => window.matchMedia('(max-width: 760px)').matches;
  let grilla = null, barra = null;
  const firmas = new Map();

  const tam = (d) => { const t = estado.tam[d.id] || [d.w, d.h]; return [Math.min(COLS, Math.max(d.min ? d.min[0] : 3, t[0])), Math.max(d.min ? d.min[1] : 2, t[1])]; };
  const nodo = (id) => grilla.querySelector('[data-p="' + id + '"]');

  function crear(d) {
    const [w, h] = tam(d);
    const cuerpo = el('div', { class: 'tb-panel-cuerpo' });
    const p = el('section', { class: 'tb-panel', 'data-p': d.id, style: '--w:' + w + ';--h:' + h },
      el('header', { class: 'tb-panel-cab' },
        el('span', { class: 'tb-grip', title: 'Arrastrá para mover', 'aria-label': 'Mover ' + d.titulo }, '⠿'),
        el('h2', null, d.titulo),
        el('span', { class: 'tb-panel-acc' },
          el('button', { class: 'tb-mini tb-solo-movil', title: 'Subir', 'aria-label': 'Subir ' + d.titulo, onclick: () => mover(d.id, -1) }, '▲'),
          el('button', { class: 'tb-mini tb-solo-movil', title: 'Bajar', 'aria-label': 'Bajar ' + d.titulo, onclick: () => mover(d.id, 1) }, '▼'),
          el('button', { class: 'tb-mini', title: 'Ocultar este panel', 'aria-label': 'Ocultar ' + d.titulo, onclick: () => ocultar(d.id) }, '✕'))),
      cuerpo,
      el('span', { class: 'tb-tirador', title: 'Arrastrá para cambiar el tamaño', 'aria-hidden': 'true' }));
    p.querySelector('.tb-grip').addEventListener('pointerdown', (e) => arrastrar(e, p));
    p.querySelector('.tb-tirador').addEventListener('pointerdown', (e) => agrandar(e, p, d));
    return p;
  }

  function orden() { return Array.from(grilla.children).map((n) => n.dataset.p); }
  function mover(id, paso) {
    const n = nodo(id), vecino = paso < 0 ? n.previousElementSibling : n.nextElementSibling;
    if (!vecino) return;
    if (paso < 0) grilla.insertBefore(n, vecino); else grilla.insertBefore(vecino, n);
    estado.orden = orden(); guardar();
    n.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function ocultar(id) {
    const n = nodo(id);
    if (n) n.remove();
    firmas.delete(id);
    if (!estado.ocultos.includes(id)) estado.ocultos.push(id);
    estado.orden = orden(); guardar(); menu();
  }
  function mostrar(id) {
    const d = defs.find((x) => x.id === id);
    estado.ocultos = estado.ocultos.filter((x) => x !== id);
    const n = crear(d);
    grilla.insertBefore(n, grilla.firstChild);
    estado.orden = orden(); guardar(); pintar(true); menu();
    n.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function arrastrar(e, p) {
    if (movil() || e.button > 0) return;
    e.preventDefault();
    const grip = e.currentTarget;
    grip.setPointerCapture(e.pointerId);
    p.classList.add('tb-arrastrando');
    grilla.classList.add('tb-moviendo');
    const mueve = (ev) => {
      const sobre = document.elementsFromPoint(ev.clientX, ev.clientY).find((n) => n.classList && n.classList.contains('tb-panel') && n !== p);
      if (!sobre) return;
      const r = sobre.getBoundingClientRect();
      const despues = ev.clientY > r.top + r.height * 0.5 && ev.clientX > r.left + r.width * 0.15 ? true : ev.clientY > r.top + r.height * 0.5 + r.height * 0.25;
      const ref = despues ? sobre.nextElementSibling : sobre;
      if (ref !== p && ref !== p.nextElementSibling) grilla.insertBefore(p, ref);
      const y = ev.clientY;
      if (y < 90) window.scrollBy(0, -18); else if (y > innerHeight - 90) window.scrollBy(0, 18);
    };
    const suelta = () => {
      grip.removeEventListener('pointermove', mueve);
      grip.removeEventListener('pointerup', suelta);
      grip.removeEventListener('pointercancel', suelta);
      p.classList.remove('tb-arrastrando');
      grilla.classList.remove('tb-moviendo');
      estado.orden = orden(); guardar();
    };
    grip.addEventListener('pointermove', mueve);
    grip.addEventListener('pointerup', suelta);
    grip.addEventListener('pointercancel', suelta);
    grip.addEventListener('lostpointercapture', suelta);
    window.addEventListener('mouseup', suelta, { once: true });
  }

  function agrandar(e, p, d) {
    if (movil() || e.button > 0) return;
    e.preventDefault();
    const t = e.currentTarget;
    t.setPointerCapture(e.pointerId);
    const [w0, h0] = tam(d);
    const colW = (grilla.clientWidth + GAP) / COLS, x0 = e.clientX, y0 = e.clientY;
    p.classList.add('tb-arrastrando');
    const mueve = (ev) => {
      const w = Math.min(COLS, Math.max(d.min ? d.min[0] : 3, w0 + Math.round((ev.clientX - x0) / colW)));
      const h = Math.min(30, Math.max(d.min ? d.min[1] : 2, h0 + Math.round((ev.clientY - y0) / (FILA + GAP))));
      estado.tam[d.id] = [w, h];
      p.style.setProperty('--w', w); p.style.setProperty('--h', h);
    };
    const suelta = () => {
      t.removeEventListener('pointermove', mueve); t.removeEventListener('pointerup', suelta); t.removeEventListener('pointercancel', suelta);
      p.classList.remove('tb-arrastrando'); guardar();
    };
    t.addEventListener('pointermove', mueve); t.addEventListener('pointerup', suelta); t.addEventListener('pointercancel', suelta);
    t.addEventListener('lostpointercapture', suelta); window.addEventListener('mouseup', suelta, { once: true });
  }

  function armar() {
    grilla.replaceChildren();
    if (primeraVez && EN_CEL) { estado.ocultos = defs.filter((d) => !d.movil).map((d) => d.id); estado.orden = defs.filter((d) => d.movil).map((d) => d.id); }
    primeraVez = false;
    const ids = defs.map((d) => d.id);
    const ord = estado.orden.filter((i) => ids.includes(i)).concat(ids.filter((i) => !estado.orden.includes(i) && !estado.ocultos.includes(i)));
    ord.filter((i) => !estado.ocultos.includes(i)).forEach((i) => grilla.append(crear(defs.find((d) => d.id === i))));
    menu();
  }

  function menu() {
    const lista = barra && barra.querySelector('.tb-menu-lista');
    if (!lista) return;
    const ocultos = defs.filter((d) => estado.ocultos.includes(d.id));
    lista.replaceChildren(...(ocultos.length
      ? ocultos.map((d) => el('button', { onclick: () => { mostrar(d.id); lista.parentElement.open = false; } }, '+ ' + d.titulo))
      : [el('p', { class: 'tb-muted' }, 'Todos los paneles están a la vista.')]).concat(ocultos.length > 1 ? [el('button', { onclick: () => { estado.ocultos = []; estado.orden = []; guardar(); armar(); pintar(true); lista.parentElement.open = false; } }, '+ Mostrar todos')] : []));
    const n = barra.querySelector('.tb-menu-n');
    if (n) n.textContent = ocultos.length ? ' (' + ocultos.length + ' ocultos)' : '';
  }

  function pintar(todos) {
    if (!grilla) return;
    const ctx = { v: TB.vivo || {}, d: (id) => dash.data(id) };
    for (const d of defs) {
      const n = nodo(d.id);
      if (!n) continue;
      let f;
      try { f = d.firma ? d.firma(ctx) : null; } catch (e) { f = Math.random(); }
      if (!todos && f !== null && firmas.get(d.id) === f) continue;
      firmas.set(d.id, f);
      const cuerpo = n.querySelector('.tb-panel-cuerpo');
      const guarda = {};
      cuerpo.querySelectorAll('[data-guarda]').forEach((x) => { guarda[x.dataset.guarda] = x.scrollTop; });
      const top = cuerpo.scrollTop;
      try { d.pintar(cuerpo, ctx); } catch (e) { console.error('panel ' + d.id, e); cuerpo.replaceChildren(el('span', { class: 'tb-fallo' }, 'Este panel no se pudo dibujar.')); }
      cuerpo.scrollTop = top;
      cuerpo.querySelectorAll('[data-guarda]').forEach((x) => { x.scrollTop = guarda[x.dataset.guarda] || 0; });
    }
  }

  TB.paneles = {
    registrar(d) { defs.push(d); },
    iniciar(g, b) {
      grilla = g; barra = b;
      barra.querySelector('[data-acc="restaurar"]').addEventListener('click', () => {
        estado.orden = []; estado.ocultos = []; estado.tam = {}; primeraVez = true; armar(); guardar(); pintar(true);
      });
      const pant = barra.querySelector('[data-acc="pantalla"]');
      pant.addEventListener('click', () => {
        const a = document.documentElement;
        if (document.fullscreenElement) document.exitFullscreen(); else if (a.requestFullscreen) a.requestFullscreen().catch(() => {});
      });
      document.addEventListener('fullscreenchange', () => document.body.classList.toggle('tb-transmision', !!document.fullscreenElement));
      armar(); pintar(true);
    },
    pintar,
  };
})();
