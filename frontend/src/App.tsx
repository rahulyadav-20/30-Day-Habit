import { useEffect } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router';
import { business, programs, programSlugs } from '@shared/config';
import { AdminLayout } from './admin/AdminLayout';
import { Affirmations } from './admin/Affirmations';
import { BlogAdmin, PostEditor } from './admin/BlogAdmin';
import { Dashboard } from './admin/Dashboard';
import { Messages } from './admin/Messages';
import { NewCustomer } from './admin/NewCustomer';
import { Orders } from './admin/Orders';
import { Review } from './admin/Review';
import { Tracker } from './admin/Tracker';
import { Wins } from './admin/Wins';
import { Icon, type IconName } from './components/Icon';
import { Login } from './pages/Auth';
import { Blog, Post } from './pages/Blog';
import { Contact, NotFound } from './pages/Contact';
import { Guide } from './pages/Guide';
import { Home } from './pages/Home';
import { MyPlan } from './pages/MyPlan';
import { Program } from './pages/Program';
import { Programs } from './pages/Programs';

export function App() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  const admin = pathname === '/admin' || pathname.startsWith('/admin/');
  const tab = (to: string, label: string, icon: IconName, on: boolean) =>
    <Link to={to} aria-current={on ? 'page' : undefined}><Icon name={icon} />{label}</Link>;
  const brand = <Link className="brand" to="/"><span className="appicon">30</span>{business.name}</Link>;
  return (
    <>
      {!admin && <header className="navbar"><div>
        {brand}
        <nav>
          <NavLink to="/programs">Programs</NavLink><NavLink to="/blog">Blog</NavLink><NavLink to="/contact">Contact me</NavLink>
          <Link className="btn small" to="/my-plan">My plan</Link>
        </nav>
      </div></header>}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/programs" element={<Programs />} />
        <Route path="/programs/:slug" element={<Program />} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/blog/:slug" element={<Post />} />
        <Route path="/login" element={<Login />} />
        <Route path="/my-plan" element={<MyPlan />} />
        <Route path="/admin" element={<AdminLayout brand={brand} />}>
          <Route index element={<Dashboard />} />
          <Route path="new" element={<NewCustomer />} />
          <Route path="blog" element={<BlogAdmin />} />
          <Route path="blog/:postId" element={<PostEditor />} />
          <Route path="lines" element={<Affirmations />} />
          <Route path="messages" element={<Messages />} />
          <Route path="wins" element={<Wins />} />
          <Route path="tracker" element={<Tracker />} />
          <Route path="orders" element={<Orders />} />
          <Route path=":id" element={<Review />} />
        </Route>
        <Route path="/contact" element={<Contact />} />
        <Route path="/guide" element={<Guide />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {!admin && <>
        <footer className="foot">
          <div className="foot-grid">
            <div>{brand}<p>A 30-day affirmation plan written around your story.</p></div>
            <div><h4>Programs</h4>{programSlugs.slice(0, 4).map((s) => <Link key={s} to={`/programs/${s}`}>{programs[s].name}</Link>)}</div>
            <div><h4>More programs</h4>{programSlugs.slice(4).map((s) => <Link key={s} to={`/programs/${s}`}>{programs[s].name}</Link>)}</div>
            <div><h4>Explore</h4><Link to="/programs">All programs</Link><Link to="/blog">Blog</Link><Link to="/guide">Guide</Link><Link to="/contact">Contact me</Link><Link to="/my-plan">My plan</Link></div>
          </div>
          <p className="fine">A daily practice, not therapy, medical care or financial advice. Results differ from person to person.</p>
        </footer>
        <nav className="tabbar" aria-label="Main">
          {tab('/programs', 'Programs', 'grid', pathname.startsWith('/programs'))}
          {tab('/blog', 'Blog', 'pen', pathname.startsWith('/blog'))}
          {tab('/contact', 'Contact', 'chat', pathname === '/contact')}
          {tab('/my-plan', 'My plan', 'person', /^\/(my-plan|login)/.test(pathname))}
        </nav>
      </>}
    </>
  );
}
