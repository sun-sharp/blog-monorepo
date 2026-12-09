<template>
  <view class="finance-header card">
    <view class="finance-summary-row">
      <view class="finance-summary-item">
        <text class="finance-summary-label">总收入</text>
        <text class="finance-summary-value money-inflow">¥{{ inflowTotal }}</text>
      </view>
      <view class="finance-summary-divider" />
      <view class="finance-summary-item">
        <text class="finance-summary-label">总支出</text>
        <text class="finance-summary-value money-outflow">¥{{ outflowTotal }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
  defineProps<{
    inflowTotal: string;
    outflowTotal: string;
  }>();
</script>

<style lang="scss" scoped>
  .finance-header {
    margin: 0 20rpx;
  }
  .finance-summary-row {
    display: flex;
    align-items: center;
  }
  .finance-summary-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .finance-summary-label {
    font-size: 24rpx;
    color: var(--y-text-color-2, #999);
  }
  .finance-summary-value {
    font-size: 36rpx;
    font-weight: bold;
    margin-top: 8rpx;
  }
  .finance-summary-divider {
    width: 2rpx;
    height: 60rpx;
    background-color: var(--y-border-color, #e4e7ed);
  }
</style>
