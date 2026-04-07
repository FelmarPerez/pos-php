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
    <title>Gestión de Categorías - Sistema POS</title>
    <link rel="stylesheet" href="<?= APP_BASE ?>/assets/css/style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body>
    <div class="container">
        <header>
            <h1><i class="fas fa-tags"></i> Gestión de Categorías</h1>
            <p>Organiza tus productos por categorías</p>
        </header>

        <?php require_once __DIR__ . '/../src/Core/Nav.php'; pos_render_nav('categorias', $rol); ?>

        <main>
            <div class="content-header">
                <h2>Lista de Categorías</h2>
                <button class="btn" id="btnNuevaCategoria"><i class="fas fa-plus"></i> Nueva Categoría</button>
            </div>

            <div class="table-container">
                <table id="tablaCategorias">
                    <thead>
                        <tr>
                            <th>ID</th><th>Nombre</th><th>Descripción</th>
                            <th>Productos</th><th>Creado</th><th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody id="cuerpoTablaCategorias"></tbody>
                </table>
            </div>
        </main>

        <footer><p>Sistema POS &copy; <?= date('Y') ?> | Tropik Zone RD</p></footer>
    </div>

    <!-- Modal: Crear / Editar categoría -->
    <div id="modalCategoria" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h3 id="modalTituloCategoria">Nueva Categoría</h3>
                <span class="close-modal">&times;</span>
            </div>
            <div class="modal-body">
                <form id="formCategoria">
                    <div class="form-group">
                        <label for="nombreCategoria">Nombre *</label>
                        <input type="text" id="nombreCategoria" class="form-control"
                               placeholder="Ej: Cócteles, Cervezas, Vinos..." required>
                    </div>
                    <div class="form-group">
                        <label for="descripcionCategoria">Descripción</label>
                        <textarea id="descripcionCategoria" class="form-control" rows="3"></textarea>
                    </div>
                </form>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn-modal-secondary cancelar">Cancelar</button>
                <button type="button" class="btn-modal-primary" id="guardarCategoria">Guardar Categoría</button>
            </div>
        </div>
    </div>

    <?php require_once __DIR__ . '/partials/modal-confirm.php'; ?>
    <?php require_once __DIR__ . '/partials/loading-overlay.php'; ?>

    <script src="<?= APP_BASE ?>/assets/js/app.js"></script>
    <script src="<?= APP_BASE ?>/assets/js/categorias.js"></script>
</body>
</html>
