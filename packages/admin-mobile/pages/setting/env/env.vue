<template>
  <view class="mobile-page">
    <scroll-view scroll-y class="mobile-scroll">
      <view class="mobile-scroll-content">
        <!-- 当前生效环境卡片 -->
        <view class="env-card" :style="{ background: config.theme }">
          <view class="env-card__tag">
            当前生效环境
            <text v-if="isCustom" class="env-card__custom">（已手动切换）</text>
          </view>
          <view class="env-card__name">{{ config.name }}</view>
          <view class="env-card__url">{{ config.baseUrl }}</view>
          <view class="env-card__db">DB：{{ config.capitalDatabaseName }} / {{ config.blogDatabaseName }}</view>
        </view>

        <!-- 构建信息 -->
        <view class="env-build">
          <u-icon name="info-circle" size="14" color="#2979ff" />
          <text class="env-build__text">
            当前包构建环境：
            <text class="env-build__key">{{ builtinConfig.name }}</text>
          </text>
        </view>

        <!-- 环境选择：手写列表，不依赖 uview 插槽 -->
        <view class="env-section">
          <view class="env-section__title">选择环境</view>
          <view class="env-list">
            <view v-for="item in envList" :key="item.key" class="env-item" :class="{ 'env-item--active': envKey === item.key }" @click="handleSelect(item.key)">
              <view class="env-item__dot" :style="{ background: item.theme }" />
              <view class="env-item__content">
                <view class="env-item__name">{{ item.name }}</view>
                <view class="env-item__desc">{{ item.desc }}</view>
              </view>
              <view v-if="envKey === item.key" class="env-item__check">
                <u-icon name="checkmark-circle-fill" :color="item.theme" size="22" />
              </view>
            </view>
          </view>
        </view>

        <!-- 接口地址详情 -->
        <view class="env-section">
          <view class="env-section__title">接口地址</view>
          <view class="env-detail">
            <view class="env-detail__row">
              <text class="env-detail__label">后端基础地址</text>
              <text class="env-detail__value">{{ config.baseUrl }}</text>
            </view>
            <view class="env-detail__row">
              <text class="env-detail__label">Capital 接口</text>
              <text class="env-detail__value">{{ config.capitalApiUrl }}</text>
            </view>
            <view class="env-detail__row">
              <text class="env-detail__label">Blog 接口</text>
              <text class="env-detail__value">{{ config.blogApiUrl }}</text>
            </view>
            <view class="env-detail__row">
              <text class="env-detail__label">Backup 接口</text>
              <text class="env-detail__value">{{ config.backupApiUrl }}</text>
            </view>
            <view class="env-detail__row">
              <text class="env-detail__label">PM2 日志接口</text>
              <text class="env-detail__value">{{ config.pm2LogApiUrl }}</text>
            </view>
          </view>
        </view>

        <!-- 提示 -->
        <view class="env-tip">
          <u-icon name="info-circle" size="40" color="#ff9900" />
          <text class="env-tip__text">切换环境后将清除本地所有缓存（含登录状态），并返回登录页重新登录。重启应用后会保留您选择的环境。</text>
        </view>
      </view>
    </scroll-view>

    <!-- 底部操作 -->
    <view class="fixed-bottom-btn">
      <u-button type="info" shape="circle" :disabled="!isCustom || switching" :loading="switching" @click="handleReset">
        恢复构建默认（{{ builtinConfig.name }}）
      </u-button>
    </view>
  </view>
</template>

<script setup lang="ts">
  import { ref, computed, onMounted } from 'vue';
  import { useEnvStore } from '../../../store/modules/env';
  import { useUserStore } from '../../../store/modules/user';
  import { BUILTIN_ENV_KEY, ENV_LIST, type EnvKey } from '../../../utils/env';

  const envStore = useEnvStore();

  // 直接引常量，不走 storeToRefs，彻底避开数组解构的坑
  const envList = computed(() => ENV_LIST);
  const envKey = computed(() => envStore.envKey);
  const config = computed(() => envStore.config);
  const builtinConfig = computed(() => envStore.builtinConfig);
  const isCustom = computed(() => envStore.isCustom);

  const switching = ref(false);

  const envNameMap: Record<EnvKey, string> = {
    production: '生产环境',
    development: '开发环境',
    local: '本地环境',
  };

  onMounted(() => {
    console.log('[env] ENV_LIST =', ENV_LIST);
    console.log('[env] envList.length =', envList.value.length);
    console.log('[env] envKey =', envKey.value);
    console.log('[env] BUILTIN_ENV_KEY =', BUILTIN_ENV_KEY);
    console.log('[env] VITE_APP_ENV =', (import.meta as any).env?.VITE_APP_ENV);
  });

  function handleSelect(key: EnvKey) {
    if (switching.value || key === envKey.value) return;

    uni.showModal({
      title: key === 'production' ? '切换生产环境' : '切换环境',
      content:
        key === 'production'
          ? '生产环境使用线上正式数据，切换后将清除本地缓存并退出登录，确定切换吗？'
          : `将切换到「${envNameMap[key]}」，切换后将清除本地缓存并退出登录，确定？`,
      confirmColor: key === 'production' ? '#e54d42' : '#2979ff',
      success: (res) => {
        if (!res.confirm) return;
        const changed = envStore.setEnv(key);
        if (changed) afterEnvChanged();
      },
    });
  }

  function handleReset() {
    if (switching.value) return;

    uni.showModal({
      title: '恢复默认',
      content: `将恢复为当前包构建环境「${builtinConfig.value.name}」，切换后将清除本地缓存并退出登录，确定？`,
      success: (res) => {
        if (!res.confirm) return;
        const changed = envStore.resetEnv();
        if (!changed) {
          uni.showToast({ title: '当前已是默认环境', icon: 'none' });
          return;
        }
        afterEnvChanged();
      },
    });
  }

  function afterEnvChanged() {
    if (switching.value) return;
    switching.value = true;

    try {
      const userStore = useUserStore();
      userStore.$reset();
    } catch (e) {
      console.warn('[env] reset user store failed:', e);
    }

    uni.showToast({
      title: '环境已切换，请重新登录',
      icon: 'none',
      duration: 1500,
    });

    setTimeout(() => {
      uni.reLaunch({ url: '/pages/login/login' });
    }, 1500);
  }
