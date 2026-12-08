<template>
  <u-config-provider :dark-mode="mode">
    <view class="group-page" :class="{ dark: isDark }">
      <scroll-view scroll-y class="group-scroll">
        <view class="group-list card" :class="{ dark: isDark }">
          <u-cell-group :border="false">
            <u-cell-item v-if="userStore.hasMobilePermission('system:user')" title="用户管理" icon="account" @click="navigateTo('/pages/system/user/user')" />
            <u-cell-item
              v-if="userStore.hasMobilePermission('system:role')"
              title="角色管理"
              icon="account-fill"
              @click="navigateTo('/pages/system/role/role')" />
            <u-cell-item
              v-if="userStore.hasMobilePermission('system:category')"
              title="分类管理"
              icon="list"
              @click="navigateTo('/pages/system/category/category')" />
            <u-cell-item
              v-if="userStore.hasMobilePermission('system:run-log')"
              title="运行日志"
              icon="file-text"
              @click="navigateTo('/pages/system/run-log/run-log')" />   <u-cell-item
              v-if="userStore.hasMobilePermission('system:statistics')"
              title="数据统计"
              icon="file-text"
              @click="navigateTo('/pages/system/statistics/statistics')" />
          </u-cell-group>
        </view>
      </scroll-view>
    </view>
  </u-config-provider>
</template>

<script lang="ts" setup>
  import { useAppTheme } from '../../../composables/useAppTheme';
  import { useUserStore } from '../../../store';
  const userStore = useUserStore();

  const { isDark, mode } = useAppTheme();

  function navigateTo(url: string) {
    uni.navigateTo({ url });
  }
</script>

<style lang="scss" scoped>
  .group-page {
    height: 100vh;
    background-color: $uni-bg-color-grey;
    transition: background-color 0.2s;

    &.dark {
      background-color: $dark-page-bg;
    }
  }

  .group-scroll {
    height: 100%;
    padding: 20rpx;
    box-sizing: border-box;
  }

  .group-list {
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
