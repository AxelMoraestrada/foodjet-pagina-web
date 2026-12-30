import { useEffect, useState, type FormEvent } from "react";

type Product = { id: number; name: string; description: string; price: number; image: string; category: string };
type Order = { id: number; customer: string; phone: string; address: string; payment: string; status: string; total: number; items: { name: string; quantity: number }[] };

const statuses = ["recibido", "preparando", "en camino", "entregado", "cancelado"];
const fields = [["name", "Nombre"], ["description", "Descripción"], ["category", "Categoría"], ["price", "Precio"], ["image", "Enlace de la imagen (https)"]] as const;

export function Admin({ token }: { token: string }) {
  const [tab, setTab] = useState<"orders" | "products">("orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [editing, setEditing] = useState<Partial<Product>>({});
  const [message, setMessage] = useState("");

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
    setOrders(await api("admin/orders"));
    setProducts(await api("products"));
  };
  const run = (action: () => Promise<unknown>) => {
    setMessage("");
    action().then(load).catch((e) => setMessage(e.message));
  };
  useEffect(() => run(async () => {}), []);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    run(async () => {
      await api(`admin/products${editing.id ? `/${editing.id}` : ""}`, "PUT", data);
      setEditing({});
    });
  }

  return (
    <main>
      <h1>Panel de administración</h1>
      <nav>
        <button aria-pressed={tab === "orders"} onClick={() => setTab("orders")}>Pedidos</button>
        <button aria-pressed={tab === "products"} onClick={() => setTab("products")}>Productos</button>
        <button onClick={() => run(async () => {})}>Actualizar</button>
      </nav>
      {message && <p role="alert">{message}</p>}
      {tab === "orders" && orders.map((o) => (
        <article className="card" key={o.id}>
          <strong>#{o.id} · {o.customer} · S/ {o.total.toFixed(2)}</strong>
          <span>{o.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}</span>
          <span>{o.address} · {o.phone} · {o.payment}</span>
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
    </main>
  );
}

function ConfirmDelete({ onConfirm }: { onConfirm: () => void }) {
  const [sure, setSure] = useState(false);
  return <button onClick={() => (sure ? onConfirm() : setSure(true))} onBlur={() => setSure(false)}>{sure ? "¿Seguro?" : "Eliminar"}</button>;
}
