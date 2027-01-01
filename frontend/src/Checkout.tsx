import { useState, type FormEvent } from "react";

const payments = [
  ["mercadopago", "Pagar en línea con Mercado Pago"],
  ["stripe", "Pagar con tarjeta (Stripe)"],
  ["efectivo", "Efectivo al recibir"],
  ["yape", "Yape al recibir"],
  ["plin", "Plin al recibir"],
  ["tarjeta", "Tarjeta con POS al recibir"],
];
const fields = [
  { name: "customer", label: "Nombre completo", autoComplete: "name" },
  { name: "phone", label: "Celular (9 dígitos)", autoComplete: "tel-national", pattern: "9[0-9]{8}", inputMode: "numeric" as const },
  { name: "address", label: "Dirección de entrega", autoComplete: "street-address" },
  { name: "reference", label: "Referencia (opcional)", required: false },
];

export const online = ["mercadopago", "stripe"];

export async function payOnline(token: string, orderId: number, provider: string): Promise<string | null> {
  const response = await fetch("/api/payments/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, "Idempotency-Key": `${provider}-${orderId}-${Date.now()}` },
    body: JSON.stringify({ orderId, provider }),
  });
  return response.ok ? (await response.json()).url : null;
}

type Props = { token: string; onExpired: () => void; cart: Record<number, number>; onBack: () => void; onDone: (message: string) => void };

export function Checkout({ token, onExpired, cart, onBack, onDone }: Props) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setError("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const items = Object.entries(cart).map(([id, quantity]) => ({ id: Number(id), quantity }));
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...data, items }),
      });
      if (response.status === 401) return onExpired();
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      const provider = String(data.payment);
      if (online.includes(provider)) {
        const url = await payOnline(token, result.id, provider);
        onDone(url ? "Te llevamos a la página de pago…" : `Tu pedido #${result.id} quedó registrado. Págalo desde Mis pedidos.`);
        if (url) location.href = url;
        return;
      }
      onDone(`Tu pedido #${result.id} por S/ ${result.total.toFixed(2)} quedó registrado.`);
    } catch {
      setError("No se pudo enviar el pedido. Revisa tus datos e inténtalo de nuevo.");
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit}>
      {fields.map(({ label, ...props }) => (
        <label key={props.name}>{label}<input required {...props} /></label>
      ))}
      <fieldset>
        <legend>Método de pago</legend>
        {payments.map(([value, label], i) => (
          <label className="option" key={value}>
            <input type="radio" name="payment" value={value} defaultChecked={i === 0} />{label}
          </label>
        ))}
      </fieldset>
      <small>Para probar sin dinero real, elige Stripe y usa la tarjeta 4242 4242 4242 4242, una fecha futura y CVC 123. Nunca ingreses una tarjeta real. Mercado Pago necesita una cuenta de prueba.</small>
      {error && <p role="alert">{error}</p>}
      <small>Usaremos tu nombre, celular y dirección solo para gestionar y entregar este pedido. Al confirmar, aceptas los Términos y Condiciones.</small>
      <button className="primary" disabled={sending}>{sending ? "Enviando…" : "Confirmar pedido"}</button>
      <button type="button" onClick={onBack}>Volver al carrito</button>
    </form>
  );
}
