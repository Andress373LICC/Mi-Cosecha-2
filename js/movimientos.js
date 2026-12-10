(() => {
  const { hoy, L, num, id, fecha, h, espigas, semanaActual, montoCat } = window.MiCosecha;
  const raiz = document.getElementById('movimientos');
  const GRUPOS = [['compras', 'Compras'], ['fidelidad', 'Fidelidad y mayordomía']];
  let limite = 40;
  const guardar = fn => { Datos.cambiar(fn); pintar(); };
  const suma = (lista, tipo) => lista.filter(m => m.tipo === tipo).reduce((t, m) => t + m.monto, 0);

  const nombreDe = (lista, i) => (lista.find(x => x.id === i) || { nombre: 'eliminada' }).nombre;
  const etiquetaDestino = (d, m, c) => m.metaId ? 'Meta: ' + nombreDe(d.metas, m.metaId) : m.deudaId ? 'Deuda: ' + nombreDe(d.deudas, m.deudaId) : m.categoriaId ? (c ? c.nombre : 'categoría eliminada') : '';

  function formulario(d) {
    const monto = h('input', { type: 'number', min: '0', step: '0.01', placeholder: 'Ej. 150', 'aria-label': 'Cantidad' });
    const tipo = h('select', { 'aria-label': 'Tipo de movimiento' }, h('option', { value: 'gasto' }, 'Gasto'), h('option', { value: 'ingreso' }, 'Ingreso variable'));
    const cat = h('select', {}), etiqueta = h('span', {});
    const desc = h('input', { maxlength: '80', placeholder: 'Ej. Compras del súper', 'aria-label': 'Descripción' });
    const dia = h('input', { type: 'date', value: hoy(), 'aria-label': 'Fecha' });
    const aviso = h('p', { class: 'alerta', hidden: true });
    function llenar() {
      const gasto = tipo.value === 'gasto';
      etiqueta.textContent = gasto ? 'Categoría' : 'Destinar a (opcional)';
      cat.setAttribute('aria-label', gasto ? 'Categoría del gasto' : 'Destinar a (opcional)');
      cat.replaceChildren(...(gasto ? [] : [h('option', { value: '' }, 'Sin destino')]),
        ...GRUPOS.map(([g, t]) => { const cs = d.categorias.filter(c => c.grupo === g); return cs.length ? h('optgroup', { label: t }, cs.map(c => h('option', { value: c.id }, c.nombre))) : null; }).filter(Boolean),
        ...(gasto ? [] : [['Metas', 'm:', d.metas], ['Deudas', 'd:', d.deudas]].map(([t, p, l]) => l.length ? h('optgroup', { label: t }, l.map(x => h('option', { value: p + x.id }, x.nombre))) : null).filter(Boolean)));
    }
    llenar(); tipo.addEventListener('change', llenar);
    const error = t => { aviso.textContent = t; aviso.hidden = false; };
    const enviar = e => {
      e.preventDefault();
      const v = num(monto.value);
      if (!v) return error('Escribe una cantidad mayor que 0.');
      if (tipo.value === 'gasto' && !cat.value) return error(d.categorias.length ? 'Elige la categoría del gasto.' : 'Primero crea tus categorías en Presupuesto.');
      guardar(() => {
        const sel = cat.value, mov = { id: id(), fecha: dia.value || hoy(), tipo: tipo.value, monto: v, descripcion: desc.value.trim(), categoriaId: null };
        const destino = (lista, campoId) => { mov[campoId] = sel.slice(2); lista.find(x => x.id === mov[campoId]).abonos.push({ fecha: mov.fecha, monto: v, movId: mov.id }); };
        if (sel.startsWith('m:')) destino(d.metas, 'metaId'); else if (sel.startsWith('d:')) destino(d.deudas, 'deudaId'); else mov.categoriaId = sel || null;
        d.movimientos.push(mov);
      });
    };
    return h('div', { class: 'tarjeta' }, h('h2', {}, 'Registrar movimiento'),
      h('form', { onsubmit: enviar }, h('div', { class: 'fila' },
        h('label', {}, 'Cantidad', monto), h('label', {}, 'Tipo', tipo), h('label', {}, etiqueta, cat),
        h('label', {}, 'Descripción', desc), h('label', {}, 'Fecha (hoy por defecto)', dia),
        h('button', { class: 'btn', type: 'submit' }, 'Registrar')), aviso));
  }

  function resumen(d, sem, grupo, titulo) {
    const cats = d.categorias.filter(c => c.grupo === grupo);
    if (!cats.length) return null;
    return h('div', { class: 'tarjeta' }, h('h2', {}, titulo + ' esta semana'), cats.map(c => {
      const mov = d.movimientos.filter(m => sem && m.fecha >= sem.inicio && m.categoriaId === c.id);
      const gastado = suma(mov, 'gasto'), total = montoCat(d, c) + suma(mov, 'ingreso'), queda = total - gastado;
      return h('div', { class: 'servicio' }, h('h3', {}, c.nombre), espigas(total > 0 ? Math.min(gastado / total, 1) : 0),
        h('p', {}, 'Gastaste ' + L(gastado) + ' de ' + L(total) + (queda >= 0 ? '. Te quedan ' + L(queda) + '.' : '.')),
        queda < 0 ? h('p', { class: 'alerta' }, 'Te pasaste por ' + L(-queda) + '.') : null,
        total === 0 ? h('p', { class: 'nota' }, 'Dale un valor a esta categoría en Presupuesto.') : null);
    }));
  }

  function historial(d, sem) {
    const semana = sem ? d.movimientos.filter(m => m.fecha >= sem.inicio) : [];
    const orden = d.movimientos.map((m, i) => [m, i]).sort((a, b) => a[0].fecha < b[0].fecha ? 1 : a[0].fecha > b[0].fecha ? -1 : b[1] - a[1]).map(x => x[0]);
    const dato = (t, v) => h('div', { class: 'dato' }, t, h('b', {}, L(v)));
    return h('div', { class: 'tarjeta' }, h('h2', {}, 'Historial'),
      sem ? h('div', { class: 'rejilla' }, dato('Ingresos variables de la semana', suma(semana, 'ingreso')), dato('Gastos de la semana', suma(semana, 'gasto')))
          : h('p', { class: 'nota' }, 'Registra tu ingreso fijo en Presupuesto para ver el resumen de la semana.'),
      orden.length ? null : h('p', {}, 'Aún no hay movimientos. Registra el primero arriba.'),
      h('ul', { class: 'historial' }, orden.slice(0, limite).map(m => {
        const c = d.categorias.find(x => x.id === m.categoriaId), ing = m.tipo === 'ingreso';
        return h('li', {}, fecha(m.fecha), h('b', { class: ing ? 'mas' : 'menos' }, (ing ? '+ ' : '− ') + L(m.monto)),
          [m.descripcion, etiquetaDestino(d, m, c)].filter(Boolean).join(' · '),
          h('button', { class: 'btn suave chico', 'aria-label': 'Quitar el movimiento de ' + L(m.monto) + ' del ' + fecha(m.fecha), onclick: () => guardar(() => { d.movimientos = d.movimientos.filter(x => x !== m); [...d.metas, ...d.deudas, ...d.cobros].forEach(x => { x.abonos = x.abonos.filter(a => a.movId !== m.id); }); }) }, 'Quitar'));
      })),
      orden.length > limite ? h('button', { class: 'btn suave', onclick: () => { limite += 40; pintar(); } }, 'Mostrar más') : null);
  }

  function pintar() {
    const d = Datos.leer(), sem = semanaActual(d);
    raiz.replaceChildren(formulario(d), ...GRUPOS.map(([g, t]) => resumen(d, sem, g, t)).filter(Boolean), historial(d, sem));
  }
  pintar();
  window.addEventListener('hashchange', () => { if (location.hash === '#movimientos') pintar(); });
})();
