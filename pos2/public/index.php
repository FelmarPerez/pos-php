<?php
require_once __DIR__ . '/../src/Core/Session.php';
require_once __DIR__ . '/../src/Core/Auth.php';
require_once __DIR__ . '/../src/Config/App.php';

iniciar_sesion_segura();

if (!usuario_autenticado()) {
    header('Location: ' . APP_BASE . '/login.php');
    exit;
}

header('Location: ' . APP_BASE . (rol_actual() === 'admin' ? '/dashboard-admin.php' : '/panel-facturacion.php'));
exit;
