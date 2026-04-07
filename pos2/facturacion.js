// Variables para facturación
let carrito = JSON.parse(localStorage.getItem('carrito')) || [];
let productosFacturacion = [];

// Filtrar productos en caché (categoría + texto) y volver a pintar el grid
function aplicarFiltrosFacturacion() {
    const productosGrid = document.getElementById('productosGrid');
    if (!productosGrid) return;

    const filtroCategoria = document.getElementById('filtroCategoria');
    const categoriaId = filtroCategoria ? filtroCategoria.value : '';

    const busquedaInput = document.getElementById('filtroBusquedaFacturacion');
    const q = (busquedaInput?.value || '').trim().toLowerCase();

    let lista = productosFacturacion;
    if (categoriaId) {
        lista = lista.filter(p => p.categoria_id == categoriaId);
    }
    if (q) {
        lista = lista.filter(p => {
            const nombre = (p.nombre || '').toLowerCase();
            const cat = (p.categoria_nombre || '').toLowerCase();
            const codigo = (p.codigo || '').toLowerCase();
            const desc = (p.descripcion || '').toLowerCase();
            return nombre.includes(q) || cat.includes(q) || codigo.includes(q) || desc.includes(q);
        });
    }

    mostrarProductosEnGrid(lista);
}

// Cargar productos para facturación
async function cargarProductosFacturacion() {
    const productosGrid = document.getElementById('productosGrid');
    if (!productosGrid) return;

    try {
        showLoading();
        const result = await fetchAPI('productos.php');
        productosFacturacion = result.data;
        aplicarFiltrosFacturacion();
        hideLoading();

    } catch (error) {
        console.error('Error al cargar productos:', error);
        hideLoading();
        productosGrid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle fa-3x text-danger mb-3"></i>
                <h5>Error al cargar productos</h5>
                <p class="text-muted">${error.message}</p>
            </div>
        `;
    }
}

// Mostrar productos en la cuadrícula
function mostrarProductosEnGrid(productos) {
    const productosGrid = document.getElementById('productosGrid');
    if (!productosGrid) return;
    
    productosGrid.innerHTML = '';
    
    if (productos.length === 0) {
        const hayCat = document.getElementById('filtroCategoria')?.value;
        const hayBusq = (document.getElementById('filtroBusquedaFacturacion')?.value || '').trim();
        let detalle = 'No hay productos registrados';
        if (productosFacturacion.length > 0) {
            if (hayBusq && hayCat) {
                detalle = 'No hay productos que coincidan con la búsqueda en esta categoría';
            } else if (hayBusq) {
                detalle = 'No hay productos que coincidan con la búsqueda';
            } else if (hayCat) {
                detalle = 'No hay productos en esta categoría';
            }
        }
        productosGrid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-wine-bottle fa-3x text-muted mb-3"></i>
                <h5>No hay productos disponibles</h5>
                <p class="text-muted">${detalle}</p>
            </div>
        `;
        return;
    }
    
    productos.forEach(producto => {
        // Verificar si el producto ya está en el carrito
        const itemEnCarrito = carrito.find(item => item.productoId == producto.id);
        const cantidad = itemEnCarrito ? itemEnCarrito.cantidad : 0;
        
        const productoCard = document.createElement('div');
        productoCard.className = 'producto-card';
        productoCard.innerHTML = `
            <div class="producto-img">
                ${producto.foto ? 
                    `<img src="${producto.foto}" alt="${producto.nombre}" class="img-fluid rounded">` : 
                    `<div class="img-placeholder">
                        <i class="fas fa-wine-bottle fa-3x"></i>
                    </div>`
                }
            </div>
            <div class="producto-info">
                <h5 class="producto-nombre">${producto.nombre}</h5>
                <div class="producto-precio">${formatoMoneda(producto.precio)}</div>
                <div class="producto-categoria">
                    <span class="badge bg-light text-dark">${producto.categoria_nombre || 'Sin categoría'}</span>
                </div>
                <div class="producto-stock ${producto.stock > 0 ? 'text-success' : 'text-danger'}">
                    <small>
                        <i class="fas fa-${producto.stock > 0 ? 'check' : 'times'}"></i>
                        ${producto.stock > 0 ? `${producto.stock} disponibles` : 'Agotado'}
                    </small>
                </div>
                
                ${producto.stock > 0 ? `
                    <div class="quantity-controls mt-2">
                        <button class="btn btn-sm btn-outline-secondary btn-minus" data-id="${producto.id}">
                            <i class="fas fa-minus"></i>
                        </button>
                        <span class="quantity mx-2" data-id="${producto.id}">${cantidad}</span>
                        <button class="btn btn-sm btn-outline-primary btn-plus" data-id="${producto.id}">
                            <i class="fas fa-plus"></i>
                        </button>
                    </div>
                    <button class="btn btn-primary btn-sm btn-block mt-2 btn-agregar" data-id="${producto.id}">
                        <i class="fas fa-cart-plus"></i> Agregar al Carrito
                    </button>
                ` : `
                    <button class="btn btn-secondary btn-sm btn-block mt-2" disabled>
                        <i class="fas fa-times"></i> Agotado
                    </button>
                `}
            </div>
        `;
        
        productosGrid.appendChild(productoCard);
    });
    
    // Agregar eventos a los botones
    agregarEventosProductosFacturacion();
}

