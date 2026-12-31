import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import './components/InstallApp'; // listens for the offer to add to the home screen
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/manrope';
import './styles.css';
import './brand.css';

createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>);
