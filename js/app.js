// Cargar los productos desde el archivo JSON del proyecto.
async function obtenerProductosBase() {
  const respuesta = await fetch('data/productos.json');
  if (respuesta.ok === false) {
    throw new Error('No se pudo cargar productos.json');
  }
  return await respuesta.json();
}

// Estado principal y utilidades DOM
let productosBase = [];
let productos = [];
let clientes = leerClientes();
let clienteActivoId = leerClienteActivoId();
let cambios = leerCambiosProductos();
let avisoTimer;

const $ = (selector) => document.querySelector(selector);

// Crear elementos usando createElement, propiedades y append.
function crear(tag, props = {}, hijos = []) {
  const el = document.createElement(tag);

  for (const k in props) {
    const valor = props[k];
    if (k === 'dataset') {
      for (const dato in valor) {
        el.dataset[dato] = valor[dato];
      }
    } else if (k in el) {
      el[k] = valor;
    } else {
      el.setAttribute(k, valor);
    }
  }

  hijos.forEach((hijo) => el.append(hijo));
  return el;
}

// Reemplazar el contenido de un contenedor sin usar el operador spread.
function reemplazarContenido(contenedor, elementos) {
  contenedor.replaceChildren();
  elementos.forEach((elemento) => contenedor.append(elemento));
}

// Copiar los datos de un producto sin usar el operador spread de objetos.
function copiarProducto(p) {
  return {
    id: p.id,
    nombre: p.nombre,
    precio: p.precio,
    precioOferta: p.precioOferta,
    stock: p.stock,
    coleccion: p.coleccion,
    imagen: p.imagen,
    descripcion: p.descripcion
  };
}

const clienteActivo = () => clientes.find((c) => c.id === clienteActivoId) || null;
const dinero = (valor) => '₡' + valor.toLocaleString('es-CR');
const precioActual = (p) => (p.precioOferta !== null ? p.precioOferta : p.precio);

function mostrarAviso(mensaje) {
  const aviso = $('#aviso');
  aviso.textContent = mensaje;
  aviso.classList.add('visible');
  clearTimeout(avisoTimer);
  avisoTimer = setTimeout(() => aviso.classList.remove('visible'), 3500);
}

function nodoPrecio(producto) {
  if (producto.precioOferta === null) return [document.createTextNode(dinero(producto.precio))];
  return [
    crear('span', { className: 'precio-anterior', textContent: dinero(producto.precio) }),
    crear('span', { className: 'precio-oferta', textContent: dinero(producto.precioOferta) })
  ];
}

// Carga desde api.js y fusión con cambios en localStorage
async function cargarProductos() {
  $('#estado-catalogo').textContent = 'Cargando catálogo...';
  $('#estado-inicio').textContent = 'Cargando piezas destacadas...';
  try {
    productosBase = await obtenerProductosBase();
    combinarProductos();
    $('#estado-catalogo').textContent = '';
    $('#estado-inicio').textContent = '';
    refrescarTienda();
  } catch (error) {
    const msg = 'No fue posible cargar el catálogo. Abre el proyecto con un servidor local (por ejemplo, Live Server) y vuelve a intentarlo.';
    $('#estado-catalogo').textContent = msg;
    $('#estado-inicio').textContent = msg;
    console.error(error);
  }
}

function combinarProductos() {
  productos = productosBase
    .filter((p) => !cambios.eliminados.includes(p.id))
    .map((p) => {
      const editado = cambios.editados.find((item) => item.id === p.id);
      if (editado) return copiarProducto(editado);
      return copiarProducto(p);
    });
  cambios.nuevos.forEach((p) => productos.push(copiarProducto(p)));
}

