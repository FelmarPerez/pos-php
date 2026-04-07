<?php
require_once __DIR__ . '/../Config/Database.php';

function obtener_database(): Database
{
    static $database = null;
    if ($database === null) {
        $database = new Database();
    }
    return $database;
}
