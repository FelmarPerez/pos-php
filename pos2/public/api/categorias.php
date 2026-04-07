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
                $id     = intval($_GET['id']);
                $result = $database->executeQuery('SELECT * FROM categorias WHERE id = ?', [$id], 'i');

                if ($result->num_rows > 0) {
                    echo json_encode(['success' => true, 'data' => $result->fetch_assoc()]);
                } else {
                    echo json_encode(['success' => false, 'message' => 'Categoría no encontrada']);
                }
            } else {
                $sql    = 'SELECT c.*, COUNT(p.id) AS total_productos
                           FROM categorias c
                           LEFT JOIN productos p ON c.id = p.categoria_id AND p.activo = 1
                           GROUP BY c.id
                           ORDER BY c.nombre';
                $result = $database->executeQuery($sql);

                $categorias = [];
                while ($row = $result->fetch_assoc()) {
                    $categorias[] = $row;
                }
                echo json_encode(['success' => true, 'data' => $categorias]);
            }
            break;

        case 'POST':
            $data       = json_decode(file_get_contents('php://input'), true);
            $nombre     = trim($data['nombre'] ?? '');
            $descripcion = trim($data['descripcion'] ?? '');

            if ($nombre === '') {
                echo json_encode(['success' => false, 'message' => 'El nombre de la categoría es requerido']);
                break;
            }

            $check = $database->executeQuery('SELECT id FROM categorias WHERE nombre = ?', [$nombre], 's');
            if ($check->num_rows > 0) {
                echo json_encode(['success' => false, 'message' => 'Ya existe una categoría con ese nombre']);
                break;
            }

            $result = $database->executeNonQuery(
                'INSERT INTO categorias (nombre, descripcion) VALUES (?, ?)',
                [$nombre, $descripcion], 'ss'
            );

            if ($result['success']) {
                echo json_encode(['success' => true, 'id' => $database->getLastInsertId(), 'message' => 'Categoría creada correctamente']);
            } else {
                echo json_encode(['success' => false, 'message' => 'Error al crear la categoría']);
            }
            break;

        case 'PUT':
            $data        = json_decode(file_get_contents('php://input'), true);
            $id          = intval($data['id'] ?? 0);
            $nombre      = trim($data['nombre'] ?? '');
            $descripcion = trim($data['descripcion'] ?? '');

            if ($id <= 0 || $nombre === '') {
                echo json_encode(['success' => false, 'message' => 'Datos inválidos']);
                break;
            }

            $check = $database->executeQuery('SELECT id FROM categorias WHERE nombre = ? AND id != ?', [$nombre, $id], 'si');
            if ($check->num_rows > 0) {
                echo json_encode(['success' => false, 'message' => 'Ya existe otra categoría con ese nombre']);
                break;
            }

            $result = $database->executeNonQuery(
                'UPDATE categorias SET nombre = ?, descripcion = ? WHERE id = ?',
                [$nombre, $descripcion, $id], 'ssi'
            );

            echo json_encode($result['success']
                ? ['success' => true,  'message' => 'Categoría actualizada correctamente']
                : ['success' => false, 'message' => 'Error al actualizar la categoría']
            );
            break;

        case 'DELETE':
            $data = json_decode(file_get_contents('php://input'), true);
            $id   = intval($data['id'] ?? 0);

            if ($id <= 0) {
                echo json_encode(['success' => false, 'message' => 'ID de categoría inválido']);
                break;
            }

            $check = $database->executeQuery(
                'SELECT COUNT(*) AS total FROM productos WHERE categoria_id = ? AND activo = 1', [$id], 'i'
            );
            if ((int) $check->fetch_assoc()['total'] > 0) {
                echo json_encode(['success' => false, 'message' => 'No se puede eliminar: la categoría tiene productos asociados']);
                break;
            }

            $result = $database->executeNonQuery('DELETE FROM categorias WHERE id = ?', [$id], 'i');
            echo json_encode($result['success']
                ? ['success' => true,  'message' => 'Categoría eliminada correctamente']
                : ['success' => false, 'message' => 'Error al eliminar la categoría']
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