function guardarEdicion(producto) {
  const idxNuevo = cambios.nuevos.findIndex((p) => p.id === producto.id);
  if (idxNuevo >= 0) {
    cambios.nuevos[idxNuevo] = copiarProducto(producto);
  } else {
    const idxEditado = cambios.editados.findIndex((p) => p.id === producto.id);
    if (idxEditado >= 0) cambios.editados[idxEditado] = copiarProducto(producto);
    else cambios.editados.push(copiarProducto(producto));
  }
  guardarCambiosProductos(cambios);
}

function refrescarTienda() {
  renderizarInicio();
  renderizarCatalogo();
  renderizarAdmin();
  actualizarCantidadCarrito();
}

// Navegación SPA con rutas protegidas
function mostrarVista(nombre) {
  if (nombre === 'carrito' && !clienteActivo()) {
    mostrarAviso('Primero crea o selecciona un cliente para ver su bolsa.');
    nombre = 'clientes';
  }
  document.querySelectorAll('.vista').forEach((v) => v.classList.remove('activa'));
  const vista = $(`#vista-${nombre}`);
  if (vista) vista.classList.add('activa');
  document.querySelectorAll('[data-vista]').forEach((a) => {
    a.classList.toggle('activo', a.dataset.vista === nombre);
  });
  if (nombre === 'catalogo') renderizarCatalogo();
  if (nombre === 'carrito') renderizarCarrito();
  if (nombre === 'historial') renderizarPedidos();
  if (nombre === 'clientes') renderizarClientes();
  if (nombre === 'admin') {
    $('#mensaje-admin').textContent = '';
    renderizarAdmin();
  }
}

// Perfiles de clientes
function renderizarSelectorClientes() {
  const selector = $('#cliente-activo');
  const opciones = [crear('option', { value: '', textContent: 'Seleccionar cliente' })];
  clientes.forEach((c) => opciones.push(crear('option', { value: c.id, textContent: c.nombre })));
  reemplazarContenido(selector, opciones);
  if (clienteActivoId && !clientes.some((c) => c.id === clienteActivoId)) {
    clienteActivoId = '';
    guardarClienteActivoId('');
  }
  selector.value = clienteActivoId;
  actualizarCantidadCarrito();
}

function actualizarCantidadCarrito() {
  const cliente = clienteActivo();
  $('#cantidad-carrito').textContent = cliente
    ? cliente.carrito.reduce((total, linea) => total + linea.cantidad, 0)
    : 0;
}

function validarNombreCliente(nombre, idActual) {
  if (nombre.length < 3 || nombre.length > 30) return 'Usa entre 3 y 30 caracteres.';
  const repetido = clientes.some((c) => c.nombre.toLowerCase() === nombre.toLowerCase() && c.id !== idActual);
  return repetido ? 'Ya existe un cliente con ese nombre.' : '';
}

function renderizarClientes() {
  const contenedor = $('#lista-clientes');
  if (clientes.length === 0) {
    contenedor.replaceChildren(crear('p', { className: 'vacio', textContent: 'Todavía no hay clientes. Crea el primero para comenzar.' }));
    return;
  }
  const accionesCliente = [
    ['seleccionar-cliente', 'Seleccionar'],
    ['renombrar-cliente', 'Renombrar'],
    ['eliminar-cliente', 'Eliminar']
  ];
  const tarjetas = clientes.map((c) =>
    crear('article', { className: 'cliente-card' }, [
      crear('strong', { textContent: c.nombre + (c.id === clienteActivoId ? ' · Activo' : '') }),
      crear('div', {}, accionesCliente.map((accion) =>
        crear('button', { type: 'button', className: 'accion-texto', textContent: accion[1], dataset: { accion: accion[0], id: c.id } })
      ))
    ])
  );
  reemplazarContenido(contenedor, tarjetas);
}

