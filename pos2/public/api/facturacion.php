<?php
require_once __DIR__ . '/../../src/Middleware/ApiAuth.php';

$method = $_SERVER['REQUEST_METHOD'] === 'OPTIONS' ? 'OPTIONS' : $_SERVER['REQUEST_METHOD'];

if ($method === 'OPTIONS') {
    header('Content-Type: application/json');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST');
    header('Access-Control-Allow-Headers: Content-Type');
    http_response_code(200);
    exit;
}

api_requerir_roles(['admin', 'vendedor']);

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../../src/Config/Database.php';

$database = new Database();
$db       = $database->getConnection();

try {
    switch ($method) {
        case 'GET':
            if (isset($_GET['id'])) {
                $id     = intval($_GET['id']);
                $sql    = 'SELECT f.*, c.nombre AS cliente_nombre, c.telefono AS cliente_telefono
                           FROM facturas f
                           LEFT JOIN clientes c ON f.cliente_id = c.id
                           WHERE f.id = ?';
                $result = $database->executeQuery($sql, [$id], 'i');

                if ($result->num_rows === 0) {
                    echo json_encode(['success' => false, 'message' => 'Factura no encontrada']);
                    break;
                }

                $factura    = $result->fetch_assoc();
                $sqlDets    = 'SELECT fd.*, p.nombre AS producto_nombre, p.foto AS producto_foto
                               FROM factura_detalles fd
                               LEFT JOIN productos p ON fd.producto_id = p.id
                               WHERE fd.factura_id = ?';
                $resDets    = $database->executeQuery($sqlDets, [$id], 'i');
                $detalles   = [];
                while ($row = $resDets->fetch_assoc()) {
                    $detalles[] = $row;
                }
                $factura['detalles'] = $detalles;
                echo json_encode(['success' => true, 'data' => $factura]);

            } else {
                $sql    = 'SELECT f.*, c.nombre AS cliente_nombre
                           FROM facturas f
                           LEFT JOIN clientes c ON f.cliente_id = c.id
                           ORDER BY f.fecha DESC
                           LIMIT 100';
                $result = $database->executeQuery($sql);
                $facturas = [];
                while ($row = $result->fetch_assoc()) {
                    $facturas[] = $row;
                }
                echo json_encode(['success' => true, 'data' => $facturas]);
            }
            break;

        case 'POST':
            $data           = json_decode(file_get_contents('php://input'), true);
            $nombre_cliente = trim($data['nombre_cliente'] ?? 'Cliente general');
            $nit_cliente    = trim($data['nit_cliente']    ?? 'CF');
            $cliente_id     = isset($data['cliente_id']) ? intval($data['cliente_id']) : null;
            $productos      = $data['productos'] ?? [];

            if (empty($productos)) {
                echo json_encode(['success' => false, 'message' => 'No hay productos en la factura']);
                break;
            }

            // Calcular total (precio * cantidad por ítem)
            $total = 0.0;
            foreach ($productos as $p) {
                $total += floatval($p['precio']) * intval($p['cantidad']);
            }

            // Resolver o crear cliente
            if ($cliente_id === null || $cliente_id <= 0) {
                $resC = $database->executeQuery('SELECT id FROM clientes WHERE nombre = ? LIMIT 1', [$nombre_cliente], 's');
                if ($resC->num_rows > 0) {
                    $cliente_id = (int) $resC->fetch_assoc()['id'];
                } else {
                    $insC = $database->executeNonQuery('INSERT INTO clientes (nombre) VALUES (?)', [$nombre_cliente], 's');
                    if (!$insC['success']) {
                        echo json_encode(['success' => false, 'message' => 'Error al registrar el cliente']);
                        break;
                    }
                    $cliente_id = $database->getLastInsertId();
                }
            }

            $usuario_id = isset($_SESSION['usuario_id']) ? intval($_SESSION['usuario_id']) : null;

            $db->begin_transaction();

            try {
                // INSERT facturas — esquema: cliente_id, usuario_id, total, fecha
                if ($usuario_id) {
                    $resFact = $database->executeNonQuery(
                        'INSERT INTO facturas (cliente_id, usuario_id, total) VALUES (?, ?, ?)',
                        [$cliente_id, $usuario_id, $total], 'iid'
                    );
                } else {
                    $resFact = $database->executeNonQuery(
                        'INSERT INTO facturas (cliente_id, total) VALUES (?, ?)',
                        [$cliente_id, $total], 'id'
                    );
                }

                if (!$resFact['success']) {
                    throw new Exception('Error al insertar la factura');
                }

                $factura_id = $database->getLastInsertId();
                if ($factura_id <= 0) {
                    throw new Exception('No se obtuvo ID de factura');
                }

                // INSERT factura_detalles — esquema: factura_id, producto_id, cantidad, precio, subtotal
                foreach ($productos as $p) {
                    $producto_id = intval($p['id']);
                    $cantidad    = intval($p['cantidad']);
                    $precio      = floatval($p['precio']);
                    $subtotal    = $precio * $cantidad;

                    $resStock = $database->executeQuery(
                        'SELECT stock, nombre FROM productos WHERE id = ? AND activo = 1', [$producto_id], 'i'
                    );
                    if ($resStock->num_rows === 0) {
                        throw new Exception('Producto no disponible (id=' . $producto_id . ')');
                    }
                    $prodInfo = $resStock->fetch_assoc();
                    if ((int) $prodInfo['stock'] < $cantidad) {
                        throw new Exception('Stock insuficiente para: ' . $prodInfo['nombre']);
                    }

                    $resDet = $database->executeNonQuery(
                        'INSERT INTO factura_detalles (factura_id, producto_id, cantidad, precio, subtotal) VALUES (?, ?, ?, ?, ?)',
                        [$factura_id, $producto_id, $cantidad, $precio, $subtotal], 'iiidd'
                    );
                    if (!$resDet['success']) {
                        throw new Exception('Error al insertar detalle de factura');
                    }

                    $resUpd = $database->executeNonQuery(
                        'UPDATE productos SET stock = stock - ? WHERE id = ?', [$cantidad, $producto_id], 'ii'
                    );
                    if (!$resUpd['success']) {
                        throw new Exception('Error al actualizar stock');
                    }
                }

                $db->commit();

                // Recuperar factura completa para la respuesta
                $resGet = $database->executeQuery(
                    'SELECT f.*, c.nombre AS cliente_nombre FROM facturas f LEFT JOIN clientes c ON f.cliente_id = c.id WHERE f.id = ?',
                    [$factura_id], 'i'
                );
                $facturaCompleta = $resGet->fetch_assoc();

                $resDets = $database->executeQuery(
                    'SELECT fd.*, p.nombre AS producto_nombre FROM factura_detalles fd LEFT JOIN productos p ON fd.producto_id = p.id WHERE fd.factura_id = ?',
                    [$factura_id], 'i'
                );
                $detalles = [];
                while ($row = $resDets->fetch_assoc()) {
                    $detalles[] = $row;
                }

                $subtotalCalc = $total / 1.18;
                $facturaCompleta['detalles']       = $detalles;
                $facturaCompleta['nombre_cliente'] = $nombre_cliente;
                $facturaCompleta['nit_cliente']    = $nit_cliente;
                $facturaCompleta['subtotal']       = round($subtotalCalc, 2);
                $facturaCompleta['impuesto']       = round($total - $subtotalCalc, 2);
                $facturaCompleta['total']          = round($total, 2);
                $facturaCompleta['numero_factura'] = 'FAC-' . date('Ymd', strtotime($facturaCompleta['fecha'])) . '-' . str_pad($factura_id, 4, '0', STR_PAD_LEFT);

                echo json_encode(['success' => true, 'message' => 'Factura creada correctamente', 'factura' => $facturaCompleta]);

            } catch (Exception $e) {
                $db->rollback();
                echo json_encode(['success' => false, 'message' => $e->getMessage()]);
            }
            break;

        default:
            echo json_encode(['success' => false, 'message' => 'Método no permitido']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}

$database->close();
