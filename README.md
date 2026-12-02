# Cafetería TSIC · Demo (frontend)

Interfaz Angular 21 de la cafetería de demostración que corre en `proyecto-test`
y se publica en https://sample.cafetsic.com.

## Vistas

| Ruta | Para quién | Qué hace |
|---|---|---|
| `/menu` | Mostrador / cliente | Arma un pedido con los productos disponibles y lo envía |
| `/barra` | Barista | Pedidos activos en columnas: pendiente → preparando → listo → entregado (se refresca cada 5 s) |
| `/productos` | Encargado | Alta de productos, cambio de precio y disponibilidad |

## Desarrollo local

```bash
npm ci
npm start            # proxy /api -> https://sample.cafetsic.com (backend de proyecto-test)
npm run start:local  # proxy /api -> http://localhost:5000 (backend corriendo en local)
```

## Despliegue

Un push a `main` dispara el pipeline de Tekton `build-and-update-gitops`: kaniko construye
el `Containerfile` (Node build + nginx), publica `docker.io/mquinteror1000/tsic-sample-frontend:<commit>`
y actualiza `frontend-deployment.yaml` en `tsic-sample-gitops`; Argo CD lo sincroniza.

En el contenedor, nginx sirve los estáticos y reenvía `/api/` a `tsic-sample-backend-svc:5000`.
