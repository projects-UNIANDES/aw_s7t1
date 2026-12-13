<?php

require_once "conexion.php";

class Factura
{
    private $conexion;

    public function __construct()
    {
        $db = new Conexion();
        $this->conexion = $db->conectar();
    }


    public function listar()
    {
        $sql = "SELECT f.id_factura,
                       CONCAT(f.establecimiento, '-', f.punto_emision, '-', f.secuencial) AS numero,
                       f.fecha_emision,
                       c.nombre AS cliente,
                       c.identificacion,
                       (SELECT COUNT(*) FROM detalle_factura d WHERE d.id_factura = f.id_factura) AS items,
                       f.iva,
                       f.total,
                       f.estado
                FROM facturas f
                INNER JOIN clientes c ON c.id_cliente = f.id_cliente
                ORDER BY f.fecha_emision DESC";
        $filas = $this->conexion->query($sql)->fetch_all(MYSQLI_ASSOC);

        return array_map(fn($fila) => [
            "id_factura" => (int) $fila["id_factura"],
            "numero" => $fila["numero"],
            "fecha_emision" => $fila["fecha_emision"],
            "cliente" => $fila["cliente"],
            "identificacion" => $fila["identificacion"],
            "items" => (int) $fila["items"],
            "iva" => (float) $fila["iva"],
            "total" => (float) $fila["total"],
            "estado" => $fila["estado"],
        ], $filas);
    }


    public function obtener($id)
    {
        $sql = "SELECT f.*,
                       CONCAT(f.establecimiento, '-', f.punto_emision, '-', f.secuencial) AS numero,
                       e.ruc, e.razon_social, e.nombre_comercial, e.direccion AS empresa_direccion,
                       e.telefono AS empresa_telefono, e.correo AS empresa_correo, e.obligado_contabilidad,
                       c.tipo_identificacion, c.identificacion, c.nombre AS cliente_nombre,
                       c.direccion AS cliente_direccion, c.telefono AS cliente_telefono, c.correo AS cliente_correo
                FROM facturas f
                INNER JOIN empresa e ON e.id_empresa = f.id_empresa
                INNER JOIN clientes c ON c.id_cliente = f.id_cliente
                WHERE f.id_factura = ?";
        $stmt = $this->conexion->prepare($sql);
        $stmt->bind_param("i", $id);
        $stmt->execute();
        $fila = $stmt->get_result()->fetch_assoc();

        if (!$fila) {
            return null;
        }

        return [
            "id_factura" => (int) $fila["id_factura"],
            "numero" => $fila["numero"],
            "fecha_emision" => $fila["fecha_emision"],
            "caja" => $fila["punto_emision"],
            "cajero" => $fila["cajero"],
            "estado" => $fila["estado"],
            "subtotal_0" => (float) $fila["subtotal_0"],
            "subtotal_iva" => (float) $fila["subtotal_iva"],
            "descuento" => (float) $fila["descuento"],
            "iva" => (float) $fila["iva"],
            "total" => (float) $fila["total"],
            "tarifa_iva" => $this->tarifaIva(),
            "empresa" => [
                "ruc" => $fila["ruc"],
                "razon_social" => $fila["razon_social"],
                "nombre_comercial" => $fila["nombre_comercial"],
                "direccion" => $fila["empresa_direccion"],
                "telefono" => $fila["empresa_telefono"],
                "correo" => $fila["empresa_correo"],
                "obligado_contabilidad" => $fila["obligado_contabilidad"],
            ],
            "cliente" => [
                "tipo_identificacion" => $fila["tipo_identificacion"],
                "identificacion" => $fila["identificacion"],
                "nombre" => $fila["cliente_nombre"],
                "direccion" => $fila["cliente_direccion"],
                "telefono" => $fila["cliente_telefono"],
                "correo" => $fila["cliente_correo"],
            ],
            "detalles" => $this->detalles($id),
            "pagos" => $this->pagos($id),
        ];
    }


    private function detalles($id)
    {
        $sql = "SELECT p.codigo_barras AS codigo, p.nombre AS descripcion, p.unidad,
                       cat.nombre AS categoria, d.cantidad, d.precio_unitario,
                       d.descuento, d.porcentaje_iva, d.subtotal
                FROM detalle_factura d
                INNER JOIN productos p ON p.id_producto = d.id_producto
                INNER JOIN categorias cat ON cat.id_categoria = p.id_categoria
                WHERE d.id_factura = ?
                ORDER BY cat.id_categoria, p.nombre";
        $stmt = $this->conexion->prepare($sql);
        $stmt->bind_param("i", $id);
        $stmt->execute();

        return array_map(fn($fila) => [
            "codigo" => $fila["codigo"],
            "descripcion" => $fila["descripcion"],
            "categoria" => $fila["categoria"],
            "unidad" => $fila["unidad"],
            "cantidad" => (float) $fila["cantidad"],
            "precio_unitario" => (float) $fila["precio_unitario"],
            "descuento" => (float) $fila["descuento"],
            "porcentaje_iva" => (float) $fila["porcentaje_iva"],
            "subtotal" => (float) $fila["subtotal"],
        ], $stmt->get_result()->fetch_all(MYSQLI_ASSOC));
    }


    private function pagos($id)
    {
        $sql = "SELECT fp.codigo, fp.descripcion AS forma_pago, pg.valor
                FROM pagos pg
                INNER JOIN formas_pago fp ON fp.codigo = pg.codigo_forma_pago
                WHERE pg.id_factura = ?
                ORDER BY pg.id_pago";
        $stmt = $this->conexion->prepare($sql);
        $stmt->bind_param("i", $id);
        $stmt->execute();

        return array_map(fn($fila) => [
            "codigo" => $fila["codigo"],
            "forma_pago" => $fila["forma_pago"],
            "valor" => (float) $fila["valor"],
        ], $stmt->get_result()->fetch_all(MYSQLI_ASSOC));
    }


    private function tarifaIva()
    {
        $fila = $this->conexion->query("SELECT MAX(porcentaje) AS tarifa FROM impuestos")->fetch_assoc();

        return (float) $fila["tarifa"];
    }
}
