<?php

class Conexion
{
    private $servidor = "localhost";
    private $usuario = "root";
    private $password = "root";
    private $baseDatos = "supermercado";

    public function conectar()
    {
        $conexion = new mysqli(
            $this->servidor,
            $this->usuario,
            $this->password,
            $this->baseDatos
        );
        $conexion->set_charset("utf8mb4");
        return $conexion;
    }
}
