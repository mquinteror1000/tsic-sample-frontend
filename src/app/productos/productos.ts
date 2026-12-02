import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, mensajeError } from '../api.service';
import { Producto } from '../models';

/** Administracion sencilla del menu: alta, cambio de precio y disponibilidad. */
@Component({
  selector: 'app-productos',
  imports: [CurrencyPipe, FormsModule],
  template: `
    <h1>Productos</h1>
    @if (error()) { <p class="alerta">{{ error() }}</p> }

    <form class="tarjeta form-nuevo" (ngSubmit)="crear()">
      <h2>Nuevo producto</h2>
      <input [(ngModel)]="nuevo.nombre" name="nombre" placeholder="Nombre" required maxlength="60" />
      <input [(ngModel)]="nuevo.categoria" name="categoria" placeholder="Categoría" required list="categorias" maxlength="40" />
      <datalist id="categorias">
        @for (c of categorias(); track c) { <option [value]="c"></option> }
      </datalist>
      <input [(ngModel)]="nuevo.precio" name="precio" type="number" min="0" step="0.5" placeholder="Precio" required />
      <input [(ngModel)]="nuevo.descripcion" name="descripcion" placeholder="Descripción (opcional)" maxlength="200" />
      <button class="primario" type="submit" [disabled]="!nuevo.nombre.trim() || !nuevo.categoria.trim() || nuevo.precio === null">Agregar</button>
    </form>

    <table class="tarjeta tabla">
      <thead>
        <tr><th>Producto</th><th>Categoría</th><th>Precio</th><th>Disponible</th></tr>
      </thead>
      <tbody>
        @for (p of productos(); track p.id) {
          <tr [class.agotado]="!p.disponible">
            <td><b>{{ p.nombre }}</b><br /><small>{{ p.descripcion }}</small></td>
            <td>{{ p.categoria }}</td>
            <td>
              @if (editando() === p.id) {
                <input #precio type="number" min="0" step="0.5" [value]="p.precio" class="precio-input"
                       (keydown.enter)="guardarPrecio(p, precio.value)" (keydown.escape)="editando.set(null)" />
                <button class="mini" (click)="guardarPrecio(p, precio.value)">✓</button>
              } @else {
                <button class="enlace" (click)="editando.set(p.id)" title="Editar precio">
                  {{ p.precio | currency: 'MXN' : 'symbol-narrow' }}
                </button>
              }
            </td>
            <td>
              <label class="switch">
                <input type="checkbox" [checked]="p.disponible" (change)="actualizar(p, { disponible: !p.disponible })" />
                {{ p.disponible ? 'Sí' : 'Agotado' }}
              </label>
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class Productos implements OnInit {
  private readonly api = inject(ApiService);

  protected readonly productos = signal<Producto[]>([]);
  protected readonly categorias = signal<string[]>([]);
  protected readonly editando = signal<number | null>(null);
  protected readonly error = signal('');
  protected nuevo = this.vacio();

  ngOnInit(): void {
    this.cargar();
  }

  protected crear(): void {
    this.api
      .crearProducto({
        nombre: this.nuevo.nombre.trim(),
        categoria: this.nuevo.categoria.trim(),
        precio: Number(this.nuevo.precio),
        descripcion: this.nuevo.descripcion.trim(),
        disponible: true,
      })
      .subscribe({
        next: () => {
          this.nuevo = this.vacio();
          this.cargar();
        },
        error: (e) => this.error.set(mensajeError(e)),
      });
  }

  protected guardarPrecio(p: Producto, valor: string): void {
    const precio = Number(valor);
    if (valor === '' || !Number.isFinite(precio) || precio < 0) {
      this.error.set('Precio inválido');
      return;
    }
    this.actualizar(p, { precio });
  }

  protected actualizar(p: Producto, cambios: Partial<Producto>): void {
    this.api.actualizarProducto(p.id, cambios).subscribe({
      next: (act) => {
        this.productos.update((l) => l.map((x) => (x.id === act.id ? act : x)));
        this.editando.set(null);
        this.error.set('');
      },
      error: (e) => {
        this.error.set(mensajeError(e));
        this.cargar();
      },
    });
  }

  private cargar(): void {
    this.api.productos().subscribe({
      next: (l) => {
        this.productos.set(l);
        this.categorias.set([...new Set(l.map((p) => p.categoria))]);
      },
      error: (e) => this.error.set(mensajeError(e)),
    });
  }

  private vacio() {
    return { nombre: '', categoria: '', precio: null as number | null, descripcion: '' };
  }
}
