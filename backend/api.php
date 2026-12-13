<?php

header("Access-Control-Allow-Origin: http://localhost:4200");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit();
}

require_once "factura.php";

function responder($codigo, $cuerpo)
{
    http_response_code($codigo);
    echo json_encode($cuerpo, JSON_UNESCAPED_UNICODE);
    exit();
}

try {
    if ($_SERVER["REQUEST_METHOD"] !== "GET") {
        responder(405, ["mensaje" => "Método no permitido"]);
    }

    $accion = $_GET["accion"] ?? "";

    switch ($accion) {
        case "facturas":
            $factura = new Factura();
            responder(200, $factura->listar());

        case "factura":
            $id = filter_var($_GET["id"] ?? null, FILTER_VALIDATE_INT, ["options" => ["min_range" => 1]]);
            if ($id === false) {
                responder(400, ["mensaje" => "Debe enviar un id de factura válido"]);
            }
            $factura = new Factura();
            $encontrada = $factura->obtener($id);
            if (!$encontrada) {
                responder(404, ["mensaje" => "La factura no existe"]);
            }
            responder(200, $encontrada);

        default:
            responder(404, ["mensaje" => "Acción no encontrada"]);
    }
} catch (Throwable $e) {

    error_log("api.php: " . $e->getMessage());
    responder(500, ["mensaje" => "Error en el servidor"]);
}
