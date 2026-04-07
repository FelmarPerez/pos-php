<?php
require_once __DIR__ . '/Session.php';
require_once __DIR__ . '/../Config/App.php';

function usuario_autenticado(): bool
{
    return !empty($_SESSION['usuario_id']) && !empty($_SESSION['rol']);
}

function rol_actual(): ?string
{
    return usuario_autenticado() ? (string) $_SESSION['rol'] : null;
}

function requerir_login(): void
{
    iniciar_sesion_segura();
    if (!usuario_autenticado()) {
        header('Location: ' . APP_BASE . '/login.php');
        exit;
    }
}

/**
 * @param list<string> $rolesPermitidos
 */
function requerir_rol(array $rolesPermitidos): void
{
    requerir_login();
    $rol = rol_actual();
    if ($rol === null || !in_array($rol, $rolesPermitidos, true)) {
        if ($rol === 'vendedor') {
            header('Location: ' . APP_BASE . '/panel-facturacion.php');
            exit;
        }
        http_response_code(403);
        echo 'Acceso denegado.';
        exit;
    }
}

function requerir_admin(): void
{
    requerir_rol(['admin']);
}