// Catálogo y detalle de producto
function crearTarjetaProducto(p) {
  const badges = [];
  if (p.precioOferta !== null) badges.push(crear('span', { className: 'etiqueta oferta', textContent: 'OFERTA' }));
  if (p.stock === 0) badges.push(crear('span', { className: 'etiqueta agotado', textContent: 'AGOTADO' }));

  const tarjeta = crear('article', {
    className: 'tarjeta-producto',
    tabIndex: 0,
    role: 'button',
    'aria-label': `Ver detalle de ${p.nombre}`
  }, [
    crear('div', { className: 'foto-producto' }, [
      crear('img', { src: p.imagen, alt: p.nombre, loading: 'lazy' }),
      badges
    ]),
    crear('div', { className: 'info-producto' }, [
      crear('h3', { textContent: p.nombre }),
      crear('p', {}, nodoPrecio(p))
    ])
  ]);

  tarjeta.addEventListener('click', () => abrirDetalle(p.id));
  tarjeta.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      abrirDetalle(p.id);
    }
  });
  return tarjeta;
}

function renderizarInicio() {
  const destacados = productos.slice(0, 4).map(crearTarjetaProducto);
  reemplazarContenido($('#destacados'), destacados);
}

function renderizarCatalogo() {
  if (productos.length === 0) return;
  const col = $('#filtro-coleccion').value;
  const oferta = $('#filtro-oferta').checked;
  const stock = $('#filtro-stock').checked;

  const visibles = productos.filter((p) =>
    (col === 'todas' || p.coleccion === col) &&
    (!oferta || p.precioOferta !== null) &&
    (!stock || p.stock > 0)
  );

  const tarjetas = visibles.map(crearTarjetaProducto);
  reemplazarContenido($('#lista-catalogo'), tarjetas);
  $('#estado-catalogo').textContent = visibles.length
    ? `${visibles.length} piezas encontradas.`
    : 'No hay productos que coincidan con esos filtros.';
}

function abrirDetalle(id) {
  const p = productos.find((item) => item.id === id);
  if (!p) return;

  const inputCantidad = crear('input', {
    id: 'cantidad-detalle',
    type: 'number',
    min: '1',
    max: String(p.stock),
    value: '1',
    disabled: p.stock === 0
  });

  const btnAgregar = crear('button', {
    className: 'boton boton-oscuro',
    id: 'agregar-detalle',
    type: 'button',
    disabled: p.stock === 0,
    textContent: p.stock === 0 ? 'Agotado' : 'Agregar a la bolsa'
  });
  btnAgregar.addEventListener('click', () => agregarAlCarrito(id, Number(inputCantidad.value)));

  const relacionados = productos
    .filter((item) => item.coleccion === p.coleccion && item.id !== id)
    .slice(0, 4)
    .map(crearTarjetaProducto);

  $('#vista-detalle').replaceChildren(
    crear('div', { className: 'detalle-producto' }, [
      crear('img', { src: p.imagen, alt: p.nombre }),
      crear('div', { className: 'detalle-texto' }, [
        crear('p', { className: 'sobrelinea', textContent: `DARLING / ${p.coleccion.toUpperCase()}` }),
        crear('h1', { textContent: p.nombre }),
        crear('p', { textContent: p.descripcion }),
        crear('div', { className: 'detalle-precio' }, nodoPrecio(p)),
        crear('div', { className: 'detalle-meta' }, [
          crear('span', { textContent: `Colección: ${p.coleccion}` }),
          crear('br'),
          crear('span', { textContent: `Unidades disponibles: ${p.stock}` })
        ]),
        crear('div', { className: 'cantidad-control' }, [
          crear('label', { htmlFor: 'cantidad-detalle', textContent: 'Cantidad' }),
          inputCantidad
        ]),
        btnAgregar
      ])
    ]),
    crear('section', { className: 'detalle-relacionados' }, [
      crear('h2', { textContent: 'También te puede gustar' }),
      crear('div', { id: 'productos-relacionados', className: 'rejilla-productos' }, relacionados)
    ])
  );
  mostrarVista('detalle');
}

