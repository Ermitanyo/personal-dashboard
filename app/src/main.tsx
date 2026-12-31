import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { startClock } from './store/clock';
import './styles.css';

// The central clock also runs the engine's TICK: it completes sessions whose
// time elapsed (including while the app was closed) before the first render.
startClock();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
