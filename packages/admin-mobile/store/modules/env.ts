import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { BUILTIN_ENV_KEY, ENV_LIST, getEnvConfig, isValidEnvKey, type ApiModule, type EnvKey } from '../../utils/env';

/** 环境标识在 storage 中的 key（切换环境后唯一保留的缓存） */
export const ENV_STORAGE_KEY = 'APP_CURRENT_ENV';

/**
 * 清除本地缓存，仅保留 keepKeys 中的项
 * - 正常路径：遍历 storage 逐项 remove，避免误伤同域其他应用
 * - 兜底路径：备份保留项 → 全清 → 写回
 */
function clearStorageExcept(keepKeys: string[]) {
  try {
    const { keys } = uni.getStorageInfoSync();
    keys.forEach((key) => {
      if (!keepKeys.includes(key)) {
        try {
          uni.removeStorageSync(key);
        } catch {
          /* empty */
        }
      }
    });
  } catch {
    const backup: Record<string, any> = {};
    keepKeys.forEach((k) => {
      try {
        const v = uni.getStorageSync(k);
        if (v !== '' && v !== undefined && v !== null) backup[k] = v;
      } catch {
        /* empty */
      }
    });
    try {
      uni.clearStorageSync();
    } catch {
      /* empty */
    }
    Object.keys(backup).forEach((k) => {
      try {
        uni.setStorageSync(k, backup[k]);
      } catch {
        /* empty */
      }
    });
  }
}

export const useEnvStore = defineStore('env', () => {
  const builtinEnvKey = ref<EnvKey>(BUILTIN_ENV_KEY);
  const savedKey = uni.getStorageSync(ENV_STORAGE_KEY) as string;
  const envKey = ref<EnvKey>(isValidEnvKey(savedKey) ? savedKey : BUILTIN_ENV_KEY);

  const config = computed(() => getEnvConfig(envKey.value));
  const builtinConfig = computed(() => getEnvConfig(builtinEnvKey.value));
  const isCustom = computed(() => envKey.value !== builtinEnvKey.value);

  /**
   * 切换环境
   * @returns 是否真正发生了切换（相同环境返回 false，调用方可据此决定是否跳登录）
   */
  function setEnv(key: EnvKey): boolean {
    if (envKey.value === key) return false;

    envKey.value = key;
    uni.setStorageSync(ENV_STORAGE_KEY, key);

    // 清掉除环境标识外的所有本地缓存（token、用户信息、业务缓存…）
    clearStorageExcept([ENV_STORAGE_KEY]);

    return true;
  }

  /**
   * 恢复构建默认环境（同样清缓存）
   * @returns 是否真正发生了切换
   */
  function resetEnv(): boolean {
    if (envKey.value === builtinEnvKey.value) return false;

    envKey.value = builtinEnvKey.value;
    // 不写 storage，让下次启动也使用构建默认值
    uni.removeStorageSync(ENV_STORAGE_KEY);

    // 环境标识本身也不再需要，全清
    clearStorageExcept([]);

    return true;
  }

  function getApiBase(module: ApiModule): string {
    const c = config.value;
    const pathMap: Record<ApiModule, string> = {
      capital: c.capitalApiUrl,
      blog: c.blogApiUrl,
      backup: c.backupApiUrl,
      pm2Log: c.pm2LogApiUrl,
    };
    return c.baseUrl + pathMap[module];
  }

  return {
    builtinEnvKey,
    builtinConfig,
    envKey,
    config,
    envList: ENV_LIST,
    isCustom,
    setEnv,
    resetEnv,
    getApiBase,
  };
});