// Agregar eventos a los productos de facturación
function agregarEventosProductosFacturacion() {
    // Botones agregar
    document.querySelectorAll('.btn-agregar').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            agregarAlCarrito(id);
        });
    });
    
    // Botones plus
    document.querySelectorAll('.btn-plus').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            agregarAlCarrito(id);
        });
    });
    
    // Botones minus
    document.querySelectorAll('.btn-minus').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            disminuirDelCarrito(id);
        });
    });
    
    // Click completo en la tarjeta para agregar (si tiene stock)
    document.querySelectorAll('.producto-card').forEach(card => {
        card.addEventListener('click', function(e) {
            const addBtn = this.querySelector('.btn-agregar');
            if (!addBtn || addBtn.disabled) return;
            // Evitar duplicar cuando se hace click en los botones internos
            if (e.target.closest('.btn-plus') || e.target.closest('.btn-minus') || e.target.closest('.btn-agregar')) {
                return;
            }
            const id = parseInt(addBtn.getAttribute('data-id'));
            agregarAlCarrito(id);
        });
    });
}

// Actualizar carrito
async function actualizarCarrito() {
    const carritoItems = document.getElementById('carritoItems');
    const carritoVacio = document.getElementById('carritoVacio');
    const carritoContador = document.getElementById('carritoContador');
    
    if (!carritoItems) return;
    
    carritoItems.innerHTML = '';
    
    if (carrito.length === 0) {
        if (carritoVacio) {
            carritoVacio.style.display = 'block';
        }
        if (carritoContador) {
            carritoContador.textContent = '0';
            carritoContador.style.display = 'none';
        }
        actualizarTotales();
        return;
    }
    
    if (carritoVacio) {
        carritoVacio.style.display = 'none';
    }
    
    if (carritoContador) {
        carritoContador.textContent = carrito.length;
        carritoContador.style.display = 'flex';
    }
    
    // Calcular total de items
    const totalItems = carrito.reduce((total, item) => total + item.cantidad, 0);
    
    try {
        // Cargar información de productos
        for (const item of carrito) {
            const producto = productosFacturacion.find(p => p.id == item.productoId);
            if (producto) {
                const itemDiv = document.createElement('div');
                itemDiv.className = 'carrito-item';
                itemDiv.innerHTML = `
                    <div class="carrito-item-info">
                        <div class="carrito-item-nombre">${producto.nombre}</div>
                        <div class="carrito-item-precio">${formatoMoneda(producto.precio)} c/u</div>
                    </div>
                    <div class="carrito-item-controls">
                        <div class="quantity-controls">
                            <button class="btn btn-sm btn-outline-secondary btn-carrito-menos" data-id="${producto.id}">
                                <i class="fas fa-minus"></i>
                            </button>
                            <span class="quantity mx-2">${item.cantidad}</span>
                            <button class="btn btn-sm btn-outline-primary btn-carrito-mas" data-id="${producto.id}">
                                <i class="fas fa-plus"></i>
                            </button>
                        </div>
                        <div class="carrito-item-total">${formatoMoneda(producto.precio * item.cantidad)}</div>
                        <button class="btn btn-sm btn-outline-danger btn-carrito-eliminar" data-id="${producto.id}">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                `;
                
                carritoItems.appendChild(itemDiv);
            }
        }
        
        // Agregar eventos a los botones del carrito
        agregarEventosCarrito();
        actualizarTotales();
        
    } catch (error) {
        console.error('Error al actualizar carrito:', error);
    }
}