</script>

<style lang="scss" scoped>
  .env-page {
    height: 100vh;
    /* #ifdef H5 */
    height: 100%;
    /* #endif */
    // padding: 24rpx 24rpx 40rpx;
    display: flex;
    flex-direction: column;
    background-color: $uni-bg-color-grey;
    transition: background-color 0.2s;
    box-sizing: border-box;
  }

  .env-scroll {
    flex: 1;
    height: 0;
    padding: 20rpx;
    box-sizing: border-box;
  }

  .env-card {
    margin-top: 16rpx;
    padding: 32rpx;
    margin-bottom: 20rpx;
    border-radius: 20rpx;
    color: #fff;
    box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.08);

    &__tag {
      font-size: 22rpx;
      opacity: 0.85;
    }

    &__custom {
      margin-left: 8rpx;
      padding: 0 10rpx;
      border-radius: 6rpx;
      background: rgba(255, 255, 255, 0.25);
      font-size: 20rpx;
    }

    &__name {
      margin: 8rpx 0 12rpx;
      font-size: 40rpx;
      font-weight: 600;
    }

    &__url {
      font-size: 26rpx;
      word-break: break-all;
      opacity: 0.95;
    }

    &__db {
      margin-top: 12rpx;
      font-size: 22rpx;
      opacity: 0.8;
    }
  }

  .env-build {
    display: flex;
    align-items: center;
    padding: 16rpx 24rpx;
    margin-bottom: 20rpx;
    border-radius: 12rpx;
    background: #eaf2ff;

    &__text {
      margin-left: 10rpx;
      font-size: 24rpx;
      color: #2979ff;
    }

    &__key {
      font-weight: 600;
    }
  }

  .env-section {
    margin-bottom: 24rpx;

    &__title {
      padding: 16rpx 12rpx 12rpx;
      font-size: 26rpx;
      color: #909399;
    }
  }

  .env-list {
    border-radius: 16rpx;
    background: #fff;
    overflow: hidden;
  }

  .env-item {
    display: flex;
    align-items: center;
    padding: 28rpx 24rpx;
    border-bottom: 1rpx solid #f2f3f5;
    transition: background 0.15s;

    &:last-child {
      border-bottom: none;
    }

    &:active {
      background: #f7f8fa;
    }

    &--active {
      background: #f0f7ff;
    }

    &__dot {
      width: 16rpx;
      height: 16rpx;
      margin-right: 20rpx;
      border-radius: 50%;
      flex-shrink: 0;
    }

    &__content {
      flex: 1;
      min-width: 0;
    }

    &__name {
      font-size: 30rpx;
      color: #303133;
      font-weight: 500;
    }

    &__desc {
      margin-top: 6rpx;
      font-size: 24rpx;
      color: #909399;
      word-break: break-all;
    }

    &__check {
      margin-left: 12rpx;
      flex-shrink: 0;
    }
  }

  .env-detail {
    padding: 0 24rpx;
    border-radius: 16rpx;
    background: #fff;

    &__row {
      display: flex;
      align-items: flex-start;
      padding: 22rpx 0;
      border-bottom: 1rpx solid #f2f3f5;

      &:last-child {
        border-bottom: none;
      }
    }

    &__label {
      width: 200rpx;
      font-size: 26rpx;
      color: #606266;
      flex-shrink: 0;
    }

    &__value {
      flex: 1;
      font-size: 26rpx;
      color: #303133;
      text-align: right;
      word-break: break-all;
    }
  }

  .env-tip {
    display: flex;
    align-items: flex-start;
    padding: 20rpx 24rpx;
    margin-top: 8rpx;

    &__text {
      margin-left: 10rpx;
      font-size: 24rpx;
      color: #909399;
      line-height: 1.5;
    }
  }

  .env-footer {
    margin-top: 32rpx;
  }
</style>
