import React from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from 'react-query';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { ptBR as textosPtBR } from '@mui/x-date-pickers/locales';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { ptBR } from 'date-fns/locale';
import { queryClient } from './config/lib/react-query/query-client.ts';
import 'react-toastify/dist/ReactToastify.css';
import './index.css';
import App from './App.tsx';

const container = document.getElementById('root');
const root = createRoot(container as Element);

root.render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      {/* sem o locale, o calendário dos seletores de data sai em inglês */}
      <LocalizationProvider
        dateAdapter={AdapterDateFns}
        adapterLocale={ptBR}
        // os textos do calendário e o "DD/MM/AAAA" do campo vazio
        localeText={
          textosPtBR.components.MuiLocalizationProvider.defaultProps.localeText
        }
      >
        <App />
      </LocalizationProvider>
    </QueryClientProvider>
  </React.StrictMode>
);