// Agregar eventos al carrito
function agregarEventosCarrito() {
    // Botones aumentar cantidad
    document.querySelectorAll('.btn-carrito-mas').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            agregarAlCarrito(id);
        });
    });
    
    // Botones disminuir cantidad
    document.querySelectorAll('.btn-carrito-menos').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            disminuirDelCarrito(id);
        });
    });
    
    // Botones eliminar
    document.querySelectorAll('.btn-carrito-eliminar').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            eliminarDelCarrito(id);
        });
    });
}

// Agregar producto al carrito
async function agregarAlCarrito(productoId) {
    try {
        const producto = productosFacturacion.find(p => p.id == productoId);
        if (!producto) return;
        
        // Verificar stock
        const itemEnCarrito = carrito.find(item => item.productoId == productoId);
        const cantidadEnCarrito = itemEnCarrito ? itemEnCarrito.cantidad : 0;
        
        if (cantidadEnCarrito >= producto.stock) {
            showNotification(`No hay suficiente stock disponible. Solo quedan ${producto.stock} unidades.`, 'warning');
            return;
        }
        
        if (itemEnCarrito) {
            itemEnCarrito.cantidad += 1;
        } else {
            carrito.push({
                productoId,
                cantidad: 1
            });
        }
        
        // Guardar en localStorage y actualizar
        localStorage.setItem('carrito', JSON.stringify(carrito));
        actualizarCarrito();
        actualizarProductosFacturacion();
        
        showNotification(`${producto.nombre} agregado al carrito`, 'success');
        
    } catch (error) {
        console.error('Error al agregar al carrito:', error);
        showNotification('Error al agregar producto al carrito: ' + error.message, 'error');
    }
}

// Disminuir producto del carrito
function disminuirDelCarrito(productoId) {
    const itemIndex = carrito.findIndex(item => item.productoId == productoId);
    if (itemIndex === -1) return;
    
    if (carrito[itemIndex].cantidad > 1) {
        carrito[itemIndex].cantidad -= 1;
    } else {
        carrito.splice(itemIndex, 1);
    }
    
    localStorage.setItem('carrito', JSON.stringify(carrito));
    actualizarCarrito();
    actualizarProductosFacturacion();
}

// Eliminar producto del carrito
function eliminarDelCarrito(productoId) {
    const itemIndex = carrito.findIndex(item => item.productoId == productoId);
    if (itemIndex === -1) return;
    
    const producto = productosFacturacion.find(p => p.id == productoId);
    
    showConfirmModal(
        `¿Eliminar "${producto ? producto.nombre : 'este producto'}" del carrito?`,
        () => {
            carrito.splice(itemIndex, 1);
            localStorage.setItem('carrito', JSON.stringify(carrito));
            actualizarCarrito();
            actualizarProductosFacturacion();
            
            showNotification('Producto eliminado del carrito', 'success');
        }
    );
}

// Actualizar cantidades en productos de facturación
function actualizarProductosFacturacion() {
    document.querySelectorAll('.producto-card').forEach(card => {
        const productoId = card.querySelector('.btn-agregar')?.getAttribute('data-id');
        if (!productoId) return;
        
        const itemEnCarrito = carrito.find(item => item.productoId == productoId);
        const cantidad = itemEnCarrito ? itemEnCarrito.cantidad : 0;
        
        const cantidadSpan = card.querySelector('.quantity');
        if (cantidadSpan) {
            cantidadSpan.textContent = cantidad;
        }
    });
}

