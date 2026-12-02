export interface Producto {
  id: number;
  nombre: string;
  categoria: string;
  precio: number;
  descripcion: string;
  disponible: boolean;
}

export type EstadoPedido = 'pendiente' | 'preparando' | 'listo' | 'entregado' | 'cancelado';

export interface PedidoItem {
  producto_id: number;
  nombre: string;
  precio_unitario: number;
  cantidad: number;
}

export interface Pedido {
  id: number;
  cliente: string;
  estado: EstadoPedido;
  total: number;
  notas: string;
  creado_en: string;
  actualizado_en: string;
  items: PedidoItem[];
}

export interface NuevoPedido {
  cliente: string;
  notas: string;
  items: { producto_id: number; cantidad: number }[];
}

export interface Resumen {
  activos: number;
  entregados_hoy: number;
  ventas_hoy: number;
}
