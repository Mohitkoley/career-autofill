import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/instrument-sans/wght.css';
import '@fontsource-variable/newsreader/wght.css';
import '@fontsource-variable/newsreader/wght-italic.css';
import '../styles/base.css';
import '../styles/options.css';
import { Options } from './Options';

const container = document.getElementById('root');
if (!container) throw new Error('Options root is missing.');

createRoot(container).render(
  <StrictMode>
    <Options />
  </StrictMode>,
);
