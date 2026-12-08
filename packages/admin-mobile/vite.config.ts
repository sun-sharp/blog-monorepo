import { defineConfig } from 'vite';
import { UniRoot } from './uni_modules/uview-pro/plugins';

import uniPlugin from '@dcloudio/vite-plugin-uni';

// 兼容 CommonJS 和 ES Module 的导入差异
const uni = typeof uniPlugin === 'function' ? uniPlugin : uniPlugin.default;

export default defineConfig({
  plugins: [UniRoot(), uni()],
});
