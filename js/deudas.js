(() => {
  const { hoy, L, num, id, fecha, h, espigas, listaAbonos, filaAbono, entrada, campo } = window.MiCosecha;
  const raiz = document.getElementById('deudas');
  const guardar = fn => { Datos.cambiar(fn); pintar(); };
  const diasHasta = f => Math.round((new Date(f) - new Date(hoy())) / 864e5);
  const abonado = x => x.abonos.reduce((t, a) => t + a.monto, 0);
  const saldo = s => Math.max(s.monto - abonado(s), 0);
  const tasa = s => (s.tipoInteres === 'anual' ? s.interes / 12 : s.interes) || 0; // interés mensual para comparar
  let orden = 'interes';
  const tipos = actual => [['mensual', 'Mensual'], ['anual', 'Anual']].map(([v, t]) => h('option', { value: v, selected: v === actual }, t));

  // Cuota estimada para terminar de pagar en la fecha elegida (fórmula de cuota fija; puede diferir de tu prestamista).
  function recomendacion(s, sd) {
    if (!s.fecha || sd <= 0) return null;
    const dias = diasHasta(s.fecha);
    if (dias <= 0) return { vencida: true };
    const meses = Math.max(1, Math.ceil(dias / 30.4375)), r = tasa(s) / 100;
    const mes = r > 0 ? sd * r / (1 - Math.pow(1 + r, -meses)) : sd / meses;
    return { mes, semana: mes * 12 / 52 };
  }

  function tarjetaDeuda(d, s) {
    const sd = saldo(s), r = recomendacion(s, sd);
    return h('div', { class: 'servicio' }, h('h3', {}, s.nombre), espigas(s.monto > 0 ? Math.min(abonado(s) / s.monto, 1) : 0),
      h('p', {}, 'Debes ' + L(sd) + ' de ' + L(s.monto) + (s.interes ? '. Interés: ' + s.interes + ' % ' + (s.tipoInteres === 'anual' ? 'anual' : 'mensual') : '') + '.'),
      sd === 0 && s.monto > 0 ? h('p', { class: 'alerta' }, '¡Deuda pagada!') : null,
      s.interes > 0 && !s.fecha ? h('p', { class: 'alerta' }, 'Como tiene interés, pon la fecha de pago.') : null,
      r && r.vencida ? h('p', { class: 'alerta' }, 'La fecha de pago ya pasó. Cámbiala o ponte al día.') : null,
      r && !r.vencida ? h('p', { class: 'alerta' }, 'Para pagarla el ' + fecha(s.fecha) + ' paga unos ' + L(r.mes) + ' al mes (≈ ' + L(r.semana) + ' por semana). Es una estimación.') : null,
      h('div', { class: 'fila' },
        campo('Monto', entrada('Monto de ' + s.nombre, s.monto, e => guardar(() => { s.monto = num(e.target.value); }))),
        campo('Interés %', entrada('Interés de ' + s.nombre, s.interes, e => guardar(() => { s.interes = num(e.target.value); }))),
        campo('El interés es', h('select', { 'aria-label': 'Tipo de interés de ' + s.nombre, onchange: e => guardar(() => { s.tipoInteres = e.target.value; }) }, tipos(s.tipoInteres))),
        campo('Fecha de pago', h('input', { type: 'date', value: s.fecha || '', 'aria-label': 'Fecha de pago de ' + s.nombre, onchange: e => guardar(() => { s.fecha = e.target.value || ''; }) }))),
      filaAbono(s, guardar, s.nombre, 'Abonar'), listaAbonos(s, guardar, 'Abonos'),
      h('button', { class: 'btn suave chico', onclick: () => { if (confirm('¿Quitar la deuda ' + s.nombre + '?')) guardar(() => { d.deudas = d.deudas.filter(x => x !== s); }); } }, 'Quitar deuda'));
  }

  function tarjetaDeudas(d) {
    const nombre = h('input', { maxlength: '40', placeholder: 'Ej. Préstamo del banco', 'aria-label': 'Nombre de la deuda nueva' });
    const monto = entrada('Monto de la deuda nueva', '', null), interes = entrada('Interés de la deuda nueva', '', null);
    const tipo = h('select', { 'aria-label': 'Tipo de interés de la deuda nueva' }, tipos('mensual'));
    const limite = h('input', { type: 'date', 'aria-label': 'Fecha de pago de la deuda nueva' });
    const aviso = h('p', { class: 'alerta', hidden: true });
    const error = t => { aviso.textContent = t; aviso.hidden = false; };
    const crear = () => {
      const n = nombre.value.trim(), m = num(monto.value), i = num(interes.value);
      if (!n || !m) return error('Escribe el nombre y el monto de la deuda.');
      if (i > 0 && !limite.value) return error('Si la deuda tiene interés, la fecha de pago es obligatoria.');
      guardar(() => d.deudas.push({ id: id(), nombre: n, monto: m, interes: i, tipoInteres: tipo.value, fecha: limite.value || '', abonos: [] }));
    };
    const lista = [...d.deudas].sort((a, b) => (saldo(a) === 0) - (saldo(b) === 0) || (orden === 'interes' ? tasa(b) - tasa(a) : 0) || saldo(b) - saldo(a));
    return h('div', { class: 'tarjeta' }, h('h2', {}, 'Mis deudas'),
      h('p', { class: 'nota' }, 'Los intereses sirven para ordenar y recomendarte cuánto pagar; no se suman solos a tu saldo.'),
      d.deudas.length > 1 ? campo('Ordenar por', h('select', { 'aria-label': 'Ordenar deudas', onchange: e => { orden = e.target.value; pintar(); } },
        h('option', { value: 'interes', selected: orden === 'interes' }, 'Mayor interés'), h('option', { value: 'monto', selected: orden === 'monto' }, 'Mayor monto'))) : null,
      d.deudas.length ? lista.map(s => tarjetaDeuda(d, s)) : h('p', {}, 'Aún no tienes deudas registradas.'),
      h('div', { class: 'fila' }, campo('Nueva deuda', nombre), campo('Monto', monto), campo('Interés % (opcional)', interes), campo('El interés es', tipo), campo('Fecha de pago', limite), h('button', { class: 'btn', onclick: crear }, 'Añadir deuda')), aviso);
  }

  function tarjetaCobros(d) {
    const pend = c => Math.max(c.monto - abonado(c), 0);
    const persona = h('input', { maxlength: '40', placeholder: 'Ej. Juan', 'aria-label': 'Persona que te debe' }), monto = entrada('Monto que te deben', '', null);
    const aviso = h('p', { class: 'alerta', hidden: true });
    const lista = [...d.cobros].sort((a, b) => pend(b) - pend(a));
    return h('div', { class: 'tarjeta' }, h('h2', {}, 'Quienes me deben'), h('p', { class: 'nota' }, 'De quien más te debe a quien menos.'),
      lista.length ? lista.map(c => h('div', { class: 'servicio' }, h('h3', {}, c.persona), espigas(c.monto > 0 ? Math.min(abonado(c) / c.monto, 1) : 0),
        h('p', {}, 'Te debe ' + L(pend(c)) + ' de ' + L(c.monto) + '.'), pend(c) === 0 ? h('p', { class: 'alerta' }, '¡Ya te pagó todo!') : null,
        filaAbono(c, guardar, c.persona, 'Recibí', a => { // lo que te pagan cuenta como ingreso variable
          const mov = { id: id(), fecha: a.fecha, tipo: 'ingreso', monto: a.monto, descripcion: 'Cobro de ' + c.persona, categoriaId: null, cobroId: c.id };
          a.movId = mov.id; d.movimientos.push(mov);
        }), listaAbonos(c, guardar, 'Cobros'),
        h('button', { class: 'btn suave chico', onclick: () => { if (confirm('¿Quitar a ' + c.persona + '?')) guardar(() => { d.cobros = d.cobros.filter(x => x !== c); }); } }, 'Quitar'))) : h('p', {}, 'Nadie te debe por ahora.'),
      h('div', { class: 'fila' }, campo('Persona', persona), campo('Monto', monto), h('button', { class: 'btn', onclick: () => {
        const n = persona.value.trim(), v = num(monto.value);
        if (!n || !v) { aviso.textContent = 'Escribe la persona y un monto mayor que 0.'; aviso.hidden = false; return; }
        guardar(() => d.cobros.push({ id: id(), persona: n, monto: v, abonos: [] }));
      } }, 'Añadir')), aviso);
  }

  function pintar() {
    const d = Datos.leer(), dato = (t, v) => h('div', { class: 'dato' }, t, h('b', {}, L(v)));
    raiz.replaceChildren(h('div', { class: 'tarjeta' }, h('div', { class: 'rejilla' },
      dato('Total que debes', d.deudas.reduce((t, s) => t + saldo(s), 0)), dato('Total que te deben', d.cobros.reduce((t, c) => t + Math.max(c.monto - abonado(c), 0), 0)))),
      tarjetaDeudas(d), tarjetaCobros(d));
  }
  pintar();
  window.addEventListener('hashchange', () => { if (location.hash === '#deudas') pintar(); });
})();
