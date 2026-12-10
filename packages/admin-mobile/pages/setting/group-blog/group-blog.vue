<template>
  <view class="group-page">
    <scroll-view scroll-y class="group-scroll">
      <view class="mobile-scroll-content">
        <view class="group-list card">
          <u-cell-group :border="false">
            <u-cell-item title="日程管理" icon="calendar" @click="navigateTo('/pages/blog/schedule/schedule')" />
            <u-cell-item title="我的药箱" icon="calendar" @click="navigateTo('/pages/blog/medicine/medicine-box')" />
          </u-cell-group>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script lang="ts" setup>
  function navigateTo(url: string) {
    uni.navigateTo({ url });
  }
</script>

<style lang="scss" scoped></style>
