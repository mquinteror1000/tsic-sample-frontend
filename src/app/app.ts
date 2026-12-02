import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ApiService } from './api.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CurrencyPipe],
  template: `
    <header class="topbar">
      <a class="marca" routerLink="/menu">☕ Cafetería TSIC <small>demo</small></a>
      <nav>
        <a routerLink="/menu" routerLinkActive="activo">Menú</a>
        <a routerLink="/barra" routerLinkActive="activo">Barra</a>
        <a routerLink="/productos" routerLinkActive="activo">Productos</a>
      </nav>
      @if (api.resumen(); as r) {
        <div class="kpis">
          <span><b>{{ r.activos }}</b> activos</span>
          <span><b>{{ r.entregados_hoy }}</b> entregados hoy</span>
          <span><b>{{ r.ventas_hoy | currency: 'MXN' : 'symbol-narrow' }}</b> vendido hoy</span>
        </div>
      }
    </header>
    <main class="contenido">
      <router-outlet />
    </main>
  `,
})
export class App implements OnInit {
  protected readonly api = inject(ApiService);

  ngOnInit(): void {
    this.api.refrescarResumen();
  }
}
