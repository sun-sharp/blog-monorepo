<template>
  <view class="env-page">
    <!-- 当前生效环境卡片 -->
    <view class="env-card" :style="{ background: config.theme }">
      <view class="env-card__tag">
        当前生效环境
        <text v-if="isCustom" class="env-card__custom">（已手动切换）</text>
      </view>
      <view class="env-card__name">{{ config.name }}</view>
      <view class="env-card__url">{{ config.baseUrl }}</view>
      <view class="env-card__db">
        DB：{{ config.capitalDatabaseName }} / {{ config.blogDatabaseName }}
      </view>
    </view>

    <!-- 构建信息 -->
    <view class="env-build">
      <u-icon name="info-circle" size="14" color="#2979ff" />
      <text class="env-build__text">
        当前包构建环境：<text class="env-build__key">{{ builtinConfig.name }}</text>
      </text>
    </view>

    <!-- 环境选择 -->
    <u-cell-group title="选择环境" :border="false">
      <u-cell
        v-for="item in envList"
        :key="item.key"
        :title="item.name"
        :label="item.desc"
        :border="true"
        @click="handleSelect(item.key)"
      >
        <template #icon>
          <view class="env-dot" :style="{ background: item.theme }" />
        </template>
        <template #value>
          <u-icon
            v-if="envKey === item.key"
            name="checkmark-circle-fill"
            :color="item.theme"
            size="22"
          />
        </template>
      </u-cell>
    </u-cell-group>

    <!-- 接口地址详情 -->
    <u-cell-group title="接口地址" :border="false">
      <u-cell title="后端基础地址" :value="config.baseUrl" />
      <u-cell title="Capital 接口" :value="config.capitalApiUrl" />
      <u-cell title="Blog 接口" :value="config.blogApiUrl" />
      <u-cell title="Backup 接口" :value="config.backupApiUrl" />
      <u-cell title="PM2 日志接口" :value="config.pm2LogApiUrl" />
    </u-cell-group>

    <!-- 提示 -->
    <view class="env-tip">
      <u-icon name="info-circle" size="14" color="#ff9900" />
      <text class="env-tip__text">
        切换环境后将清除本地所有缓存（含登录状态），并返回登录页重新登录。重启应用后会保留您选择的环境。
      </text>
    </view>

    <!-- 底部操作 -->
    <view class="env-footer">
      <u-button
        type="info"
        shape="circle"
        :disabled="!isCustom || switching"
        :loading="switching"
        @click="handleReset"
      >
        恢复构建默认（{{ builtinConfig.name }}）
      </u-button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useEnvStore } from '../../../store/modules/env'
import { useUserStore } from '../../../store/modules/user'
import type { EnvKey } from '../../../utils/env'

const envStore = useEnvStore()
const { envKey, config, builtinConfig, envList, isCustom } = envStore

/** 防抖：切换后到 reLaunch 完成前禁止再次操作 */
const switching = ref(false)

const envNameMap: Record<EnvKey, string> = {
  production: '生产环境',
  development: '开发环境',
  local: '本地环境',
}

function handleSelect(key: EnvKey) {
  if (switching.value || key === envKey.value) return

  uni.showModal({
    title: key === 'production' ? '切换生产环境' : '切换环境',
    content:
      key === 'production'
        ? '生产环境使用线上正式数据，切换后将清除本地缓存并退出登录，确定切换吗？'
        : `将切换到「${envNameMap[key]}」，切换后将清除本地缓存并退出登录，确定？`,
    confirmColor: key === 'production' ? '#e54d42' : '#2979ff',
    success: (res) => {
      if (!res.confirm) return
      const changed = envStore.setEnv(key)
      if (changed) afterEnvChanged()
    },
  })
}

function handleReset() {
  if (switching.value) return

  uni.showModal({
    title: '恢复默认',
    content: `将恢复为当前包构建环境「${builtinConfig.value.name}」，切换后将清除本地缓存并退出登录，确定？`,
    success: (res) => {
      if (!res.confirm) return
      const changed = envStore.resetEnv()
      if (!changed) {
        uni.showToast({ title: '当前已是默认环境', icon: 'none' })
        return
      }
      afterEnvChanged()
    },
  })
}

/** 环境已变更：重置内存态 → 提示 → 回登录页 */
function afterEnvChanged() {
  if (switching.value) return
  switching.value = true

  // storage 已在 setEnv/resetEnv 中被清空，
  // $reset() 重新执行 state() 时会读到空 storage，自然回到默认值
  try {
    const userStore = useUserStore()
    userStore.$reset()
  } catch (e) {
    console.warn('[env] reset user store failed:', e)
  }

  uni.showToast({
    title: '环境已切换，请重新登录',
    icon: 'none',
    duration: 1500,
  })

  setTimeout(() => {
    uni.reLaunch({ url: '/pages/login/login' })
  }, 1500)
}
</script>

<style lang="scss" scoped>
.env-page {
  min-height: 100vh;
  padding: 24rpx 24rpx 40rpx;
  background-color: #f5f6f8;
  box-sizing: border-box;
}

.env-card {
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

.env-dot {
  width: 16rpx;
  height: 16rpx;
  margin-right: 16rpx;
  border-radius: 50%;
}

.env-tip {
  display: flex;
  align-items: flex-start;
  padding: 20rpx 24rpx;
  margin-top: 24rpx;

  &__text {
    margin-left: 10rpx;
    font-size: 24rpx;
    color: #909399;
    line-height: 1.5;
  }
}

.env-footer {
  margin-top: 40rpx;
}
</style>