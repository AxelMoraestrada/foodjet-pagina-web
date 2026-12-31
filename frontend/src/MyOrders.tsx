import { useEffect, useState } from "react";
import { online, payOnline } from "./Checkout";

type Order = { payment: string; paymentStatus: string; id: number; status: string; total: number; address: string; items: { name: string; quantity: number }[] };
const steps = ["recibido", "preparando", "en camino", "entregado"];

export function MyOrders({ token, onClose }: { token: string; onClose: () => void }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = () =>
      fetch("/api/orders/mine", { headers: { Authorization: `Bearer ${token}` } })
        .then(async (r) => {
          if (!r.ok) throw new Error(r.status === 401 ? "Tu sesión venció. Sal y vuelve a ingresar." : "");
          const list: Order[] = await r.json();
          setOrders(list);
          // Confirma con la pasarela los pagos en línea que siguen pendientes
          list.filter((o) => online.includes(o.payment) && o.paymentStatus === "pendiente")
            .forEach((o) => fetch(`/api/payments/sync/${o.id}`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }).catch(() => {}));
          setError("");
        })
        .catch((e) => setError(e.message || "No pudimos cargar tus pedidos."));
    load();
    const timer = setInterval(load, 10000); // actualiza el estado cada 10 segundos
    return () => clearInterval(timer);
  }, [token]);

  return (
    <div className="overlay">
      <aside aria-label="Mis pedidos">
        <button className="close" onClick={onClose}>Cerrar</button>
        <h2>Mis pedidos</h2>
        {error && <p role="alert">{error}</p>}
        {!orders && !error && <p>Cargando…</p>}
        {orders?.length === 0 && <p>Aún no tienes pedidos. Elige un plato del menú.</p>}
        {orders?.map((o) => (
          <article className="card" key={o.id}>
            <strong>Pedido #{o.id} · S/ {o.total.toFixed(2)}</strong>
            <span>{o.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}</span>
            <small>{o.address}</small>
            {online.includes(o.payment) && <span>Pago: {o.paymentStatus}</span>}
            {online.includes(o.payment) && o.paymentStatus !== "aprobado" && o.status !== "cancelado" && (
              <button className="primary" onClick={async () => {
                const url = await payOnline(token, o.id, o.payment);
                if (url) location.href = url;
                else setError("No pudimos abrir el pago. Inténtalo en unos minutos.");
              }}>Pagar ahora</button>
            )}
            {o.status === "cancelado" ? (
              <strong>Cancelado</strong>
            ) : (
              <ol className="track">
                {steps.map((s, i) => (
                  <li key={s} className={i <= steps.indexOf(o.status) ? "on" : ""} aria-current={s === o.status}>{s}</li>
                ))}
              </ol>
            )}
          </article>
        ))}
      </aside>
    </div>
  );
}