// Carrito, stock y compras
function ajustarCarrito(cliente, notificar = true) {
  if (productos.length === 0) return false;
  let ajustado = false;
  cliente.carrito = cliente.carrito.filter((linea) => {
    const p = productos.find((item) => item.id === linea.id);
    if (!p || p.stock === 0) {
      ajustado = true;
      return false;
    }
    if (linea.cantidad > p.stock) {
      linea.cantidad = p.stock;
      ajustado = true;
    }
    return true;
  });
  if (ajustado) {
    guardarClientes(clientes);
    if (notificar) mostrarAviso('Se ajustaron cantidades en tu bolsa porque cambió el stock disponible.');
  }
  return ajustado;
}

function agregarAlCarrito(id, cantidad) {
  const cliente = clienteActivo();
  if (!cliente) {
    mostrarAviso('Primero crea o selecciona un cliente.');
    return mostrarVista('clientes');
  }
  const p = productos.find((item) => item.id === id);
  if (!p || p.stock === 0) return mostrarAviso('Este producto está agotado.');
  if (!Number.isInteger(cantidad) || cantidad < 1) return mostrarAviso('Indica una cantidad válida.');

  const linea = cliente.carrito.find((item) => item.id === id);
  if ((linea ? linea.cantidad : 0) + cantidad > p.stock) {
    return mostrarAviso(`Solo hay ${p.stock} unidades disponibles.`);
  }
  if (linea) linea.cantidad += cantidad;
  else cliente.carrito.push({ id, cantidad });

  guardarClientes(clientes);
  actualizarCantidadCarrito();
  mostrarAviso('Producto agregado a tu bolsa.');
}

function calcularTotales(cliente) {
  let subtotal = 0;
  let ahorro = 0;
  cliente.carrito.forEach((linea) => {
    const p = productos.find((item) => item.id === linea.id);
    if (p) {
      subtotal += p.precio * linea.cantidad;
      if (p.precioOferta !== null) ahorro += (p.precio - p.precioOferta) * linea.cantidad;
    }
  });
  return { subtotal, ahorro, total: subtotal - ahorro };
}

function renderizarCarrito() {
  const cliente = clienteActivo();
  if (!cliente) return mostrarVista('carrito');
  ajustarCarrito(cliente, true);
  const contenedor = $('#contenido-carrito');

  if (cliente.carrito.length === 0) {
    contenedor.replaceChildren(
      crear('p', { className: 'vacio', textContent: 'Tu bolsa está vacía. Explora la colección y encuentra tu próxima pieza.' }),
      crear('p', {}, [crear('button', { className: 'boton boton-oscuro', type: 'button', textContent: 'Ver colección', dataset: { irCatalogo: '' } })])
    );
    actualizarCantidadCarrito();
    return;
  }

  const filas = cliente.carrito.map((linea) => {
    const p = productos.find((item) => item.id === linea.id);
    if (!p) return '';
    const unitario = precioActual(p);
    return crear('article', { className: 'linea-carrito' }, [
      crear('img', { src: p.imagen, alt: p.nombre }),
      crear('div', {}, [
        crear('h3', { textContent: p.nombre }),
        crear('p', { textContent: `${dinero(unitario)} por unidad` }),
        crear('div', { className: 'controles-cantidad' }, [
          crear('button', { type: 'button', textContent: '−', 'aria-label': `Disminuir cantidad de ${p.nombre}`, dataset: { accion: 'menos', id: String(p.id) } }),
          crear('span', { textContent: String(linea.cantidad) }),
          crear('button', { type: 'button', textContent: '+', 'aria-label': `Aumentar cantidad de ${p.nombre}`, dataset: { accion: 'mas', id: String(p.id) } }),
          crear('button', { type: 'button', className: 'accion-texto', textContent: 'Eliminar', dataset: { accion: 'quitar', id: String(p.id) } })
        ])
      ]),
      crear('strong', { textContent: dinero(unitario * linea.cantidad) })
    ]);
  });

  const totales = calcularTotales(cliente);
  const subtotal = totales.subtotal;
  const ahorro = totales.ahorro;
  const total = totales.total;
  const filaTotal = (etiqueta, valor, final = false) =>
    crear('div', { className: final ? 'fila-total total' : 'fila-total' }, [
      crear('span', { textContent: etiqueta }),
      crear('span', { textContent: valor })
    ]);

  const btnPagar = crear('button', { className: 'boton boton-oscuro', id: 'pagar', type: 'button', textContent: 'Pagar' });
  btnPagar.addEventListener('click', pagarPedido);

  contenedor.replaceChildren(
    crear('div', { className: 'carrito-layout' }, [
      crear('div', {}, filas),
      crear('aside', { className: 'resumen-carrito' }, [
        crear('h2', { textContent: 'Resumen' }),
        filaTotal('Subtotal', dinero(subtotal)),
        filaTotal('Ahorro por ofertas', `− ${dinero(ahorro)}`),
        filaTotal('Total', dinero(total), true),
        btnPagar
      ])
    ])
  );
  actualizarCantidadCarrito();
}

