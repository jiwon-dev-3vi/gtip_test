import { createApp, h } from 'vue';
import * as Sentry from '@sentry/browser';
import { scenarios, trigger } from './scenarios.js';
import './style.css';

Sentry.init({ dsn: import.meta.env.VITE_SENTRY_DSN, sendDefaultPii: false, tracesSampleRate: 0 });
Sentry.setTag('fixture', 'fullstack-vue-flask-mariadb');
Sentry.setTag('layer', 'browser');

const app = createApp({
  name: 'ErrorActions',
  setup() {
    return () => scenarios.map(({ id, label, detail }) =>
      h('button', { key: id, type: 'button', onClick: () => trigger(id) }, [
        h('strong', label), h('small', detail)
      ])
    );
  }
});
app.mount('#actions');
