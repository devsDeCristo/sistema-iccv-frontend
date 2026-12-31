import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import svgr from 'vite-plugin-svgr';
// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react(), svgr()],
    build: {
        rollupOptions: {
            output: {
                // o que toda tela usa e quase nunca muda: numa versão nova do sistema, o
                // navegador aproveita o que já baixou
                manualChunks: {
                    base: [
                        'react',
                        'react-dom',
                        'react-router-dom',
                        'react-query',
                        'axios',
                        '@emotion/react',
                        '@emotion/styled',
                    ],
                },
                // junta os pedaços miúdos (um ícone, uma função): cada arquivo é um
                // pedido a mais na internet do celular
                experimentalMinChunkSize: 15_000,
            },
        },
    },
    server: {
        host: '0.0.0.0', // Escuta em todas as interfaces de rede
        port: 5173, // Porta que você deseja usar
    },
});
