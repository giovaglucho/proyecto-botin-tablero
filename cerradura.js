// Abre el tablero cifrado y lo mantiene en vivo.
// - En vivo: pide cada 5 segundos v/<turno> a la rama «vivo» (la sube vivo.py; ahí se explica por qué va por turnos).
//   Trae lo que hacen las sesiones y la huella de cada grupo de tablas; solo se bajan los grupos que cambiaron.
// - De respaldo, si no hay señal: «ultimo» en la misma rama y, si tampoco está, datos.bin en GitHub Pages.
// Formato de cada archivo: "PBT1" | vueltas (4 bytes) | sal (16) | iv (12) | AES-GCM(JSON comprimido con gzip).
(function () {
  const GUARDADA = 'proyecto-botin-tablero-llave';
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const BASE = LOCAL ? 'vivo/' : 'https://raw.githubusercontent.com/giovaglucho/proyecto-botin-tablero/vivo/';
  const TURNO_MS = 5000;
  const form = document.getElementById('cerradura-form');
  const campo = document.getElementById('cerradura-clave');
  const recordar = document.getElementById('cerradura-recordar');
  const aviso = document.getElementById('cerradura-aviso');
  const boton = form.querySelector('button');
  let llave = null;
  let reloj = null;
  let pausa = 0; // si GitHub pide ir más despacio, se espera más entre pedidos
  const crudas = {}; // tablas tal como llegaron, sin completar con lo que está en vivo
  const tengo = {}; // grupo -> huella que ya se bajó
  const b64 = (u8) => btoa(String.fromCharCode(...u8));
  const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const decir = (txt, malo) => { aviso.textContent = txt; aviso.className = 'tb-note' + (malo ? ' tb-fallo' : ''); };

  async function bajar(url) {
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) { const e = new Error('bajar:' + r.status); e.codigo = r.status; throw e; }
    const b = new Uint8Array(await r.arrayBuffer());
    if (b.length < 40 || String.fromCharCode(b[0], b[1], b[2], b[3]) !== 'PBT1') throw new Error('formato');
    return { vueltas: new DataView(b.buffer, 4, 4).getUint32(0), sal: b.slice(8, 24), iv: b.slice(24, 36), cifrado: b.slice(36) };
  }
  const bajarTurno = () => bajar(BASE + 'v/' + Math.floor(Date.now() / TURNO_MS));
  const bajarRespaldo = () => bajar('datos.bin?t=' + Date.now());
  async function bajarLoQueHaya() {
    for (const f of [bajarTurno, () => bajar(BASE + 'ultimo'), bajarRespaldo]) {
      try { return await f(); } catch (e) { /* se prueba con el siguiente */ }
    }
    throw new Error('sin conexión');
  }
  async function derivar(clave, sal, vueltas) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: vueltas }, base, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
  }
  async function abrir(p, k) {
    const plano = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: p.iv }, k, p.cifrado);
    const texto = await new Response(new Blob([plano]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    return JSON.parse(texto);
  }

  const dibujarTablas = (todo) => { if (Object.keys(crudas).length) dash.actualizar(TB.conVivo(crudas), todo); };
  let bajando = null;
  function bajarTablas(huellas) {
    if (bajando) return bajando;
    const faltan = Object.keys(huellas || {}).filter((g) => tengo[g] !== huellas[g]).sort((a) => (a === 'base' ? -1 : 1));
    if (!faltan.length) { dibujarTablas(true); return null; }
    bajando = (async () => {
      let fallas = 0;
      for (const g of faltan) { // «base» primero: con eso ya se ve casi todo; las fotos llegan después
        try {
          Object.assign(crudas, (await abrir(await bajar(BASE + 't/' + huellas[g]), llave)).tablas);
          tengo[g] = huellas[g];
          dibujarTablas(false);
        } catch (e) { fallas++; } // se vuelve a probar en la próxima señal
      }
      if (fallas && !Object.keys(crudas).length) await usarRespaldo();
      else if (!fallas) dibujarTablas(true);
    })().finally(() => { bajando = null; });
    return bajando;
  }
  async function usarRespaldo() {
    try { Object.assign(crudas, (await abrir(await bajarRespaldo(), llave)).tablas); dibujarTablas(true); } catch (e) { if (!Object.keys(crudas).length) dash.fallo(); }
  }
  // Si se publicó una página nueva, la que está abierta se renueva sola (una vez por versión, y con un margen
  // para que GitHub Pages termine de armarla).
  let vista = '', desde = 0;
  function renovar(pagina) {
    if (!pagina || pagina === document.documentElement.dataset.pagina) return;
    if (pagina !== vista) { vista = pagina; desde = Date.now(); }
    if (Date.now() - desde < 90000 || sessionStorage.getItem('pagina') === pagina) return;
    sessionStorage.setItem('pagina', pagina);
    location.reload();
  }
  function recibir(x) {
    document.body.classList.remove('cerrado');
    if (x.sesiones) {
      renovar(x.pagina);
      if (!TB.vivo || !TB.vivo.emitido || x.emitido >= TB.vivo.emitido) TB.vivo = x;
      dash.draw('vivo');
      dash.draw('senal');
      bajarTablas(TB.vivo.tablas);
    } else { // era el respaldo: sin datos en vivo
      TB.vivo = Object.assign({ falla: true }, TB.vivo);
      Object.assign(crudas, x.tablas);
      dibujarTablas(true);
      dash.draw('vivo');
      dash.draw('senal');
    }
  }
  async function pedir() {
    clearTimeout(reloj);
    if (!llave || document.hidden) return;
    try { recibir(await abrir(await bajarTurno(), llave)); pausa = 0; } catch (e) {
      pausa = e.codigo === 429 || e.codigo === 403 ? Math.min(120000, Math.max(20000, pausa * 2)) : Math.min(60000, pausa + 5000);
      if (e.codigo === 404 && !TB.vivo) { try { recibir(await abrir(await bajar(BASE + 'ultimo'), llave)); } catch (e2) { /* queda el respaldo */ } }
    }
    // Se pide apenas empieza el turno siguiente.
    clearTimeout(reloj);
    reloj = setTimeout(pedir, (pausa || 0) + TURNO_MS - (Date.now() % TURNO_MS) + 150);
  }

  async function guardarLlave(k, sal) {
    const cruda = new Uint8Array(await crypto.subtle.exportKey('raw', k));
    localStorage.setItem(GUARDADA, JSON.stringify({ llave: b64(cruda), sal: b64(sal) }));
  }
  async function llaveGuardada(sal) {
    try {
      const g = JSON.parse(localStorage.getItem(GUARDADA) || 'null');
      if (!g || g.sal !== b64(sal)) return null;
      return await crypto.subtle.importKey('raw', deB64(g.llave), { name: 'AES-GCM' }, true, ['decrypt']);
    } catch (e) { return null; }
  }
  async function inicio() {
    if (!window.crypto || !crypto.subtle || !window.DecompressionStream) {
      decir('Este navegador es muy viejo para abrir el tablero. Probá con Chrome, Safari o Edge actualizados.', true);
      boton.disabled = true;
      return;
    }
    try {
      const p = await bajarLoQueHaya();
      const k = await llaveGuardada(p.sal);
      if (k) {
        let x = null;
        try { x = await abrir(p, k); } catch (e) { localStorage.removeItem(GUARDADA); }
        if (x) { llave = k; recibir(x); pedir(); return; }
      }
    } catch (e) {
      decir('No se pudo bajar el tablero. Revisá la conexión y recargá la página.', true);
    }
    campo.focus();
  }
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    boton.disabled = true;
    decir('Abriendo…');
    try {
      const p = await bajarLoQueHaya();
      const k = await derivar(campo.value.trim(), p.sal, p.vueltas);
      let x;
      try { x = await abrir(p, k); } catch (e) { decir('La contraseña no es correcta.', true); boton.disabled = false; campo.select(); return; }
      llave = k;
      if (recordar.checked) await guardarLlave(k, p.sal); else localStorage.removeItem(GUARDADA);
      campo.value = '';
      decir('');
      recibir(x);
      pedir();
    } catch (e) {
      decir('No se pudo bajar el tablero. Revisá la conexión y probá de nuevo.', true);
    }
    boton.disabled = false;
  });
  document.getElementById('cerrar-llave').addEventListener('click', () => {
    localStorage.removeItem(GUARDADA);
    location.reload();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pedir(); });
  window.addEventListener('online', pedir);
  inicio();
})();
