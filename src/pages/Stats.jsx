import { useState } from 'react';
import { Icon, Page, catLabel, money, useLoad } from '../ui';

const sum = (list) => list.reduce((s, x) => s + x.amount, 0);
const count = (list, ...st) => list.filter((x) => st.includes(x.status)).length;
const REV = ['confirmed', 'completed'];

// confirmed/completed bookings + completed custom requests
const revenueEvents = (bookings, requests) => [
  ...bookings.filter((b) => REV.includes(b.status))
    .map((b) => ({ category: b.package?.category, amount: Number(b.package?.price) || 0, date: new Date(b.createdAt) })),
  ...requests.filter((r) => r.status === 'completed')
    .map((r) => ({ category: r.eventType, amount: Number(r.budget) || 0, date: new Date(r.createdAt) })),
];

export function Dashboard() {
  const state = useLoad('/bookings', '/custom-requests', '/reviews');
  const [b = [], r = [], rv = []] = state.data ?? [];
  const items = [
    ['Total Revenue', money(sum(revenueEvents(b, r))), 'payments', 'accent'],
    ['Total Bookings', b.length, 'calendar_today', 'primary'],
    ['Pending Bookings', count(b, 'pending'), 'hourglass_empty', 'warning'],
    ['Custom Requests', r.length, 'request_quote', 'primary'],
    ['Average Rating', rv.length ? (rv.reduce((s, x) => s + x.rating, 0) / rv.length).toFixed(1) : '—', 'star_border', 'accent'],
    ['Total Reviews', rv.length, 'reviews', 'primary'],
  ];
  return (
    <Page title="Dashboard" sub="A quick look at how the business is doing" gap={20} state={state}>
      <div className="kpis">
        {items.map(([label, value, icon, c]) => (
          <div className="card kpi" key={label}>
            <div className="ico" style={{ '--c': `var(--${c})` }}><Icon name={icon} /></div>
            <b>{value}</b><span className="muted">{label}</span>
          </div>
        ))}
      </div>
    </Page>
  );
}

// start of the day / week (Monday) / month that holds d
const bucket = (d, range) => new Date(d.getFullYear(), d.getMonth(),
  range === 'monthly' ? 1 : range === 'weekly' ? d.getDate() - ((d.getDay() + 6) % 7) : d.getDate());

function trend(events, range) {
  const size = { daily: 14, weekly: 8, monthly: 6 }[range];
  const start = bucket(new Date(), range);
  return Array.from({ length: size }, (_, i) => {
    const back = size - 1 - i;
    const d = range === 'monthly'
      ? new Date(start.getFullYear(), start.getMonth() - back, 1)
      : new Date(start.getFullYear(), start.getMonth(), start.getDate() - back * (range === 'weekly' ? 7 : 1));
    return {
      label: range === 'monthly' ? d.toLocaleString('en', { month: 'short' }) : `${d.getDate()}/${d.getMonth() + 1}`,
      amount: sum(events.filter((e) => bucket(e.date, range).getTime() === d.getTime())),
    };
  });
}

const fmtK = (v) => (v >= 1e5 ? `৳${(v / 1e5).toFixed(1)}L` : v >= 1e3 ? `৳${(v / 1e3).toFixed(1)}k` : `৳${v.toFixed(0)}`);

function Bars({ data }) {
  const max = Math.max(0, ...data.map((p) => p.amount));
  return (
    <div className="bars">
      {data.map((p, i) => (
        <div key={i}>
          {p.amount > 0 && <small>{fmtK(p.amount)}</small>}
          <i className={p.amount > 0 ? 'on' : ''} style={{ height: 128 * (max ? p.amount / max : 0) + (p.amount > 0 ? 4 : 2) }} />
          <span>{p.label}</span>
        </div>
      ))}
    </div>
  );
}

const Meter = ({ label, right, ratio, color }) => (
  <div className="m">
    <div><span>{label}</span><b>{right}</b></div>
    <div className="bar"><b style={{ width: `${Math.min(1, ratio) * 100}%`, background: color }} /></div>
  </div>
);
const Card = ({ title, children }) => <div className="card flat"><h2>{title}</h2>{children}</div>;
const Empty = ({ text }) => <p className="muted" style={{ padding: '10px 0' }}>{text}</p>;

export function Analytics() {
  const state = useLoad('/bookings', '/custom-requests', '/categories');
  const [range, setRange] = useState('daily');
  const [b = [], r = [], cats = []] = state.data ?? [];
  const events = revenueEvents(b, r);

  const pk = {};
  for (const x of b) {
    if (!x.package) continue;
    const p = (pk[x.package.id] ??= { title: x.package.title || '-', n: 0, rev: 0 });
    p.n++;
    if (REV.includes(x.status)) p.rev += Number(x.package.price) || 0;
  }
  const top = Object.values(pk).sort((a, z) => z.n - a.n).slice(0, 5);
  const byCat = {};
  for (const e of events) if (e.category) byCat[e.category] = (byCat[e.category] || 0) + e.amount;
  const topCats = Object.entries(byCat).sort((a, z) => z[1] - a[1]).slice(0, 6);
  const max = topCats[0]?.[1] ?? 0;

  const status = (list, rows) => rows.map(([label, color, ...st]) => {
    const n = count(list, ...st);
    return <Meter key={label} label={label} right={n} ratio={list.length ? n / list.length : 0} color={`var(--${color})`} />;
  });

  return (
    <Page title="Analytics" gap={16} tall state={state}
      action={<button className="icon" title="Refresh" onClick={state.reload}><Icon name="refresh" /></button>}>
      <div className="card flat" style={{ marginBottom: 20 }}>
        <div className="between">
          <h2>Revenue Trend</h2>
          <div className="rng">{['daily', 'weekly', 'monthly'].map((x) => <button key={x} className={x === range ? 'on' : ''} onClick={() => setRange(x)}>{x}</button>)}</div>
        </div>
        <Bars data={trend(events, range)} />
      </div>
      <div className="two">
        <Card title="Booking Status">{status(b, [['Pending', 'warning', 'pending'], ['Confirmed', 'primary', 'confirmed'], ['Completed', 'success', 'completed'], ['Cancelled', 'error', 'cancelled']])}</Card>
        <Card title="Custom Request Status">{status(r, [['Pending', 'warning', 'pending'], ['Accepted', 'primary', 'accepted'], ['Completed', 'success', 'completed'], ['Rejected / Cancelled', 'error', 'rejected', 'cancelled']])}</Card>
      </div>
      <div className="two">
        <Card title="Top Packages">
          {top.length === 0 ? <Empty text="No bookings yet" /> : top.map((p, i) => (
            <div className="rank" key={i}><span>{i + 1}</span><div><b>{p.title}</b><small>{p.n} bookings</small></div><em>{money(p.rev)}</em></div>
          ))}
        </Card>
        <Card title="Revenue by Category">
          {topCats.length === 0 ? <Empty text="No revenue yet" /> : topCats.map(([c, v]) => (
            <Meter key={c} label={catLabel(c, cats)} right={money(v)} ratio={max ? v / max : 0} color="var(--primary)" />
          ))}
        </Card>
      </div>
    </Page>
  );
}
