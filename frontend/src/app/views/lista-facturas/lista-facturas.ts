import { Component, inject, OnInit, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { IFacturaResumen } from '../../interfaces/ifactura';
import { FacturaApi } from '../../services/factura-api';
import { ReportePdf } from '../../services/reporte-pdf';
import { dinero, fecha, hora } from '../../utils/formato';

@Component({
  selector: 'app-lista-facturas',
  templateUrl: './lista-facturas.html',
})
export class ListaFacturas implements OnInit {
  private readonly api = inject(FacturaApi);
  private readonly reporte = inject(ReportePdf);

  protected readonly facturas = signal<IFacturaResumen[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly errorPdf = signal<string | null>(null);
  protected readonly descargando = signal<number | null>(null);

  protected readonly dinero = dinero;
  protected readonly fecha = fecha;
  protected readonly hora = hora;

  ngOnInit(): void {
    this.api.listar().subscribe({
      next: (facturas) => {
        this.facturas.set(facturas);
        this.cargando.set(false);
      },
      error: (err) => {
        console.error(err);
        this.cargando.set(false);
        this.error.set('No se pudieron cargar las facturas. Verifique que el backend esté activo.');
      },
    });
  }

  async descargarPdf(id: number): Promise<void> {
    this.descargando.set(id);
    this.errorPdf.set(null);
    try {
      const factura = await firstValueFrom(this.api.obtener(id));
      await this.reporte.descargar(factura);
    } catch (err) {
      console.error(err);
      this.errorPdf.set('No se pudo generar el PDF de la factura. Intente nuevamente.');
    } finally {
      this.descargando.set(null);
    }
  }
}
