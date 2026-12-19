(function () {
  const el = TB.el;
  dash.calc('codigo_totales', {
    inputs: ['archivos'],
    title: 'Líneas sumadas y quitadas',
    description: 'Suma las líneas nuevas y las borradas de todos los archivos sin guardar.',
    fn: (archivos) => [{ mas: archivos.reduce((s, a) => s + (+a.mas || 0), 0), menos: archivos.reduce((s, a) => s + (+a.menos || 0), 0) }],
  });
  dash.calc('ramas_total', {
    inputs: ['ramas'],
    title: 'Cantidad de ramas',
    description: 'Cuenta las ramas, en esta computadora y en GitHub.',
    fn: (ramas) => ramas.length,
  });
  dash.calc('commits_dia', {
    inputs: ['commits'],
    title: 'Commits por día',
    description: 'Cuenta los commits de cada uno de los últimos 21 días.',
    fn: (commits) => {
      const porDia = new Map();
      for (const c of commits) {
        const dia = String(c.fecha).slice(0, 10);
        const v = porDia.get(dia) || { dia, commits: 0, lineas: 0 };
        v.commits += 1;
        v.lineas += (+c.mas || 0) + (+c.menos || 0);
        porDia.set(dia, v);
      }
      const hoy = new Date();
      const filas = [];
      for (let i = 20; i >= 0; i--) {
        const t = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - i);
        const dia = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
        filas.push(porDia.get(dia) || { dia, commits: 0, lineas: 0 });
      }
      return filas;
    },
  });
  dash.draw('commits-dia', (box) => {
    const d = dash.data('commits_dia');
    if (TB.vacio(box, TB.st(d))) return;
    TB.barras(box, d.data || [], {
      aria: 'Commits por día en las últimas tres semanas',
      etiqueta: (r) => TB.dia(r.dia),
      series: [{ v: (r) => r.commits, color: dash.colors[0], tip: (r) => TB.dia(r.dia) + ': ' + r.commits + (r.commits === 1 ? ' commit' : ' commits') }],
    });
  });
  let areaSel = '';
  dash.draw('filtro-area', (sel) => {
    const d = dash.data('archivos');
    const rows = d.status === 'ok' ? d.data : [];
    const areas = Array.from(new Set(rows.map((r) => r.area))).sort();
    sel.replaceChildren(new Option('Todas las áreas', ''), ...areas.map((a) => new Option(a, a)));
    sel.value = areaSel;
    sel.onchange = () => { areaSel = sel.value; dash.draw('t-archivos'); };
  });
  let rutaSel = null;
  const TONO_EST = { nuevo: 'anda', 'carpeta nueva': 'anda', borrado: 'grave', cambiado: 'pendiente' };
  dash.draw('t-archivos', (tb) => {
    const d = dash.data('archivos');
    if (TB.vacio(tb, TB.st(d))) return;
    const rows = d.data.filter((r) => !areaSel || r.area === areaSel);
    TB.filas(tb, rows, [
      { f: 'ruta', fmt: (v, r) => el('span', { class: 'tb-mono' }, v, r.archivos > 1 ? el('span', { class: 'tb-muted' }, ' (' + TB.num(r.archivos) + ' archivos)') : null) },
      { f: 'estado', fmt: (v) => TB.chip(TONO_EST[v] || 'pendiente', null, TB.palabra(v)) },
      { f: 'area' },
      { f: 'depto', fmt: (v) => el('span', { class: 'tb-quien' }, TB.punto(v), v) },
      { f: 'mas', tipo: 'num', cls: 'tb-n' },
      { f: 'menos', tipo: 'num', cls: 'tb-n' },
    ], {
      click: (r) => {
        rutaSel = r.ruta;
        dash.draw('t-archivos');
        dash.draw('diff');
        const c = document.getElementById('diff-card');
        if (c && window.innerWidth < 900) c.scrollIntoView({ behavior: 'smooth', block: 'start' });
      },
      sel: (r) => r.ruta === rutaSel,
      vacio: 'No hay archivos sin guardar.',
    });
  });
  dash.draw('diff', (box) => {
    const d = dash.data('diffs');
    if (TB.vacio(box, TB.st(d))) return;
    if (!rutaSel) { box.replaceChildren(el('p', { class: 'tb-nada' }, 'Elegí un archivo de la lista de arriba.')); return; }
    const r = d.data.find((x) => x.ruta === rutaSel);
    if (!r) { box.replaceChildren(el('p', { class: 'tb-note' }, el('span', { class: 'tb-mono' }, rutaSel), ': no hay extracto (es una imagen, un archivo de Unity o es muy grande).')); return; }
    const pre = el('pre', { class: 'tb-diff', 'data-source': 'diffs', 'data-field': 'extracto', 'data-where': 'ruta=' + TB.enc(r.ruta) });
    for (const linea of String(r.extracto).split('\n')) {
      const c = linea.startsWith('+') && !linea.startsWith('+++') ? 'tb-mas' : linea.startsWith('-') && !linea.startsWith('---') ? 'tb-menos' : linea.startsWith('@@') ? 'tb-arroba' : null;
      pre.append(el('span', { class: c }, linea + '\n'));
    }
    box.replaceChildren(el('p', { class: 'tb-note tb-mono' }, r.ruta), pre);
  });
  dash.draw('t-commits', (tb) => {
    const d = dash.data('commits');
    if (TB.vacio(tb, TB.st(d))) return;
    TB.filas(tb, d.data.slice(0, 60), [
      { f: 'fecha', tipo: 'fecha', cls: 'tb-nowrap' },
      { f: 'mensaje', fmt: (v, r) => el('span', null, v, el('br'), el('span', { class: 'tb-muted tb-mono' }, r.hash + ' · +' + TB.num(r.mas) + ' −' + TB.num(r.menos))) },
      { f: 'archivos', tipo: 'num', cls: 'tb-n' },
      { f: 'subido', fmt: (v) => TB.chip(v, null, v === 'sí' ? 'subido' : 'sin subir') },
    ]);
  });
  dash.draw('t-ramas', (tb) => {
    const d = dash.data('ramas');
    if (TB.vacio(tb, TB.st(d))) return;
    TB.filas(tb, d.data, [
      { f: 'rama', fmt: (v) => el('span', { class: 'tb-mono' }, v) },
      { f: 'donde' },
      { f: 'adelante_de_main', tipo: 'num', cls: 'tb-n' },
      { f: 'atras_de_main', tipo: 'num', cls: 'tb-n' },
      { f: 'fecha', tipo: 'dia' },
    ]);
  });
})();
