import { NavLink, Outlet, useNavigate } from 'react-router';
import { api } from '../api';
import { Icon } from '../components/Icon';

export function AdminLayout({ brand }: { brand: React.ReactNode }) {
  const go = useNavigate();
  return (
    <div className="admin">
      <aside>
        {brand}
        <nav aria-label="Admin">
          <NavLink to="/admin" end><Icon name="chart" />Dashboard</NavLink>
          <NavLink to="/admin/new"><Icon name="plus" />New customer</NavLink>
          <NavLink to="/admin/orders"><Icon name="list" />Orders</NavLink>
          <NavLink to="/admin/tracker"><Icon name="check" />Tracker</NavLink>
          <NavLink to="/admin/lines"><Icon name="list" />Affirmations</NavLink>
          <NavLink to="/admin/blog"><Icon name="pen" />Blog</NavLink>
          <NavLink to="/admin/wins"><Icon name="chat" />Community</NavLink>
          <NavLink to="/admin/messages"><Icon name="chat" />Messages</NavLink>
        </nav>
        <button onClick={async () => { await api('/auth/logout', 'POST'); go('/login'); }}><Icon name="exit" />Sign out</button>
      </aside>
      <div className="content"><Outlet /></div>
    </div>
  );
}
