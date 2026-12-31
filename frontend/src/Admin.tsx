import { Dashboard, Reports, type Stats } from "./Dashboard";
import { useEffect, useState, type FormEvent } from "react";

type Product = { id: number; name: string; description: string; price: number; image: string; category: string };
type Customer = { id: number; name: string; email: string; orders: number; spent: number };
type Order = { id: number; customer: string; phone: string; address: string; payment: string; paymentStatus: string; status: string; total: number; items: { name: string; quantity: number }[] };

const statuses = ["recibido", "preparando", "en camino", "entregado", "cancelado"];
const sections = [["summary", "Resumen"], ["orders", "Pedidos"], ["products", "Productos"], ["customers", "Clientes"], ["reports", "Reportes"]] as const;
const fields = [["name", "Nombre"], ["description", "Descripción"], ["category", "Categoría"], ["price", "Precio"], ["image", "Enlace de la imagen (https)"]] as const;

export function Admin({ token }: { token: string }) {
  const [tab, setTab] = useState<(typeof sections)[number][0]>("summary");
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Partial<Product>>({});
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [message, setMessage] = useState("");
  const [stats, setStats] = useState<Stats | null>(null);

  async function api(path: string, method = "GET", body?: unknown) {
    const response = await fetch(`/api/${path}`, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json();
    if (!response.ok) throw new Error(response.status === 401 ? "Tu sesión venció. Sal y vuelve a ingresar." : data.message);
    return data;
  }
  const load = async () => {
    setStats(await api("admin/stats"));
    setOrders(await api("admin/orders"));
    setProducts(await api("products"));
    setCustomers(await api("admin/customers"));
  };
  const run = (action: () => Promise<unknown>) => {
    setMessage("");
    action().then(load).catch((e) => setMessage(e.message));
  };
  useEffect(() => {
    run(async () => {});
    // Los pedidos nuevos aparecen solos
    const timer = setInterval(() => load().catch((e) => setMessage(e.message)), 10000);
    return () => clearInterval(timer);
  }, []);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    run(async () => {
      await api(`admin/products${editing.id ? `/${editing.id}` : ""}`, "PUT", data);
      setEditing({});
    });
  }

  return (
    <main className="admin">
      <nav className="side" aria-label="Panel">
        <strong>FoodJet Admin</strong>
        {sections.map(([id, label]) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}
      </nav>
      <section>
      <h1>{sections.find(([id]) => id === tab)![1]}</h1>
      {tab === "summary" && stats && <Dashboard stats={stats} />}
      {tab === "reports" && stats && <Reports stats={stats} />}
      {tab === "customers" && customers.map((c) => (
        <article className="card line" key={c.id}>
          <span>{c.name}<small>{c.email}</small></span>
          <span>{c.orders} pedidos · S/ {c.spent.toFixed(2)}</span>
        </article>
      ))}
      {tab === "customers" && !customers.length && <p>Aún no hay clientes registrados.</p>}
      {message && <p role="alert">{message}</p>}
      {tab === "orders" && orders.map((o) => (
        <article className="card" key={o.id}>
          <strong>#{o.id} · {o.customer} · S/ {o.total.toFixed(2)}</strong>
          <span>{o.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}</span>
          <span>{o.address} · {o.phone} · {o.payment}{["mercadopago", "stripe"].includes(o.payment) && ` (pago ${o.paymentStatus})`}</span>
          <label>Estado
            <select value={o.status} onChange={(e) => run(() => api(`admin/orders/${o.id}`, "PATCH", { status: e.target.value }))}>
              {statuses.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        </article>
      ))}
      {tab === "products" && (
        <>
          <form className="card" key={editing.id ?? "new"} onSubmit={save}>
            <strong>{editing.id ? "Editar producto" : "Nuevo producto"}</strong>
            {fields.map(([name, label]) => (
              <label key={name}>{label}
                <input name={name} required type={name === "price" ? "number" : "text"} step="0.01" defaultValue={editing[name]} />
              </label>
            ))}
            <button className="primary">Guardar</button>
            {editing.id && <button type="button" onClick={() => setEditing({})}>Cancelar</button>}
          </form>
          {products.map((p) => (
            <article className="card line" key={p.id}>
              <span>{p.name}<small>{p.category} · S/ {p.price.toFixed(2)}</small></span>
              <span className="qty">
                <button onClick={() => { setEditing(p); scrollTo(0, 0); }}>Editar</button>
                <ConfirmDelete onConfirm={() => run(() => api(`admin/products/${p.id}`, "DELETE"))} />
              </span>
            </article>
          ))}
        </>
      )}
      </section>
    </main>
  );
}

function ConfirmDelete({ onConfirm }: { onConfirm: () => void }) {
  const [sure, setSure] = useState(false);
  return <button onClick={() => (sure ? onConfirm() : setSure(true))} onBlur={() => setSure(false)}>{sure ? "¿Seguro?" : "Eliminar"}</button>;
}
