import { createSSRApp } from 'vue';
import App from './App.vue';

// uni-app 标准入口：SSR 形式的 Vue 实例
export function createApp() {
  const app = createSSRApp(App);
  return { app };
}
