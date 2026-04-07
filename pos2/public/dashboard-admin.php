<?php
require_once __DIR__ . '/../src/Core/Auth.php';
require_once __DIR__ . '/../src/Config/App.php';
requerir_admin();
$rol     = (string) $_SESSION['rol'];
$usuario = htmlspecialchars((string) $_SESSION['usuario'], ENT_QUOTES, 'UTF-8');
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard - Sistema POS</title>
    <link rel="stylesheet" href="<?= APP_BASE ?>/assets/css/style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body>
    <div class="container">
        <header>
            <h1><i class="fas fa-cocktail"></i> Tropik Zone</h1>
            <p>Panel de administración · <strong><?= $usuario ?></strong> (admin)</p>
        </header>

        <?php require_once __DIR__ . '/../src/Core/Nav.php'; pos_render_nav('inicio', $rol); ?>

        <main class="dashboard">
            <section class="welcome-section">
                <h2>Panel de administración</h2>
                <p>Selecciona una opción del menú para gestionar tu negocio.</p>
            </section>

            <div class="dashboard-cards">
                <div class="card">
                    <div class="card-icon" style="background-color:#4CAF50"><i class="fas fa-wine-bottle"></i></div>
                    <h3>Gestión de Productos</h3>
                    <p>Administra tu inventario de bebidas, cócteles e ingredientes.</p>
                    <a href="<?= APP_BASE ?>/productos.php" class="card-btn">Ir a Productos</a>
                </div>
                <div class="card">
                    <div class="card-icon" style="background-color:#2196F3"><i class="fas fa-tags"></i></div>
                    <h3>Gestión de Categorías</h3>
                    <p>Crea y organiza categorías para tus productos.</p>
                    <a href="<?= APP_BASE ?>/categorias.php" class="card-btn">Ir a Categorías</a>
                </div>
                <div class="card">
                    <div class="card-icon" style="background-color:#FF9800"><i class="fas fa-receipt"></i></div>
                    <h3>Módulo de Facturación</h3>
                    <p>Genera facturas y comprobantes de venta.</p>
                    <a href="<?= APP_BASE ?>/panel-facturacion.php" class="card-btn">Ir a Facturación</a>
                </div>
                <div class="card">
                    <div class="card-icon" style="background-color:#9C27B0"><i class="fas fa-chart-bar"></i></div>
                    <h3>Reportes (Próximamente)</h3>
                    <p>Visualiza estadísticas de ventas y tendencias.</p>
                    <button class="card-btn" disabled>En desarrollo</button>
                </div>
            </div>

            <section class="quick-stats">
                <h2>Estadísticas Rápidas</h2>
                <div class="stats-container">
                    <div class="stat"><h3 id="total-productos">0</h3><p>Productos Registrados</p></div>
                    <div class="stat"><h3 id="total-categorias">0</h3><p>Categorías Creadas</p></div>
                    <div class="stat"><h3 id="ventas-hoy">0</h3><p>Ventas Hoy</p></div>
                </div>
            </section>
        </main>

        <footer>
            <p>Sistema POS &copy; <?= date('Y') ?> | Tropik Zone RD</p>
        </footer>
    </div>

    <?php require_once __DIR__ . '/partials/modal-confirm.php'; ?>
    <?php require_once __DIR__ . '/partials/loading-overlay.php'; ?>

    <script src="<?= APP_BASE ?>/assets/js/app.js"></script>
</body>
</html>
