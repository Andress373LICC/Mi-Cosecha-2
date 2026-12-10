(() => {
  const { hoy, L, num, id, fecha, h, espigas, listaAbonos, filaAbono, entrada, campo } = window.MiCosecha;
  const raiz = document.getElementById('metas');
  const guardar = fn => { Datos.cambiar(fn); pintar(); };
  const diasHasta = f => Math.round((new Date(f) - new Date(hoy())) / 864e5);
  const abonado = m => m.abonos.reduce((t, a) => t + a.monto, 0);

  function consejo(m) {
    const falta = m.objetivo - abonado(m);
    if (falta <= 0) return h('p', { class: 'alerta' }, '¡Meta lograda! Lo conseguiste.');
    if (!m.fecha) return h('p', { class: 'nota' }, 'Ponle una fecha límite para ver cuánto apartar.');
    const dias = diasHasta(m.fecha);
    if (dias <= 0) return h('p', { class: 'alerta' }, 'La fecha límite ya pasó. Faltan ' + L(falta) + '.');
    return h('p', { class: 'alerta' }, 'Para llegar el ' + fecha(m.fecha) + ' aparta ' + L(falta / Math.max(1, Math.ceil(dias / 7))) + ' por semana o ' + L(falta / Math.max(1, Math.ceil(dias / 30.4375))) + ' al mes.');
  }

  function tarjeta(d, m) {
    const ab = abonado(m);
    return h('div', { class: 'servicio' }, h('h3', {}, m.nombre), espigas(m.objetivo > 0 ? Math.min(ab / m.objetivo, 1) : 0),
      h('p', {}, 'Llevas ' + L(ab) + ' de ' + L(m.objetivo) + '.'), consejo(m),
      h('div', { class: 'fila' },
        campo('Cantidad a lograr', entrada('Cantidad de ' + m.nombre, m.objetivo, e => guardar(() => { m.objetivo = num(e.target.value); }))),
        campo('Fecha límite', h('input', { type: 'date', value: m.fecha || '', 'aria-label': 'Fecha límite de ' + m.nombre, onchange: e => guardar(() => { m.fecha = e.target.value || ''; }) }))),
      filaAbono(m, guardar, m.nombre, 'Abonar'), listaAbonos(m, guardar, 'Abonos'),
      h('button', { class: 'btn suave chico', onclick: () => { if (confirm('¿Quitar la meta ' + m.nombre + '?')) guardar(() => { d.metas = d.metas.filter(x => x !== m); }); } }, 'Quitar meta'));
  }

  function pintar() {
    const d = Datos.leer();
    const nombre = h('input', { placeholder: 'Ej. Viaje a Roatán', maxlength: '40', 'aria-label': 'Nombre de la meta nueva' });
    const objetivo = entrada('Cantidad de la meta nueva', '', null);
    const limite = h('input', { type: 'date', 'aria-label': 'Fecha límite de la meta nueva' });
    const aviso = h('p', { class: 'alerta', hidden: true });
    const crear = () => {
      const n = nombre.value.trim(), v = num(objetivo.value);
      if (!n || !v) { aviso.textContent = 'Escribe el nombre y una cantidad mayor que 0.'; aviso.hidden = false; return; }
      guardar(() => d.metas.push({ id: id(), nombre: n, objetivo: v, fecha: limite.value || '', abonos: [] }));
    };
    raiz.replaceChildren(h('div', { class: 'tarjeta' }, h('h2', {}, 'Mis metas'),
      h('p', { class: 'nota' }, 'Sueños, compras o ahorros: ponles nombre, cantidad y fecha, y mira cómo crecen.'),
      d.metas.length ? d.metas.map(m => tarjeta(d, m)) : h('p', {}, 'Aún no tienes metas. Crea la primera aquí abajo.'),
      h('div', { class: 'fila' }, campo('Nueva meta', nombre), campo('Cantidad a lograr', objetivo), campo('Fecha límite (opcional)', limite), h('button', { class: 'btn', onclick: crear }, 'Crear meta')), aviso));
  }
  pintar();
  window.addEventListener('hashchange', () => { if (location.hash === '#metas') pintar(); });
})();
