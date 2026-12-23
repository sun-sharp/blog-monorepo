// utils/permission.js
import { useUserStore } from '../store/modules/user';
import { ALL_MOBILE_MENUS } from '../../shared/src/constants/menu-const';

const pathCodeMap = Object.fromEntries(ALL_MOBILE_MENUS.map((m: { component: string; name: string }) => [m.component, m.name]));

export function setupPermissionInterceptor() {
  const userStore = useUserStore();

  const check = (url: string) => {
    const path = url.split('?')[0];
    const code = pathCodeMap[path];
    console.log('check permission', code, path);
    // 未配置菜单的页面（如登录页、403）默认放行
    if (!code) return true;
    return userStore.hasMobilePermission(code);
  };

  const interceptor = {
    invoke(args: { url: string }) {
      if (!check(args.url)) {
        uni.showToast({ title: '无访问权限', icon: 'none' });
        return false; // 阻止本次跳转
      }
    },
  };

  uni.addInterceptor('navigateTo', interceptor);
  uni.addInterceptor('redirectTo', interceptor);
  uni.addInterceptor('reLaunch', interceptor);
  uni.addInterceptor('switchTab', interceptor);
}
