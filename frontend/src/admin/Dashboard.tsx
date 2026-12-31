import { Link } from 'react-router';
import { formatPrice, programs, type ProgramSlug } from '@shared/config';
import { useLoad } from '../api';
import { Loading, Page } from '../components/Page';
import { Today } from './Today';
import { OrderList, type Order } from './shared';

type Money = { INR: number; USD: number };
type Overview = { counts: Record<'review' | 'writing' | 'delivered' | 'refunded', number>; revenue: Money; revenue30: Money; programs: { slug: ProgramSlug; orders: number }[]; waiting: Order[] };

export function Dashboard() {
  const { data, error } = useLoad<Overview>('/admin/overview');
  if (!data) return <Loading error={error} />;
  const most = Math.max(1, ...data.programs.map((p) => p.orders));
  const stats = [['To review', data.counts.review, '#007aff'], ['To write', data.counts.writing, '#ff9500'], ['Delivered', data.counts.delivered, '#34c759']] as const;
  return (
    <Page title="Dashboard">
      <h1>Dashboard</h1>
      <ul className="stats">{stats.map(([label, n, color]) => <li key={label} className="card" style={{ '--c': color } as React.CSSProperties}><small>{label}</small><b>{n}</b></li>)}</ul>
      <Today />
      <div className="two">
        <section className="card"><h2>Sales</h2>
          <dl className="money">
            <div><dt>Last 30 days</dt><dd>{formatPrice(data.revenue30.INR, 'INR')} <span>{formatPrice(data.revenue30.USD, 'USD')}</span></dd></div>
            <div><dt>All time</dt><dd>{formatPrice(data.revenue.INR, 'INR')} <span>{formatPrice(data.revenue.USD, 'USD')}</span></dd></div>
          </dl>
          <p className="price">The amounts you entered for your customers.</p>
        </section>
        <section className="card"><h2>Orders by program</h2>
          <ul className="bars">{data.programs.map((p) => <li key={p.slug} style={{ '--c': programs[p.slug].color } as React.CSSProperties}><span>{programs[p.slug].name}</span><i><i style={{ width: `${(p.orders / most) * 100}%` }} /></i><b>{p.orders}</b></li>)}</ul>
        </section>
      </div>
      <h2>Waiting for you</h2>
      {data.waiting.length ? <OrderList orders={data.waiting} /> : <p className="card">Nothing is waiting. <Link to="/admin/new">Add a customer</Link>.</p>}
    </Page>
  );
}
