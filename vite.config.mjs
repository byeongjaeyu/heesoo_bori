import { defineConfig } from 'vite';
import { hbPlugin } from './build/hb-build.mjs';

// web/ 의 두 HTML 은 껍데기. 실제 내용은 build/hb-build.mjs 가 src/ 에서 만들어 넣는다.
export default defineConfig({
  root: 'web',
  publicDir: '../public', // og 이미지·.nojekyll 을 dist 로 그대로 복사
  plugins: [hbPlugin()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    modulePreload: false,
    rollupOptions: {
      input: {
        main: 'web/index.html',
        onetouch: 'web/onetouch/index.html',
        v2: 'web/v2/index.html',
        proto: 'web/proto/index.html'
      }
    }
  },
  server: { port: 5173, host: true, fs: { allow: ['..'] } }
});
