import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { IFactura, IFacturaResumen } from '../interfaces/ifactura';

export const API_URL = 'http://localhost/aplicaciones_web/tareas/aw_s7t1/backend/api.php';

@Service()
export class FacturaApi {
  private readonly http = inject(HttpClient);

  listar(): Observable<IFacturaResumen[]> {
    return this.http.get<IFacturaResumen[]>(API_URL, { params: { accion: 'facturas' } });
  }

  obtener(id: number): Observable<IFactura> {
    return this.http.get<IFactura>(API_URL, { params: { accion: 'factura', id } });
  }
}
