<template>
  <view class="group-page">
      <scroll-view scroll-y class="group-scroll">
        <view class="group-list card">
          <u-cell-group :border="false">
            <u-cell-item title="图片管理" icon="photo" @click="navigateTo('/pages/file/image/image')" />
            <u-cell-item title="仓库管理" icon="trash" @click="navigateTo('/pages/file/repo/list')" />
            <u-cell-item title="数据备份" icon="download" @click="navigateTo('/pages/system/backup/backup')" />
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

<style lang="scss" scoped></style>
