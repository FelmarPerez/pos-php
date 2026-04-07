// Variables globales
let modoEdicion = false;
let productoEditandoId = null;
let productosData = [];

// Prevenir envío normal del formulario (evita "?" en la URL)
document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('formProducto');
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
        });
    }
});

// Cargar productos en la tabla
async function cargarProductos() {
    const cuerpoTabla = document.getElementById('cuerpoTablaProductos');
    if (!cuerpoTabla) return;
    
    try {
        showLoading();
        const result = await fetchAPI('productos.php');
        productosData = result.data;
        
        renderProductos(filtrarProductos());
        hideLoading();
        
    } catch (error) {
        console.error('Error al cargar productos:', error);
        hideLoading();
        showNotification('Error al cargar productos: ' + error.message, 'error');
    }
}

function renderProductos(lista) {
    const cuerpoTabla = document.getElementById('cuerpoTablaProductos');
    if (!cuerpoTabla) return;
    
    cuerpoTabla.innerHTML = '';
    
    if (!lista || lista.length === 0) {
        cuerpoTabla.innerHTML = `
            <tr>
                <td colspan="7" class="text-center py-4">
                    <div class="empty-state">
                        <i class="fas fa-wine-bottle fa-3x text-muted mb-3"></i>
                        <h5>No hay productos registrados</h5>
                        <p class="text-muted">Comienza agregando tu primer producto</p>
                        <button class="btn-modal-primary" id="btnAgregarPrimerProducto">
                            <i class="fas fa-plus"></i> Agregar Producto
                        </button>
                    </div>
                </td>
            </tr>
        `;
        
        const btn = document.getElementById('btnAgregarPrimerProducto');
        if (btn) {
            btn.addEventListener('click', () => mostrarModalProducto('nuevo'));
        }
        return;
    }
    
    lista.forEach(producto => {
        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td>${producto.id}</td>
            <td>
                <div class="producto-thumbnail">
                    ${producto.foto ? 
                        `<img src="${producto.foto}" alt="${producto.nombre}" class="thumbnail-img">` : 
                        `<div class="thumbnail-placeholder">
                            <i class="fas fa-wine-bottle"></i>
                        </div>`
                    }
                </div>
            </td>
            <td>
                <strong>${producto.nombre}</strong>
                <div class="text-muted small">${producto.codigo || 'Sin código'}</div>
            </td>
            <td><span class="badge categoria">${producto.categoria_nombre || 'Sin categoría'}</span></td>
            <td class="text-right">${formatoMoneda(producto.precio)}</td>
            <td>
                <span class="badge stock ${producto.stock > 10 ? 'stock-alto' : producto.stock > 0 ? 'stock-bajo' : 'stock-agotado'}">
                    ${producto.stock} unidades
                </span>
            </td>
            <td>
                <div class="btn-group-vertical btn-group-sm">
                    <button class="btn btn-sm btn-outline-primary ver-producto" data-id="${producto.id}">
                        <i class="fas fa-eye"></i> Ver
                    </button>
                    <button class="btn btn-sm btn-outline-warning editar-producto" data-id="${producto.id}">
                        <i class="fas fa-edit"></i> Editar
                    </button>
                    <button class="btn btn-sm btn-outline-danger eliminar-producto" data-id="${producto.id}">
                        <i class="fas fa-trash"></i> Eliminar
                    </button>
                </div>
            </td>
        `;
        
        cuerpoTabla.appendChild(fila);
    });
    
    agregarEventosProductos();
}

function filtrarProductos() {
    const termino = (document.getElementById('busquedaProducto')?.value || '').toLowerCase();
    const categoria = document.getElementById('filtroCategoriaProductos')?.value || '';
    
    return productosData.filter(p => {
        const coincideTexto = p.nombre.toLowerCase().includes(termino) || (p.codigo || '').toLowerCase().includes(termino);
        const coincideCat = categoria ? String(p.categoria_id) === String(categoria) : true;
        return coincideTexto && coincideCat;
    });
}

// Agregar eventos a los botones de productos
function agregarEventosProductos() {
    // Botones ver
    document.querySelectorAll('.ver-producto').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            verProducto(id);
        });
    });
    
    // Botones editar
    document.querySelectorAll('.editar-producto').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            cargarProductoParaEditar(id);
        });
    });
    
    // Botones eliminar
    document.querySelectorAll('.eliminar-producto').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            confirmarEliminarProducto(id);
        });
    });
}

// Mostrar modal para producto
async function mostrarModalProducto(modo, producto = null) {
    modoEdicion = modo === 'editar';
    productoEditandoId = producto ? producto.id : null;
    
    const modal = showModal('modalProducto', modoEdicion ? { preventClose: true } : {});
    const titulo = document.getElementById('modalTituloProducto');
    
    if (!modal || !titulo) return;
    
    // Configurar título
    titulo.textContent = modoEdicion ? 'Editar Producto' : 'Nuevo Producto';
    
    // Limpiar formulario
    document.getElementById('formProducto').reset();
    document.getElementById('previewContainer').innerHTML = '';
    
    // Esperar categorías antes de fijar la selección en edición
    await cargarCategoriasEnSelectModal();
    
    // Configurar botón guardar
    const btnGuardar = document.getElementById('guardarProducto');
    if (btnGuardar) {
        btnGuardar.onclick = guardarProducto;
        btnGuardar.textContent = modoEdicion ? 'Actualizar Producto' : 'Guardar Producto';
    }
    
    // Configurar botón cancelar
    const btnCancelar = modal.querySelector('.cancelar');
    if (btnCancelar) {
        btnCancelar.onclick = () => closeModal('modalProducto');
    }
    
    // Cargar datos si es edición (tras poblar el select de categorías)
    if (modoEdicion && producto) {
        cargarDatosProductoEnFormulario(producto);
    }
    
    // Configurar preview de imagen
    const fotoInput = document.getElementById('fotoProducto');
    if (fotoInput) {
        fotoInput.onchange = function() {
            mostrarPreviewImagen(this);
        };
    }
}

// Cargar categorías en select del modal
async function cargarCategoriasEnSelectModal() {
    const select = document.getElementById('categoriaProducto');
    if (!select) return;
    
    try {
        // Limpiar opciones excepto la primera
        while (select.options.length > 1) {
            select.remove(1);
        }
        
        // Cargar categorías desde la API
        const result = await fetchAPI('categorias.php');
        
        // Agregar categorías
        result.data.forEach(categoria => {
            const option = document.createElement('option');
            option.value = categoria.id;
            option.textContent = categoria.nombre;
            select.appendChild(option);
        });
    } catch (error) {
        console.error('Error al cargar categorías en modal:', error);
    }
}

// Cargar datos del producto en el formulario
function cargarDatosProductoEnFormulario(producto) {
    document.getElementById('nombreProducto').value = producto.nombre;
    document.getElementById('precioProducto').value = producto.precio;
    document.getElementById('stockProducto').value = producto.stock;
    document.getElementById('codigoProducto').value = producto.codigo || '';
    document.getElementById('descripcionProducto').value = producto.descripcion || '';
    
    // Seleccionar categoría desde BD (valor alineado con las opciones del select)
    const selectCategoria = document.getElementById('categoriaProducto');
    if (selectCategoria && producto.categoria_id != null && producto.categoria_id !== '') {
        const idStr = String(producto.categoria_id);
        selectCategoria.value = idStr;
        if (selectCategoria.value !== idStr && producto.categoria_nombre) {
            const opt = document.createElement('option');
            opt.value = idStr;
            opt.textContent = producto.categoria_nombre;
            selectCategoria.appendChild(opt);
            selectCategoria.value = idStr;
        }
    }
    
    // Mostrar foto actual si existe
    if (producto.foto) {
        mostrarPreviewImagenExistente(producto.foto);
    }
}

// Mostrar preview de imagen al seleccionar archivo
function mostrarPreviewImagen(input) {
    const previewContainer = document.getElementById('previewContainer');
    previewContainer.innerHTML = '';
    
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            const img = document.createElement('img');
            img.src = e.target.result;
            img.className = 'preview-image';
            previewContainer.appendChild(img);
        };
        
        reader.readAsDataURL(input.files[0]);
    }
}

// Mostrar preview de imagen existente
function mostrarPreviewImagenExistente(src) {
    const previewContainer = document.getElementById('previewContainer');
    previewContainer.innerHTML = '';
    
    const img = document.createElement('img');
    img.src = src;
    img.className = 'preview-image';
    previewContainer.appendChild(img);
}

// Ver producto
async function verProducto(id) {
    try {
        showLoading();
        const result = await fetchAPI(`productos.php?id=${id}`);
        const producto = result.data;
        
        // Llenar modal de ver producto
        document.getElementById('tituloVerProducto').textContent = producto.nombre;
        document.getElementById('nombreVerProducto').textContent = producto.nombre;
        document.getElementById('categoriaVerProducto').textContent = producto.categoria_nombre || 'Sin categoría';
        document.getElementById('precioVerProducto').textContent = formatoMoneda(producto.precio);
        document.getElementById('stockVerProducto').textContent = producto.stock + ' unidades';
        document.getElementById('codigoVerProducto').textContent = producto.codigo || 'Sin código';
        document.getElementById('estadoVerProducto').textContent = producto.activo ? 'Activo' : 'Inactivo';
        document.getElementById('descripcionVerProducto').textContent = producto.descripcion || 'Sin descripción';
        document.getElementById('creadoVerProducto').textContent = formatoFecha(producto.created_at);
        document.getElementById('actualizadoVerProducto').textContent = formatoFecha(producto.updated_at);
        
        // Mostrar foto
        const fotoElement = document.getElementById('fotoVerProducto');
        if (producto.foto) {
            fotoElement.src = producto.foto;
            fotoElement.style.display = 'block';
        } else {
            fotoElement.style.display = 'none';
        }
        
        // Configurar botones
        const btnCerrar = document.querySelector('#modalVerProducto .cerrar');
        if (btnCerrar) {
            btnCerrar.onclick = () => closeModal('modalVerProducto');
        }
        
        const btnEditar = document.getElementById('editarDesdeVer');
        if (btnEditar) {
            btnEditar.onclick = () => {
                closeModal('modalVerProducto');
                cargarProductoParaEditar(id);
            };
        }
        
        hideLoading();
        showModal('modalVerProducto', { size: 'lg' });
        
    } catch (error) {
        console.error('Error al cargar producto:', error);
        hideLoading();
        showNotification('Error al cargar producto: ' + error.message, 'error');
    }
}

// Cargar producto para editar
async function cargarProductoParaEditar(id) {
    try {
        showLoading();
        const result = await fetchAPI(`productos.php?id=${id}`);
        await mostrarModalProducto('editar', result.data);
        hideLoading();
    } catch (error) {
        console.error('Error al cargar producto:', error);
        hideLoading();
        showNotification('Error al cargar producto: ' + error.message, 'error');
    }
}

// Guardar producto (crear o actualizar)
async function guardarProducto() {
    const nombre = document.getElementById('nombreProducto').value;
    const categoria_id = document.getElementById('categoriaProducto').value;
    const precio = parseFloat(document.getElementById('precioProducto').value);
    const stock = parseInt(document.getElementById('stockProducto').value);
    const codigo = document.getElementById('codigoProducto').value;
    const descripcion = document.getElementById('descripcionProducto').value;
    const fotoInput = document.getElementById('fotoProducto');
    
    // Validaciones básicas
    if (!nombre || !categoria_id || isNaN(precio) || precio <= 0 || isNaN(stock) || stock < 0) {
        showNotification('Por favor complete todos los campos requeridos correctamente.', 'error');
        return;
    }
    
    // Preparar datos
    const datosProducto = {
        nombre,
        categoria_id: parseInt(categoria_id),
        precio,
        stock,
        codigo,
        descripcion
    };
    
    try {
        showLoading();
        
        // Subir imagen si hay una nueva
        if (fotoInput.files.length > 0) {
            const filePath = await subirImagen(fotoInput.files[0]);
            datosProducto.foto = filePath;
        } else if (modoEdicion) {
            // Mantener foto existente si no se sube una nueva
            const currentFoto = document.querySelector('#previewContainer img');
            if (currentFoto && currentFoto.src.includes('uploads/')) {
                // Extraer solo la ruta relativa
                const url = new URL(currentFoto.src);
                datosProducto.foto = url.pathname.split('/').slice(-2).join('/');
            }
        }
        
        let result;
        if (modoEdicion) {
            // Actualizar producto
            datosProducto.id = productoEditandoId;
            result = await fetchAPI('productos.php', 'PUT', datosProducto);
        } else {
            // Crear nuevo producto
            result = await fetchAPI('productos.php', 'POST', datosProducto);
        }
        
        if (result.success) {
            closeModal('modalProducto');
            cargarProductos();
            
            // Actualizar productos en facturación si está abierta
            if (typeof cargarProductosFacturacion === 'function') {
                cargarProductosFacturacion();
            }
            
            showNotification(result.message || 'Producto guardado correctamente', 'success');
        }
        hideLoading();
    } catch (error) {
        console.error('Error al guardar producto:', error);
        hideLoading();
        showNotification('Error al guardar producto: ' + error.message, 'error');
    }
}

// Confirmar eliminación de producto
function confirmarEliminarProducto(id) {
    const producto = productosData.find(p => p.id === id);
    if (!producto) return;
    
    showConfirmModal(
        `¿Está seguro de eliminar el producto "${producto.nombre}"? Esta acción no se puede deshacer.`,
        () => eliminarProducto(id)
    );
}

// Eliminar producto
async function eliminarProducto(id) {
    try {
        showLoading();
        const result = await fetchAPI('productos.php', 'DELETE', { id });
        
        if (result.success) {
            cargarProductos();
            
            // Actualizar productos en facturación si está abierta
            if (typeof cargarProductosFacturacion === 'function') {
                cargarProductosFacturacion();
            }
            
            showNotification(result.message || 'Producto eliminado correctamente', 'success');
        }
        hideLoading();
    } catch (error) {
        console.error('Error al eliminar producto:', error);
        hideLoading();
        showNotification('Error al eliminar producto: ' + error.message, 'error');
    }
}

// Inicializar página de productos
document.addEventListener('DOMContentLoaded', function() {
    // Cargar productos en la tabla si estamos en la página de productos
    if (document.getElementById('cuerpoTablaProductos')) {
        cargarProductos();
        cargarCategoriasEnSelect('filtroCategoriaProductos');
        
        // Configurar botón para nuevo producto
        const btnNuevoProducto = document.getElementById('btnNuevoProducto');
        if (btnNuevoProducto) {
            btnNuevoProducto.addEventListener('click', function() {
                mostrarModalProducto('nuevo');
            });
        }

        // Filtros
        const filtroCat = document.getElementById('filtroCategoriaProductos');
        const inputBusqueda = document.getElementById('busquedaProducto');
        if (filtroCat) {
            filtroCat.addEventListener('change', () => renderProductos(filtrarProductos()));
        }
        if (inputBusqueda) {
            inputBusqueda.addEventListener('input', () => renderProductos(filtrarProductos()));
        }
    }
});

// Estilos adicionales para productos
const productosStyles = document.createElement('style');
productosStyles.textContent = `
    .producto-thumbnail {
        width: 50px;
        height: 50px;
        border-radius: 8px;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: #f8f9fa;
    }
    
    .thumbnail-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
    
    .thumbnail-placeholder {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #6c757d;
        font-size: 1.2rem;
    }
    
    .badge {
        display: inline-block;
        padding: 0.25rem 0.5rem;
        font-size: 0.75rem;
        font-weight: 600;
        border-radius: 4px;
    }
    
    .badge.categoria {
        background-color: #e3f2fd;
        color: #1976d2;
    }
    
    .badge.stock {
        min-width: 80px;
        text-align: center;
    }
    
    .badge.stock-alto {
        background-color: #d4edda;
        color: #155724;
    }
    
    .badge.stock-bajo {
        background-color: #fff3cd;
        color: #856404;
    }
    
    .badge.stock-agotado {
        background-color: #f8d7da;
        color: #721c24;
    }
    
    .btn-group-vertical {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
    }
    
    .btn-group-vertical .btn {
        width: 100%;
        text-align: left;
    }
    
    .empty-state {
        text-align: center;
        padding: 3rem 1rem;
    }
    
    .empty-state i {
        margin-bottom: 1rem;
    }
    
    .empty-state h5 {
        margin-bottom: 0.5rem;
        color: #6c757d;
    }
    
    .empty-state p {
        margin-bottom: 1.5rem;
    }
    
    .btn-outline-primary, .btn-outline-warning, .btn-outline-danger {
        border: 1px solid;
        background: white;
    }
    
    .btn-outline-primary:hover {
        background-color: #007bff;
        color: white;
    }
    
    .btn-outline-warning:hover {
        background-color: #ffc107;
        color: black;
    }
    
    .btn-outline-danger:hover {
        background-color: #dc3545;
        color: white;
    }
`;
document.head.appendChild(productosStyles);