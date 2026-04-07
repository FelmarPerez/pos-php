// Base de la API — detecta automáticamente el subdirectorio desde la URL actual
const API_BASE_URL = (() => {
    const u = new URL(window.location.href);
    // Toma todo hasta /public/ inclusive y agrega /api
    const match = u.pathname.match(/^(.*\/public)\//);
    const base  = match ? match[1] : '';
    u.pathname  = base + '/api';
    u.search    = '';
    u.hash      = '';
    return u.href.replace(/\/$/, '');
})();

// Funciones comunes para todo el sistema POS
async function fetchAPI(endpoint, method = 'GET', data = null) {
    const options = {
        method: method,
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
        }
    };
    
    // Incluir cuerpo también en DELETE porque la API espera JSON con el ID
    if (data && (method === 'POST' || method === 'PUT' || method === 'DELETE')) {
        options.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/${endpoint}`, options);
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.message || 'Error en la solicitud');
        }
        
        return result;
    } catch (error) {
        console.error('Error en fetchAPI:', error);
        throw error;
    }
}

// Mostrar notificación
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Mostrar overlay de carga
function showLoading() {
    let overlay = document.getElementById('loadingOverlay');
    
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'loadingOverlay';
        overlay.className = 'overlay';
        overlay.innerHTML = '<div class="spinner"></div>';
        document.body.appendChild(overlay);
    }
    
    overlay.style.display = 'flex';
}

// Ocultar overlay de carga
function hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.style.display = 'none';
    }
}

// Funciones para manejar modales
function showModal(modalId, options = {}) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    
    // Configurar tamaño del modal
    if (options.size === 'sm') {
        modal.classList.add('modal-sm');
    } else if (options.size === 'lg') {
        modal.classList.add('modal-lg');
    }
    
    // Mostrar modal
    modal.style.display = 'block';
    
    const closeBtn = modal.querySelector('.close-modal');
    if (options.preventClose) {
        if (closeBtn) {
            closeBtn.style.display = 'none';
            closeBtn.onclick = null;
        }
        modal.onclick = null;
    } else {
        if (closeBtn) {
            closeBtn.style.display = '';
            closeBtn.onclick = () => closeModal(modalId);
        }
        modal.onclick = (event) => {
            if (event.target === modal) {
                closeModal(modalId);
            }
        };
    }
    
    return modal;
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    
    modal.style.display = 'none';
    
    // Limpiar clases de tamaño
    modal.classList.remove('modal-sm', 'modal-lg');
}

// Modal de confirmación
function showConfirmModal(message, onConfirm, onCancel = null) {
    const modal = showModal('confirmModal');
    
    if (modal) {
        // Configurar mensaje
        const messageEl = modal.querySelector('#confirmMessage');
        if (messageEl) {
            messageEl.textContent = message;
        }
        
        // Configurar botones
        const confirmBtn = modal.querySelector('#confirmBtn');
        const cancelBtn = modal.querySelector('#cancelBtn');
        
        if (confirmBtn) {
            confirmBtn.onclick = () => {
                closeModal('confirmModal');
                if (onConfirm) onConfirm();
            };
        }
        
        if (cancelBtn) {
            cancelBtn.onclick = () => {
                closeModal('confirmModal');
                if (onCancel) onCancel();
            };
        }
    }
}

// Función para subir imagen
async function subirImagen(file) {
    const formData = new FormData();
    formData.append('foto', file);
    
    try {
        const response = await fetch(`${API_BASE_URL}/upload.php`, {
            method: 'POST',
            credentials: 'include',
            body: formData
        });
        
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.message || 'Error al subir la imagen');
        }
        
        return result.file_path;
    } catch (error) {
        console.error('Error al subir imagen:', error);
        throw error;
    }
}

// Formatear moneda
function formatoMoneda(valor) {
    return new Intl.NumberFormat('es-DO', {
        style: 'currency',
        currency: 'DOP'
    }).format(valor);
}

// ----- Tema claro / oscuro -----
const THEME_KEY = 'pos_theme';

function applyTheme(theme) {
    document.body.classList.toggle('theme-dark', theme === 'dark');
    document.body.classList.toggle('theme-light', theme !== 'dark');
}

function initThemeToggle() {
    const stored = localStorage.getItem(THEME_KEY) || 'light';
    applyTheme(stored);
    
    let toggle = document.getElementById('themeToggle');
    if (!toggle) {
        toggle = document.createElement('button');
        toggle.id = 'themeToggle';
        toggle.className = 'theme-toggle';
        document.body.appendChild(toggle);
    }
    
    const setLabel = () => {
        const current = document.body.classList.contains('theme-dark') ? 'dark' : 'light';
        toggle.innerHTML = current === 'dark' ? '<i class="fas fa-sun"></i> Claro' : '<i class="fas fa-moon"></i> Oscuro';
    };
    
    setLabel();
    
    toggle.onclick = () => {
        const next = document.body.classList.contains('theme-dark') ? 'light' : 'dark';
        localStorage.setItem(THEME_KEY, next);
        applyTheme(next);
        setLabel();
    };
    
    // Inyectar estilos básicos si no existen
    if (!document.getElementById('themeStyles')) {
        const style = document.createElement('style');
        style.id = 'themeStyles';
        style.textContent = `
            body.theme-dark {
                background: #121212;
                color: #e6e6e6;
            }
            body.theme-dark .container,
            body.theme-dark .modal-content,
            body.theme-dark .table-container,
            body.theme-dark .carrito-container,
            body.theme-dark .cliente-container,
            body.theme-dark .carrito-resumen,
            body.theme-dark .factura-documento.tz-invoice,
            body.theme-dark .tz-invoice__panel,
            body.theme-dark .tz-invoice__totals-inner,
            body.theme-dark .modal-body--factura-doc,
            body.theme-dark .producto-card {
                background: #1e1e1e;
                color: #e6e6e6;
            }
            body.theme-dark .table thead,
            body.theme-dark .table th {
                background: #2a2a2a;
                color: #e6e6e6;
            }
            body.theme-dark input,
            body.theme-dark select,
            body.theme-dark textarea {
                background: #2a2a2a;
                color: #e6e6e6;
                border-color: #444;
            }
            body.theme-dark .btn {
                color: #e6e6e6;
            }
            .theme-toggle {
                position: fixed;
                bottom: 20px;
                right: 20px;
                z-index: 9999;
                padding: 10px 14px;
                border: none;
                border-radius: 20px;
                background: #1a2a6c;
                color: white;
                cursor: pointer;
                box-shadow: 0 2px 8px rgba(0,0,0,0.2);
            }
            body.theme-dark .theme-toggle {
                background: #3f51b5;
            }
        `;
        document.head.appendChild(style);
    }
}

// Formatear fecha
function formatoFecha(fechaString) {
    const fecha = new Date(fechaString);
    return fecha.toLocaleDateString('es-GT', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Cargar estadísticas en la página de inicio
async function cargarEstadisticas() {
    if (document.getElementById('total-productos')) {
        try {
            showLoading();
            
            // Cargar total de productos
            const productosRes = await fetchAPI('productos.php');
            document.getElementById('total-productos').textContent = productosRes.data.length;
            
            // Cargar total de categorías
            const categoriasRes = await fetchAPI('categorias.php');
            document.getElementById('total-categorias').textContent = categoriasRes.data.length;
            
            // Cargar ventas de hoy
            const facturasRes = await fetchAPI('facturacion.php');
            const hoy = new Date().toDateString();
            const ventasHoy = facturasRes.data.filter(factura => 
                new Date(factura.fecha).toDateString() === hoy
            ).length;
            
            document.getElementById('ventas-hoy').textContent = ventasHoy;
            
            hideLoading();
        } catch (error) {
            console.error('Error al cargar estadísticas:', error);
            hideLoading();
        }
    }
}

// Cargar categorías en un select
async function cargarCategoriasEnSelect(selectId) {
    const select = document.getElementById(selectId);
    if (!select) return;
    
    try {
        showLoading();
        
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
        
        hideLoading();
    } catch (error) {
        console.error('Error al cargar categorías:', error);
        hideLoading();
    }
}

// Inicializar la página
document.addEventListener('DOMContentLoaded', function() {
    initThemeToggle();
    cargarEstadisticas();
    
    // Cargar categorías en selects si existen
    cargarCategoriasEnSelect('categoria');
    cargarCategoriasEnSelect('filtroCategoria');
});