<?php
require_once __DIR__ . '/../src/Core/Session.php';
require_once __DIR__ . '/../src/Config/App.php';

iniciar_sesion_segura();
$_SESSION = [];

if (ini_get('session.use_cookies')) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
}

session_destroy();
header('Location: ' . APP_BASE . '/login.php');
exit;
