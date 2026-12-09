// env.ts
export type EnvKey = 'production' | 'development' | 'local';
export type ApiModule = 'capital' | 'blog' | 'backup' | 'pm2Log';

export interface EnvConfig {
  key: EnvKey;
  name: string;
  desc: string;
  theme: string;
  authorizationHead: string;
  capitalApiUrl: string;
  blogApiUrl: string;
  backupApiUrl: string;
  pm2LogApiUrl: string;
  baseUrl: string;
  capitalDatabaseName: string;
  blogDatabaseName: string;
}

export const ENV_LIST: EnvConfig[] = [
  {
    key: 'production',
    name: '生产环境',
    desc: '线上正式数据，请谨慎操作',
    theme: '#e54d42',
    authorizationHead: 'Bearer ',
    capitalApiUrl: '/capital-api',
    blogApiUrl: '/blog-api',
    backupApiUrl: '/backup-api',
    pm2LogApiUrl: '/pm2-log-api',
    baseUrl: 'https://www.yangruirui.top',
    capitalDatabaseName: 'capital',
    blogDatabaseName: 'blog',
  },
  {
    key: 'development',
    name: '开发环境',
    desc: '远端测试服务器数据',
    theme: '#2979ff',
    authorizationHead: 'Bearer ',
    capitalApiUrl: '/dev-capital-api',
    blogApiUrl: '/dev-blog-api',
    backupApiUrl: '/dev-backup-api',
    pm2LogApiUrl: '/dev-pm2-log-api',
    baseUrl: 'https://www.yangruirui.top',
    capitalDatabaseName: 'dev_capital',
    blogDatabaseName: 'dev_blog',
  },
  {
    key: 'local',
    name: '本地环境',
    desc: '连接本机 192.168.43.8:3000',
    theme: '#19be6b',
    authorizationHead: 'Bearer ',
    capitalApiUrl: '/capital',
    blogApiUrl: '/blog',
    backupApiUrl: '/backup',
    pm2LogApiUrl: '/pm2-log',
    baseUrl: 'http://192.168.43.8:3000',
    capitalDatabaseName: 'dev_capital',
    blogDatabaseName: 'dev_blog',
  },
];

const VALID_KEYS: EnvKey[] = ['production', 'development', 'local'];

/** 读取构建时 `.env.*` 注入的默认环境 */
export function getBuiltinEnvKey(): EnvKey {
  const meta = (import.meta as any).env || {};
  const raw = (meta.VITE_APP_ENV || (process.env as any).VITE_APP_ENV) as string;
  if (VALID_KEYS.includes(raw as EnvKey)) return raw as EnvKey;
  // 极端兜底
  return process.env.NODE_ENV === 'production' ? 'production' : 'development';
}

export function isValidEnvKey(key: string): key is EnvKey {
  return VALID_KEYS.includes(key as EnvKey);
}

export function getEnvConfig(key: EnvKey): EnvConfig {
  return ENV_LIST.find((e) => e.key === key) || ENV_LIST[1];
}

/** 构建默认环境（只读） */
export const BUILTIN_ENV_KEY = getBuiltinEnvKey();
