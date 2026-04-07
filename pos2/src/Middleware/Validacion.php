<?php
require_once __DIR__ . '/../Core/Conexion.php';

/**
 * Valida credenciales contra la tabla usuarios (password_verify).
 * Solo permite login a usuarios con activo = 1.
 *
 * @return array{id:int, nombre:string, usuario:string, rol:string}|null
 */
function autenticar_usuario(string $usuario, string $password): ?array
{
    $usuario = trim($usuario);
    if ($usuario === '' || $password === '') {
        return null;
    }

    $db = obtener_database();

    // Prueba columnas de contraseña en orden de prioridad
    $consultas = [
        'SELECT id, nombre, usuario, `contraseña` AS pwd_hash, rol FROM usuarios WHERE TRIM(usuario) = ? AND activo = 1 LIMIT 1',
        'SELECT id, nombre, usuario, contrasena AS pwd_hash, rol FROM usuarios WHERE TRIM(usuario) = ? AND activo = 1 LIMIT 1',
        'SELECT id, nombre, usuario, `password` AS pwd_hash, rol FROM usuarios WHERE TRIM(usuario) = ? AND activo = 1 LIMIT 1',
        'SELECT id, nombre, usuario, clave AS pwd_hash, rol FROM usuarios WHERE TRIM(usuario) = ? AND activo = 1 LIMIT 1',
    ];

    $result      = null;
    $ultimoError = null;

    foreach ($consultas as $sql) {
        try {
            $result      = $db->executeQuery($sql, [$usuario], 's');
            $ultimoError = null;
            break;
        } catch (Throwable $e) {
            $ultimoError = $e;
            $result      = null;
        }
    }

    if ($result === null && $ultimoError !== null) {
        throw $ultimoError;
    }

    if ($result->num_rows === 0) {
        return null;
    }

    $row  = $result->fetch_assoc();
    $hash = isset($row['pwd_hash']) ? trim((string) $row['pwd_hash']) : '';

    if ($hash === '' || !password_verify($password, $hash)) {
        return null;
    }

    return [
        'id'      => (int) $row['id'],
        'nombre'  => (string) ($row['nombre'] ?? ''),
        'usuario' => (string) $row['usuario'],
        'rol'     => (string) $row['rol'],
    ];
}
