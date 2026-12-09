(() => {
  const panel = document.getElementById('calc'), boton = document.getElementById('btnCalc');
  const pantalla = document.getElementById('calcPantalla'), expr = document.getElementById('calcExpr');
  let a = null, op = null, actual = '0', nuevo = true;
  const redondear = n => String(Math.round(n * 1e10) / 1e10);
  const calcular = (x, o, y) => o === '+' ? x + y : o === '−' ? x - y : o === '×' ? x * y : o === '÷' ? (y === 0 ? NaN : x / y) : y;
  const mostrar = () => { pantalla.textContent = actual; expr.textContent = op !== null && a !== null ? a + ' ' + op : ''; };

  function pulsar(t) {
    if (/^\d$/.test(t)) { actual = (nuevo || actual === '0') ? t : actual + t; nuevo = false; }
    else if (t === '.') { if (nuevo) { actual = '0.'; nuevo = false; } else if (!actual.includes('.')) actual += '.'; }
    else if (t === 'C') { a = null; op = null; actual = '0'; nuevo = true; }
    else if (t === '⌫') { if (!nuevo) actual = actual.length > 1 ? actual.slice(0, -1) : '0'; }
    else {
      if (op !== null && !nuevo) {
        const r = calcular(a, op, parseFloat(actual));
        if (Number.isNaN(r)) { a = null; op = null; actual = '0'; nuevo = true; mostrar(); pantalla.textContent = 'No se puede dividir entre 0'; return; }
        actual = redondear(r);
      }
      a = parseFloat(actual); op = t === '=' ? null : t; nuevo = true;
    }
    mostrar();
  }

  function alternar(abrir) {
    panel.hidden = !abrir; boton.setAttribute('aria-expanded', String(abrir));
    if (abrir) panel.querySelector('button').focus(); else boton.focus();
  }
  boton.addEventListener('click', () => alternar(panel.hidden));
  panel.addEventListener('click', e => { const t = e.target.closest('button'); if (t) pulsar(t.dataset.t); });
  document.addEventListener('keydown', e => {
    if (panel.hidden) return;
    if (e.key === 'Escape') return alternar(false);
    const t0 = e.target;
    if (t0.matches && t0.matches('input,select,textarea')) return; // no robar las teclas de los formularios
    if (e.key === ' ' && t0.closest && t0.closest('button')) return;
    const mapa = { '*': '×', '/': '÷', '-': '−', Enter: '=', Backspace: '⌫', ',': '.' };
    const t = mapa[e.key] || e.key;
    if (/^[\d.+=−×÷]$/.test(t) || t === '⌫') { e.preventDefault(); pulsar(t); }
  });
})();
