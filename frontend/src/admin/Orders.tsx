import { useState } from 'react';
import { programs } from '@shared/config';
import { useLoad } from '../api';
import { Loading, Page } from '../components/Page';
import { OrderList, statusLabel, type Order } from './shared';

export function Orders() {
  const { data, error } = useLoad<{ orders: Order[] }>('/admin/orders');
  const [search, setSearch] = useState(''), [status, setStatus] = useState(''), [program, setProgram] = useState('');
  const [show, setShow] = useState(50);
  if (!data) return <Loading error={error} />;
  const q = search.trim().toLowerCase();
  const shown = data.orders.filter((o) => (!status || o.status === status) && (!program || o.program === program) && (!q || `${o.name ?? ''} ${o.userId}`.toLowerCase().includes(q)));
  return (
    <Page title="Orders">
      <h1>Orders</h1>
      <div className="filters">
        <input type="search" placeholder="Search name or user ID" aria-label="Search name or user ID" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{Object.entries(statusLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select aria-label="Program" value={program} onChange={(e) => setProgram(e.target.value)}><option value="">All programs</option>{Object.values(programs).map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select>
      </div>
      <p className="price">{shown.length} of {data.orders.length} plans</p>
      {shown.length ? <OrderList orders={shown.slice(0, show)} /> : <p className="card">No orders match.</p>}
      {shown.length > show && <button className="btn quiet" onClick={() => setShow(show + 50)}>Show more</button>}
    </Page>
  );
}
