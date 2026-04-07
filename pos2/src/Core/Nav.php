<?php
require_once __DIR__ . '/../Config/App.php';

/**
 * @param 'inicio'|'productos'|'categorias'|'facturacion' $activo
 * @param 'admin'|'vendedor' $rol
 */
function pos_render_nav(string $activo, string $rol): void
{
    $b          = APP_BASE;
    $esVendedor = ($rol === 'vendedor');
    ?>
    <nav class="main-nav">
        <ul>
            <?php if (!$esVendedor) : ?>
            <li><a href="<?= $b ?>/dashboard-admin.php"  class="<?= $activo === 'inicio'      ? 'active' : '' ?>"><i class="fas fa-home"></i> Inicio</a></li>
            <li><a href="<?= $b ?>/productos.php"         class="<?= $activo === 'productos'   ? 'active' : '' ?>"><i class="fas fa-wine-bottle"></i> Productos</a></li>
            <li><a href="<?= $b ?>/categorias.php"        class="<?= $activo === 'categorias'  ? 'active' : '' ?>"><i class="fas fa-tags"></i> Categorías</a></li>
            <?php endif; ?>
            <li><a href="<?= $b ?>/panel-facturacion.php" class="<?= $activo === 'facturacion' ? 'active' : '' ?>"><i class="fas fa-receipt"></i> Facturación</a></li>
            <li><a href="<?= $b ?>/logout.php"><i class="fas fa-sign-out-alt"></i> Salir</a></li>
        </ul>
    </nav>
    <?php
}
