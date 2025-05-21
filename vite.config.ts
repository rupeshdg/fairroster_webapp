import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { getApiBaseURL  } from './src/Utils/helper';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      //demo env
      //'/auth': 'https://api.example.com'
      '/auth': `${getApiBaseURL()}`    
    }
  }
});
