import React from 'react';
import ReactDOM from 'react-dom/client';
import { loadConfig, getConfig } from './Utils/config';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { persistQueryClient } from '@tanstack/react-query-persist-client';
import { ConfigProvider } from './context/ConfigProvider'
//import * as PersistClient from '@tanstack/react-query-persist-client';
//Load Locale Once at App Startup
import { registerLocale } from 'react-datepicker';
import { enUS } from 'date-fns/locale/en-US';

import App from './App';
import { AuthProvider } from './authContext';  // Use the correct context provider
import './index.css';
import { TimezoneProvider  } from './components/Timezone/TimezoneContext';  

const queryClient = new QueryClient();
const { app_locale} = getConfig();
registerLocale(app_locale, enUS); // Load once globally

/*
const localStoragePersister = createWebStoragePersister({
  storage: window.localStorage,
  key: 'REACT_QUERY_OFFLINE_CACHE',
  throttleTime: 1000,
});
*/

const createLocalStoragePersister = () => ({
  persistClient: async (client) => {
    localStorage.setItem('REACT_QUERY_OFFLINE_CACHE', JSON.stringify(client));
  },
  restoreClient: async () => {
    const cache = localStorage.getItem('REACT_QUERY_OFFLINE_CACHE');
    return cache ? JSON.parse(cache) : undefined;
  },
  removeClient: async () => {
    localStorage.removeItem('REACT_QUERY_OFFLINE_CACHE');
  },
});


persistQueryClient({
  queryClient,
  persister: createLocalStoragePersister(),
  maxAge: 1000 * 60 * 60 * 24 // 24 hours
});

loadConfig().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <TimezoneProvider>
           <ConfigProvider>
              <AuthProvider> 
                  <App />            
              </AuthProvider>
          </ConfigProvider>
        </TimezoneProvider>
      </QueryClientProvider>
    </React.StrictMode>
  )
});

