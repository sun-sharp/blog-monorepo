<script lang="ts" setup>
  import { onLaunch } from '@dcloudio/uni-app';
  import { useUserStore } from './store/modules/user';
  import { setupPermissionInterceptor } from './utils/permission';

  onLaunch(() => {
    // 安装跳转权限
    setupPermissionInterceptor();
    const userStore = useUserStore();
    if (!userStore.getToken) {
      uni.reLaunch({ url: '/pages/login/login' });
    }
  });
</script>

<style lang="scss">
  @import './styles/common.scss';

  @import './styles/sharp-icon.scss';

  @import '@/uni_modules/uview-pro/index.scss';

  page {
    height: 100%;
    overflow: hidden;
  }

  /* #ifdef H5 */
  uni-page-body,
  body,
  html {
    overscroll-behavior-y: none;
  }
  /* #endif */

  /* #ifdef H5 */
  uni-page-body {
    overflow: hidden !important;
    height: 100% !important;
  }
  page,
  uni-page-body,
  uni-view,
  view,
  text {
    user-select: text;
    -webkit-user-select: text;
  }
  .u-config-provider {
    height: 100%;
    overflow: hidden;
  }
  /* #endif */
</style>
