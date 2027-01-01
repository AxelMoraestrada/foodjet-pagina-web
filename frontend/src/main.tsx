import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Admin } from "./Admin";
import { MyOrders } from "./MyOrders";
import { LegalFooter } from "./Legal";
import { Auth, type Session } from "./Auth";
import { Checkout } from "./Checkout";
import "./styles.css";

type Product = { id: number; name: string; description: string; price: number; image: string; category: string };
type Cart = Record<number, number>;

const soles = (n: number) => `S/ ${n.toFixed(2)}`;

function loadCart(): Cart {
  try { return JSON.parse(localStorage.getItem("cart") ?? "{}") ?? {}; } catch { return {}; }
}

function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [status, setStatus] = useState("Cargando el menú…");
  const [category, setCategory] = useState("Todo");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Cart>(loadCart);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"cart" | "checkout">("cart");
  const [done, setDone] = useState("");
  const [session, setSession] = useState<Session | null>(() => {
    try { return JSON.parse(sessionStorage.getItem("session") ?? "null"); } catch { return null; }
  });
  const [auth, setAuth] = useState(false);
  const [history, setHistory] = useState(false);
  const saveSession = (value: Session | null) => {
    if (value) sessionStorage.setItem("session", JSON.stringify(value));
    else sessionStorage.removeItem("session");
    setSession(value);
    setAuth(false);
  };

  useEffect(() => {
    fetch("/api/products")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => { setProducts(data); setStatus(""); })
      .catch(() => setStatus("No pudimos cargar el menú. Recarga la página."));
  }, []);
  useEffect(() => localStorage.setItem("cart", JSON.stringify(cart)), [cart]);

  const isAdmin = session?.user.role === "admin";
  const change = (id: number, delta: number) =>
    setCart((current) => {
      const next = { ...current, [id]: (current[id] ?? 0) + delta };
      if (next[id] <= 0) delete next[id];
      return next;
    });

  const items = products.filter((p) => cart[p.id]);
  const count = items.reduce((sum, p) => sum + cart[p.id], 0);
  const total = items.reduce((sum, p) => sum + p.price * cart[p.id], 0);
  const categories = ["Todo", ...new Set(products.map((p) => p.category))];
  const visible = products.filter(
    (p) => (category === "Todo" || p.category === category) && p.name.toLowerCase().includes(search.toLowerCase()),
  );

  const quantity = (p: Product) => (
    <div className="qty">
      <button onClick={() => change(p.id, -1)} aria-label={`Quitar un ${p.name}`}>−</button>
      <span>{cart[p.id]}</span>
      <button onClick={() => change(p.id, 1)} aria-label={`Agregar un ${p.name}`}>+</button>
    </div>
  );

  return (
    <>
      <div className="demo">Demo de portafolio: no se realizan cobros ni entregas. Usa datos inventados.</div>
      <header>
        <img src="/logo.png" alt="FoodJet" />
        {!isAdmin && <input type="search" placeholder="¿Qué quieres comer?" aria-label="Buscar un plato" value={search} onChange={(e) => setSearch(e.target.value)} />}
        {session && !isAdmin && <button onClick={() => setHistory(true)}>Mis pedidos</button>}
        {session ? (
          <button onClick={() => saveSession(null)}>Salir ({session.user.name}{session.user.role === "admin" && ", admin"})</button>
        ) : (
          <button onClick={() => setAuth(true)}>Ingresar</button>
        )}
        {!isAdmin && <button className="cart-button" onClick={() => { setOpen(true); setStep("cart"); setDone(""); }}>Carrito ({count})</button>}
      </header>
      {session && isAdmin ? <Admin token={session.token} /> : <main>
        <section className="promo">
          <h1>Tu antojo, volando a tu puerta</h1>
          <p>Delivery a S/ 5.00 en Lima</p>
        </section>
        <nav aria-label="Categorías">
          {categories.map((c) => (
            <button key={c} aria-pressed={c === category} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </nav>
        {status && <p>{status}</p>}
        {!status && !visible.length && <p>No hay platos con esa búsqueda. Prueba otro nombre o categoría.</p>}
        <ul className="menu">
          {visible.map((p) => (
            <li key={p.id}>
              <img src={p.image} alt="" loading="lazy" />
              <div>
                <h2>{p.name}</h2>
                <p>{p.description}</p>
                <footer>
                  <strong>{soles(p.price)}</strong>
                  {cart[p.id] ? quantity(p) : <button className="add" onClick={() => change(p.id, 1)}>Agregar</button>}
                </footer>
              </div>
            </li>
          ))}
        </ul>
      </main>}
      {!isAdmin && !!count && !open && (
        <button className="floating" onClick={() => { setOpen(true); setStep("cart"); setDone(""); }}>
          <span>Ver carrito ({count})</span><span>{soles(total)}</span>
        </button>
      )}
      {!isAdmin && open && (
        <div className="overlay" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <aside aria-label="Carrito">
            <button className="close" onClick={() => setOpen(false)}>Cerrar</button>
            <h2>{done ? "Pedido recibido" : step === "cart" ? "Tu pedido" : "Finalizar compra"}</h2>
            {done && <p>{done}</p>}
            {!done && !items.length && <p>Tu carrito está vacío. Agrega un plato del menú.</p>}
            {!done && !!items.length && (
              <>
                {step === "cart" && items.map((p) => (
                  <div className="line" key={p.id}>
                    <span>{p.name}<small>{soles(p.price * cart[p.id])}</small></span>{quantity(p)}
                  </div>
                ))}
                <dl>
                  <dt>Productos</dt><dd>{soles(total)}</dd>
                  <dt>Delivery</dt><dd>{soles(5)}</dd>
                  <dt>Total</dt><dd>{soles(total + 5)}</dd>
                </dl>
                {step === "cart"
                  ? <button className="primary" onClick={() => (session ? setStep("checkout") : setAuth(true))}>Continuar compra</button>
                  : <Checkout token={session?.token ?? ""} onExpired={() => { saveSession(null); setStep("cart"); setAuth(true); }} cart={cart} onBack={() => setStep("cart")} onDone={(message) => { setDone(message); setCart({}); }} />}
              </>
            )}
          </aside>
        </div>
      )}
      {history && session && !isAdmin && <MyOrders token={session.token} onClose={() => setHistory(false)} />}
      <LegalFooter />
      {auth && <Auth onLogin={saveSession} onClose={() => setAuth(false)} />}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
