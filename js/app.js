(() => {
  const vistas = [...document.querySelectorAll('.vista')];
  const enlaces = [...document.querySelectorAll('.menu a')];
  const saludo = document.getElementById('saludo');

  function mostrarVista() {
    const id = location.hash.slice(1);
    const actual = vistas.some(v => v.id === id) ? id : 'inicio';
    vistas.forEach(v => { v.hidden = v.id !== actual; });
    enlaces.forEach(a => a.classList.toggle('activa', a.dataset.tab === actual));
    enlaces.forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === actual));
    window.scrollTo(0, 0); // cada pestaña empieza desde arriba
  }

  function pintarSaludo() {
    const f = Datos.leer().familia;
    saludo.textContent = f ? '¡Paz y abundancia, familia ' + f + '!' : '¡Paz y abundancia!';
  }

  if (!Datos.disponible) document.getElementById('aviso').hidden = false;
  window.addEventListener('hashchange', mostrarVista);
  mostrarVista();
  pintarSaludo();

  document.getElementById('btnBorrar').addEventListener('click', () => {
    if (confirm('¿Borrar TODOS tus datos (ingresos, servicios, abonos, categorías y el nombre de tu familia)? Esto no se puede deshacer.')) { Datos.borrarTodo(); location.reload(); }
  });

  if (!Datos.leer().familia) {
    const dlg = document.getElementById('dlgFamilia');
    const campo = document.getElementById('nombreFamilia');
    document.getElementById('formFamilia').addEventListener('submit', () => {
      const nombre = campo.value.trim();
      if (nombre) { Datos.cambiar(d => { d.familia = nombre; }); pintarSaludo(); }
    });
    dlg.addEventListener('cancel', e => e.preventDefault()); // el nombre se pide la primera vez
    dlg.showModal();
  }
})();
