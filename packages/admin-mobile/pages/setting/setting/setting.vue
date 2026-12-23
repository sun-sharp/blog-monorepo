<template>
  <view class="group-page">
    <scroll-view scroll-y class="group-scroll">
      <view class="mobile-scroll-content">
        <view class="group-list card">
          <u-cell-group :border="false">
            <u-cell-item title="账号管理" icon="account" @click="navigateTo('/pages/setting/account-manage/account-manage')" />
            <u-cell-item title="环境切换" icon="setting" @click="navigateTo('/pages/setting/env/env')" />
            <u-cell-item title="关于我们" icon="info-circle" @click="navigateTo('/pages/setting/about/about')" />
          </u-cell-group>
        </view>
      </view>
    </scroll-view>

    <view class="setting-footer">
      <u-button type="error" plain shape="circle" @click="handleLogout">退出登录</u-button>
    </view>
  </view>
</template>

<script lang="ts" setup>
  import { useUserStore } from '../../../store/modules/user';

  const userStore = useUserStore();

  function navigateTo(url: string) {
    uni.navigateTo({ url });
  }

  function handleLogout() {
    uni.showModal({
      title: '提示',
      content: '确定退出登录？',
      success: (res) => {
        if (res.confirm) {
          userStore.logout();
          uni.reLaunch({ url: '/pages/login/login' });
        }
      },
    });
  }
</script>

<style lang="scss" scoped>
  .setting-footer {
    flex-shrink: 0;
    padding: 20rpx 40rpx;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  }
</style>
