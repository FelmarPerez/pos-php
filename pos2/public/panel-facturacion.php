<?php
require_once __DIR__ . '/../src/Core/Auth.php';
require_once __DIR__ . '/../src/Config/App.php';
requerir_rol(['admin', 'vendedor']);
$rol     = (string) $_SESSION['rol'];
$usuario = htmlspecialchars((string) $_SESSION['usuario'], ENT_QUOTES, 'UTF-8');
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Facturación - Sistema POS</title>
    <link rel="stylesheet" href="<?= APP_BASE ?>/assets/css/style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body>
    <div class="container">
        <header>
            <h1><i class="fas fa-receipt"></i> Módulo de Facturación</h1>
            <p>Selecciona productos y genera facturas · <strong><?= $usuario ?></strong> (<?= htmlspecialchars($rol, ENT_QUOTES, 'UTF-8') ?>)</p>
        </header>

        <?php require_once __DIR__ . '/../src/Core/Nav.php'; pos_render_nav('facturacion', $rol); ?>

        <main>
            <div class="facturacion-container">
                <!-- Catálogo de productos -->
                <div class="productos-section">
                    <div class="content-header">
                        <h2>Productos Disponibles</h2>
                        <div class="filters">
                            <input type="search" id="filtroBusquedaFacturacion" class="form-control"
                                   placeholder="Buscar por nombre, código o categoría" autocomplete="off" aria-label="Buscar productos">
                            <select id="filtroCategoria" class="form-control">
                                <option value="">Todas las categorías</option>
                            </select>
                        </div>
                    </div>
                    <div class="productos-grid" id="productosGrid"></div>
                </div>

                <!-- Carrito -->
                <div class="carrito-section">
                    <div class="cliente-container">
                        <h3><i class="fas fa-user"></i> Información del Cliente</h3>
                        <div class="form-group">
                            <label for="nombreCliente">Nombre del Cliente</label>
                            <input type="text" id="nombreCliente" class="form-control" placeholder="Cliente general">
                        </div>
                        <div class="form-group">
                            <label for="nitCliente">NIT / Identificación</label>
                            <input type="text" id="nitCliente" class="form-control" placeholder="CF o NIT">
                        </div>
                    </div>

                    <div class="carrito-container" style="margin-top:1rem;">
                        <h3><i class="fas fa-file-invoice"></i> Factura</h3>
                        <div class="carrito-items" id="carritoItems">
                            <p id="carritoVacio">El carrito está vacío. Selecciona productos para agregar.</p>
                        </div>
                        <div class="carrito-resumen">
                            <div class="carrito-subtotal"><span>Subtotal (sin ITBIS):</span><span id="subtotal">RD$0.00</span></div>
                            <div class="carrito-impuesto"><span>ITBIS (18% incluido):</span><span id="itbis">RD$0.00</span></div>
                            <div class="carrito-total"><span>TOTAL:</span><span id="totalFactura">RD$0.00</span></div>
                        </div>
                        <div class="carrito-acciones">
                            <button class="btn btn-danger"  id="vaciarCarrito"><i class="fas fa-trash"></i> Vaciar Factura</button>
                            <button class="btn btn-success" id="generarFactura"><i class="fas fa-file-invoice-dollar"></i> Generar Factura</button>
                        </div>
                    </div>
                </div>
            </div>
        </main>

        <footer><p>Sistema POS &copy; <?= date('Y') ?> | Tropik Zone RD</p></footer>
    </div>

    <!-- Modal: Confirmar factura -->
    <div id="modalFactura" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h3><i class="fas fa-receipt"></i> Generar Factura</h3>
                <span class="close-modal">&times;</span>
            </div>
            <div class="modal-body">
                <div class="mb-4">
                    <h4>Resumen de la Compra</h4>
                    <div id="resumenFactura" class="carrito-resumen"></div>
                </div>
                <div class="mb-4">
                    <h4>Información del Cliente</h4>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="nombreClienteModal">Nombre del Cliente *</label>
                            <input type="text" id="nombreClienteModal" class="form-control" placeholder="Nombre del cliente" required>
                        </div>
                        <div class="form-group">
                            <label for="nitClienteModal">NIT / Identificación</label>
                            <input type="text" id="nitClienteModal" class="form-control" placeholder="CF o Número de NIT">
                        </div>
                    </div>
                </div>
                <div class="alert alert-info">
                    <i class="fas fa-info-circle"></i>
                    <strong>Importante:</strong> Al generar la factura se actualizará el stock y se registrará la venta.
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn-modal-secondary cancelar-factura">Cancelar</button>
                <button type="button" class="btn-modal-success" id="generarFacturaBtn">
                    <i class="fas fa-check"></i> Generar Factura
                </button>
            </div>
        </div>
    </div>

    <!-- Modal: Factura generada -->
    <div id="modalFacturaGenerada" class="modal modal-lg">
        <div class="modal-content">
            <div class="modal-header">
                <h3><i class="fas fa-file-invoice-dollar"></i> Factura Generada</h3>
                <span class="close-modal">&times;</span>
            </div>
            <div class="modal-body modal-body--factura-doc">
                <div class="factura-documento tz-invoice">
                    <header class="tz-invoice__header">
                        <div class="tz-invoice__brand">
                            <div class="tz-invoice__logo-mark" aria-hidden="true"></div>
                            <div class="tz-invoice__brand-text">
                                <h1 class="tz-invoice__business">TROPIK ZONE RD</h1>
                            </div>
                        </div>
                        <div class="tz-invoice__contact">
                            <span>Villa Jaragua, República Dominicana</span>
                            <span>Tel. 809 713 3655 · ventas@tropikzone.rd</span>
                            <span>RNC: 131-00000-0</span>
                        </div>
                    </header>

                    <div class="tz-invoice__title-row">
                        <div>
                            <h2 class="tz-invoice__doc-title">FACTURA DE VENTA</h2>
                            <p class="tz-invoice__doc-sub">Documento generado por sistema</p>
                        </div>
                        <div class="tz-invoice__doc-ids">
                            <div class="tz-invoice__id-line"><span class="tz-invoice__id-label">No. factura</span> <strong id="facturaNumero"></strong></div>
                            <div class="tz-invoice__id-line"><span class="tz-invoice__id-label">Fecha</span> <strong id="facturaFecha"></strong></div>
                        </div>
                    </div>

                    <div class="tz-invoice__panels tz-invoice__panels--single">
                        <section class="tz-invoice__panel tz-invoice__panel--full">
                            <h3 class="tz-invoice__panel-title">Facturar a</h3>
                            <p class="tz-invoice__panel-line"><span class="tz-invoice__label">Nombre</span> <span id="facturaCliente"></span></p>
                            <p class="tz-invoice__panel-line"><span class="tz-invoice__label">NIT / RNC / ID</span> <span id="facturaNIT"></span></p>
                        </section>
                    </div>

                    <div class="tz-invoice__table-wrap tz-invoice__table-wrap--grid">
                        <table class="tz-invoice__table">
                            <thead>
                                <tr>
                                    <th class="tz-invoice__col-idx">#</th>
                                    <th>Descripción</th>
                                    <th class="tz-invoice__col-num">Cant.</th>
                                    <th class="tz-invoice__col-num">Precio u.</th>
                                    <th class="tz-invoice__col-num">Total</th>
                                </tr>
                            </thead>
                            <tbody id="facturaProductosBody"></tbody>
                        </table>
                    </div>

                    <div class="tz-invoice__totals">
                        <div class="tz-invoice__totals-inner">
                            <div class="tz-invoice__total-line"><span>Subtotal</span> <span id="facturaSubtotalFinal">RD$0.00</span></div>
                            <div class="tz-invoice__total-line"><span>ITBIS (18%)</span> <span id="facturaImpuestoFinal">RD$0.00</span></div>
                            <div class="tz-invoice__total-line tz-invoice__total-line--grand"><span>Total a pagar</span> <span id="facturaTotalFinal">RD$0.00</span></div>
                        </div>
                    </div>

                    <footer class="tz-invoice__footer">
                        <p class="tz-invoice__thanks">¡Gracias por su compra en <strong>TROPIK ZONE RD</strong>!</p>
                        <small class="tz-invoice__legal">Conserve este comprobante para cambios, garantía o reclamaciones.</small>
                    </footer>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn-modal-secondary" onclick="closeModal('modalFacturaGenerada')"><i class="fas fa-times"></i> Cerrar</button>
                <button type="button" class="btn-modal-primary"   onclick="imprimirFactura()"><i class="fas fa-print"></i> Imprimir</button>
                <button type="button" class="btn-modal-success"   onclick="descargarPDF()"><i class="fas fa-download"></i> Descargar PDF</button>
            </div>
        </div>
    </div>

    <?php require_once __DIR__ . '/partials/modal-confirm.php'; ?>
    <?php require_once __DIR__ . '/partials/loading-overlay.php'; ?>

    <script src="<?= APP_BASE ?>/assets/js/app.js"></script>
    <script src="<?= APP_BASE ?>/assets/js/facturacion.js"></script>
</body>
</html>
