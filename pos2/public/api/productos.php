<?php
require_once __DIR__ . '/../../src/Middleware/ApiAuth.php';

$method = $_SERVER['REQUEST_METHOD'] === 'OPTIONS' ? 'OPTIONS' : $_SERVER['REQUEST_METHOD'];

if ($method === 'OPTIONS') {
    header('Content-Type: application/json');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
    header('Access-Control-Allow-Headers: Content-Type');
    http_response_code(200);
    exit;
}

if ($method === 'GET') {
    api_requerir_roles(['admin', 'vendedor']);
} elseif (in_array($method, ['POST', 'PUT', 'DELETE'], true)) {
    api_requerir_roles(['admin']);
} else {
    api_requerir_roles(['admin', 'vendedor']);
}

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../../src/Config/Database.php';

$database = new Database();

try {
    switch ($method) {
        case 'GET':
            if (isset($_GET['id'])) {
                $id  = intval($_GET['id']);
                $sql = 'SELECT p.*, c.nombre AS categoria_nombre
                        FROM productos p
                        LEFT JOIN categorias c ON p.categoria_id = c.id
                        WHERE p.id = ?';
                $result = $database->executeQuery($sql, [$id], 'i');

                if ($result->num_rows > 0) {
                    echo json_encode(['success' => true, 'data' => $result->fetch_assoc()]);
                } else {
                    echo json_encode(['success' => false, 'message' => 'Producto no encontrado']);
                }
            } else {
                $sql = 'SELECT p.*, c.nombre AS categoria_nombre
                        FROM productos p
                        LEFT JOIN categorias c ON p.categoria_id = c.id
                        WHERE p.activo = 1
                        ORDER BY p.nombre';
                $result = $database->executeQuery($sql);

                $productos = [];
                while ($row = $result->fetch_assoc()) {
                    $productos[] = $row;
                }
                echo json_encode(['success' => true, 'data' => $productos]);
            }
            break;

        case 'POST':
            $data        = json_decode(file_get_contents('php://input'), true);
            $nombre      = trim($data['nombre'] ?? '');
            $categoria_id = intval($data['categoria_id'] ?? 0);
            $precio      = floatval($data['precio'] ?? 0);
            $stock       = intval($data['stock'] ?? 0);
            $codigo      = trim($data['codigo'] ?? '');
            $descripcion = trim($data['descripcion'] ?? '');
            $foto        = $data['foto'] ?? null;

            if ($nombre === '' || $categoria_id <= 0 || $precio <= 0) {
                echo json_encode(['success' => false, 'message' => 'Datos incompletos o inválidos']);
                break;
            }

            $result = $database->executeNonQuery(
                'INSERT INTO productos (nombre, categoria_id, precio, stock, codigo, descripcion, foto) VALUES (?, ?, ?, ?, ?, ?, ?)',
                [$nombre, $categoria_id, $precio, $stock, $codigo, $descripcion, $foto],
                'sidisss'
            );

            if ($result['success']) {
                echo json_encode(['success' => true, 'id' => $database->getLastInsertId(), 'message' => 'Producto creado correctamente']);
            } else {
                echo json_encode(['success' => false, 'message' => 'Error al crear el producto']);
            }
            break;

        case 'PUT':
            $data        = json_decode(file_get_contents('php://input'), true);
            $id          = intval($data['id'] ?? 0);
            $nombre      = trim($data['nombre'] ?? '');
            $categoria_id = intval($data['categoria_id'] ?? 0);
            $precio      = floatval($data['precio'] ?? 0);
            $stock       = intval($data['stock'] ?? 0);
            $codigo      = trim($data['codigo'] ?? '');
            $descripcion = trim($data['descripcion'] ?? '');
            $foto        = $data['foto'] ?? null;

            if ($id <= 0) {
                echo json_encode(['success' => false, 'message' => 'ID de producto inválido']);
                break;
            }

            if ($foto === null) {
                $result = $database->executeNonQuery(
                    'UPDATE productos SET nombre=?, categoria_id=?, precio=?, stock=?, codigo=?, descripcion=? WHERE id=?',
                    [$nombre, $categoria_id, $precio, $stock, $codigo, $descripcion, $id],
                    'sidissi'
                );
            } else {
                $result = $database->executeNonQuery(
                    'UPDATE productos SET nombre=?, categoria_id=?, precio=?, stock=?, codigo=?, descripcion=?, foto=? WHERE id=?',
                    [$nombre, $categoria_id, $precio, $stock, $codigo, $descripcion, $foto, $id],
                    'sidisssi'
                );
            }

            echo json_encode($result['success']
                ? ['success' => true,  'message' => 'Producto actualizado correctamente']
                : ['success' => false, 'message' => 'Error al actualizar el producto']
            );
            break;

        case 'DELETE':
            $data = json_decode(file_get_contents('php://input'), true);
            $id   = intval($data['id'] ?? 0);

            if ($id <= 0) {
                echo json_encode(['success' => false, 'message' => 'ID de producto inválido']);
                break;
            }

            $result = $database->executeNonQuery('UPDATE productos SET activo = 0 WHERE id = ?', [$id], 'i');
            echo json_encode($result['success']
                ? ['success' => true,  'message' => 'Producto eliminado correctamente']
                : ['success' => false, 'message' => 'Error al eliminar el producto']
            );
            break;

        default:
            echo json_encode(['success' => false, 'message' => 'Método no permitido']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}

$database->close();
