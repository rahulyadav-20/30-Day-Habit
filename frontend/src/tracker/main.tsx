import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Scene } from './Scene';
import type { Plan } from './state';
import { Tracker } from './Tracker';
import './tracker.css';

function Load() {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [problem, setProblem] = useState('');
  useEffect(() => {
    fetch(`/api/plan/${location.pathname.split('/')[2]}`, { cache: 'no-store' }).then(async (r) => {
      if (r.status === 401) location.replace('/login');
      else if (r.status === 404) location.replace('/my-plan');
      else if (!r.ok) throw new Error();
      else setPlan(await r.json());
    }).catch(() => setProblem('Your plan could not be loaded. Please check your connection and try again.'));
  }, []);
  return <><Scene />{plan ? <Tracker plan={plan} /> : <p className="head" role="status">{problem || 'Loading…'}</p>}</>;
}

createRoot(document.getElementById('root')!).render(<Load />);
