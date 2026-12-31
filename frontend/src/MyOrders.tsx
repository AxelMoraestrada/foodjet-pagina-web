import { useEffect, useState } from "react";

type Order = { id: number; status: string; total: number; address: string; items: { name: string; quantity: number }[] };
const steps = ["recibido", "preparando", "en camino", "entregado"];

export function MyOrders({ token, onClose }: { token: string; onClose: () => void }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = () =>
      fetch("/api/orders/mine", { headers: { Authorization: `Bearer ${token}` } })
        .then(async (r) => {
          if (!r.ok) throw new Error(r.status === 401 ? "Tu sesión venció. Sal y vuelve a ingresar." : "");
          setOrders(await r.json());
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