// Actualizar totales del carrito
async function actualizarTotales() {
    let subtotal = 0;
    
    // Calcular subtotal basado en productos del carrito
    for (const item of carrito) {
        const producto = productosFacturacion.find(p => p.id == item.productoId);
        if (producto) {
            subtotal += producto.precio * item.cantidad;
        }
    }
    
    const impuesto = subtotal * 0.18; // 18% ITBIS
    const total = subtotal + impuesto;
    
    if (document.getElementById('subtotal')) {
        document.getElementById('subtotal').textContent = formatoMoneda(subtotal);
    }
    
    if (document.getElementById('impuesto')) {
        document.getElementById('impuesto').textContent = formatoMoneda(impuesto);
    }
    
    if (document.getElementById('total')) {
        document.getElementById('total').textContent = formatoMoneda(total);
    }
    
    // Actualizar resumen en modal de factura
    if (document.getElementById('facturaSubtotal')) {
        document.getElementById('facturaSubtotal').textContent = formatoMoneda(subtotal);
    }
    if (document.getElementById('facturaImpuesto')) {
        document.getElementById('facturaImpuesto').textContent = formatoMoneda(impuesto);
    }
    if (document.getElementById('facturaTotal')) {
        document.getElementById('facturaTotal').textContent = formatoMoneda(total);
    }
}

// Vaciar carrito
function vaciarCarrito() {
    if (carrito.length === 0) return;
    
    showConfirmModal(
        '¿Está seguro de que desea vaciar el carrito?',
        () => {
            carrito = [];
            localStorage.setItem('carrito', JSON.stringify(carrito));
            actualizarCarrito();
            actualizarProductosFacturacion();
            
            showNotification('Carrito vaciado correctamente', 'success');
        }
    );
}

// Mostrar modal de factura
function mostrarModalFactura() {
    if (carrito.length === 0) {
        showNotification('El carrito está vacío. Agregue productos para generar una factura.', 'warning');
        return;
    }
    
    // Actualizar totales y resumen
    actualizarTotales();
    renderResumenFactura();
    
    // Mostrar modal
    const modal = showModal('modalFactura', { size: 'lg' });
    
    if (modal) {
        // Configurar botones
        const btnGenerar = document.getElementById('generarFacturaBtn');
        const btnCancelar = modal.querySelector('.cancelar-factura');
        const nombreClienteModal = document.getElementById('nombreClienteModal');
        const nitClienteModal = document.getElementById('nitClienteModal');
        
        // Sincronizar datos de cliente en el modal
        if (nombreClienteModal) {
            nombreClienteModal.value = document.getElementById('nombreCliente')?.value || 'Cliente general';
        }
        if (nitClienteModal) {
            nitClienteModal.value = document.getElementById('nitCliente')?.value || 'CF';
        }
        
        if (btnGenerar) {
            btnGenerar.onclick = generarFactura;
        }
        
        if (btnCancelar) {
            btnCancelar.onclick = () => closeModal('modalFactura');
        }
    }
}

// Renderizar resumen dentro del modal de factura
function renderResumenFactura() {
    const contenedor = document.getElementById('resumenFactura');
    if (!contenedor) return;
    
    let subtotal = 0;
    contenedor.innerHTML = '';
    
    carrito.forEach(item => {
        const prod = productosFacturacion.find(p => p.id == item.productoId);
        if (!prod) return;
        const totalItem = prod.precio * item.cantidad;
        subtotal += totalItem;
        
        const row = document.createElement('div');
        row.className = 'resumen-item';
        row.innerHTML = `
            <span>${prod.nombre} x ${item.cantidad}</span>
            <span>${formatoMoneda(totalItem)}</span>
        `;
        contenedor.appendChild(row);
    });
    
    const impuesto = subtotal * 0.18;
    const total = subtotal + impuesto;
    
    const totales = document.createElement('div');
    totales.className = 'resumen-total';
    totales.innerHTML = `
        <div class="resumen-item"><span>Subtotal</span><span>${formatoMoneda(subtotal)}</span></div>
        <div class="resumen-item"><span>ITBIS (18%)</span><span>${formatoMoneda(impuesto)}</span></div>
        <div class="resumen-item"><strong>Total</strong><strong>${formatoMoneda(total)}</strong></div>
    `;
    contenedor.appendChild(totales);
}