function cambiarCantidad(id, cambio) {
  const cliente = clienteActivo();
  if (!cliente) return;
  const linea = cliente.carrito.find((item) => item.id === id);
  const p = productos.find((item) => item.id === id);
  if (!linea || !p) return;

  const nueva = linea.cantidad + cambio;
  if (nueva > p.stock) return mostrarAviso(`Solo hay ${p.stock} unidades disponibles.`);
  if (nueva <= 0) cliente.carrito = cliente.carrito.filter((item) => item.id !== id);
  else linea.cantidad = nueva;

  guardarClientes(clientes);
  renderizarCarrito();
}

function pagarPedido() {
  const cliente = clienteActivo();
  if (!cliente || cliente.carrito.length === 0) return mostrarAviso('No puedes pagar una bolsa vacía.');
  ajustarCarrito(cliente, true);
  if (cliente.carrito.length === 0) return renderizarCarrito();

  const sinStock = cliente.carrito.some((linea) => {
    const p = productos.find((item) => item.id === linea.id);
    return !p || p.stock < linea.cantidad;
  });
  if (sinStock) {
    renderizarCarrito();
    return mostrarAviso('Verifica las cantidades de tu bolsa según el stock disponible.');
  }

  const totales = calcularTotales(cliente);
  const total = totales.total;
  const lineasPedido = cliente.carrito.map((linea) => {
    const p = productos.find((item) => item.id === linea.id);
    const precio = precioActual(p);
    p.stock -= linea.cantidad;
    guardarEdicion(p);
    return { nombre: p.nombre, cantidad: linea.cantidad, precio, subtotal: precio * linea.cantidad };
  });

  const numero = 'DAR-' + Date.now().toString().slice(-7);
  cliente.pedidos.unshift({ numero, fecha: new Date().toLocaleString('es-CR'), productos: lineasPedido, total });
  cliente.carrito = [];
  guardarClientes(clientes);
  combinarProductos();
  refrescarTienda();
  renderizarSelectorClientes();
  mostrarAviso(`¡Compra confirmada! Número de pedido: ${numero}`);
  mostrarVista('historial');
}

function renderizarPedidos() {
  const cliente = clienteActivo();
  const contenedor = $('#lista-pedidos');
  if (!cliente || cliente.pedidos.length === 0) {
    const texto = !cliente
      ? 'Selecciona un cliente para consultar sus pedidos.'
      : 'Todavía no tienes pedidos registrados.';
    contenedor.replaceChildren(crear('p', { className: 'vacio', textContent: texto }));
    return;
  }
  const tarjetas = cliente.pedidos.map((pedido) =>
    crear('article', { className: 'pedido-card' }, [
      crear('h2', { textContent: `Pedido ${pedido.numero}` }),
      crear('p', { textContent: `Fecha: ${pedido.fecha}` }),
      crear('p', { textContent: pedido.productos.map((p) => `${p.nombre} × ${p.cantidad}`).join(' · ') }),
      crear('strong', { textContent: `Total: ${dinero(pedido.total)}` })
    ])
  );
  reemplazarContenido(contenedor, tarjetas);
}

