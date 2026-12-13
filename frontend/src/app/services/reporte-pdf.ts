import { Service } from '@angular/core';
import type { jsPDF } from 'jspdf';
import { IDetalle, IFactura } from '../interfaces/ifactura';
import { cantidad, dinero, fecha, hora } from '../utils/formato';

type Rgb = [number, number, number];

interface Columna {
  titulo: string;
  ancho: number;
  alinear: 'left' | 'center' | 'right';
}

const COLOR = {
  verde: [22, 101, 52],
  texto: [31, 41, 55],
  suave: [107, 114, 128],
  linea: [209, 213, 219],
  rojo: [185, 28, 28],
  blanco: [255, 255, 255],
} satisfies Record<string, Rgb>;

// Medidas de una hoja A4 en milímetros
const PAGINA = { ancho: 210, alto: 297, margen: 14 };
const ANCHO_UTIL = PAGINA.ancho - PAGINA.margen * 2;
const LIMITE_Y = PAGINA.alto - 24;

const COLUMNAS: Columna[] = [
  { titulo: 'Código', ancho: 28, alinear: 'left' },
  { titulo: 'Descripción', ancho: 58, alinear: 'left' },
  { titulo: 'Cant.', ancho: 14, alinear: 'right' },
  { titulo: 'Und.', ancho: 12, alinear: 'center' },
  { titulo: 'P. unit.', ancho: 20, alinear: 'right' },
  { titulo: 'Desc.', ancho: 16, alinear: 'right' },
  { titulo: 'IVA', ancho: 12, alinear: 'center' },
  { titulo: 'Subtotal', ancho: 22, alinear: 'right' },
];

@Service()
export class ReportePdf {
  async generar(factura: IFactura): Promise<jsPDF> {
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });

    new DibujoFactura(doc, factura).dibujar();

    return doc;
  }

  async descargar(factura: IFactura): Promise<void> {
    const doc = await this.generar(factura);
    doc.save(`Factura-${factura.numero}.pdf`);
  }
}

class DibujoFactura {
  private y = 0;

  constructor(
    private readonly doc: jsPDF,
    private readonly f: IFactura,
  ) {}

  dibujar(): void {
    this.encabezado();
    this.cliente();
    this.detalle();
    this.resumen();
    this.piePagina();
  }

  //! Datos del supermercado y de la factura
  private encabezado(): void {
    const { doc, f } = this;
    const m = PAGINA.margen;
    const e = f.empresa;

    this.fuente(18, 'bold', COLOR.verde);
    doc.text(e.nombre_comercial, m, 20);
    this.fuente(9, 'bold');
    doc.text(e.razon_social, m, 27);
    this.fuente(8.5);
    const datosEmpresa = [
      `RUC: ${e.ruc}`,
      `Dirección: ${e.direccion}`,
      `Teléfono: ${e.telefono}`,
      `Correo: ${e.correo}`,
      `Obligado a llevar contabilidad: ${e.obligado_contabilidad}`,
    ];
    datosEmpresa.forEach((linea, i) => doc.text(this.recortar(linea, 98), m, 32.5 + i * 4.5));

    const x = 124;
    this.fuente(16, 'bold', COLOR.verde);
    doc.text('FACTURA', x, 20);
    const datosFactura: [string, string][] = [
      ['No.:', f.numero],
      ['Fecha:', `${fecha(f.fecha_emision)} ${hora(f.fecha_emision)}`],
      ['Caja:', f.caja],
      ['Cajero:', f.cajero],
      ['Estado:', f.estado],
    ];
    datosFactura.forEach(([etiqueta, valor], i) => {
      const yLinea = 27 + i * 5;
      const anulada = etiqueta === 'Estado:' && f.estado === 'ANULADA';
      this.fuente(8.5, 'bold');
      doc.text(etiqueta, x, yLinea);
      this.fuente(8.5, anulada ? 'bold' : 'normal', anulada ? COLOR.rojo : COLOR.texto);
      doc.text(this.recortar(valor, PAGINA.ancho - m - x - 18), x + 18, yLinea);
    });

    doc.setDrawColor(...COLOR.verde);
    doc.setLineWidth(0.6);
    doc.line(m, 58, PAGINA.ancho - m, 58);
    doc.setLineWidth(0.2);

    this.y = 66;
  }

