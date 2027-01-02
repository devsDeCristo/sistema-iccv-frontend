import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from 'react-query';
import { queryClient } from './config/lib/react-query/query-client.ts';
import 'react-toastify/dist/ReactToastify.css';
import './index.css';
import App from './App.tsx';

// aba aberta desde antes de uma atualização pede um arquivo que não existe mais:
// recarrega uma vez, e se ainda falhar a tela mostra o erro
window.addEventListener('vite:preloadError', (evento) => {
  const ultima = Number(sessionStorage.getItem('recarregou') ?? 0);
  if (Date.now() - ultima < 30_000) return;
  sessionStorage.setItem('recarregou', String(Date.now()));
  evento.preventDefault();
  window.location.reload();
});

// as fontes que o index.html deixa para depois da primeira pintura
document
  .querySelectorAll<HTMLLinkElement>('link[media="print"]')
  .forEach((fonte) => {
    const aplicar = () => (fonte.media = 'all');
    if (fonte.sheet) aplicar();
    else fonte.addEventListener('load', aplicar);
  });

const container = document.getElementById('root');
const root = createRoot(container as Element);

root.render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>
);
