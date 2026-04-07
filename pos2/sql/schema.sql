-- Schema completo para sistema_pos
-- Ejecutar en orden para crear todas las tablas

CREATE DATABASE IF NOT EXISTS sistema_pos
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE sistema_pos;

-- -------------------------------------------------------
-- categorias
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS categorias (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(128) NOT NULL,
    descripcion TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_nombre (nombre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------
-- clientes
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS clientes (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(128) NOT NULL,
    telefono VARCHAR(32) NULL,
    direccion VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------
-- usuarios
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(128) NOT NULL DEFAULT '',
    usuario VARCHAR(64) NOT NULL,
    `contraseña` VARCHAR(255) NOT NULL,
    rol ENUM('admin', 'vendedor') NOT NULL DEFAULT 'vendedor',
    activo TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_usuario (usuario)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------
-- productos
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS productos (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(128) NOT NULL,
    precio DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    stock INT NOT NULL DEFAULT 0,
    codigo VARCHAR(64) NULL,
    descripcion TEXT NULL,
    foto VARCHAR(255) NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    categoria_id INT UNSIGNED NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY fk_productos_categoria (categoria_id),
    CONSTRAINT fk_productos_categoria FOREIGN KEY (categoria_id) REFERENCES categorias (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------
-- facturas
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS facturas (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    cliente_id INT UNSIGNED NULL,
    usuario_id INT UNSIGNED NULL,
    total DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    fecha TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY fk_facturas_cliente (cliente_id),
    KEY fk_facturas_usuario (usuario_id),
    CONSTRAINT fk_facturas_cliente FOREIGN KEY (cliente_id) REFERENCES clientes (id) ON DELETE SET NULL,
    CONSTRAINT fk_facturas_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------
-- factura_detalles
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS factura_detalles (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    factura_id INT UNSIGNED NOT NULL,
    producto_id INT UNSIGNED NULL,
    cantidad INT NOT NULL DEFAULT 1,
    precio DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    subtotal DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    PRIMARY KEY (id),
    KEY fk_detalles_factura (factura_id),
    KEY fk_detalles_producto (producto_id),
    CONSTRAINT fk_detalles_factura FOREIGN KEY (factura_id) REFERENCES facturas (id) ON DELETE CASCADE,
    CONSTRAINT fk_detalles_producto FOREIGN KEY (producto_id) REFERENCES productos (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------
-- Usuarios por defecto (admin / admin123 · vendedor / vendedor123)
-- -------------------------------------------------------
INSERT INTO usuarios (nombre, usuario, `contraseña`, rol, activo) VALUES
('Administrador', 'admin',    '$2y$10$zgMfdIK2kpBOMmjvjVG9RO9k/C.CU99RQX617aZbye7FNXvJ9n7sa', 'admin',    1),
('Vendedor',      'vendedor', '$2y$10$7rL1cFkLcSzFHQd5/bLesu.SOow1pjgt9jVa0nr9DFzM82nADRQH2', 'vendedor', 1)
ON DUPLICATE KEY UPDATE usuario = usuario;
