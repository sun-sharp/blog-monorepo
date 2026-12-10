<template>
  <view class="group-page" :class="{ dark: isDark }">
    <scroll-view scroll-y class="group-scroll">
      <view class="mobile-scroll-content">
        <view class="group-list card">
          <u-cell-group :border="false">
            <u-cell-item title="修改登录名" icon="account" @click="navigateTo('/pages/setting/account/account')" />
            <u-cell-item title="修改登录密码" icon="lock" @click="navigateTo('/pages/setting/password/password')" />
          </u-cell-group>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script lang="ts" setup>
  import { useAppTheme } from '../../../composables/useAppTheme';

  const { isDark } = useAppTheme();

  function navigateTo(url: string) {
    uni.navigateTo({ url });
  }
</script>

<style lang="scss" scoped>
  .account-manage-page {
    height: 100vh;
    background-color: $uni-bg-color-grey;
    transition: background-color 0.2s;

    &.dark {
      background-color: $dark-card-bg;
    }
  }

  .account-manage-scroll {
    height: 100%;
    padding: 20rpx;
    box-sizing: border-box;
  }

  .account-manage-list {
    padding: 0 !important;
    transition: background-color 0.2s;

    &.dark {
      background-color: $dark-card-bg;

      :deep(.u-cell),
      :deep(.u-cell__title),
      :deep(.u-cell__value) {
        background-color: $dark-card-bg;
        color: $dark-text-color !important;
      }
    }
  }
</style>
