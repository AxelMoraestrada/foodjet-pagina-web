# FoodJet

Aplicación web full stack de delivery: tienda, carrito, pedidos con seguimiento y panel de administración. Los pagos en línea funcionan **en modo de prueba**.

## Funciones
- Registro con correo o Google, con roles de usuario y administrador.
- Pago al recibir, con Mercado Pago o con Stripe.
- Panel con resumen de ventas, pedidos, productos, clientes y reportes.
- Términos, Política de Privacidad y de Cookies (borradores).

## Tecnologías
React, TypeScript, Vite · Node.js, Express · PostgreSQL, Drizzle · Docker · GitHub Actions

## Pagos

Cada pasarela implementa el mismo contrato (patrón Strategy).

```mermaid
sequenceDiagram
    participant C as Cliente
    participant F as FoodJet
    participant P as Pasarela
    C->>F: Crea el pedido
    F->>P: Crea el checkout (monto calculado en el servidor)
    C->>P: Paga en la página de la pasarela
    P-->>F: Webhook firmado
    F->>P: Consulta el estado real
    F->>F: Valida monto y moneda, actualiza en una transacción
```

- **Idempotencia:** un doble clic reutiliza el pago pendiente y cada evento se procesa una sola vez.
- **Estados:** un aviso atrasado no revierte un pago aprobado.
- **Sin webhook:** "Mis pedidos" consulta el estado a la pasarela.
- El webhook de Stripe se probó con Stripe CLI. El de Mercado Pago está implementado, pero falta probarlo con una URL pública.

## Cómo ejecutarlo
1. Instala Docker Desktop y Git.
2. Copia `.env.example` como `.env` y completa las claves (solo de prueba).
3. Ejecuta `docker compose up --build`.
4. Abre http://localhost:8080.

Webhooks de Stripe en local: `docker compose --profile stripe up stripe` y copia el `whsec_` en `.env`.

## Pruebas
GitHub Actions comprueba que la aplicación arranca y ejecuta las pruebas de pagos en cada Pull Request.

## Ramas
`main` (estable) · `develop` (integración) · `feature/*` (cada mejora)

## Estructura
```
├── frontend/              React + Vite, servido con Nginx
├── backend/
│   ├── src/routes/        autenticación, productos, pedidos y administración
│   ├── src/payments/      contrato, pasarelas, servicio y webhooks
│   ├── src/db/            esquema y carga inicial
│   ├── drizzle/           migraciones
│   └── tests/             pruebas de pagos
├── .github/workflows/     integración continua
└── compose.yaml
```

## Variables de entorno
| Variable | Uso |
|---|---|
| `JWT_SECRET` | Obligatoria, mínimo 32 caracteres |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Crean el administrador |
| `GOOGLE_CLIENT_ID` | Inicio de sesión con Google |
| `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` | Mercado Pago (prueba) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe (prueba) |
| `APP_URL` | Dirección pública, para el regreso desde la pasarela |

## API principal
| Ruta | Descripción |
|---|---|
| `GET /api/products` | Menú |
| `POST /api/auth/register`, `login`, `google` | Acceso |
| `POST /api/orders`, `GET /api/orders/mine` | Pedidos del usuario |
| `POST /api/payments/checkout` | Inicia un pago en línea |
| `POST /api/webhooks/:provider` | Avisos de las pasarelas |
| `/api/admin/*` | Solo administrador |

## Seguridad
Contraseñas con bcrypt, roles validados en el servidor, precios calculados desde la base de datos y firmas verificadas en los webhooks.

## Pendiente
- Publicar la demo con HTTPS y claves fuertes.
- Probar el webhook de Mercado Pago.
- Completar y revisar los textos legales, y el Libro de Reclamaciones.
