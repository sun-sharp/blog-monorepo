import { defineStore } from 'pinia';
import { storage } from '../../utils/storage';
import { ACCESS_TOKEN, CURRENT_USER, USER_CONFIG, MOBILE_PERMISSION, ROLE_TYPE } from '../../../shared/src/constants/storage-name';
import { ResultEnum } from '../../../shared/src/constants/http-enum';
import { capitalApi, configurationApi, userApi } from '../../api';
import type { ApiCapitalLoginData, ApiCapitalLoginResult } from '/#/api/capital';
import type { ApiUserInfo } from '/#/api/capital/user';
import type { ApiResponse } from '/#/api/common';
import type { ApiConfigInfo } from '/#/api/capital/configuration';
import type { ApiRoleItem } from '/#/api/capital/role';

const defaultUserInfo: ApiUserInfo = {
  avatar: '',
  loginDate: '',
  nickname: '',
  roleCode: '',
  roleName: '',
  userId: '',
  username: '',
};

const defaultConfigInfo: ApiConfigInfo = {
  appTheme: 'light',
  appThemeColor: '#2d8cf0',
  navMode: 'vertical',
  siderIsDark: false,
  headIsDark: false,
  headFixed: true,
  tabsViewShow: true,
  tabsViewFixed: true,
  footerShow: true,
  footerFixed: true,
  headerReloadShow: true,
  headerBreadcrumbShow: true,
  headerBreadcrumbShowIcon: true,
  hasPageAnimate: true,
  pageAnimateType: 'zoom-fade',
};

export const useUserStore = defineStore({
  id: 'app-user',
  state: () => ({
    token: storage.get(ACCESS_TOKEN, ''),
    info: storage.get(CURRENT_USER, defaultUserInfo) as ApiUserInfo,
    roleType: storage.get(ROLE_TYPE, 0) as number,
    mobilePermission: storage.get(MOBILE_PERMISSION, []) as string[],
    configInfo: storage.get(USER_CONFIG, defaultConfigInfo) as ApiConfigInfo,
  }),
  getters: {
    getToken(): string {
      return this.token;
    },
    getUserInfo(): ApiUserInfo {
      return this.info;
    },
    getConfigInfo(): ApiConfigInfo {
      return this.configInfo;
    },
    // 是否超级管理员
    isManager: (state) => state.roleType === 1,
    // 移动端权限判断
    hasMobilePermission: (state) => (code: string) => {
      if (state.roleType === 1) return true;
      return state.mobilePermission.includes(code);
    },
  },
  actions: {
    setToken(token: string) {
      this.token = token;
    },
    setUserInfo(info: ApiUserInfo) {
      storage.set(CURRENT_USER, info);
      this.info = info;
    },
    setConfigInfo(configInfo: ApiConfigInfo) {
      storage.set(USER_CONFIG, configInfo);
      this.configInfo = configInfo;
    },
    setMobilePermission(mobilePermission: string[]) {
      storage.set(MOBILE_PERMISSION, mobilePermission);
      this.mobilePermission = mobilePermission;
    },
    setRoleType(roleType: number) {
      storage.set(ROLE_TYPE, roleType);
      this.roleType = roleType;
    },
    async login(loginForm: ApiCapitalLoginData): Promise<ApiResponse<ApiCapitalLoginResult>> {
      try {
        const resp = await capitalApi.login(loginForm);
        const { result, code } = resp;
        if (code === ResultEnum.SUCCESS && result) {
          storage.set(ACCESS_TOKEN, result.token);
          this.setToken(result.token);
          await this.GetInfo();
        }
        return resp;
      } catch (err: any) {
        return { code: ResultEnum.ERROR as number, message: err.message || '登录失败' };
      }
    },
    async GetInfo(): Promise<ApiUserInfo | undefined> {
      try {
        const resp = await userApi.getUserInfo();
        await this.GetRoleInfo(resp.roleCode);
        this.setUserInfo(resp);
        return resp;
      } catch {
        return undefined;
      }
    },
    async GetRoleInfo(roleCode: string): Promise<ApiRoleItem | undefined> {
      try {
        const resp = await capitalApi.rolePermission(roleCode);
        this.setRoleType(resp.roleType);
        this.setMobilePermission(resp.mobilePermission || []);
        return resp;
      } catch {
        return undefined;
      }
    },
    async GetConfigInfo() {
      try {
        const resp = await configurationApi.getConfigInfo();
        this.setConfigInfo(resp);
      } catch {
        return;
      }
    },
    logout() {
      this.setToken('');
      storage.remove(ACCESS_TOKEN);
      this.setUserInfo(defaultUserInfo);
      storage.remove(CURRENT_USER);
      this.setConfigInfo(defaultConfigInfo);
      storage.remove(USER_CONFIG);
      this.setMobilePermission([]);
      storage.remove(MOBILE_PERMISSION);
      this.setRoleType(0);
      storage.remove(ROLE_TYPE);
    },
  },
});