// Panel de administración
const esProductoBase = (id) => productosBase.some((base) => base.id === id);

function renderizarAdmin() {
  const tabla = $('#tabla-productos');
  if (!tabla) return;
  const filas = productos.map((p) =>
    crear('tr', {}, [
      crear('td', { textContent: p.nombre }),
      crear('td', { textContent: p.coleccion }),
      crear('td', { textContent: dinero(p.precio) }),
      crear('td', { textContent: p.precioOferta === null ? '—' : dinero(p.precioOferta) }),
      crear('td', { textContent: String(p.stock) }),
      crear('td', {}, [
        crear('button', { type: 'button', textContent: 'Editar', dataset: { accion: 'editar-producto', id: String(p.id) } }),
        esProductoBase(p.id)
          ? crear('span', { textContent: 'Base' })
          : crear('button', { type: 'button', textContent: 'Eliminar', dataset: { accion: 'eliminar-producto', id: String(p.id) } })
      ])
    ])
  );
  reemplazarContenido(tabla, filas);
}

function limpiarFormularioProducto() {
  $('#form-producto').reset();
  $('#producto-id').value = '';
  $('#titulo-form-producto').textContent = 'Agregar producto';
  $('#mensaje-admin').textContent = '';
  document.querySelectorAll('#form-producto .error-campo').forEach((el) => (el.textContent = ''));
  document.querySelectorAll('#form-producto .campo-invalido').forEach((el) => {
    el.classList.remove('campo-invalido');
    el.removeAttribute('aria-invalid');
  });
}

function validarProducto() {
  const campos = {
    nombre: $('#producto-nombre'),
    precio: $('#producto-precio'),
    oferta: $('#producto-oferta'),
    stock: $('#producto-stock'),
    coleccion: $('#producto-coleccion'),
    imagen: $('#producto-imagen'),
    descripcion: $('#producto-descripcion')
  };
  let valido = true;

  const marcarError = (campo, msg) => {
    $(`#error-${campo.id}`).textContent = msg;
    campo.classList.add('campo-invalido');
    campo.setAttribute('aria-invalid', 'true');
    valido = false;
  };

  ['nombre', 'precio', 'oferta', 'stock', 'coleccion', 'imagen', 'descripcion'].forEach((nombre) => {
    const campo = campos[nombre];
    campo.classList.remove('campo-invalido');
    campo.removeAttribute('aria-invalid');
    $(`#error-${campo.id}`).textContent = '';
  });

  if (!campos.nombre.value.trim()) marcarError(campos.nombre, 'El nombre es obligatorio.');
  const precio = Number(campos.precio.value);
  if (!campos.precio.value.trim() || Number.isNaN(precio) || precio <= 0) {
    marcarError(campos.precio, 'El precio debe ser mayor que cero.');
  }
  const ofertaTxt = campos.oferta.value.trim();
  const oferta = Number(ofertaTxt);
  if (ofertaTxt !== '' && (Number.isNaN(oferta) || oferta <= 0 || oferta >= precio)) {
    marcarError(campos.oferta, 'La oferta debe ser mayor que cero y menor que el precio regular.');
  }
  const stockTxt = campos.stock.value.trim();
  const stock = Number(stockTxt);
  if (stockTxt === '' || Number.isNaN(stock) || !Number.isInteger(stock) || stock < 0) {
    marcarError(campos.stock, 'El stock debe ser un entero igual o mayor que cero.');
  }
  if (!campos.coleccion.value) marcarError(campos.coleccion, 'Selecciona una colección.');
  if (!campos.imagen.value.trim()) marcarError(campos.imagen, 'La ruta de imagen es obligatoria.');
  if (!campos.descripcion.value.trim()) marcarError(campos.descripcion, 'La descripción es obligatoria.');
  return valido;
}

