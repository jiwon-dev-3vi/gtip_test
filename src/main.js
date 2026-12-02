import { createApp, h } from 'vue';
import { scenarios, trigger } from './scenarios.js';
import './style.css';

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
