import React from 'react';
import { createRoot } from 'react-dom/client';
import { scenarios, trigger } from './scenarios.js';
import './style.css';

function ErrorActions() {
  return scenarios.map(({ id, label, detail }) => (
    <button key={id} type="button" onClick={() => trigger(id)}>
      <strong>{label}</strong><small>{detail}</small>
    </button>
  ));
}

createRoot(document.querySelector('#actions')).render(<ErrorActions />);
