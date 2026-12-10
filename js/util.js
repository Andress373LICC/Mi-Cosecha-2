(() => {
  const pad = n => String(n).padStart(2, '0');
  const iso = f => f.getFullYear() + '-' + pad(f.getMonth() + 1) + '-' + pad(f.getDate());
  const hoy = () => iso(new Date());
  const L = n => 'L. ' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const num = v => { const n = parseFloat(v); return Number.isFinite(n) && n > 0 ? n : 0; };
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const fecha = s => s.split('-').reverse().join('/');
  const NS = 'http://www.w3.org/2000/svg';

  // Crea elementos sin innerHTML: el texto que escribe el usuario nunca se interpreta como código.
  function h(tag, attrs, ...hijos) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'value') e.value = v;
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    hijos.flat().filter(x => x != null && x !== false).forEach(x => e.append(x));
    return e;
  }

  // Barra de carga hecha de 10 espigas; se llenan según el porcentaje (0 a 1).
  function espigas(pct) {
    const llenas = Math.round(pct * 10);
    const caja = h('div', { class: 'espigas', role: 'img', 'aria-label': Math.round(pct * 100) + ' % completado' });
    for (let i = 0; i < 10; i++) {
      const s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use');
      s.setAttribute('viewBox', '-20 -90 40 90'); s.setAttribute('class', i < llenas ? 'esp llena' : 'esp');
      u.setAttribute('href', '#espiga'); u.setAttribute('x', '-20'); u.setAttribute('y', '-90'); u.setAttribute('width', '40'); u.setAttribute('height', '90');
      s.append(u); caja.append(s);
    }
    return caja;
  }
  const campo = (texto, input) => h('label', {}, texto, input);
  const entrada = (etiqueta, valor, alCambiar, extra) => h('input', Object.assign({ type: 'number', min: '0', step: '0.01', value: valor || '', 'aria-label': etiqueta, onchange: alCambiar }, extra));
  const abiertos = new Set(); // recuerda qué listas están desplegadas al volver a pintar
  const desplegable = (clave, titulo, ...hijos) => h('details', { open: abiertos.has(clave), ontoggle: e => { if (e.target.open) abiertos.add(clave); else abiertos.delete(clave); } }, h('summary', {}, titulo), ...hijos);
  function listaAbonos(item, guardar, etiqueta) {
    return item.abonos.length ? desplegable(item.id, etiqueta + ' (' + item.abonos.length + ')', h('ul', { class: 'historial' },
      item.abonos.map((a, i) => h('li', {}, fecha(a.fecha) + ': ' + L(a.monto), h('button', { class: 'btn suave chico', 'aria-label': 'Quitar ' + etiqueta.toLowerCase() + ' de ' + L(a.monto) + ' del ' + fecha(a.fecha),
        onclick: () => guardar(() => { item.abonos.splice(i, 1); if (a.movId) { const d = Datos.leer(); d.movimientos = d.movimientos.filter(m => m.id !== a.movId); } }) }, 'Quitar'))).reverse())) : null;
  }
  function filaAbono(item, guardar, nombre, boton, alRegistrar) {
    const c = h('input', { type: 'number', min: '0', step: '0.01', placeholder: 'Monto', 'aria-label': boton + ' ' + nombre });
    return h('div', { class: 'fila' }, h('label', {}, boton + ' hoy', c), h('button', { class: 'btn', onclick: () => { const v = num(c.value); if (v) guardar(() => { const a = { fecha: hoy(), monto: v }; item.abonos.push(a); if (alRegistrar) alRegistrar(a); }); } }, boton));
  }
  const semanaActual = d => d.semanas[d.semanas.length - 1];
  const montoCat = (d, c) => c.tipo === 'porcentaje' ? (semanaActual(d) ? semanaActual(d).ingreso : 0) * c.valor / 100 : c.valor;
  window.MiCosecha = { campo, entrada, desplegable, listaAbonos, filaAbono, semanaActual, montoCat, iso, hoy, L, num, id, fecha, h, espigas };
})();
