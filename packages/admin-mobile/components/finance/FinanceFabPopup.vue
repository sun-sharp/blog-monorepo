<template>
  <u-popup :model-value="modelValue" mode="bottom" :border-radius="24" :safe-area-inset-bottom="true" @close="$emit('update:modelValue', false)">
    <view class="finance-fab-popup">
      <view class="finance-fab-popup-header">
        <text class="finance-fab-popup-title">快捷操作</text>
        <view class="finance-fab-popup-close" @click="$emit('update:modelValue', false)">
          <u-icon name="close" size="36" color="var(--y-text-color-3, #999)" />
        </view>
      </view>
      <view class="finance-fab-popup-body">
        <view v-for="action in actions" :key="action.key" class="finance-fab-action-item" @click="onAction(action.key)">
          <view class="finance-fab-action-icon" :style="{ backgroundColor: action.bgColor }">
            <u-icon :name="action.icon" size="40" :color="action.iconColor" />
          </view>
          <view class="finance-fab-action-content">
            <text class="finance-fab-action-label">{{ action.label }}</text>
            <text class="finance-fab-action-desc">{{ action.desc }}</text>
          </view>
          <u-icon name="arrow-right" size="32" color="var(--y-text-color-3, #ccc)" />
        </view>
      </view>
    </view>
  </u-popup>
</template>

<script setup lang="ts">
  defineProps<{ modelValue: boolean }>();
  const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void; (e: 'action', key: string): void }>();

  const actions = [
    { key: 'manual', label: '录入账单', desc: '人工录入一条账单', icon: 'edit-pen', iconColor: '#6366f1', bgColor: 'rgba(99, 102, 241, 0.1)' },
    { key: 'upload', label: '导入账单', desc: '上传银行/支付宝/微信账单', icon: 'download', iconColor: '#007aff', bgColor: 'rgba(0, 122, 255, 0.1)' },
    { key: 'summary', label: '财务汇总', desc: '查看收支统计与图表分析', icon: 'grid', iconColor: '#f0ad4e', bgColor: 'rgba(240, 173, 78, 0.1)' },
    {
      key: 'weChatBalance',
      label: '处理零钱余额',
      desc: '按时间范围处理微信零钱余额',
      icon: 'weixin-fill',
      iconColor: '#07c160',
      bgColor: 'rgba(7, 193, 96, 0.1)',
    },
    {
      key: 'aliPayBalance',
      label: '处理支付宝余额',
      desc: '按时间范围处理支付宝余额',
      icon: 'zhifubao',
      iconColor: '#1677ff',
      bgColor: 'rgba(22, 119, 255, 0.1)',
    },
    {
      key: 'aliPayBalanceBaby',
      label: '处理余额宝',
      desc: '按时间范围处理支付宝余额宝',
      icon: 'rmb-circle',
      iconColor: '#ff9900',
      bgColor: 'rgba(255, 153, 0, 0.1)',
    },
  ];

  function onAction(key: string) {
    emit('update:modelValue', false);
    emit('action', key);
  }
</script>

<style lang="scss" scoped>
  .finance-fab-popup {
    background-color: var(--y-card-bg, #ffffff);
  }
  .finance-fab-popup-header {
    display: flex;
    justify-content: center;
    align-items: center;
    position: relative;
    padding: 36rpx 30rpx 24rpx;
    border-bottom: 1rpx solid var(--y-border-color, #f0f0f0);
  }
  .finance-fab-popup-title {
    font-size: 32rpx;
    font-weight: 600;
    color: var(--y-text-color, #333);
  }
  .finance-fab-popup-close {
    position: absolute;
    right: 24rpx;
    top: 50%;
    transform: translateY(-50%);
    width: 56rpx;
    height: 56rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background-color: var(--y-bg-hover, #f5f5f5);
  }
  .finance-fab-popup-body {
    padding: 12rpx 0;
    padding-bottom: calc(12rpx + env(safe-area-inset-bottom));
  }
  .finance-fab-action-item {
    display: flex;
    align-items: center;
    padding: 28rpx 30rpx;
    gap: 24rpx;
    &:active {
      background-color: var(--y-bg-hover, #f8f8f8);
    }
  }
  .finance-fab-action-icon {
    width: 80rpx;
    height: 80rpx;
    border-radius: 20rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .finance-fab-action-content {
    flex: 1;
    min-width: 0;
  }
  .finance-fab-action-label {
    font-size: 30rpx;
    font-weight: 500;
    color: var(--y-text-color, #333);
    display: block;
  }
  .finance-fab-action-desc {
    font-size: 24rpx;
    color: var(--y-text-color-2, #999);
    margin-top: 6rpx;
    display: block;
  }
</style>
