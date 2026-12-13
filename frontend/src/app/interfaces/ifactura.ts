export type EstadoFactura = 'EMITIDA' | 'ANULADA';

export interface IFacturaResumen {
  id_factura: number;
  numero: string;
  fecha_emision: string;
  cliente: string;
  identificacion: string;
  items: number;
  iva: number;
  total: number;
  estado: EstadoFactura;
}

export interface IEmpresa {
  ruc: string;
  razon_social: string;
  nombre_comercial: string;
  direccion: string;
  telefono: string;
  correo: string;
  obligado_contabilidad: 'SI' | 'NO';
}

export interface ICliente {
  tipo_identificacion: 'CEDULA' | 'RUC' | 'CONSUMIDOR_FINAL';
  identificacion: string;
  nombre: string;
  direccion: string | null;
  telefono: string | null;
  correo: string | null;
}

export interface IDetalle {
  codigo: string;
  descripcion: string;
  categoria: string;
  unidad: 'UND' | 'KG';
  cantidad: number;
  precio_unitario: number;
  descuento: number;
  porcentaje_iva: number;
  subtotal: number;
}

export interface IPago {
  codigo: string;
  forma_pago: string;
  valor: number;
}

export interface IFactura {
  id_factura: number;
  numero: string;
  fecha_emision: string;
  caja: string;
  cajero: string;
  estado: EstadoFactura;
  subtotal_0: number;
  subtotal_iva: number;
  descuento: number;
  iva: number;
  total: number;
  tarifa_iva: number;
  empresa: IEmpresa;
  cliente: ICliente;
  detalles: IDetalle[];
  pagos: IPago[];
}
