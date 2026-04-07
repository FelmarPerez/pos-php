<?php
require_once __DIR__ . '/../Core/Session.php';

/**
 * @param list<string> $rolesPermitidos
 */
function api_requerir_roles(array $rolesPermitidos): void
{
    iniciar_sesion_segura();

    if (empty($_SESSION['usuario_id']) || empty($_SESSION['rol'])) {
        http_response_code(401);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['success' => false, 'message' => 'Sesión no válida o expirada. Inicie sesión de nuevo.']);
        exit;
    }

    if (!in_array($_SESSION['rol'], $rolesPermitidos, true)) {
        http_response_code(403);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['success' => false, 'message' => 'No tiene permiso para esta operación.']);
        exit;
    }
}
