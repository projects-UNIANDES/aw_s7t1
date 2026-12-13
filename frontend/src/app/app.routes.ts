import { Routes } from '@angular/router';
import { ListaFacturas } from './views/lista-facturas/lista-facturas';

export const routes: Routes = [
  { path: '', redirectTo: 'facturas', pathMatch: 'full' },
  { path: 'facturas', component: ListaFacturas, title: 'Facturas | UNIMERCADO' },
  { path: '**', redirectTo: 'facturas' },
];
