import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { EstadoPedido, NuevoPedido, Pedido, Producto, Resumen } from './models';

/** Cliente de la API del backend. Todas las rutas van por /api (proxy en dev, nginx en el cluster). */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  /** Indicadores del encabezado; se actualizan tras cada cambio de pedidos. */
  readonly resumen = signal<Resumen | null>(null);

  productos(soloDisponibles = false): Observable<Producto[]> {
    return this.http.get<Producto[]>('/api/productos', {
      params: soloDisponibles ? { disponibles: '1' } : {},
    });
  }

  crearProducto(p: Omit<Producto, 'id'>): Observable<Producto> {
    return this.http.post<Producto>('/api/productos', p);
  }

  actualizarProducto(id: number, cambios: Partial<Producto>): Observable<Producto> {
    return this.http.patch<Producto>(`/api/productos/${id}`, cambios);
  }

  pedidos(soloActivos = false): Observable<Pedido[]> {
    return this.http.get<Pedido[]>('/api/pedidos', {
      params: soloActivos ? { activos: '1' } : {},
    });
  }

  crearPedido(p: NuevoPedido): Observable<Pedido> {
    return this.http.post<Pedido>('/api/pedidos', p).pipe(tap(() => this.refrescarResumen()));
  }

  cambiarEstado(id: number, estado: EstadoPedido): Observable<Pedido> {
    return this.http
      .patch<Pedido>(`/api/pedidos/${id}/estado`, { estado })
      .pipe(tap(() => this.refrescarResumen()));
  }

  refrescarResumen(): void {
    this.http.get<Resumen>('/api/resumen').subscribe({
      next: (r) => this.resumen.set(r),
      error: () => this.resumen.set(null),
    });
  }
}

/** Extrae un mensaje legible de un error HTTP del backend. */
export function mensajeError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.error && typeof err.error === 'object' && 'error' in err.error) {
      return String(err.error.error);
    }
    if (err.status === 0) return 'No hay conexion con el servidor';
    return `Error ${err.status}`;
  }
  return 'Error inesperado';
}