function guardarProducto(evento) {
  evento.preventDefault();
  if (!validarProducto()) return;

  const idTexto = $('#producto-id').value;
  const ofertaTexto = $('#producto-oferta').value.trim();
  const producto = {
    id: idTexto ? Number(idTexto) : Date.now(),
    nombre: $('#producto-nombre').value.trim(),
    precio: Number($('#producto-precio').value),
    precioOferta: ofertaTexto === '' ? null : Number(ofertaTexto),
    stock: Number($('#producto-stock').value),
    coleccion: $('#producto-coleccion').value,
    imagen: $('#producto-imagen').value.trim(),
    descripcion: $('#producto-descripcion').value.trim()
  };

  if (idTexto) guardarEdicion(producto);
  else {
    cambios.nuevos.push(producto);
    guardarCambiosProductos(cambios);
  }

  combinarProductos();
  limpiarFormularioProducto();
  $('#mensaje-admin').textContent = idTexto ? 'Producto actualizado.' : 'Producto agregado.';
  refrescarTienda();
}

function editarProducto(id) {
  const p = productos.find((item) => item.id === id);
  if (!p) return;
  limpiarFormularioProducto();
  $('#producto-id').value = p.id;
  $('#producto-nombre').value = p.nombre;
  $('#producto-precio').value = p.precio;
  $('#producto-oferta').value = p.precioOferta === null ? '' : p.precioOferta;
  $('#producto-stock').value = p.stock;
  $('#producto-coleccion').value = p.coleccion;
  $('#producto-imagen').value = p.imagen;
  $('#producto-descripcion').value = p.descripcion;
  $('#titulo-form-producto').textContent = 'Editar producto';
  $('#form-producto').scrollIntoView({ behavior: 'smooth' });
}

function eliminarProducto(id) {
  if (esProductoBase(id) || !confirm('¿Deseas eliminar este producto agregado?')) return;
  cambios.nuevos = cambios.nuevos.filter((p) => p.id !== id);
  cambios.editados = cambios.editados.filter((p) => p.id !== id);
  if (!cambios.eliminados.includes(id)) cambios.eliminados.push(id);
  guardarCambiosProductos(cambios);
  combinarProductos();
  refrescarTienda();
  mostrarAviso('Producto eliminado.');
}

// Registro de eventos con addEventListener
document.querySelectorAll('[data-vista]').forEach((a) => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    mostrarVista(a.dataset.vista);
  });
});

document.querySelectorAll('[data-ir-catalogo]').forEach((b) => {
  b.addEventListener('click', () => mostrarVista('catalogo'));
});

document.querySelectorAll('[data-coleccion]').forEach((b) => {
  b.addEventListener('click', () => {
    $('#filtro-coleccion').value = b.dataset.coleccion;
    mostrarVista('catalogo');
  });
});

$('#ir-carrito').addEventListener('click', () => {
  if (!clienteActivo()) {
    mostrarAviso('Primero crea o selecciona un cliente.');
    mostrarVista('clientes');
  } else {
    mostrarVista('carrito');
  }
});

$('#cliente-activo').addEventListener('change', (e) => {
  clienteActivoId = e.target.value;
  guardarClienteActivoId(clienteActivoId);
  actualizarCantidadCarrito();
  if ($('#vista-carrito').classList.contains('activa')) renderizarCarrito();
  if ($('#vista-historial').classList.contains('activa')) renderizarPedidos();
  if ($('#vista-clientes').classList.contains('activa')) renderizarClientes();
  mostrarAviso(clienteActivoId ? 'Cliente activo actualizado.' : 'No hay un cliente activo.');
});

['#filtro-coleccion', '#filtro-oferta', '#filtro-stock'].forEach((sel) => {
  $(sel).addEventListener('change', renderizarCatalogo);
});

