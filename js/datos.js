/* Capa de datos de Mi Cosecha. Todo el sitio lee y guarda SOLO por aquí.
   Para conectar una base de datos en la nube más adelante, se cambia esta capa. */
const Datos = (() => {
  const CLAVE = 'micosecha:datos';
  const VERSION = 1;
  // migraciones[n] convierte datos de la versión n a la n+1, sin perder nada.
  const migraciones = {};
  const vacio = () => ({ version: VERSION, familia: '', flags: {}, semanas: [], servicios: [], categorias: [],
    movimientos: [], metas: [], deudas: [], cobros: [], racha: { dias: [], insignias: [] } });

  let memoria = null;
  let disponible = true;
  try { localStorage.setItem(CLAVE + ':prueba', '1'); localStorage.removeItem(CLAVE + ':prueba'); }
  catch (e) { disponible = false; }

  function migrar(d) {
    while (d.version < VERSION) {
      const paso = migraciones[d.version];
      if (!paso) break;
      d = paso(d);
    }
    return d;
  }

  function leer() {
    if (memoria) return memoria;
    let d = vacio();
    if (disponible) {
      const crudo = localStorage.getItem(CLAVE);
      if (crudo) {
        try { d = migrar(JSON.parse(crudo)); }
        catch (e) { localStorage.setItem(CLAVE + ':danado', crudo); d = vacio(); } // se conserva copia del dato dañado
      }
    }
    memoria = d;
    return d;
  }

  function guardar() {
    if (!disponible) return false;
    try { localStorage.setItem(CLAVE, JSON.stringify(memoria)); return true; }
    catch (e) { return false; }
  }

  let gancho = null; // función que se llama después de cada cambio (la usan las insignias)
  function cambiar(fn) { const d = leer(); fn(d); if (gancho) gancho(d); guardar(); return d; }

  function borrarTodo() { memoria = vacio(); if (disponible) localStorage.removeItem(CLAVE); }

  function exportar() { return JSON.stringify(leer(), null, 2); }

  function importar(texto) {
    let d;
    try { d = JSON.parse(texto); } catch (e) { return { ok: false, error: 'El archivo no es un respaldo válido.' }; }
    if (!d || typeof d.version !== 'number' || d.version > VERSION) return { ok: false, error: 'El respaldo no es compatible con esta versión del sitio.' };
    memoria = migrar(d);
    guardar();
    return { ok: true };
  }

  return { set alCambiar(f) { gancho = f; }, leer, cambiar, borrarTodo, exportar, importar, VERSION, get disponible() { return disponible; } };
})();
if (typeof module !== 'undefined') module.exports = Datos;
