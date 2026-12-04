# Joyería Darling - María Teresa Soto

**Opción escogida:** Opción B: Joyería Darling  

---

## Cómo correr el proyecto

Este proyecto carga el catálogo inicial mediante `fetch('data/productos.json')`, por lo que **no debe abrirse con doble clic sobre `index.html`** (el navegador bloqueará la petición por políticas de seguridad). Debe ejecutarse desde un servidor local.

## Inicio
Es la pantalla principal de la página.
- Presenta la marca Darling y su identidad visual.
- Muestra una selección de piezas destacadas.
- Permite conocer las diferentes colecciones: Esencia, Luz y Eternidad.
- Desde el botón «Explorar colección» se puede acceder al catálogo de productos.
  
## Colección
En esta sección se pueden consultar las joyas disponibles.
- Visualizar los productos del catálogo.
- Filtrar los productos por colección.
- Buscar productos mediante el campo de búsqueda.
- Mostrar únicamente productos que estén en oferta.
- Mostrar únicamente productos que tengan existencias.
Esta sección permite encontrar fácilmente una pieza según los gustos y preferencias del cliente.

## Mis pedidos
Permite consultar el registro de compras realizadas por el cliente seleccionado.
- Revisar los pedidos registrados.
- Consultar las piezas asociadas a cada compra.
- Mantener un historial independiente para cada cliente.
  
## Bolsa de compras
Esta sección permite gestionar los productos que el cliente desea adquirir.
- Agregar productos desde el catálogo.
- Consultar los artículos seleccionados.
- Revisar las cantidades y los precios.
- Modificar o eliminar productos de la bolsa.
La bolsa corresponde al cliente que se encuentra seleccionado en la parte superior de la página.

## Clientes
Permite registrar diferentes clientes dentro de la página.

Para agregar uno nuevo:
1. Ingresar el nombre del cliente en el campo correspondiente.
2. Presionar el botón «Crear cliente».
3. Seleccionar el cliente desde el selector ubicado en la parte superior.
Cada cliente mantiene su propia bolsa de compras y su historial de pedidos.
6. Administración
Esta sección está destinada a gestionar el catálogo de productos de la joyería.

Agregar un producto:
1. Ingresar el nombre del producto.
2. Escribir su precio regular.
3. Indicar el precio de oferta, si corresponde.
4. Registrar la cantidad disponible en inventario.
5. Seleccionar la colección a la que pertenece.
6. Agregar la ruta o URL de la imagen.
7. Escribir una descripción del producto.
8. Presionar «Guardar producto».
También cuenta con un botón «Limpiar» para borrar los datos ingresados en el formulario.

En la parte inferior se encuentra una tabla con todos los productos registrados, donde se pueden consultar sus características y utilizar las acciones disponibles para administrarlos.

## Enlaces
**Enlace al repositorio:** https://github.com/msotobr-13/proyecto-final-joyeria-darling-MariaT
**Sitio publicado:** https://msotobr-13.github.io/proyecto-final-joyeria-darling-MariaT/

##Declaración de IA
Utilicé herramientas de inteligencia artificial como apoyo puntual en las siguientes tareas específicas del proyecto:
* **Textos del sitio:** Redacción de descripciones de productos y textos de apoyo en la interfaz.
* **Lógica y depuración:** Revisión de funciones en JavaScript (carga de `productos.json` con `fetch`, filtros del catálogo, reglas del carrito/stock y validación de formularios)
