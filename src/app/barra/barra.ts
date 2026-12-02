import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { ApiService, mensajeError } from '../api.service';
import { EstadoPedido, Pedido } from '../models';

const SIGUIENTE: Partial<Record<EstadoPedido, { estado: EstadoPedido; texto: string }>> = {
  pendiente: { estado: 'preparando', texto: 'Empezar' },
  preparando: { estado: 'listo', texto: 'Marcar listo' },
  listo: { estado: 'entregado', texto: 'Entregar' },
};

/** Vista del barista: pedidos activos por columna; se refresca sola cada 5 s. */
@Component({
  selector: 'app-barra',
  imports: [CurrencyPipe, DatePipe],
  template: `
    <h1>Barra</h1>
    @if (error()) { <p class="alerta">{{ error() }}</p> }
    <div class="columnas">
      @for (col of columnas(); track col.estado) {
        <section class="columna">
          <h2>{{ col.titulo }} <span class="badge">{{ col.pedidos.length }}</span></h2>
          @for (p of col.pedidos; track p.id) {
            <article class="tarjeta pedido" [class]="'estado-' + p.estado">
              <header>
                <b>#{{ p.id }} · {{ p.cliente }}</b>
                <time>{{ p.creado_en | date: 'HH:mm' }}</time>
              </header>
              <ul>
                @for (i of p.items; track i.producto_id) {
                  <li>{{ i.cantidad }} × {{ i.nombre }}</li>
                }
              </ul>
              @if (p.notas) { <p class="notas">📝 {{ p.notas }}</p> }
              <footer>
                <span>{{ p.total | currency: 'MXN' : 'symbol-narrow' }}</span>
                <span class="acciones">
                  @if (p.estado !== 'listo') {
                    <button class="secundario" [disabled]="ocupado() === p.id" (click)="mover(p, 'cancelado')">Cancelar</button>
                  }
                  <button class="primario" [disabled]="ocupado() === p.id" (click)="avanzar(p)">{{ siguiente(p).texto }}</button>
                </span>
              </footer>
            </article>
          } @empty {
            <p class="vacio">Sin pedidos</p>
          }
        </section>
      }
    </div>
  `,
})
export class Barra implements OnInit {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly pedidos = signal<Pedido[]>([]);
  protected readonly error = signal('');
  protected readonly ocupado = signal<number | null>(null);

  protected readonly columnas = computed(() => {
    // Los mas antiguos primero: se atienden en orden de llegada
    const activos = [...this.pedidos()].sort((a, b) => a.creado_en.localeCompare(b.creado_en));
    return [
      { estado: 'pendiente', titulo: 'Pendientes' },
      { estado: 'preparando', titulo: 'Preparando' },
      { estado: 'listo', titulo: 'Listos para entregar' },
    ].map((c) => ({ ...c, pedidos: activos.filter((p) => p.estado === c.estado) }));
  });

  ngOnInit(): void {
    this.cargar();
    const timer = setInterval(() => this.cargar(), 5000);
    this.destroyRef.onDestroy(() => clearInterval(timer));
  }

  protected siguiente(p: Pedido) {
    return SIGUIENTE[p.estado]!;
  }

  protected avanzar(p: Pedido): void {
    this.mover(p, this.siguiente(p).estado);
  }

  protected mover(p: Pedido, estado: EstadoPedido): void {
    this.ocupado.set(p.id);
    this.api.cambiarEstado(p.id, estado).subscribe({
      next: () => {
        this.ocupado.set(null);
        this.cargar();
      },
      error: (e) => {
        this.ocupado.set(null);
        this.error.set(mensajeError(e));
        this.cargar();
      },
    });
  }

  private cargar(): void {
    this.api.pedidos(true).subscribe({
      next: (p) => {
        this.pedidos.set(p);
        this.error.set('');
      },
      error: (e) => this.error.set(mensajeError(e)),
    });
  }
}
