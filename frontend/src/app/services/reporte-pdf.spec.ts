import { TestBed } from '@angular/core/testing';
import { crearDetalle, crearFactura } from '../../testing/facturas';
import { ReportePdf } from './reporte-pdf';

describe('ReportePdf', () => {
  let reporte: ReportePdf;

  beforeEach(() => {
    reporte = TestBed.inject(ReportePdf);
  });

  it('builds a one-page A4 invoice with header, client, lines, totals and payments', async () => {
    const doc = await reporte.generar(crearFactura());
    const contenido = doc.output();

    expect(doc.getNumberOfPages()).toBe(1);
    expect(contenido).toContain('001-002-000004521');
    expect(contenido).toContain('UNIMERCADO');
    expect(contenido).toContain('Maria Fernanda Lopez');
    expect(contenido).toContain('Detergente en polvo 1 kg');
    expect(contenido).toContain('Datos del cliente');
    expect(contenido).toContain('Total descuento');
    expect(contenido).toContain('$0.39');
    expect(contenido).toContain('TOTAL A PAGAR');
    expect(contenido).toContain('$9.34');
    expect(contenido).toContain('Efectivo');
    expect(contenido).toContain('Página 1 de 1');
    expect(contenido).not.toContain('ANULADA');
  });

  it('continues on new pages with numbered footers when the invoice has many lines', async () => {
    const detalles = Array.from({ length: 70 }, (_, i) =>
      crearDetalle({ codigo: String(7861234500100 + i), descripcion: `Producto ${i + 1}` }),
    );

    const doc = await reporte.generar(crearFactura({ detalles }));
    const paginas = doc.getNumberOfPages();
    const contenido = doc.output();

    expect(paginas).toBeGreaterThan(1);
    expect(contenido).toContain('Producto 70');
    expect(contenido).toContain(`Página ${paginas} de ${paginas}`);
  });

  it('shows the ANULADA status as text without a watermark', async () => {
    const doc = await reporte.generar(crearFactura({ estado: 'ANULADA' }));
    const contenido = doc.output();

    expect(contenido).toContain('(ANULADA) Tj');
    expect(contenido).not.toContain('/ExtGState');
    expect(contenido).not.toMatch(/ Tm\b/);
  });

  it('downloads the file named after the invoice number', async () => {
    const doc = await reporte.generar(crearFactura());
    const guardar = vi.spyOn(doc, 'save').mockImplementation(() => doc);
    vi.spyOn(reporte, 'generar').mockResolvedValue(doc);

    await reporte.descargar(crearFactura());

    expect(guardar).toHaveBeenCalledWith('Factura-001-002-000004521.pdf');
  });
});
