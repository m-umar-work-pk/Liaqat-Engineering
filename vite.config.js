import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        // This tells Sass to treat the node_modules folder as a search path
        // allowing imports like @import "bootstrap/..." without the tilde (~)
        includePaths: [path.resolve(__dirname, 'node_modules')],
        // Bootstrap's own SCSS still uses legacy Sass APIs (@import, red()/green()...).
        // quietDeps hides deprecation warnings coming from node_modules, and
        // silenceDeprecations covers the few that leak in through load paths.
        quietDeps: true,
        silenceDeprecations: ['import', 'color-functions', 'global-builtin', 'if-function'],
      },
    },
  },
  build: {
    // Split the vendor code out of the single 3 MB entry chunk so no chunk
    // crosses Vite's 500 kB warning threshold.
    rolldownOptions: {
      // Splitting node_modules across chunks can surface circular imports, so
      // pin module execution order and stop entry signatures from being rewritten.
      preserveEntrySignatures: 'allow-extension',
      output: {
        strictExecutionOrder: true,
        codeSplitting: {
          // Don't emit sliver chunks: anything under 50 kB stays with its
          // neighbours instead of becoming its own request.
          minSize: 50_000,
          groups: [
            {
              name: 'vendor-react',
              test: /[\\/]node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/,
              maxSize: 400_000,
              priority: 10,
            },
            {
              name: 'vendor-antd',
              test: /[\\/]node_modules[\\/](antd|@ant-design|rc-.*|@rc-component)[\\/]/,
              maxSize: 400_000,
              priority: 9,
            },
            {
              name: 'vendor-firebase',
              test: /[\\/]node_modules[\\/](@firebase|firebase)[\\/]/,
              maxSize: 400_000,
              priority: 9,
            },
            {
              name: 'vendor-supabase',
              test: /[\\/]node_modules[\\/]@supabase[\\/]/,
              maxSize: 400_000,
              priority: 8,
            },
            {
              name: 'vendor-charts',
              test: /[\\/]node_modules[\\/](recharts|d3-.*|victory-vendor|internmap|robust-predicates)[\\/]/,
              maxSize: 400_000,
              priority: 8,
            },
            {
              name: 'vendor-docs',
              test: /[\\/]node_modules[\\/](jspdf|html2canvas|html2pdf|dompurify|canvas-color-string)[\\/]/,
              maxSize: 400_000,
              priority: 8,
            },
            {
              name: 'vendor-rest',
              test: /[\\/]node_modules[\\/]/,
              maxSize: 400_000,
              priority: 1,
            },
          ],
        },
      },
    },
  },
});