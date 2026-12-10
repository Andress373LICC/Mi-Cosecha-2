(() => {
  const { hoy, iso, h, estadoServicio } = window.MiCosecha;
  const NS = 'http://www.w3.org/2000/svg', COLORES = ['#b5502f', '#d9a83a', '#2f4a32', '#1f2a5a', '#3db3e5'];
  const s = (tag, attrs, ...hijos) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v); hijos.forEach(x => e.append(x)); return e; };
  const abonado = x => x.abonos.reduce((t, a) => t + a.monto, 0);
  const dia = n => { const t = new Date(); t.setDate(t.getDate() - n); return iso(t); };
  const diaNum = f => Math.round(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)) / 864e5);

  // Racha: días seguidos con al menos un movimiento. Hoy sin registrar todavía no la rompe.
  function racha(d) { const f = new Set(d.movimientos.map(m => m.fecha)); let k = f.has(dia(0)) ? 0 : 1, n = 0; while (f.has(dia(k))) { n++; k++; } return n; }
  function mejor(d) { const v = [...new Set(d.movimientos.map(m => diaNum(m.fecha)))].sort((a, b) => a - b); let m = 0, c = 0; v.forEach((x, i) => { c = i && x === v[i - 1] + 1 ? c + 1 : 1; if (c > m) m = c; }); return m; }

  const INSIGNIAS = [
    { id: 'semilla', emoji: '🌱', nombre: 'Primera semilla', pista: 'Registra tu primer movimiento', ok: d => d.movimientos.length > 0 },
    { id: 'cosecha', emoji: '🌾', nombre: 'Primera cosecha', pista: 'Registra tu primer ingreso fijo', ok: d => d.semanas.length > 0 },
    { id: 'racha3', emoji: '🔥', nombre: '3 días seguidos', pista: 'Registra movimientos 3 días seguidos', ok: d => mejor(d) >= 3 },
    { id: 'racha7', emoji: '⭐', nombre: '7 días seguidos', pista: 'Registra movimientos 7 días seguidos', ok: d => mejor(d) >= 7 },
    { id: 'racha30', emoji: '👑', nombre: '30 días seguidos', pista: 'Registra movimientos 30 días seguidos', ok: d => mejor(d) >= 30 },
    { id: 'servicio', emoji: '💡', nombre: 'Servicio completo', pista: 'Llena la cajita de un servicio', ok: d => d.servicios.some(x => { const e = estadoServicio(x); return e && e.falta === 0; }) },
    { id: 'fiel', emoji: '🙏', nombre: 'Mayordomo fiel', pista: 'Registra un gasto de Fidelidad y mayordomía', ok: d => d.movimientos.some(m => m.tipo === 'gasto' && (d.categorias.find(c => c.id === m.categoriaId) || {}).grupo === 'fidelidad') },
    { id: 'meta', emoji: '🎯', nombre: 'Meta lograda', pista: 'Logra una meta', ok: d => d.metas.some(m => m.objetivo > 0 && abonado(m) >= m.objetivo) },
    { id: 'deuda', emoji: '⚖️', nombre: 'Deuda pagada', pista: 'Termina de pagar una deuda', ok: d => d.deudas.some(x => x.monto > 0 && abonado(x) >= x.monto) }];

  // La guacamaya, dibujada en código.
  const loro = () => s('svg', { viewBox: '0 0 100 100', role: 'img', 'aria-label': 'Guacamaya' },
    s('path', { d: 'M34 70L8 98l15 2 17-22z', fill: '#1f2a5a' }), s('path', { d: 'M40 72L22 99l14 0 14-23z', fill: '#d9a83a' }), s('path', { d: 'M46 74L36 99l13-2 9-21z', fill: '#c8321f' }),
    s('ellipse', { cx: 48, cy: 58, rx: 22, ry: 28, fill: '#c8321f' }),
    s('path', { d: 'M44 44C70 46 74 74 52 84 44 70 40 58 44 44z', fill: '#2c6fb7' }), s('path', { d: 'M49 50C64 52 66 68 55 76', stroke: '#f2c14e', 'stroke-width': 6, fill: 'none' }),
    s('circle', { cx: 54, cy: 30, r: 18, fill: '#c8321f' }), s('ellipse', { cx: 60, cy: 32, rx: 10, ry: 9, fill: '#f6efdd' }),
    s('circle', { cx: 62, cy: 30, r: 3.2, fill: '#2a2118' }), s('circle', { cx: 63, cy: 29, r: 1, fill: '#fff' }),
    s('path', { d: 'M66 25C85 23 87 41 72 47 73 38 71 31 66 25z', fill: '#f6efdd', stroke: '#2a2118', 'stroke-width': 1.5 }));

  let guia = null;
  const cerrar = () => { if (guia) { guia.remove(); guia = null; } };
  function decir(texto, botones, segundos) {
    cerrar();
    const g = guia = h('div', { class: 'guia', role: 'dialog', 'aria-label': 'Tu guacamaya' }, h('div', { class: 'loro' }, loro()),
      h('div', { class: 'burbuja' }, h('p', {}, texto), h('div', { class: 'fila' }, botones.map(([t, fn]) => h('button', { class: 'btn chico', onclick: fn }, t)))));
    document.body.append(g);
    if (segundos) setTimeout(() => { if (guia === g) cerrar(); }, segundos * 1000);
  }

  const PASOS = ['¡Hola! Soy tu guacamaya y te acompaño a cuidar tu cosecha. Te muestro cómo funciona.',
    'A la izquierda (o abajo, en el celular) están tus cinco pestañas: Inicio, Movimientos, Presupuesto, Metas y Deudas.',
    'Empieza en Presupuesto: registra tu ingreso fijo de la semana y reparte tu dinero.',
    'Cada día, en Movimientos, anota lo que gastas o ganas. Si te equivocas, puedes quitarlo.',
    'En Metas pones tus sueños, y en Deudas lo que debes y lo que te deben. Las espigas se llenan según avanzas.',
    'Cuando necesites ayuda, toca el botón ? de arriba. La calculadora 🧮 está siempre abajo a la derecha.'];
  const AYUDAS = {
    inicio: 'Aquí ves de un vistazo cómo vas: lo que entró, lo que gastaste y lo que te queda. Mira tus alertas y tu racha.',
    movimientos: 'Anota cada día lo que gastas o ganas. Primero la cantidad; la fecha se pone sola. Si te equivocas, usa Quitar.',
    presupuesto: 'Empieza con tu ingreso fijo de la semana. Luego aparta para tus servicios y reparte lo demás en Compras y Fidelidad.',
    metas: 'Ponle nombre, cantidad y fecha a tus sueños y ve abonando. Las espigas se llenan según avanzas.',
    deudas: 'Anota lo que debes y lo que te deben. La app te sugiere cuánto pagar; es una estimación, no la cuota exacta de tu prestamista.' };

  const terminarTour = () => { cerrar(); Datos.cambiar(d => { d.flags.guiaVista = true; }); };
  function tour(i) { const ultimo = i === PASOS.length - 1; decir(PASOS[i], [[ultimo ? '¡Listo!' : 'Siguiente', () => ultimo ? terminarTour() : tour(i + 1)], ...(ultimo ? [] : [['Saltar', terminarTour]])]); }
  document.getElementById('btnAyuda').addEventListener('click', () => decir(AYUDAS[location.hash.slice(1)] || AYUDAS.inicio, [['Entendido', cerrar], ['Ver la guía', () => tour(0)]]));

  function celebrar(titulo, lineas) {
    document.querySelectorAll('.celebra').forEach(e => e.remove());
    const cap = h('div', { class: 'celebra', role: 'status' });
    if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches))
      for (let i = 0; i < 40; i++) cap.append(h('span', { class: 'confeti', style: 'left:' + Math.random() * 100 + '%;background:' + COLORES[i % 5] + ';animation-duration:' + (2.5 + Math.random() * 2) + 's;animation-delay:' + Math.random() + 's' }));
    cap.append(h('div', { class: 'tarjeta', onclick: () => cap.remove() }, h('div', { class: 'loro-g' }, loro()), h('h2', {}, titulo), lineas.map(x => h('p', {}, x))));
    document.body.append(cap); setTimeout(() => cap.remove(), 6000);
  }

  // Se revisa después de cada cambio: insignias nuevas y metas, deudas o cobros recién completados.
  function revisar(d) {
    d.flags = d.flags || {}; d.racha = d.racha || { dias: [], insignias: [] };
    const nuevas = INSIGNIAS.filter(i => !d.racha.insignias.some(x => x.id === i.id) && i.ok(d));
    nuevas.forEach(i => d.racha.insignias.push({ id: i.id, fecha: hoy() }));
    const hechos = [...d.metas.filter(m => m.objetivo > 0 && abonado(m) >= m.objetivo).map(m => ['m' + m.id, '¡Lograste tu meta ' + m.nombre + '!']),
      ...d.deudas.filter(x => x.monto > 0 && abonado(x) >= x.monto).map(x => ['d' + x.id, '¡Pagaste tu deuda ' + x.nombre + '!']),
      ...d.cobros.filter(c => c.monto > 0 && abonado(c) >= c.monto).map(c => ['c' + c.id, '¡' + c.persona + ' te pagó todo!'])];
    const logros = hechos.filter(([k]) => !(d.flags.celebrados || []).includes(k));
    d.flags.celebrados = hechos.map(x => x[0]);
    if (nuevas.length || logros.length) setTimeout(() => celebrar(nuevas.length && logros.length ? '¡Felicidades!' : logros.length ? '¡Lo lograste!' : '¡Nueva insignia!',
      [...logros.map(x => x[1]), ...nuevas.map(i => i.emoji + ' ' + i.nombre)]), 0);
  }
  Datos.alCambiar = revisar;

  const esp = llena => s('svg', { viewBox: '-20 -90 40 90', class: llena ? 'esp llena' : 'esp' }, s('use', { href: '#espiga', x: -20, y: -90, width: 40, height: 90 }));
  window.MiCosecha.tarjetaRacha = d => {
    const n = racha(d), ganadas = (d.racha ? d.racha.insignias : []).map(x => x.id);
    return h('div', { class: 'tarjeta' }, h('h2', {}, 'Mi racha e insignias'),
      h('p', {}, n ? '🔥 ' + n + (n === 1 ? ' día seguido' : ' días seguidos') + ' registrando movimientos. Tu mejor racha: ' + mejor(d) + '.' : 'Registra un movimiento hoy y empieza tu racha.'),
      h('div', { class: 'espigas' }, [6, 5, 4, 3, 2, 1, 0].map(k => esp(d.movimientos.some(m => m.fecha === dia(k))))), h('p', { class: 'nota' }, 'Tus últimos 7 días.'),
      h('div', { class: 'insignias' }, INSIGNIAS.map(i => ganadas.includes(i.id) ? h('div', { class: 'insignia' }, h('span', {}, i.emoji), i.nombre) : h('div', { class: 'insignia falta' }, h('span', {}, i.emoji), i.nombre, h('small', {}, i.pista)))));
  };

  // Al abrir: guía la primera vez (después de poner el nombre de la familia) o un ánimo al día.
  const d0 = Datos.leer(); d0.flags = d0.flags || {};
  const iniciar = () => { const d = Datos.leer();
    if (!d.familia) return;
    if (!d.flags.guiaVista) return tour(0);
    if (d.flags.animoDia !== hoy()) {
      Datos.cambiar(x => { x.flags.animoDia = hoy(); });
      const n = racha(d);
      decir(n >= 3 ? '¡Llevas ' + n + ' días seguidos! Sigue así.' : d.movimientos.some(m => m.fecha === hoy()) ? '¡Buen trabajo cuidando tu cosecha!' : 'Hoy aún no has registrado nada. ¿Anotamos tus gastos?', [['¡Gracias!', cerrar]], 9);
    } };
  document.getElementById('dlgFamilia').addEventListener('close', iniciar);
  Datos.cambiar(() => {}); iniciar();
})();
