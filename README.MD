# FoodJet

Aplicación web *full stack* de delivery: tienda, carrito, pedidos con seguimiento y panel de administración. Los pagos en línea funcionan en modo de prueba.

**Demo en línea:** [foodjet-demo.onrender.com](https://foodjet-demo.onrender.com)

> Demo de portafolio: no se realizan cobros ni entregas. Usa datos inventados y nunca ingreses una tarjeta real.
> Está en el plan gratuito de Render, así que la primera carga puede tardar un poco.

## Cómo probar los pagos

- **Stripe:** tarjeta `4242 4242 4242 4242`, cualquier fecha futura y CVC `123`.
- **Mercado Pago:** necesitas una cuenta de prueba.

---

![Arquitectura General del Sistema - FoodJet](./docs/arquitecturaa.jpeg)
## Flujo operativo

FoodJet integra el recorrido completo del cliente (desde el acceso hasta el seguimiento del pedido) y la gestión administrativa del negocio:

1. **Acceso:** el usuario inicia sesión con correo electrónico o mediante su cuenta de Google (roles de usuario y administrador).
2. **Catálogo:** explora el menú servido desde la API REST y PostgreSQL.
3. **Checkout:** arma el pedido en el carrito y acepta los términos legales.
4. **Selección de pago:** elige pago al recibir (efectivo, Yape, Plin o tarjeta con POS), **Mercado Pago** o **Stripe** (patrón *Strategy*).
5. **Confirmación:** el pedido y el estado del pago se registran en PostgreSQL mediante Drizzle ORM.
6. **Mis pedidos:** el cliente da seguimiento al estado de su compra (si aún no llegó el *webhook*, consulta el estado directamente a la pasarela).
7. **Panel de administración:** gestión de productos, pedidos y clientes.
8. **Dashboard:** visualización del resumen de ventas, métricas y reportes.

![Flujo Operativo de FoodJet](./docs/flujoo.jpeg)

## Funciones

- Registro con correo o Google, con roles de usuario y administrador.
- Pago al recibir (efectivo, Yape, Plin o POS), con Mercado Pago o con Stripe.
- Seguimiento del pedido: recibido, preparando, en camino y entregado (o cancelado).
- Panel con resumen de ventas, pedidos, productos, clientes y reportes.
- Términos, Política de Privacidad y de Cookies (borradores).

## Tecnologías

- **Frontend:** React, TypeScript, Vite (servido con Nginx)
- **Backend:** Node.js, Express
- **Base de datos:** PostgreSQL, Drizzle
- **Infraestructura y CI:** Docker, GitHub Actions
- **Despliegue de la demo:** Render (una sola imagen con la web y la API)

## Pagos

Cada pasarela implementa el mismo contrato (**patrón Strategy**):

- **Idempotencia:** un doble clic reutiliza el pago pendiente y cada evento se procesa una sola vez.
- **Estados:** un aviso atrasado no revierte un pago aprobado.
- **Sin webhook:** «Mis pedidos» consulta el estado a la pasarela.
- **Estado de pruebas:** el webhook de Stripe se probó con Stripe CLI. El de Mercado Pago está implementado, pero falta probarlo con una URL pública.

## Cómo ejecutarlo

1. Instala Docker Desktop y Git.
2. Copia `.env.example` como `.env` y completa las claves (solo de prueba).
3. Ejecuta:
   ```bash
   docker compose up --build
   ```
4. Abre [http://localhost:8080](http://localhost:8080).

### Webhooks de Stripe en local

```bash
docker compose --profile stripe up stripe
```

Luego copia el valor `whsec_` en tu archivo `.env`.

## Despliegue

La demo usa `render.yaml` y `Dockerfile.render`, que publican la rama `main`. Las variables secretas, como `DATABASE_URL` y las claves de prueba, se configuran en Render y no se suben al repositorio.

## Pruebas

GitHub Actions comprueba que la aplicación arranca y ejecuta las pruebas de pagos en cada Pull Request.

## Ramas

- **`main`**: estable
- **`develop`**: integración
- **`feature/*`**: cada mejora

## Estructura

```text
├── frontend/              React + Vite, servido con Nginx
├── backend/
│   ├── src/routes/        autenticación, productos, pedidos y administración
│   ├── src/payments/      contrato, pasarelas, servicio y webhooks
│   ├── src/db/            esquema y carga inicial
│   ├── drizzle/           migraciones
│   └── tests/             pruebas de pagos
├── .github/workflows/     integración continua
├── docs/                  imágenes de arquitectura y flujo
├── compose.yaml           entorno local
├── Dockerfile.render      imagen única para la demo
└── render.yaml            configuración de Render
```

## Variables de entorno

| Variable | Uso |
| :--- | :--- |
| `DATABASE_URL` | Conexión a PostgreSQL (en Render) |
| `JWT_SECRET` | Obligatoria, mínimo 32 caracteres |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Crean el administrador |
| `GOOGLE_CLIENT_ID` | Inicio de sesión con Google |
| `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` | Mercado Pago (prueba) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe (prueba) |
| `APP_URL` | Dirección pública, para el regreso desde la pasarela |

## API principal

| Ruta | Descripción |
| :--- | :--- |
| `GET /api/products` | Menú |
| `POST /api/auth/register`, `login`, `google` | Acceso |
| `POST /api/orders`, `GET /api/orders/mine` | Pedidos del usuario |
| `POST /api/payments/checkout` | Inicia un pago en línea |
| `POST /api/webhooks/:provider` | Avisos de las pasarelas |
| `/api/admin/*` | Solo administrador |

## Seguridad

Contraseñas con **bcrypt**, roles validados en el servidor, precios calculados desde la base de datos y firmas verificadas en los webhooks.