// Generar factura
async function generarFactura() {
    const nombreCliente = (document.getElementById('nombreClienteModal')?.value || document.getElementById('nombreCliente')?.value || '').trim() || 'Cliente general';
    const nitCliente = (document.getElementById('nitClienteModal')?.value || document.getElementById('nitCliente')?.value || '').trim() || 'CF';
    
    // Preparar productos para la factura
    const productosFactura = [];
    let subtotal = 0;
    
    for (const item of carrito) {
        const producto = productosFacturacion.find(p => p.id == item.productoId);
        if (producto) {
            const totalItem = producto.precio * item.cantidad;
            subtotal += totalItem;
            
            productosFactura.push({
                id: producto.id,
                nombre: producto.nombre,
                cantidad: item.cantidad,
                precio: producto.precio
            });
        }
    }
    
    if (productosFactura.length === 0) {
        showNotification('Error al preparar productos para la factura.', 'error');
        return;
    }
    
    const impuesto = subtotal * 0.18;
    const total = subtotal + impuesto;
    
    // Preparar datos para la API
    const datosFactura = {
        nombre_cliente: nombreCliente,
        nit_cliente: nitCliente,
        productos: productosFactura
    };
    
    try {
        showLoading();
        const result = await fetchAPI('facturacion.php', 'POST', datosFactura);
        
        if (result.success) {
            // Limpiar carrito
            carrito = [];
            localStorage.setItem('carrito', JSON.stringify(carrito));
            
            // Actualizar vista
            actualizarCarrito();
            actualizarProductosFacturacion();
            
            // Mostrar factura generada
            mostrarFacturaGenerada(result.factura);
            
            // Cerrar modal de factura
            closeModal('modalFactura');
            
            showNotification('Factura generada correctamente', 'success');
            
            imprimirFactura();
        }
        hideLoading();
    } catch (error) {
        console.error('Error al generar factura:', error);
        hideLoading();
        showNotification('Error al generar factura: ' + error.message, 'error');
    }
}