  //! Datos del cliente
  private cliente(): void {
    const { doc } = this;
    const c = this.f.cliente;
    const identificacion =
      c.tipo_identificacion === 'CONSUMIDOR_FINAL'
        ? `${c.identificacion} (Consumidor final)`
        : `${c.tipo_identificacion === 'RUC' ? 'RUC' : 'C.I.'} ${c.identificacion}`;

    this.titulo('Datos del cliente');
    const filas: [string, string, string, string][] = [
      ['Cliente:', c.nombre, 'Identificación:', identificacion],
      ['Dirección:', c.direccion ?? '-', 'Teléfono:', c.telefono ?? '-'],
      ['Correo:', c.correo ?? '-', '', ''],
    ];
    const xDerecha = PAGINA.margen + 96;
    for (const [etiqueta1, valor1, etiqueta2, valor2] of filas) {
      this.fuente(8.5, 'bold');
      doc.text(etiqueta1, PAGINA.margen, this.y);
      doc.text(etiqueta2, xDerecha, this.y);
      this.fuente(8.5);
      doc.text(this.recortar(valor1, 72), PAGINA.margen + 20, this.y);
      doc.text(this.recortar(valor2, 60), xDerecha + 25, this.y);
      this.y += 5.5;
    }

    this.y += 5;
  }

  //! Detalle de productos
  private detalle(): void {
    this.titulo('Detalle de la compra', 4);
    this.cabeceraTabla();
    for (const detalle of this.f.detalles) {
      this.asegurarEspacio(7);
      this.filaDetalle(detalle);
    }
    this.y += 8;
  }

  private cabeceraTabla(): void {
    this.doc.setFillColor(...COLOR.verde);
    this.doc.rect(PAGINA.margen, this.y, ANCHO_UTIL, 8, 'F');
    this.fuente(8.5, 'bold', COLOR.blanco);
    this.celdas(
      COLUMNAS.map((c) => c.titulo),
      this.y + 5.3,
    );
    this.y += 8;
  }

  private filaDetalle(d: IDetalle): void {
    this.fuente(8.5);
    this.celdas(
      [
        d.codigo,
        d.descripcion,
        cantidad(d.cantidad),
        d.unidad,
        dinero(d.precio_unitario),
        d.descuento > 0 ? dinero(d.descuento) : '-',
        `${d.porcentaje_iva}%`,
        dinero(d.subtotal),
      ],
      this.y + 4.8,
    );
    this.lineaHorizontal(PAGINA.margen, ANCHO_UTIL, this.y + 7);
    this.y += 7;
  }

  private celdas(textos: string[], yTexto: number): void {
    let x = PAGINA.margen;
    COLUMNAS.forEach((columna, i) => {
      const xTexto =
        columna.alinear === 'left'
          ? x + 2
          : columna.alinear === 'right'
            ? x + columna.ancho - 2
            : x + columna.ancho / 2;
      this.doc.text(this.recortar(textos[i], columna.ancho - 4), xTexto, yTexto, {
        align: columna.alinear,
      });
      x += columna.ancho;
    });
  }

