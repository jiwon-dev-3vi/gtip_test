import * as Sentry from '@sentry/browser';
import { scenarios, trigger } from './scenarios.js';
import './style.css';

Sentry.init({ dsn: import.meta.env.VITE_SENTRY_DSN, sendDefaultPii: false, tracesSampleRate: 0 });
Sentry.setTag('fixture', 'db-vite-mysql');
Sentry.setTag('layer', 'browser');

for (const { id, label, detail } of scenarios) {
  const button = document.createElement('button');
  button.type = 'button';
  const title = document.createElement('strong');
  title.textContent = label;
  const description = document.createElement('small');
  description.textContent = detail;
  button.append(title, description);
  button.addEventListener('click', () => trigger(id));
  document.querySelector('#actions').append(button);
}
