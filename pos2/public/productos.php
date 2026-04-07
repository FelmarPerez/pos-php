<?php
require_once __DIR__ . '/../src/Core/Auth.php';
require_once __DIR__ . '/../src/Config/App.php';
requerir_admin();
$rol = (string) $_SESSION['rol'];
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Gestión de Productos - Sistema POS</title>
    <link rel="stylesheet" href="<?= APP_BASE ?>/assets/css/style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body>
    <div class="container">
        <header>
            <h1><i class="fas fa-wine-bottle"></i> Gestión de Productos</h1>
            <p>Administra el inventario de bebidas y cócteles</p>
        </header>

        <?php require_once __DIR__ . '/../src/Core/Nav.php'; pos_render_nav('productos', $rol); ?>

        <main>
            <div class="content-header">
                <h2>Lista de Productos</h2>
                <div class="actions">
                    <div class="filters">
                        <input type="text" id="busquedaProducto" class="form-control" placeholder="Buscar por nombre o código">
                        <select id="filtroCategoriaProductos" class="form-control">
                            <option value="">Todas las categorías</option>
                        </select>
                    </div>
                    <button class="btn" id="btnNuevoProducto"><i class="fas fa-plus"></i> Nuevo Producto</button>
                </div>
            </div>

            <div class="table-container">
                <table id="tablaProductos">
                    <thead>
                        <tr>
                            <th>ID</th><th>Foto</th><th>Nombre</th><th>Categoría</th>
                            <th>Precio</th><th>Stock</th><th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody id="cuerpoTablaProductos"></tbody>
                </table>
            </div>
        </main>

        <footer><p>Sistema POS &copy; <?= date('Y') ?> | Tropik Zone RD</p></footer>
    </div>

    <!-- Modal: Crear / Editar producto -->
    <div id="modalProducto" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h3 id="modalTituloProducto">Nuevo Producto</h3>
                <span class="close-modal">&times;</span>
            </div>
            <div class="modal-body">
                <form id="formProducto">
                    <div class="form-group">
                        <label for="nombreProducto">Nombre *</label>
                        <input type="text" id="nombreProducto" class="form-control" required>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="categoriaProducto">Categoría *</label>
                            <select id="categoriaProducto" class="form-control" required>
                                <option value="">Seleccione una categoría</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="precioProducto">Precio *</label>
                            <input type="number" id="precioProducto" class="form-control" min="0" step="0.01" required>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="stockProducto">Stock *</label>
                            <input type="number" id="stockProducto" class="form-control" min="0" required>
                        </div>
                        <div class="form-group">
                            <label for="codigoProducto">Código</label>
                            <input type="text" id="codigoProducto" class="form-control" placeholder="Ej: COC-001">
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="descripcionProducto">Descripción</label>
                        <textarea id="descripcionProducto" class="form-control" rows="3"></textarea>
                    </div>
                    <div class="form-group">
                        <label for="fotoProducto">Foto</label>
                        <input type="file" id="fotoProducto" class="form-control" accept="image/*">
                        <small class="text-muted">JPG, PNG, GIF, WEBP · Máx. 5 MB</small>
                        <div id="previewContainer" class="preview-container"></div>
                    </div>
                </form>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn-modal-secondary cancelar">Cancelar</button>
                <button type="button" class="btn-modal-primary" id="guardarProducto">Guardar Producto</button>
            </div>
        </div>
    </div>

    <!-- Modal: Ver producto -->
    <div id="modalVerProducto" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h3 id="tituloVerProducto">Detalles del Producto</h3>
                <span class="close-modal">&times;</span>
            </div>
            <div class="modal-body">
                <div class="text-center mb-3">
                    <img id="fotoVerProducto" src="" alt="" class="preview-image" style="max-width:300px;">
                </div>
                <div class="row">
                    <div class="col-md-6">
                        <table class="table table-borderless">
                            <tr><th>Nombre:</th>    <td id="nombreVerProducto"></td></tr>
                            <tr><th>Categoría:</th> <td id="categoriaVerProducto"></td></tr>
                            <tr><th>Precio:</th>    <td id="precioVerProducto"></td></tr>
                            <tr><th>Stock:</th>     <td id="stockVerProducto"></td></tr>
                        </table>
                    </div>
                    <div class="col-md-6">
                        <table class="table table-borderless">
                            <tr><th>Código:</th>      <td id="codigoVerProducto"></td></tr>
                            <tr><th>Estado:</th>      <td id="estadoVerProducto"></td></tr>
                            <tr><th>Creado:</th>      <td id="creadoVerProducto"></td></tr>
                            <tr><th>Actualizado:</th> <td id="actualizadoVerProducto"></td></tr>
                        </table>
                    </div>
                </div>
                <div class="mt-3">
                    <h5>Descripción</h5>
                    <p id="descripcionVerProducto" class="p-3 bg-light rounded"></p>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn-modal-secondary cerrar">Cerrar</button>
                <button type="button" class="btn-modal-primary" id="editarDesdeVer">Editar Producto</button>
            </div>
        </div>
    </div>

    <?php require_once __DIR__ . '/partials/modal-confirm.php'; ?>
    <?php require_once __DIR__ . '/partials/loading-overlay.php'; ?>

    <script src="<?= APP_BASE ?>/assets/js/app.js"></script>
    <script src="<?= APP_BASE ?>/assets/js/productos.js"></script>
</body>
</html>
