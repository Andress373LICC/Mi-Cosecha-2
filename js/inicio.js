(() => {
  const { hoy, L, fecha, h, espigas, estadoServicio, montoCat } = window.MiCosecha;
  const caja = document.getElementById('inicioContenido'), verso = document.getElementById('versiculo');
  const NS = 'http://www.w3.org/2000/svg', FIN = '9999-12-31';
  const COLORES = ['#b5502f', '#d9a83a', '#2f4a32', '#1f2a5a', '#3db3e5'];
  // Textos de la Reina-Valera 1909 (dominio público), comprobados contra fuentes en línea. Añade más solo después de verificarlos.
  const VERSICULOS = [
    ['Fíate de Jehová de todo tu corazón, y no estribes en tu prudencia.', 'Proverbios 3:5'],
    ['Honra á Jehová de tu sustancia, Y de las primicias de todos tus frutos.', 'Proverbios 3:9'],
    ['Y serán llenas tus trojes con abundancia, y tus lagares rebosarán de mosto.', 'Proverbios 3:10'],
    ['El que siembra escasamente, también segará escasamente; y el que siembra en bendiciones, en bendiciones también segará.', '2 Corintios 9:6']];
  const s = (tag, attrs, ...hijos) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v); hijos.forEach(x => e.append(x)); return e; };
  const suma = (l, t) => l.filter(m => m.tipo === t).reduce((a, m) => a + m.monto, 0);
  const sumarDias = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const diasHasta = f => Math.round((new Date(f) - new Date(hoy())) / 864e5);
  const abonado = x => x.abonos.reduce((t, a) => t + a.monto, 0);
  const reciente = x => x.abonos.some(a => a.fecha >= sumarDias(-7));

  function cifras(d, ini, fin) {
    const en = f => f >= ini && f < fin, movs = d.movimientos.filter(m => en(m.fecha));
    const abonos = l => l.reduce((t, x) => t + x.abonos.filter(a => en(a.fecha)).reduce((y, a) => y + a.monto, 0), 0);
    const grupo = g => movs.filter(m => m.tipo === 'gasto' && (d.categorias.find(c => c.id === m.categoriaId) || {}).grupo === g).reduce((t, m) => t + m.monto, 0);
    const fijo = d.semanas.filter(w => en(w.inicio)).reduce((t, w) => t + w.ingreso, 0), variables = suma(movs, 'ingreso');
    const c = { ingreso: fijo + variables, gastos: suma(movs, 'gasto'), compras: grupo('compras'), fidelidad: grupo('fidelidad'), servicios: abonos(d.servicios), deudas: abonos(d.deudas), metas: abonos(d.metas) };
    c.abonos = c.servicios + c.deudas + c.metas; c.queda = c.ingreso - c.gastos - c.abonos;
    return c;
  }
  const dato = (t, v, neg) => h('div', { class: 'dato' + (neg ? ' neg' : '') }, t, h('b', {}, L(v)));
  const comparar = (txt, a, b) => { if (!(b > 0)) return null; const p = Math.round(Math.abs(a - b) / b * 100); return p === 0 ? txt + ' lo mismo que la semana pasada (hasta ahora).' : txt + ' ' + p + ' % ' + (a >= b ? 'más' : 'menos') + ' que la semana pasada (hasta ahora).'; };

  function tarjetaSalud(act, ant) {
    if (!act) return h('div', { class: 'tarjeta ancho' }, h('h2', {}, 'Tu salud financiera'), h('p', {}, 'Registra tu ingreso fijo en Presupuesto para empezar tu primera semana.'));
    return h('div', { class: 'tarjeta ancho' }, h('h2', {}, 'Tu salud financiera esta semana'),
      h('div', { class: 'rejilla' }, dato('Ingresos', act.ingreso), dato('Gastos', act.gastos), dato('Abonado a servicios, deudas y metas', act.abonos), dato('Me queda', act.queda, act.queda < 0)),
      h('p', { class: 'alerta' }, act.queda < 0 ? 'Esta semana ha salido más dinero del que entró.' : '¡Vas bien! Te quedan ' + L(act.queda) + ' esta semana.'),
      ant ? h('p', { class: 'nota' }, comparar('Gastaste', act.gastos, ant.gastos), ' ', comparar('Ingresaste', act.ingreso, ant.ingreso)) : null);
  }

  function dona(act) {
    const partes = [['Servicios', act.servicios], ['Compras', act.compras], ['Fidelidad', act.fidelidad], ['Deudas', act.deudas], ['Metas', act.metas]].map((p, i) => [...p, COLORES[i]]).filter(p => p[1] > 0);
    const total = partes.reduce((t, p) => t + p[1], 0);
    if (!total) return h('p', {}, 'Cuando registres gastos y abonos, aquí verás a dónde va tu dinero.');
    let acum = 0;
    const svg = s('svg', { class: 'dona', viewBox: '0 0 42 42', role: 'img', 'aria-label': 'Reparto de tu dinero esta semana' }, s('circle', { cx: 21, cy: 21, r: 15.9155, fill: 'none', stroke: '#f3e8c9', 'stroke-width': 7 }),
      ...partes.map(p => { const pct = p[1] / total * 100, c = s('circle', { class: 'parte', cx: 21, cy: 21, r: 15.9155, fill: 'none', stroke: p[2], 'stroke-width': 7, 'stroke-dasharray': pct + ' ' + (100 - pct), 'stroke-dashoffset': 25 - acum }); acum += pct; return c; }));
    return h('div', { class: 'dona-caja' }, svg, h('ul', { class: 'leyenda' }, partes.map(p => h('li', {}, h('span', { class: 'punto', style: 'background:' + p[2] }), p[0] + ': ' + L(p[1]) + ' (' + Math.round(p[1] / total * 100) + ' %)'))));
  }

  function barras(d) {
    const n = d.semanas.length, idx = []; for (let i = Math.max(0, n - 4); i < n; i++) idx.push(i);
    if (!idx.length) return h('p', {}, 'Aquí verás cómo crecen tus semanas.');
    const datos = idx.map(i => ({ f: d.semanas[i].inicio, c: cifras(d, d.semanas[i].inicio, i + 1 < n ? d.semanas[i + 1].inicio : FIN) }));
    const max = Math.max(1, ...datos.flatMap(x => [x.c.ingreso, x.c.gastos + x.c.abonos])), ancho = 300 / datos.length;
    const svg = s('svg', { class: 'barras', viewBox: '0 0 300 130', role: 'img', 'aria-label': 'Ingresos y salidas de las últimas semanas' });
    datos.forEach((x, i) => {
      const hi = x.c.ingreso / max * 90, hs = (x.c.gastos + x.c.abonos) / max * 90, x0 = i * ancho + ancho / 2;
      svg.append(s('rect', { class: 'barra', x: x0 - 22, y: 100 - hi, width: 20, height: hi, rx: 6, fill: '#2f4a32' }), s('rect', { class: 'barra', x: x0 + 2, y: 100 - hs, width: 20, height: hs, rx: 6, fill: '#b5502f' }),
        s('text', { x: x0, y: 117, 'text-anchor': 'middle', 'font-size': 9, fill: '#6b5a3e' }, fecha(x.f).slice(0, 5)));
    });
    return h('div', {}, svg, h('p', { class: 'nota' }, 'Verde: lo que entró. Rojo: lo que salió (gastos y abonos).'));
  }

  function resumenPresupuesto(d, sem) {
    const bloque = (g, t) => {
      const cats = d.categorias.filter(c => c.grupo === g); if (!cats.length) return null;
      const asignado = cats.reduce((x, c) => x + montoCat(d, c), 0);
      const gastado = d.movimientos.filter(m => m.tipo === 'gasto' && sem && m.fecha >= sem.inicio && cats.some(c => c.id === m.categoriaId)).reduce((x, m) => x + m.monto, 0);
      return h('div', { class: 'servicio' }, h('h3', {}, t), espigas(asignado > 0 ? Math.min(gastado / asignado, 1) : 0), h('p', { class: 'nota' }, 'Asignado ' + L(asignado) + ' · Gastado ' + L(gastado)));
    };
    const partes = [bloque('compras', 'Compras'), bloque('fidelidad', 'Fidelidad y mayordomía')].filter(Boolean);
    return h('div', { class: 'tarjeta' }, h('h2', {}, 'Mi presupuesto'), partes.length ? partes : h('p', {}, 'Crea tus categorías en Presupuesto y aquí verás cómo las vas usando.'));
  }

  function resumenMetasDeudas(d) {
    const saldo = x => Math.max(x.monto - abonado(x), 0);
    return h('div', { class: 'tarjeta' }, h('h2', {}, 'Metas, deudas y cobros'),
      d.metas.length ? d.metas.slice(0, 4).map(m => h('div', { class: 'servicio' }, h('h3', {}, m.nombre), espigas(m.objetivo > 0 ? Math.min(abonado(m) / m.objetivo, 1) : 0), h('p', { class: 'nota' }, L(abonado(m)) + ' de ' + L(m.objetivo)))) : h('p', {}, 'Aún no tienes metas.'),
      h('div', { class: 'rejilla' }, dato('Total que debes', d.deudas.reduce((t, x) => t + saldo(x), 0)), dato('Total que te deben', d.cobros.reduce((t, x) => t + saldo(x), 0))));
  }

  function avisos(d, sem) {
    const l = [], alerta = t => l.push(['alerta', '⚠️ ' + t]), fiesta = t => l.push(['fiesta', '🎉 ' + t]);
    if (sem && diasHasta(sem.inicio) < -8) alerta('Han pasado ' + (-diasHasta(sem.inicio)) + ' días sin registrar tu ingreso. ¿Ya cobraste?');
    d.servicios.forEach(x => { const e = estadoServicio(x); if (e && e.falta > 0 && diasHasta(e.c.fin) <= 7) alerta('Se acerca el pago de ' + x.nombre + ' (' + fecha(e.c.fin) + '): llevas ' + L(e.abonado) + ' de ' + L(x.monto) + '.'); });
    d.deudas.forEach(x => {
      const sd = Math.max(x.monto - abonado(x), 0);
      if (sd > 0 && x.fecha) { const dias = diasHasta(x.fecha), sinAbonos = !x.abonos.some(a => a.fecha >= sumarDias(-14));
        if (dias < 0) alerta('La fecha de pago de ' + x.nombre + ' ya pasó. Debes ' + L(sd) + '.');
        else if (dias <= 14) alerta('Se acerca la fecha de tu deuda ' + x.nombre + ' (' + fecha(x.fecha) + '): debes ' + L(sd) + '.' + (sinAbonos ? ' Hace 2 semanas o más que no abonas.' : '')); }
      if (x.monto > 0 && sd === 0 && reciente(x)) fiesta('¡Pagaste tu deuda ' + x.nombre + '!');
    });
    d.categorias.forEach(c => { if (!sem) return; const mv = d.movimientos.filter(m => m.categoriaId === c.id && m.fecha >= sem.inicio), pasado = suma(mv, 'gasto') - montoCat(d, c) - suma(mv, 'ingreso'); if (pasado > 0) alerta('Te pasaste en ' + c.nombre + ' por ' + L(pasado) + '.'); });
    d.cobros.forEach(c => { const p = c.monto - abonado(c); if (p > 0) alerta(c.persona + ' te debe ' + L(p) + '.'); else if (c.monto > 0 && reciente(c)) fiesta('¡' + c.persona + ' te pagó todo!'); });
    d.metas.forEach(m => { if (m.objetivo > 0 && abonado(m) >= m.objetivo && reciente(m)) fiesta('¡Lograste tu meta ' + m.nombre + '!'); });
    return h('div', { class: 'tarjeta ancho' }, h('h2', {}, 'Alertas y felicitaciones'),
      l.length ? h('ul', { class: 'avisos' }, l.map(([t, x]) => h('li', { class: t }, x))) : h('p', {}, 'Todo en orden por ahora. ¡Sigue sembrando!'));
  }

  function pintar() {
    const d = Datos.leer(), n = d.semanas.length, sem = n ? d.semanas[n - 1] : null;
    const act = sem ? cifras(d, sem.inicio, FIN) : null, ant = n > 1 ? cifras(d, d.semanas[n - 2].inicio, sem.inicio) : null;
    const v = VERSICULOS[Math.floor(Date.now() / 864e5) % VERSICULOS.length];
    verso.replaceChildren('“' + v[0] + '”', h('cite', {}, v[1] + ' · Reina-Valera 1909'));
    const mes = hoy().slice(0, 7), sig = mes.slice(5) === '12' ? (+mes.slice(0, 4) + 1) + '-01' : mes.slice(0, 5) + String(+mes.slice(5) + 1).padStart(2, '0');
    const m = cifras(d, mes + '-01', sig + '-01');
    caja.replaceChildren(tarjetaSalud(act, ant), window.MiCosecha.tarjetaRacha(d), avisos(d, sem),
      h('div', { class: 'tarjeta' }, h('h2', {}, '¿A dónde va mi dinero?'), act ? dona(act) : h('p', {}, 'Empieza tu semana en Presupuesto.')),
      h('div', { class: 'tarjeta' }, h('h2', {}, 'Siembra y cosecha'), barras(d)),
      resumenPresupuesto(d, sem), resumenMetasDeudas(d),
      h('div', { class: 'tarjeta ancho' }, h('h2', {}, 'Resumen del mes'), h('div', { class: 'rejilla' }, dato('Ingresos', m.ingreso), dato('Gastos', m.gastos), dato('Abonado', m.abonos), dato('Me queda', m.queda, m.queda < 0))));
  }
  pintar();
  window.addEventListener('hashchange', () => { if (location.hash === '' || location.hash === '#inicio') pintar(); });
})();
