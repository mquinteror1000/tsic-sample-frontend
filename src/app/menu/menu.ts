import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, mensajeError } from '../api.service';
import { Pedido, Producto } from '../models';

interface LineaCarrito {
  producto: Producto;
  cantidad: number;
}

/** Vista del cliente/mostrador: elegir productos del menu y enviar el pedido. */
@Component({
  selector: 'app-menu',
  imports: [CurrencyPipe, FormsModule],
  template: `
    <div class="layout-menu">
      <section>
        <h1>Menú</h1>
        @if (error()) { <p class="alerta">{{ error() }}</p> }
        @for (grupo of categorias(); track grupo.categoria) {
          <h2>{{ grupo.categoria }}</h2>
          <div class="grid-productos">
            @for (p of grupo.productos; track p.id) {
              <button class="tarjeta producto" (click)="agregar(p)">
                <span class="nombre">{{ p.nombre }}</span>
                <span class="desc">{{ p.descripcion }}</span>
                <span class="precio">{{ p.precio | currency: 'MXN' : 'symbol-narrow' }}</span>
              </button>
            }
          </div>
        } @empty {
          @if (!cargando()) { <p class="vacio">No hay productos disponibles.</p> }
        }
      </section>

      <aside class="tarjeta carrito">
        <h2>Tu pedido</h2>
        @for (l of carrito(); track l.producto.id) {
          <div class="linea">
            <span>{{ l.producto.nombre }}</span>
            <span class="cantidad">
              <button class="mini" (click)="cambiar(l.producto.id, -1)" aria-label="Quitar uno">−</button>
              {{ l.cantidad }}
              <button class="mini" (click)="cambiar(l.producto.id, 1)" aria-label="Agregar uno">+</button>
            </span>
            <span>{{ l.producto.precio * l.cantidad | currency: 'MXN' : 'symbol-narrow' }}</span>
          </div>
        } @empty {
          <p class="vacio">Toca un producto para agregarlo.</p>
        }
        <div class="total">
          <span>Total</span>
          <b>{{ total() | currency: 'MXN' : 'symbol-narrow' }}</b>
        </div>
        <label>Nombre del cliente
          <input [(ngModel)]="cliente" name="cliente" placeholder="Ej. Ana" maxlength="60" />
        </label>
        <label>Notas
          <input [(ngModel)]="notas" name="notas" placeholder="Ej. leche deslactosada" maxlength="200" />
        </label>
        <button class="primario" [disabled]="!carrito().length || !cliente.trim() || enviando()" (click)="enviar()">
          {{ enviando() ? 'Enviando…' : 'Enviar pedido' }}
        </button>
        @if (confirmado(); as c) {
          <p class="exito">Pedido #{{ c.id }} enviado a la barra. ¡Gracias, {{ c.cliente }}!</p>
        }
      </aside>
    </div>
  `,
})
export class Menu implements OnInit {
  private readonly api = inject(ApiService);

  protected readonly productos = signal<Producto[]>([]);
  protected readonly carrito = signal<LineaCarrito[]>([]);
  protected readonly cargando = signal(true);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  protected readonly confirmado = signal<Pedido | null>(null);
  protected cliente = '';
  protected notas = '';

  protected readonly categorias = computed(() => {
    const grupos = new Map<string, Producto[]>();
    for (const p of this.productos()) {
      grupos.set(p.categoria, [...(grupos.get(p.categoria) ?? []), p]);
    }
    return [...grupos].map(([categoria, productos]) => ({ categoria, productos }));
  });

  protected readonly total = computed(() =>
    this.carrito().reduce((s, l) => s + l.producto.precio * l.cantidad, 0),
  );

  ngOnInit(): void {
    this.api.productos(true).subscribe({
      next: (p) => {
        this.productos.set(p);
        this.cargando.set(false);
      },
      error: (e) => {
        this.error.set(mensajeError(e));
        this.cargando.set(false);
      },
    });
  }

  protected agregar(p: Producto): void {
    this.confirmado.set(null);
    this.carrito.update((c) =>
      c.some((l) => l.producto.id === p.id)
        ? c.map((l) => (l.producto.id === p.id ? { ...l, cantidad: l.cantidad + 1 } : l))
        : [...c, { producto: p, cantidad: 1 }],
    );
  }

  protected cambiar(id: number, delta: number): void {
    this.carrito.update((c) =>
      c
        .map((l) => (l.producto.id === id ? { ...l, cantidad: l.cantidad + delta } : l))
        .filter((l) => l.cantidad > 0),
    );
  }

  protected enviar(): void {
    this.enviando.set(true);
    this.error.set('');
    this.api
      .crearPedido({
        cliente: this.cliente.trim(),
        notas: this.notas.trim(),
        items: this.carrito().map((l) => ({ producto_id: l.producto.id, cantidad: l.cantidad })),
      })
      .subscribe({
        next: (pedido) => {
          this.confirmado.set(pedido);
          this.carrito.set([]);
          this.cliente = '';
          this.notas = '';
          this.enviando.set(false);
        },
        error: (e) => {
          this.error.set(mensajeError(e));
          this.enviando.set(false);
        },
      });
  }
}
