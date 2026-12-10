(() => {
  const { iso, hoy, L, num, id, fecha, h, espigas } = window.MiCosecha;
  const raiz = document.getElementById('presupuesto');
  const DIA = 864e5;
  const guardar = fn => { Datos.cambiar(fn); pintar(); };
  const campo = (texto, input) => h('label', {}, texto, input);
  const entrada = (etiqueta, valor, alCambiar, extra) => h('input', Object.assign({ type: 'number', min: '0', step: '0.01', value: valor || '', 'aria-label': etiqueta, onchange: alCambiar }, extra));
  const opciones = (lista, actual) => lista.map(([v, t]) => h('option', { value: v, selected: v === actual }, t));

  const variables = (d, sem) => sem ? d.movimientos.filter(m => m.tipo === 'ingreso' && m.fecha >= sem.inicio).reduce((t, m) => t + m.monto, 0) : 0;
  const abonosMD = (d, sem) => sem ? [...d.metas, ...d.deudas].reduce((t, x) => t + x.abonos.filter(a => a.fecha >= sem.inicio).reduce((y, a) => y + a.monto, 0), 0) : 0;
  const abiertos = new Set(); // recuerda qué listas están desplegadas al volver a pintar
  const desplegable = (clave, titulo, ...hijos) => h('details', { open: abiertos.has(clave), ontoggle: e => { if (e.target.open) abiertos.add(clave); else abiertos.delete(clave); } }, h('summary', {}, titulo), ...hijos);
  const quitar = (etiqueta, fn) => h('button', { class: 'btn suave chico', 'aria-label': etiqueta, onclick: fn }, 'Quitar');
  const listaAbonos = s => s.abonos.length ? desplegable('ab' + s.id, 'Abonos (' + s.abonos.length + ')', h('ul', { class: 'historial' },
    s.abonos.map((a, i) => h('li', {}, fecha(a.fecha) + ': ' + L(a.monto), quitar('Quitar el abono de ' + L(a.monto) + ' del ' + fecha(a.fecha), () => guardar(() => { s.abonos.splice(i, 1); })))).reverse())) : null;
  const historialSemanas = d => d.semanas.length ? desplegable('semanas', 'Semanas registradas (' + d.semanas.length + ')', h('ul', { class: 'historial' },
    d.semanas.map((w, i) => h('li', {}, fecha(w.inicio) + ': ' + L(w.ingreso), quitar('Quitar la semana del ' + fecha(w.inicio), () => guardar(() => { d.semanas.splice(i, 1); })))).reverse())) : null;

  const diaEn = (a, m, d) => new Date(a, m, Math.min(d, new Date(a, m + 1, 0).getDate()));
  // Ciclo mensual de un servicio: la cajita cuenta lo abonado después del pago anterior y hasta el próximo pago.
  function ciclo(dia) {
    const t = new Date(), h0 = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    let fin = diaEn(h0.getFullYear(), h0.getMonth(), dia);
    if (fin < h0) fin = diaEn(h0.getFullYear(), h0.getMonth() + 1, dia);
    const ini = diaEn(fin.getFullYear(), fin.getMonth() - 1, dia);
    return { inicio: iso(ini), fin: iso(fin), dias: Math.max(1, Math.round((fin - h0) / DIA)) };
  }
  function estado(s) {
    if (!s.dia || !s.monto) return null;
    const c = ciclo(s.dia);
    const abonado = s.abonos.filter(a => a.fecha > c.inicio && a.fecha <= c.fin).reduce((t, a) => t + a.monto, 0);
    const falta = Math.max(s.monto - abonado, 0);
    const periodos = s.frecuencia === 'dia' ? c.dias : Math.max(1, Math.ceil(c.dias / 7));
    return { c, abonado, falta, pct: Math.min(abonado / s.monto, 1), cuota: falta / periodos };
  }

  function tarjetaIngreso(d, sem, abServ, repartido, libre) {
    const nuevo = entrada('Ingreso fijo de la semana', '', null, { placeholder: 'Ej. 2500' });
    const dias = sem ? Math.round((new Date(hoy()) - new Date(sem.inicio)) / DIA) : 0;
    const dato = (t, v, neg) => h('div', { class: 'dato' + (neg ? ' neg' : '') }, t, h('b', {}, L(v)));
    return h('div', { class: 'tarjeta' }, h('h2', {}, 'Ingreso fijo semanal'),
      sem ? h('p', { class: 'nota' }, 'Tu semana empezó el ' + fecha(sem.inicio) + '.') : h('p', {}, 'Empieza registrando lo que cobraste esta semana. Todo lo demás se reparte a partir de ahí.'),
      dias > 8 ? h('p', { class: 'alerta' }, 'Han pasado ' + dias + ' días sin registrar tu ingreso. ¿Ya cobraste?') : null,
      sem ? h('div', { class: 'rejilla' }, dato('Ingreso fijo', sem.ingreso), dato('Ingresos variables', variables(d, sem)), dato('Abonado a servicios', abServ), dato('Abonado a metas y deudas', abonosMD(d, sem)), dato('Compras y fidelidad', repartido), dato(libre < 0 ? 'Te pasaste por' : 'Sin asignar', Math.abs(libre), libre < 0)) : null,
      sem ? h('div', { class: 'fila' }, campo('Corregir el ingreso de esta semana', entrada('Corregir ingreso', sem.ingreso, e => guardar(() => { sem.ingreso = num(e.target.value); })))) : null,
      h('div', { class: 'fila' }, campo(sem ? 'Cobré de nuevo' : 'Ingreso de esta semana', nuevo),
        h('button', { class: 'btn', onclick: () => { const v = num(nuevo.value); if (v) guardar(() => d.semanas.push({ id: id(), inicio: hoy(), ingreso: v })); } }, sem ? 'Empezar semana nueva' : 'Empezar mi primera semana')),
      historialSemanas(d));
  }

  function tarjetaServicios(d) {
    const lista = d.servicios.map(s => {
      const e = estado(s), ab = entrada('Abonar a ' + s.nombre, '', null, { placeholder: 'Monto' });
      return h('div', { class: 'servicio' }, h('h3', {}, s.nombre), espigas(e ? e.pct : 0),
        h('p', {}, e ? 'Llevas ' + L(e.abonado) + ' de ' + L(s.monto) + '. Pago el ' + fecha(e.c.fin) + '.' : 'Pon el monto mensual y el día de pago para ver cuánto apartar.'),
        e && e.falta > 0 ? h('p', { class: 'alerta' }, 'Aparta ' + L(e.cuota) + ' por ' + (s.frecuencia === 'dia' ? 'día' : 'semana') + ' para llegar a tiempo.') : null,
        e && e.falta === 0 ? h('p', { class: 'alerta' }, '¡Cajita completa!') : null,
        h('div', { class: 'fila' },
          campo('Monto mensual', entrada('Monto mensual de ' + s.nombre, s.monto, ev => guardar(() => { s.monto = num(ev.target.value); }))),
          campo('Día de pago', entrada('Día de pago de ' + s.nombre, s.dia, ev => guardar(() => { s.dia = Math.min(31, Math.round(num(ev.target.value))); }), { step: '1', max: '31' })),
          campo('Apartar por', h('select', { 'aria-label': 'Frecuencia de ahorro de ' + s.nombre, onchange: ev => guardar(() => { s.frecuencia = ev.target.value; }) }, opciones([['semana', 'Semana'], ['dia', 'Día']], s.frecuencia)))),
        h('div', { class: 'fila' }, campo('Abonar hoy', ab),
          h('button', { class: 'btn', onclick: () => { const v = num(ab.value); if (v) guardar(() => s.abonos.push({ fecha: hoy(), monto: v })); } }, 'Abonar'),
          h('button', { class: 'btn suave', onclick: () => { if (confirm('¿Quitar ' + s.nombre + '?')) guardar(() => { d.servicios = d.servicios.filter(x => x !== s); }); } }, 'Quitar')),
          listaAbonos(s));
    });
    const nombre = h('input', { 'aria-label': 'Nombre del servicio nuevo', placeholder: 'Ej. Alquiler', maxlength: '40' });
    return h('div', { class: 'tarjeta' }, h('h2', {}, 'Servicios'), h('p', { class: 'nota' }, 'Se pagan una vez al mes. Aparta un poco cada día o cada semana hasta llegar al monto.'), lista,
      h('div', { class: 'fila' }, campo('Añadir servicio', nombre),
        h('button', { class: 'btn', onclick: () => { const n = nombre.value.trim(); if (n) guardar(() => d.servicios.push({ id: id(), nombre: n, monto: 0, dia: 0, frecuencia: 'semana', abonos: [] })); } }, 'Añadir')));
  }

  function tarjetaGrupo(d, grupo, titulo, ayuda, montoCat) {
    const mias = d.categorias.filter(c => c.grupo === grupo);
    const nombre = h('input', { 'aria-label': 'Nombre de la categoría nueva', maxlength: '40', placeholder: 'Ej. Comida' });
    const tipo = h('select', { 'aria-label': 'Tipo de la categoría nueva' }, opciones([['porcentaje', '% del ingreso'], ['cantidad', 'Cantidad en L.']], 'porcentaje'));
    const valor = entrada('Valor de la categoría nueva', '', null);
    return h('div', { class: 'tarjeta' }, h('h2', {}, titulo), h('p', { class: 'nota' }, ayuda),
      mias.length ? null : h('p', {}, 'Aún no hay categorías. Crea la primera aquí abajo.'),
      mias.map(c => h('div', { class: 'servicio' }, h('h3', {}, c.nombre, ' ', h('span', { class: 'nota' }, '→ ' + L(montoCat(c)))),
        h('div', { class: 'fila' },
          campo('Tipo', h('select', { 'aria-label': 'Tipo de ' + c.nombre, onchange: e => guardar(() => { c.tipo = e.target.value; }) }, opciones([['porcentaje', '% del ingreso'], ['cantidad', 'Cantidad en L.']], c.tipo))),
          campo('Valor', entrada('Valor de ' + c.nombre, c.valor, e => guardar(() => { c.valor = num(e.target.value); }))),
          h('button', { class: 'btn suave', onclick: () => { if (confirm('¿Quitar ' + c.nombre + '?')) guardar(() => { d.categorias = d.categorias.filter(x => x !== c); }); } }, 'Quitar')))),
      h('div', { class: 'fila' }, campo('Nueva categoría', nombre), campo('Tipo', tipo), campo('Valor', valor),
        h('button', { class: 'btn', onclick: () => { const n = nombre.value.trim(), v = num(valor.value); if (n && v) guardar(() => d.categorias.push({ id: id(), grupo, nombre: n, tipo: tipo.value, valor: v })); } }, 'Añadir')));
  }

  function pintar() {
    const d = Datos.leer();
    if (!d.flags) d.flags = {};
    if (!d.flags.serviciosBase) { // Wi-Fi, gas, luz y agua vienen creados una sola vez
      ['Wi-Fi', 'Gas', 'Energía eléctrica', 'Agua'].forEach(n => d.servicios.push({ id: id(), nombre: n, monto: 0, dia: 0, frecuencia: 'semana', abonos: [] }));
      d.flags.serviciosBase = true; Datos.cambiar(() => {});
    }
    const sem = d.semanas[d.semanas.length - 1], ingreso = sem ? sem.ingreso : 0;
    const abServ = sem ? d.servicios.reduce((t, s) => t + s.abonos.filter(a => a.fecha >= sem.inicio).reduce((x, a) => x + a.monto, 0), 0) : 0;
    const montoCat = c => c.tipo === 'porcentaje' ? ingreso * c.valor / 100 : c.valor;
    // Cada categoría resta lo asignado, o lo gastado si te pasaste, para que el sobregasto también cuente.
    const repartido = d.categorias.reduce((t, c) => {
      const mv = d.movimientos.filter(m => sem && m.fecha >= sem.inicio && m.categoriaId === c.id);
      const asignado = montoCat(c) + mv.filter(m => m.tipo === 'ingreso').reduce((x, m) => x + m.monto, 0);
      return t + Math.max(asignado, mv.filter(m => m.tipo === 'gasto').reduce((x, m) => x + m.monto, 0));
    }, 0);
    raiz.replaceChildren(tarjetaIngreso(d, sem, abServ, repartido, ingreso + variables(d, sem) - abServ - abonosMD(d, sem) - repartido), tarjetaServicios(d),
      tarjetaGrupo(d, 'compras', 'Compras', 'Empieza en blanco. Crea tus categorías (comida, ropa, higiene...) y dales un porcentaje o una cantidad de tu ingreso semanal.', montoCat),
      tarjetaGrupo(d, 'fidelidad', 'Fidelidad y mayordomía', 'Empieza en blanco. Crea tus categorías (diezmos, ofrendas, ayuda...) y dales un porcentaje o una cantidad de tu ingreso semanal.', montoCat));
  }
  window.MiCosecha.estadoServicio = estado; // lo usa el Inicio para las alertas de pagos
  pintar();
  window.addEventListener('hashchange', () => { if (location.hash === '#presupuesto') pintar(); });
})();