$('#contenido-carrito').addEventListener('click', (e) => {
  if (e.target.closest('[data-ir-catalogo]')) return mostrarVista('catalogo');
  const boton = e.target.closest('button[data-accion]');
  if (!boton) return;
  const id = Number(boton.dataset.id);
  if (boton.dataset.accion === 'menos') cambiarCantidad(id, -1);
  if (boton.dataset.accion === 'mas') cambiarCantidad(id, 1);
  if (boton.dataset.accion === 'quitar') {
    const cliente = clienteActivo();
    if (!cliente) return;
    cliente.carrito = cliente.carrito.filter((linea) => linea.id !== id);
    guardarClientes(clientes);
    renderizarCarrito();
  }
});

$('#form-producto').addEventListener('submit', guardarProducto);
$('#cancelar-edicion').addEventListener('click', limpiarFormularioProducto);

$('#tabla-productos').addEventListener('click', (e) => {
  const boton = e.target.closest('button[data-accion]');
  if (!boton) return;
  const id = Number(boton.dataset.id);
  if (boton.dataset.accion === 'editar-producto') editarProducto(id);
  if (boton.dataset.accion === 'eliminar-producto') eliminarProducto(id);
});

$('#form-cliente').addEventListener('submit', (e) => {
  e.preventDefault();
  const campo = $('#cliente-nombre');
  const nombre = campo.value.trim();
  const error = validarNombreCliente(nombre, '');
  $('#error-cliente-nombre').textContent = error;
  campo.classList.toggle('campo-invalido', Boolean(error));
  if (error) return campo.setAttribute('aria-invalid', 'true');

  campo.removeAttribute('aria-invalid');
  const cliente = { id: String(Date.now()), nombre, carrito: [], pedidos: [] };
  clientes.push(cliente);
  clienteActivoId = cliente.id;
  guardarClientes(clientes);
  guardarClienteActivoId(clienteActivoId);
  renderizarSelectorClientes();
  renderizarClientes();
  mostrarAviso('Cliente creado y seleccionado.');
  e.target.reset();
});

$('#lista-clientes').addEventListener('click', (e) => {
  const boton = e.target.closest('button[data-accion]');
  const cliente = boton && clientes.find((item) => item.id === boton.dataset.id);
  if (!cliente) return;

  if (boton.dataset.accion === 'seleccionar-cliente') {
    clienteActivoId = cliente.id;
    guardarClienteActivoId(clienteActivoId);
    renderizarSelectorClientes();
    renderizarClientes();
    mostrarAviso('Cliente seleccionado.');
  }
  if (boton.dataset.accion === 'renombrar-cliente') {
    const respuesta = prompt('Escribe el nuevo nombre del cliente:', cliente.nombre);
    if (respuesta === null) return;
    const nombre = respuesta.trim();
    const error = validarNombreCliente(nombre, cliente.id);
    if (error) return mostrarAviso(error);
    cliente.nombre = nombre;
    guardarClientes(clientes);
    renderizarSelectorClientes();
    renderizarClientes();
    mostrarAviso('Nombre actualizado.');
  }
  if (boton.dataset.accion === 'eliminar-cliente' && confirm(`¿Eliminar el perfil de ${cliente.nombre} y sus datos locales?`)) {
    clientes = clientes.filter((item) => item.id !== cliente.id);
    if (clienteActivoId === cliente.id) clienteActivoId = '';
    guardarClientes(clientes);
    guardarClienteActivoId(clienteActivoId);
    renderizarSelectorClientes();
    renderizarClientes();
    mostrarAviso('Cliente eliminado.');
  }
});

// Arranque
async function iniciarSitio() {
  renderizarSelectorClientes();
  renderizarClientes();
  await cargarProductos();
  renderizarPedidos();
  actualizarCantidadCarrito();
}

iniciarSitio();
