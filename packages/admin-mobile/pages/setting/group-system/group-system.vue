<template>
  <view class="group-page">
    <scroll-view scroll-y class="group-scroll">
      <view class="mobile-scroll-content">
        <view class="group-list card">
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
              @click="navigateTo('/pages/system/run-log/run-log')" />
            <u-cell-item
              v-if="userStore.hasMobilePermission('system:statistics')"
              title="数据统计"
              icon="file-text"
              @click="navigateTo('/pages/system/statistics/statistics')" />
          </u-cell-group>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script lang="ts" setup>
  import { useUserStore } from '../../../store/modules/user';
  const userStore = useUserStore();

  function navigateTo(url: string) {
    uni.navigateTo({ url });
  }
</script>

<style lang="scss" scoped></style>
