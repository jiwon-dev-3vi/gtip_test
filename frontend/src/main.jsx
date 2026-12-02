import React from 'react';
import { createRoot } from 'react-dom/client';
import * as Sentry from '@sentry/browser';
import { scenarios, trigger } from './scenarios.js';
import './style.css';

Sentry.init({ dsn: import.meta.env.VITE_SENTRY_DSN, sendDefaultPii: false, tracesSampleRate: 0 });
Sentry.setTag('fixture', 'fullstack-react-express-postgres');
Sentry.setTag('layer', 'browser');

function ErrorActions() {
  return scenarios.map(({ id, label, detail }) => (
    <button key={id} type="button" onClick={() => trigger(id)}>
      <strong>{label}</strong><small>{detail}</small>
    </button>
  ));
}

createRoot(document.querySelector('#actions')).render(<ErrorActions />);
