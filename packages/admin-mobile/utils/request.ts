import { getToken } from './auth';
import { ResultEnum } from '../../shared/src/constants/http-enum';
import { ApiResponse } from '/#/api/common';
import { loading } from './loading';
import { useEnvStore } from '../store/modules/env';
import type { ApiModule } from './env';
import { useToast } from '../uni_modules/uview-pro';

interface RequestConfig {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  data?: any;
  params?: any;
  header?: Record<string, string>;
  baseUrl?: string;
  isTransformResponse?: boolean;
  isShowSuccessMessage?: boolean;
  showLoading?: boolean;
  loadingText?: string;
  timeout?: number;
}

export function isH5Platform(): boolean {
  try {
    return uni.getSystemInfoSync().uniPlatform === 'web';
  } catch {
    return false;
  }
}

/**
 * 获取某模块在当前环境下的基础地址
 * - H5：返回相对路径（依赖 devServer proxy / nginx 转发）
 * - App/小程序：返回 BASE_URL + 路径
 */
export function getModuleBase(module: ApiModule): string {
  const c = useEnvStore().config;
  const pathMap: Record<ApiModule, string> = {
    capital: c.capitalApiUrl,
    blog: c.blogApiUrl,
    backup: c.backupApiUrl,
    pm2Log: c.pm2LogApiUrl,
  };
  const path = pathMap[module];
  return isH5Platform() ? path : `${c.baseUrl}${path}`;
}

/** token 前缀（动态，切环境后跟着变） */
function getAuthorizationHead(): string {
  return useEnvStore().config.authorizationHead;
}

function buildUrl(baseUrl: string, config: RequestConfig): string {
  const fullUrl = `${baseUrl}${config.url}`;

  if (config.params) {
    const params = new URLSearchParams();
    Object.keys(config.params).forEach((key) => {
      const value = config.params[key];
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value);
      }
    });
    const queryString = params.toString();
    if (queryString) {
      return `${fullUrl}${fullUrl.includes('?') ? '&' : '?'}${queryString}`;
    }
  }

  return fullUrl;
}

function request<T = any>(config: RequestConfig): Promise<T> {
  const needLoading = config.showLoading !== false;
  if (needLoading) {
    loading.show(config.loadingText);
  }

  // 关键：每次请求时动态取，切换环境后立即生效
  const baseUrl = config.baseUrl || getModuleBase('capital');

  const toast = useToast();

  return new Promise((resolve, reject) => {
    const token = getToken();
    const header: Record<string, string> = {
      'Content-Type': 'application/json;charset=UTF-8',
      ...config.header,
    };

    if (token) {
      header['Authorization'] = getAuthorizationHead() + token;
    }

    uni.request({
      url: buildUrl(baseUrl, config),
      method: config.method || 'GET',
      data: config.data,
      header,
      timeout: config.timeout || 30000,
      success: (res) => {
        console.log('Request Success:', res);
        const statusCode = res.statusCode;
        if (statusCode === 200) {
          const responseData = res.data as ApiResponse<T>;
          const isTransform = config.isTransformResponse !== false;

          if (isTransform && responseData.code !== undefined) {
            if (responseData.code === ResultEnum.SUCCESS) {
              if (config.isShowSuccessMessage && responseData.message) {
                // uni.showToast({ title: String(responseData.message), icon: 'success' });
                toast.success(String(responseData.message));
              }
              resolve(responseData.result as T);
            } else {
              const errorMsg = typeof responseData.message === 'string' ? responseData.message : '请求失败';
              toast.error(errorMsg);
              // uni.showToast({ title: errorMsg, icon: 'none' });
              reject(new Error(errorMsg));
            }
          } else {
            resolve(res.data as T);
          }
        } else if (statusCode === 401) {
          // uni.showToast({ title: '登录已过期，请重新登录', icon: 'none' });
          toast.error('登录已过期，请重新登录');
          setTimeout(() => {
            uni.reLaunch({ url: '/pages/login/login' });
          }, 1500);
          reject(new Error('未授权'));
        } else {
          const responseData = res.data as ApiResponse<T>;
          toast.error(`请求错误(${statusCode}:${responseData.message})`);
          // uni.showToast({ title: `请求错误(${statusCode}:${responseData.message})`, icon: 'none' });
          reject(new Error(`请求错误: ${statusCode}(${responseData.message})`));
        }
      },
      fail: (err: any) => {
        let errMsg = '网络请求失败';
        if (err?.errMsg?.includes('timeout')) {
          errMsg = '请求超时，请稍后重试';
        } else if (err?.errMsg) {
          errMsg = err.errMsg;
        }
        uni.showToast({ title: errMsg, icon: 'none' });
        toast.error(errMsg);
        reject(new Error(errMsg));
      },
    });
  }).finally(() => {
    if (needLoading) {
      return loading.hide();
    }
  }) as Promise<T>;
}

/** 按模块创建请求器（每次调用时才计算 baseURL） */
export function createRequest(module: ApiModule) {
  return <T = any>(config: Omit<RequestConfig, 'baseUrl'>): Promise<T> => {
    return request<T>({ ...config, baseUrl: getModuleBase(module) });
  };
}

export const capitalRequest = createRequest('capital');
export const blogRequest = createRequest('blog');
export const backupRequest = createRequest('backup');
export const pm2LogRequest = createRequest('pm2Log');

export const uploadFileRequest = <T = any>(filePath: string): Promise<T> => {
  const blogBase = getModuleBase('blog');
  return new Promise((resolve, reject) => {
    const token = getToken();
    const header: Record<string, string> = {};

    if (token) {
      header['Authorization'] = getAuthorizationHead() + token;
    }

    uni.uploadFile({
      url: `${blogBase}/article/upload_md`,
      filePath,
      name: 'file',
      header,
      success: (res) => {
        try {
          const data = JSON.parse(res.data);
          if (data.code === 0) resolve(data.result as T);
          else reject(new Error(data.message || '解析失败'));
        } catch {
          reject(new Error('解析响应失败'));
        }
      },
      fail: (err) => reject(err),
    });
  });
};

export const blogReqUrl = (url: string) => {
  return `${getModuleBase('blog')}${url}`;
};

export default request;
