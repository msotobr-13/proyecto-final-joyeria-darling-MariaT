// Único archivo del proyecto que interactúa directamente con localStorage
const CLAVE_CLIENTES = 'darling.clientes';
const CLAVE_ACTIVO = 'darling.clienteActivo';
const CLAVE_CAMBIOS = 'darling.cambiosProductos';

function leerJSON(clave, valorPorDefecto) {
  try {
    const texto = localStorage.getItem(clave);
    return texto === null ? valorPorDefecto : JSON.parse(texto);
  } catch (error) {
    console.error(`No se pudo leer "${clave}" de localStorage:`, error);
    return valorPorDefecto;
  }
}

function guardarJSON(clave, valor) {
  localStorage.setItem(clave, JSON.stringify(valor));
}

function leerClientes() {
  return leerJSON(CLAVE_CLIENTES, []);
}

function guardarClientes(clientes) {
  guardarJSON(CLAVE_CLIENTES, clientes);
}

function leerClienteActivoId() {
  return localStorage.getItem(CLAVE_ACTIVO) || '';
}

function guardarClienteActivoId(id) {
  localStorage.setItem(CLAVE_ACTIVO, id);
}

function leerCambiosProductos() {
  return leerJSON(CLAVE_CAMBIOS, { nuevos: [], editados: [], eliminados: [] });
}

function guardarCambiosProductos(cambios) {
  guardarJSON(CLAVE_CAMBIOS, cambios);
}
