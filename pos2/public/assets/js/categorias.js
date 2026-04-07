// Variables para categorías
let categoriasData = [];

// Cargar categorías en la tabla
async function cargarCategorias() {
    const cuerpoTabla = document.getElementById('cuerpoTablaCategorias');
    if (!cuerpoTabla) return;
    
    try {
        showLoading();
        const result = await fetchAPI('categorias.php');
        categoriasData = result.data;
        
        cuerpoTabla.innerHTML = '';
        
        if (categoriasData.length === 0) {
            cuerpoTabla.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center py-4">
                        <div class="empty-state">
                            <i class="fas fa-tags fa-3x text-muted mb-3"></i>
                            <h5>No hay categorías registradas</h5>
                            <p class="text-muted">Comienza agregando tu primera categoría</p>
                            <button class="btn-modal-primary" id="btnAgregarPrimeraCategoria">
                                <i class="fas fa-plus"></i> Agregar Categoría
                            </button>
                        </div>
                    </td>
                </tr>
            `;
            
            const btn = document.getElementById('btnAgregarPrimeraCategoria');
            if (btn) {
                btn.addEventListener('click', () => mostrarModalCategoria('nuevo'));
            }
            hideLoading();
            return;
        }
        
        categoriasData.forEach(categoria => {
            const fila = document.createElement('tr');
            fila.innerHTML = `
                <td>${categoria.id}</td>
                <td>
                    <strong>${categoria.nombre}</strong>
                    ${categoria.descripcion ? 
                        `<div class="text-muted small mt-1">${categoria.descripcion}</div>` : ''
                    }
                </td>
                <td>
                    <span class="badge ${categoria.total_productos > 0 ? 'bg-primary' : 'bg-secondary'}">
                        ${categoria.total_productos} productos
                    </span>
                </td>
                <td>${formatoFecha(categoria.created_at)}</td>
                <td>
                    <div class="btn-group-vertical btn-group-sm">
                        <button class="btn btn-sm btn-outline-warning editar-categoria" data-id="${categoria.id}">
                            <i class="fas fa-edit"></i> Editar
                        </button>
                        <button class="btn btn-sm btn-outline-danger eliminar-categoria" data-id="${categoria.id}">
                            <i class="fas fa-trash"></i> Eliminar
                        </button>
                    </div>
                </td>
            `;
            
            cuerpoTabla.appendChild(fila);
        });
        
        // Agregar eventos a los botones
        agregarEventosCategorias();
        hideLoading();
        
    } catch (error) {
        console.error('Error al cargar categorías:', error);
        hideLoading();
        showNotification('Error al cargar categorías: ' + error.message, 'error');
    }
}

// Agregar eventos a los botones de categorías
function agregarEventosCategorias() {
    // Botones editar
    document.querySelectorAll('.editar-categoria').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            cargarCategoriaParaEditar(id);
        });
    });
    
    // Botones eliminar
    document.querySelectorAll('.eliminar-categoria').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            confirmarEliminarCategoria(id);
        });
    });
}

// Mostrar modal para categoría
function mostrarModalCategoria(modo, categoria = null) {
    const modal = showModal('modalCategoria');
    const titulo = document.getElementById('modalTituloCategoria');
    const form = document.getElementById('formCategoria');
    
    if (!modal || !titulo || !form) return;
    
    // Configurar título
    titulo.textContent = modo === 'editar' ? 'Editar Categoría' : 'Nueva Categoría';
    
    // Limpiar formulario
    form.reset();
    
    // Configurar botón guardar
    const btnGuardar = document.getElementById('guardarCategoria');
    if (btnGuardar) {
        btnGuardar.onclick = () => guardarCategoria(modo, categoria ? categoria.id : null);
        btnGuardar.textContent = modo === 'editar' ? 'Actualizar Categoría' : 'Guardar Categoría';
    }
    
    // Configurar botón cancelar
    const btnCancelar = modal.querySelector('.cancelar');
    if (btnCancelar) {
        btnCancelar.onclick = () => closeModal('modalCategoria');
    }
    
    // Cargar datos si es edición
    if (modo === 'editar' && categoria) {
        document.getElementById('nombreCategoria').value = categoria.nombre;
        document.getElementById('descripcionCategoria').value = categoria.descripcion || '';
    }
}

// Cargar categoría para editar
async function cargarCategoriaParaEditar(id) {
    try {
        showLoading();
        const result = await fetchAPI(`categorias.php?id=${id}`);
        mostrarModalCategoria('editar', result.data);
        hideLoading();
    } catch (error) {
        console.error('Error al cargar categoría:', error);
        hideLoading();
        showNotification('Error al cargar categoría: ' + error.message, 'error');
    }
}

// Guardar categoría (crear o actualizar)
async function guardarCategoria(modo, id = null) {
    const nombre = document.getElementById('nombreCategoria').value;
    const descripcion = document.getElementById('descripcionCategoria').value;
    
    // Validaciones básicas
    if (!nombre) {
        showNotification('El nombre de la categoría es requerido.', 'error');
        return;
    }
    
    // Preparar datos
    const datosCategoria = {
        nombre,
        descripcion
    };
    
    try {
        showLoading();
        
        let result;
        if (modo === 'editar' && id) {
            // Actualizar categoría
            datosCategoria.id = id;
            result = await fetchAPI('categorias.php', 'PUT', datosCategoria);
        } else {
            // Crear nueva categoría
            result = await fetchAPI('categorias.php', 'POST', datosCategoria);
        }
        
        if (result.success) {
            closeModal('modalCategoria');
            cargarCategorias();
            
            // Actualizar selects en productos y facturación
            cargarCategoriasEnSelect('categoriaProducto');
            cargarCategoriasEnSelect('filtroCategoria');
            cargarCategoriasEnSelect('categoria');
            
            showNotification(result.message || 'Categoría guardada correctamente', 'success');
        }
        hideLoading();
    } catch (error) {
        console.error('Error al guardar categoría:', error);
        hideLoading();
        showNotification('Error al guardar categoría: ' + error.message, 'error');
    }
}

// Confirmar eliminación de categoría
function confirmarEliminarCategoria(id) {
    const categoria = categoriasData.find(c => c.id === id);
    if (!categoria) return;
    
    showConfirmModal(
        `¿Está seguro de eliminar la categoría "${categoria.nombre}"? Esta acción no se puede deshacer.`,
        () => eliminarCategoria(id)
    );
}

// Eliminar categoría
async function eliminarCategoria(id) {
    try {
        showLoading();
        const result = await fetchAPI('categorias.php', 'DELETE', { id });
        
        if (result.success) {
            cargarCategorias();
            
            // Actualizar selects en productos y facturación
            cargarCategoriasEnSelect('categoriaProducto');
            cargarCategoriasEnSelect('filtroCategoria');
            cargarCategoriasEnSelect('categoria');
            
            showNotification(result.message || 'Categoría eliminada correctamente', 'success');
        }
        hideLoading();
    } catch (error) {
        console.error('Error al eliminar categoría:', error);
        hideLoading();
        showNotification('Error al eliminar categoría: ' + error.message, 'error');
    }
}

// Inicializar página de categorías
document.addEventListener('DOMContentLoaded', function() {
    // Prevenir envío normal del formulario (evita "?" en la URL)
    const form = document.getElementById('formCategoria');
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
        });
    }

    // Cargar categorías en la tabla si estamos en la página de categorías
    if (document.getElementById('cuerpoTablaCategorias')) {
        cargarCategorias();
        
        // Configurar botón para nueva categoría
        const btnNuevaCategoria = document.getElementById('btnNuevaCategoria');
        if (btnNuevaCategoria) {
            btnNuevaCategoria.addEventListener('click', function() {
                mostrarModalCategoria('nuevo');
            });
        }
    }
});