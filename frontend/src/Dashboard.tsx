export type Stats = {
  sales: number; orders: number; average: number; customers: number; all: number;
  week: { date: string; total: number }[];
  top: { name: string; quantity: number }[];
  byStatus: [string, number][];
  payments: [string, number][];
};
const tiles = ["#c93c14", "#222120", "#0f766e", "#7c3aed"];

function Bars({ title, data }: { title: string; data: [string, number][] }) {
  const max = Math.max(1, ...data.map(([, n]) => n));
  return (
    <article className="card">
      <strong>{title}</strong>
      {!data.length && <p>Aún no hay datos.</p>}
      {data.map(([label, n]) => (
        <div key={label}>{label}: {n}<div className="bar" style={{ width: `${(n / max) * 100}%` }} /></div>
      ))}
    </article>
  );
}

export function Dashboard({ stats }: { stats: Stats }) {
  const max = Math.max(1, ...stats.week.map((d) => d.total));
  const x = (i: number) => 25 + i * 90;
  const y = (total: number) => 170 - (total / max) * 140;
  const line = stats.week.map((d, i) => `${x(i)},${y(d.total)}`).join(" ");
  const cards = [
    ["Ventas totales", `S/ ${stats.sales.toFixed(2)}`],
    ["Pedidos válidos", stats.orders],
    ["Ticket promedio", `S/ ${stats.average.toFixed(2)}`],
    ["Clientes que compraron", stats.customers],
  ];
  return (
    <>
      <div className="banner">¡Bienvenido! Tienes {stats.byStatus.find(([s]) => s === "recibido")?.[1] ?? 0} pedidos por atender.</div>
      <div className="stats">
        {cards.map(([label, value], i) => <div className="tile" style={{ background: tiles[i] }} key={label}>{label}<strong>{value}</strong></div>)}
      </div>
      <article className="card">
        <strong>Ventas de los últimos 7 días</strong>
        <svg viewBox="0 0 590 200" role="img" aria-label="Ventas por día">
          <polygon points={`${x(0)},170 ${line} ${x(6)},170`} fill="#f4592f" opacity=".18" />
          <polyline points={line} fill="none" stroke="#c93c14" strokeWidth="3" />
          {stats.week.map((d, i) => (
            <g key={d.date} fontSize="11" textAnchor="middle">
              <text x={x(i)} y={y(d.total) - 8}>{d.total ? `S/ ${d.total.toFixed(0)}` : ""}</text>
              <text x={x(i)} y="192">{d.date.slice(8)}/{d.date.slice(5, 7)}</text>
            </g>
          ))}
        </svg>
      </article>
    </>
  );
}

export function Reports({ stats }: { stats: Stats }) {
  return (
    <div className="charts">
      <Bars title="Productos más vendidos (unidades)" data={stats.top.map((p) => [p.name, p.quantity])} />
      <Bars title={`Pedidos por estado (${stats.all} en total)`} data={stats.byStatus} />
      <Bars title="Métodos de pago" data={stats.payments} />
    </div>
  );
}
