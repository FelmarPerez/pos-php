<?php
require_once __DIR__ . '/../src/Core/Session.php';
require_once __DIR__ . '/../src/Core/Auth.php';
require_once __DIR__ . '/../src/Middleware/Validacion.php';
require_once __DIR__ . '/../src/Config/App.php';

iniciar_sesion_segura();

if (usuario_autenticado()) {
    header('Location: ' . APP_BASE . (rol_actual() === 'admin' ? '/dashboard-admin.php' : '/panel-facturacion.php'));
    exit;
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $usuario  = isset($_POST['usuario'])  ? (string) $_POST['usuario']  : '';
    $password = isset($_POST['password']) ? (string) $_POST['password'] : '';
    $fila     = autenticar_usuario($usuario, $password);

    if ($fila === null) {
        $error = 'Usuario o contraseña incorrectos.';
    } else {
        session_regenerate_id(true);
        $_SESSION['usuario_id'] = $fila['id'];
        $_SESSION['nombre']     = $fila['nombre'];
        $_SESSION['usuario']    = $fila['usuario'];
        $_SESSION['rol']        = $fila['rol'];

        header('Location: ' . APP_BASE . ($fila['rol'] === 'admin' ? '/dashboard-admin.php' : '/panel-facturacion.php'));
        exit;
    }
}
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Iniciar sesión - Tropik Zone POS</title>
    <link rel="stylesheet" href="<?= APP_BASE ?>/assets/css/style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        .login-page { min-height:100vh; display:flex; align-items:center; justify-content:center; padding:1rem; background:linear-gradient(135deg,#1a1a2e 0%,#16213e 50%,#0f3460 100%); }
        .login-card { width:100%; max-width:400px; background:#fff; border-radius:12px; box-shadow:0 12px 40px rgba(0,0,0,.25); padding:2rem; }
        .login-card h1 { font-size:1.35rem; margin:0 0 .5rem; color:#1a1a2e; }
        .login-card .subtitle { color:#666; font-size:.9rem; margin-bottom:1.5rem; }
        .login-card .alert-error { background:#fdecea; color:#c62828; padding:.75rem 1rem; border-radius:8px; margin-bottom:1rem; font-size:.9rem; }
        .login-card .form-group { margin-bottom:1rem; }
        .login-card label { display:block; margin-bottom:.35rem; font-weight:600; color:#333; }
        .login-card .btn-block { width:100%; margin-top:.5rem; padding:.75rem; }
    </style>
</head>
<body class="login-page">
    <div class="login-card">
        <h1><i class="fas fa-cocktail"></i> Tropik Zone</h1>
        <p class="subtitle">Ingresa tus credenciales para continuar</p>
        <?php if ($error !== '') : ?>
            <div class="alert-error" role="alert"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></div>
        <?php endif; ?>
        <form method="post" action="<?= APP_BASE ?>/login.php" autocomplete="username">
            <div class="form-group">
                <label for="usuario">Usuario</label>
                <input type="text" id="usuario" name="usuario" class="form-control" required autofocus maxlength="64"
                       value="<?= isset($_POST['usuario']) ? htmlspecialchars((string) $_POST['usuario'], ENT_QUOTES, 'UTF-8') : '' ?>">
            </div>
            <div class="form-group">
                <label for="password">Contraseña</label>
                <input type="password" id="password" name="password" class="form-control" required autocomplete="current-password" maxlength="128">
            </div>
            <button type="submit" class="btn btn-success btn-block">Entrar</button>
        </form>
    </div>
</body>
</html>
