<template>
    <view class="group-page" :class="{ dark: isDark }">
      <scroll-view scroll-y class="group-scroll">
        <view class="group-list card" :class="{ dark: isDark }">
          <u-cell-group :border="false">
            <u-cell-item title="上传规则" icon="setting" @click="navigateTo('/pages/finance/bill-upload/bill-upload')" />
            <u-cell-item title="财务汇总" icon="grid" @click="navigateTo('/pages/finance/summary/summary')" />
            <u-cell-item title="导入账单" icon="download" @click="navigateTo('/pages/finance/upload/upload')" />
          </u-cell-group>
        </view>
      </scroll-view>
    </view>
</template>

<script lang="ts" setup>
  import { useAppTheme } from '../../../composables/useAppTheme';

  const { isDark, mode } = useAppTheme();

  function navigateTo(url: string) {
    uni.navigateTo({ url });
  }
</script>