  //! Formas de pago y totales
  private resumen(): void {
    const { doc, f } = this;
    const totales: [string, string][] = [
      [`Subtotal IVA ${f.tarifa_iva}%`, dinero(f.subtotal_iva)],
      ['Subtotal IVA 0%', dinero(f.subtotal_0)],
      ['Subtotal sin impuestos', dinero(f.subtotal_0 + f.subtotal_iva)],
      ['Total descuento', dinero(f.descuento)],
      [`IVA ${f.tarifa_iva}%`, dinero(f.iva)],
    ];
    const alto = Math.max(totales.length * 6.5 + 9, 7 + f.pagos.length * 6.5);
    this.asegurarEspacio(alto, false);

    const yInicio = this.y;
    const anchoTotales = 76;
    const xTotales = PAGINA.ancho - PAGINA.margen - anchoTotales;

    this.fuente(9);
    for (const [etiqueta, valor] of totales) {
      doc.text(etiqueta, xTotales + 2, this.y + 4.5);
      doc.text(valor, xTotales + anchoTotales - 2, this.y + 4.5, { align: 'right' });
      this.lineaHorizontal(xTotales, anchoTotales, this.y + 6.5);
      this.y += 6.5;
    }
    doc.setFillColor(...COLOR.verde);
    doc.rect(xTotales, this.y, anchoTotales, 9, 'F');
    this.fuente(11, 'bold', COLOR.blanco);
    doc.text('TOTAL A PAGAR', xTotales + 2, this.y + 6.2);
    doc.text(dinero(f.total), xTotales + anchoTotales - 2, this.y + 6.2, { align: 'right' });
    const yFinTotales = this.y + 9;

    const anchoPagos = ANCHO_UTIL - anchoTotales - 8;
    let y = yInicio;
    this.fuente(10, 'bold');
    doc.text('Forma de pago', PAGINA.margen, y + 4.5);
    y += 7;
    this.fuente(9);
    for (const pago of f.pagos) {
      doc.text(pago.forma_pago, PAGINA.margen + 2, y + 4.5);
      doc.text(dinero(pago.valor), PAGINA.margen + anchoPagos - 2, y + 4.5, { align: 'right' });
      this.lineaHorizontal(PAGINA.margen, anchoPagos, y + 6.5);
      y += 6.5;
    }

    this.y = Math.max(yFinTotales, y) + 6;
  }

  private piePagina(): void {
    const { doc } = this;
    const total = doc.getNumberOfPages();
    const y = PAGINA.alto - 14;

    for (let pagina = 1; pagina <= total; pagina++) {
      doc.setPage(pagina);
      this.lineaHorizontal(PAGINA.margen, ANCHO_UTIL, y - 4);
      this.fuente(7.5, 'normal', COLOR.suave);
      doc.text(
        'Gracias por preferirnos  ·  Documento de prueba sin validez tributaria',
        PAGINA.margen,
        y,
      );
      doc.text(`Página ${pagina} de ${total}`, PAGINA.ancho - PAGINA.margen, y, { align: 'right' });
    }
  }

  private titulo(texto: string, espacio = 7): void {
    this.fuente(11, 'bold');
    this.doc.text(texto, PAGINA.margen, this.y);
    this.y += espacio;
  }

  private lineaHorizontal(x: number, ancho: number, y: number): void {
    this.doc.setDrawColor(...COLOR.linea);
    this.doc.line(x, y, x + ancho, y);
  }

  private asegurarEspacio(alto: number, repetirCabecera = true): void {
    if (this.y + alto <= LIMITE_Y) {
      return;
    }
    this.doc.addPage();
    this.fuente(8, 'normal', COLOR.suave);
    this.doc.text(`Factura No. ${this.f.numero} (continuación)`, PAGINA.margen, 12);
    this.y = 18;
    if (repetirCabecera) {
      this.cabeceraTabla();
    }
  }

  private fuente(
    tamano: number,
    estilo: 'normal' | 'bold' = 'normal',
    color: Rgb = COLOR.texto,
  ): void {
    this.doc.setFont('helvetica', estilo);
    this.doc.setFontSize(tamano);
    this.doc.setTextColor(...color);
  }

  private recortar(texto: string, ancho: number): string {
    if (this.doc.getTextWidth(texto) <= ancho) {
      return texto;
    }
    let corto = texto;
    while (corto.length > 1 && this.doc.getTextWidth(`${corto}...`) > ancho) {
      corto = corto.slice(0, -1);
    }
    return `${corto}...`;
  }
}
