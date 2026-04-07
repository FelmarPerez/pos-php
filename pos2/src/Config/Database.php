<?php
// Configuración de la base de datos
$dbHost = getenv('POS2_DB_HOST');
define('DB_HOST', ($dbHost !== false && $dbHost !== '') ? $dbHost : 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'sistema_pos');

date_default_timezone_set('America/Guatemala');

class Database
{
    private $conn;

    public function __construct()
    {
        $this->connect();
    }

    private function connect(): void
    {
        $this->conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

        if ($this->conn->connect_error) {
            throw new Exception('Error de conexión: ' . $this->conn->connect_error);
        }

        $this->conn->set_charset('utf8mb4');
    }

    public function getConnection(): mysqli
    {
        return $this->conn;
    }

    public function close(): void
    {
        if ($this->conn) {
            $this->conn->close();
        }
    }

    /** Ejecuta un SELECT y devuelve el resultado. */
    public function executeQuery(string $sql, array $params = [], string $types = ''): mysqli_result
    {
        $stmt = $this->conn->prepare($sql);

        if (!$stmt) {
            throw new Exception('Error preparando consulta: ' . $this->conn->error);
        }

        if (!empty($params)) {
            $stmt->bind_param($types, ...$params);
        }

        if (!$stmt->execute()) {
            throw new Exception('Error ejecutando consulta: ' . $stmt->error);
        }

        $result = $stmt->get_result();
        $stmt->close();

        return $result;
    }

    /** Ejecuta INSERT / UPDATE / DELETE. */
    public function executeNonQuery(string $sql, array $params = [], string $types = ''): array
    {
        $stmt = $this->conn->prepare($sql);

        if (!$stmt) {
            throw new Exception('Error preparando consulta: ' . $this->conn->error);
        }

        if (!empty($params)) {
            $stmt->bind_param($types, ...$params);
        }

        $success      = $stmt->execute();
        $affectedRows = $stmt->affected_rows;
        $stmt->close();

        return ['success' => $success, 'affected_rows' => $affectedRows];
    }

    public function getLastInsertId(): int
    {
        return (int) $this->conn->insert_id;
    }
}
