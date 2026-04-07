<?php
require_once __DIR__ . '/../../src/Middleware/ApiAuth.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');

$uploadDir    = __DIR__ . '/../uploads/';
$allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
$maxSize      = 5 * 1024 * 1024; // 5 MB

if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['success' => false, 'message' => 'Método no permitido']);
    exit;
}

api_requerir_roles(['admin']);

if (!isset($_FILES['foto']) || $_FILES['foto']['error'] !== UPLOAD_ERR_OK) {
    echo json_encode(['success' => false, 'message' => 'Error al subir el archivo']);
    exit;
}

$file     = $_FILES['foto'];
$fileType = mime_content_type($file['tmp_name']);

if (!in_array($fileType, $allowedTypes, true)) {
    echo json_encode(['success' => false, 'message' => 'Tipo de archivo no permitido']);
    exit;
}

if ($file['size'] > $maxSize) {
    echo json_encode(['success' => false, 'message' => 'El archivo es demasiado grande (máx. 5 MB)']);
    exit;
}

$extension    = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$fileName     = uniqid() . '_' . time() . '.' . $extension;
$filePath     = $uploadDir . $fileName;

if (move_uploaded_file($file['tmp_name'], $filePath)) {
    echo json_encode(['success' => true, 'file_path' => 'uploads/' . $fileName]);
} else {
    echo json_encode(['success' => false, 'message' => 'Error al guardar el archivo']);
}