// Mostrar factura generada
function mostrarFacturaGenerada(factura) {
    // Llenar modal de factura generada
    document.getElementById('facturaNumero').textContent = factura.numero_factura;
    document.getElementById('facturaFecha').textContent = formatoFecha(factura.fecha);
    document.getElementById('facturaCliente').textContent = factura.nombre_cliente;
    document.getElementById('facturaNIT').textContent = factura.nit_cliente;
    
    // Llenar tabla de productos
    const tbody = document.getElementById('facturaProductosBody');
    tbody.innerHTML = '';
    
    factura.detalles.forEach((detalle, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td class="tz-invoice__col-idx">${index + 1}</td>
            <td>${detalle.producto_nombre}</td>
            <td class="tz-invoice__col-num">${detalle.cantidad}</td>
            <td class="tz-invoice__col-num">${formatoMoneda(detalle.precio)}</td>
            <td class="tz-invoice__col-num">${formatoMoneda(detalle.subtotal)}</td>
        `;
        tbody.appendChild(row);
    });
    
    // Mostrar totales
    document.getElementById('facturaSubtotalFinal').textContent = formatoMoneda(factura.subtotal);
    document.getElementById('facturaImpuestoFinal').textContent = formatoMoneda(factura.impuesto);
    document.getElementById('facturaTotalFinal').textContent = formatoMoneda(factura.total);
    
    // Mostrar modal
    showModal('modalFacturaGenerada', { size: 'lg' });
}

// Imprimir factura (solo el documento, sin cabecera/pie del modal)
function imprimirFactura() {
    const docRoot = document.querySelector('#modalFacturaGenerada .factura-documento');
    const printContent = docRoot ? docRoot.outerHTML : document.getElementById('modalFacturaGenerada').innerHTML;
    const win = window.open('', '_blank', 'width=900,height=1000');
    if (!win) return;
    win.document.open();
    win.document.write(`
        <html lang="es">
            <head>
                <meta charset="utf-8">
                <title>Factura — TROPIK ZONE RD</title>
                <link rel="stylesheet" href="style.css">
            </head>
            <body class="tz-invoice-print-body">${printContent}</body>
        </html>
    `);
    win.document.close();
    win.focus();
    win.print();
    win.close();
}

// Descargar factura como PDF
function descargarPDF() {
    // Reusar la lógica de impresión que permite elegir "Guardar como PDF"
    imprimirFactura();
}

// Inicializar página de facturación
document.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById('productosGrid')) {
        // Cargar productos y carrito
        cargarProductosFacturacion();
        actualizarCarrito();
        
        // Filtros: categoría y búsqueda (sobre datos ya cargados)
        const filtroCategoria = document.getElementById('filtroCategoria');
        if (filtroCategoria) {
            filtroCategoria.addEventListener('change', aplicarFiltrosFacturacion);
        }
        const filtroBusqueda = document.getElementById('filtroBusquedaFacturacion');
        if (filtroBusqueda) {
            filtroBusqueda.addEventListener('input', aplicarFiltrosFacturacion);
        }
        
        // Configurar botón de vaciar carrito
        const btnVaciarCarrito = document.getElementById('vaciarCarrito');
        if (btnVaciarCarrito) {
            btnVaciarCarrito.addEventListener('click', vaciarCarrito);
        }
        
        // Configurar botón de generar factura
        const btnGenerarFactura = document.getElementById('generarFactura');
        if (btnGenerarFactura) {
            btnGenerarFactura.addEventListener('click', mostrarModalFactura);
        }
    }
});

// Estilos adicionales para facturación
const facturacionStyles = document.createElement('style');
facturacionStyles.textContent = `
    /* Productos Grid */
    .producto-card {
        background: white;
        border-radius: 12px;
        padding: 1rem;
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        transition: transform 0.2s, box-shadow 0.2s;
        height: 100%;
        display: flex;
        flex-direction: column;
    }
    
    .producto-card:hover {
        transform: translateY(-4px);
        box-shadow: 0 4px 16px rgba(0,0,0,0.15);
    }
    
    .producto-img {
        height: 150px;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: #f8f9fa;
        border-radius: 8px;
        margin-bottom: 1rem;
        overflow: hidden;
    }
    
    .producto-img img {
        max-width: 100%;
        max-height: 100%;
        object-fit: cover;
    }
    
    .img-placeholder {
        color: #6c757d;
    }
    
    .producto-info {
        flex: 1;
        display: flex;
        flex-direction: column;
    }
    
    .producto-nombre {
        font-size: 1rem;
        font-weight: 600;
        margin-bottom: 0.5rem;
        color: #333;
        line-height: 1.3;
    }
    
    .producto-precio {
        font-size: 1.25rem;
        font-weight: 700;
        color: #28a745;
        margin-bottom: 0.5rem;
    }
    
    .producto-categoria {
        margin-bottom: 0.5rem;
    }
    
    .producto-stock {
        font-size: 0.875rem;
        margin-bottom: 1rem;
    }
    
    /* Carrito */
    .carrito-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 1rem;
        border-bottom: 1px solid #eee;
        background: white;
        border-radius: 8px;
        margin-bottom: 0.5rem;
    }
    
    .carrito-item:last-child {
        border-bottom: none;
        margin-bottom: 0;
    }
    
    .carrito-item-info {
        flex: 1;
    }
    
    .carrito-item-nombre {
        font-weight: 600;
        margin-bottom: 0.25rem;
    }
    
    .carrito-item-precio {
        font-size: 0.875rem;
        color: #6c757d;
    }
    
    .carrito-item-controls {
        display: flex;
        align-items: center;
        gap: 1rem;
    }
    
    .carrito-item-total {
        font-weight: 600;
        min-width: 80px;
        text-align: right;
        color: #1a2a6c;
    }
    
    .quantity-controls {
        display: flex;
        align-items: center;
    }
    
    .quantity-controls .btn {
        width: 30px;
        height: 30px;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    
    .carrito-resumen {
        background: white;
        padding: 1.5rem;
        border-radius: 12px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        margin-top: 1.5rem;
    }
    
    .resumen-item {
        display: flex;
        justify-content: space-between;
        margin-bottom: 0.75rem;
        font-size: 1rem;
    }
    
    .resumen-total {
        display: flex;
        justify-content: space-between;
        font-size: 1.25rem;
        font-weight: 700;
        color: #1a2a6c;
        padding-top: 1rem;
        border-top: 2px solid #eee;
        margin-top: 1rem;
    }
    
    .carrito-contador {
        position: absolute;
        top: -8px;
        right: -8px;
        background: #dc3545;
        color: white;
        border-radius: 50%;
        width: 20px;
        height: 20px;
        font-size: 0.75rem;
        display: flex;
        align-items: center;
        justify-content: center;
        display: none;
    }
    
    @media (max-width: 768px) {
        .carrito-item {
            flex-direction: column;
            align-items: stretch;
            gap: 1rem;
        }
        
        .carrito-item-controls {
            justify-content: space-between;
        }
    }
`;
document.head.appendChild(facturacionStyles);