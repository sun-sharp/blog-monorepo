<template>
  <u-config-provider :dark-mode="mode">
    <view class="uric-detail-page" :class="{ dark: isDark }">
      <scroll-view scroll-y class="uric-detail-scroll">
        <view v-if="loading && !uric.measureTime" class="uric-detail-loading">
          <u-loading mode="circle" size="60" />
          <text class="uric-detail-loading-text" :class="{ dark: isDark }">加载中...</text>
        </view>

        <view v-if="uric.measureTime" class="uric-detail-info card" :class="{ dark: isDark }">
          <view class="info-row" :class="{ dark: isDark }">
            <text class="info-label" :class="{ dark: isDark }">测量时间</text>
            <text class="info-value" :class="{ dark: isDark }">{{ uric.measureTime || '--' }}</text>
          </view>
          <view class="info-row" :class="{ dark: isDark }">
            <text class="info-label" :class="{ dark: isDark }">测量方式</text>
            <text class="info-value type" :class="{ dark: isDark }">{{ typeLabel || '--' }}</text>
          </view>

          <view class="info-row" :class="{ dark: isDark }">
            <text class="info-label" :class="{ dark: isDark }">尿酸值</text>
            <view class="info-value-wrap">
              <text class="info-value" :class="[{ dark: isDark }, uric.uricAcid != null ? getUricLevelClass(uric.uricAcid) : '']">
                {{ uric.uricAcid != null ? `${uric.uricAcid} umol/L` : '--' }}
              </text>
              <view class="info-help-icon" @click.stop="showUricHelp = true">
                <u-icon name="info-circle" size="40" :color="getUricLevelColor(uric.uricAcid)" />
              </view>
            </view>
          </view>

          <view class="info-row" :class="{ dark: isDark }">
            <text class="info-label" :class="{ dark: isDark }">血糖值</text>
            <view class="info-value-wrap">
              <text
                class="info-value"
                :class="[{ dark: isDark }, uric.bloodGlucose != null ? getBloodGlucoseLevelClass(uric.bloodGlucose, uric.bloodSugarPeriod) : '']">
                {{ uric.bloodGlucose != null ? `${uric.bloodGlucose} mmol/L` : '--' }}
              </text>
              <view class="info-help-icon" @click.stop="showBloodHelp = true">
                <u-icon name="info-circle" size="40" :color="getBloodGlucoseLevelColor(uric.bloodGlucose, uric.bloodSugarPeriod)" />
              </view>
            </view>
          </view>

          <view class="info-row" :class="{ dark: isDark }">
            <text class="info-label" :class="{ dark: isDark }">血糖检测时段</text>
            <text class="info-value" :class="{ dark: isDark }">{{ periodLabel || '--' }}</text>
          </view>
        </view>
      </scroll-view>

      <view v-if="uric.measureTime" class="uric-detail-footer" :class="{ dark: isDark }">
        <view class="uric-detail-action-btn" @click="goToEdit">
          <u-icon name="edit-pen" size="30" color="#007aff" />
          <text class="uric-detail-action-text">编辑</text>
        </view>
        <view class="uric-detail-action-btn uric-detail-action-btn-danger" @click="onDelete">
          <u-icon name="trash" size="30" color="#dd524d" />
          <text class="uric-detail-action-text uric-detail-action-text-danger">删除</text>
        </view>
      </view>

      <uric-help-popup v-model="showUricHelp" type="uric" :dark="isDark" />
      <uric-help-popup v-model="showBloodHelp" type="blood" :dark="isDark" />
    </view>
  </u-config-provider>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { onLoad, onShow } from '@dcloudio/uni-app';
  import { uricApi } from '../../../api';
  import { consumeRefreshFlag, setRefreshFlag } from '../../../composables/useRefreshFlag';
  import { useAppTheme } from '../../../composables/useAppTheme';
  import { measureTypeOption, bloodSugarPeriodOption } from '../../../../shared/src/constants/api-type';
  import type { ApiUricItem } from '/#/api/capital/uric';
  import UricHelpPopup from './components/uric-help-popup.vue';

  const { isDark, mode } = useAppTheme();

  const id = ref('');
  const loading = ref(false);
  const uric = ref<Partial<ApiUricItem>>({});

  const showUricHelp = ref(false);
  const showBloodHelp = ref(false);

  const typeLabel = computed(() => {
    const item = measureTypeOption.find((o) => o.value === uric.value.measureType);
    return item?.label || '';
  });

  const periodLabel = computed(() => {
    if (uric.value.bloodSugarPeriod == null) return '';
    const item = bloodSugarPeriodOption.find((o) => o.value === uric.value.bloodSugarPeriod);
    return item?.label || '';
  });

  function getUricLevelClass(value: number): string {
    if (value < 180) return 'uric-level-warn';
    if (value <= 360) return 'uric-level-normal';
    if (value <= 420) return 'uric-level-warn';
    if (value <= 540) return 'uric-level-danger';
    return 'uric-level-critical';
  }

  function getBloodGlucoseLevelClass(value: number, period?: number): string {
    if (value < 3.9) return 'uric-level-danger';
    if (period === 1) {
      // 空腹血糖
      if (value <= 6.1) return 'uric-level-normal';
      if (value < 7.0) return 'uric-level-warn';
      return 'uric-level-danger';
    } else {
      // 非空腹血糖
      if (value <= 7.8) return 'uric-level-normal';
      if (value < 11.1) return 'uric-level-warn';
      return 'uric-level-danger';
    }
  }

  // 图标颜色与数值等级颜色对应（色值与 $uni-color-* 默认值一致）
  function getUricLevelColor(value?: number | null): string {
    if (value == null) return '#909399';
    if (value < 180) return '#f0ad4e';
    if (value <= 360) return '#4cd964';
    if (value <= 420) return '#f0ad4e';
    if (value <= 540) return '#dd524d';
    return '#c0392b';
  }

  function getBloodGlucoseLevelColor(value?: number | null, period?: number): string {
    if (value == null) return '#909399';
    if (value < 3.9) return '#dd524d';
    if (period === 1) {
      if (value <= 6.1) return '#4cd964';
      if (value < 7.0) return '#f0ad4e';
      return '#dd524d';
    }
    if (value <= 7.8) return '#4cd964';
    if (value < 11.1) return '#f0ad4e';
    return '#dd524d';
  }

  async function loadDetail() {
    if (!id.value) return;
    loading.value = true;
    try {
      const res = await uricApi.details(id.value);
      uric.value = res || {};
    } catch (e) {
      console.error(e);
    } finally {
      loading.value = false;
    }
  }

  function goToEdit() {
    uni.navigateTo({ url: `/pages/system/uric/uric-edit?id=${id.value}` });
  }

  function onDelete() {
    uni.showModal({
      title: '确认删除',
      content: `确定删除记录「${uric.value.measureTime || ''}」？`,
      success: async (res) => {
        if (res.confirm) {
          try {
            await uricApi.remove(id.value);
            uni.showToast({ title: '删除成功', icon: 'success' });
            setRefreshFlag('uric');
            setTimeout(() => uni.navigateBack(), 500);
          } catch (e) {
            console.error(e);
          }
        }
      },
    });
  }

  onLoad((options) => {
    if (options?.id) {
      id.value = options.id;
      uni.setNavigationBarTitle({ title: '尿酸血糖详情' });
      loadDetail();
    }
  });

  onShow(() => {
    if (id.value && consumeRefreshFlag('uric')) {
      loadDetail();
      setRefreshFlag('uric');
    }
  });
</script>

<style lang="scss" scoped>
  .uric-detail-page {
    display: flex;
    flex-direction: column;
    height: 100vh;
    overflow: hidden;
    /* #ifdef H5 */
    height: 100%;
    /* #endif */
    background-color: $uni-bg-color-grey;
    transition: background-color 0.2s;

    &.dark {
      background-color: $dark-page-bg;
    }
  }

  .uric-detail-scroll {
    flex: 1;
    height: 0;
    padding: 20rpx;
    box-sizing: border-box;
  }

  .uric-detail-loading {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding-top: 200rpx;
  }

  .uric-detail-loading-text {
    margin-top: 20rpx;
    color: $uni-text-color-grey;
    font-size: $uni-font-size-sm;
  }

  .uric-detail-footer {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 20rpx;
    padding: 20rpx 24rpx;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
    background-color: #ffffff;
    border-top: 1rpx solid #e5e5e5;
    transition: background-color 0.2s;

    &.dark {
      background-color: $dark-card-bg;
      border-top-color: $dark-border-color;
    }
  }

  .uric-detail-action-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8rpx;
    padding: 16rpx 28rpx;
    border-radius: 44rpx;
    min-width: 150rpx;
  }

  .uric-detail-action-text {
    font-size: $uni-font-size-base;
    color: #007aff;
  }

  .uric-detail-action-text-danger {
    color: #dd524d;
  }

  .info-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding: 20rpx 0;
    border-bottom: 1rpx solid $uni-border-color;

    &:last-child {
      border-bottom: none;
    }

    &.dark {
      border-bottom-color: $dark-border-color;
    }
  }

  .info-label {
    flex-shrink: 0;
    font-size: $uni-font-size-base;
    color: $uni-text-color-grey;
    margin-right: 24rpx;

    &.dark {
      color: $dark-text-color-3;
    }
  }

  .info-value {
    font-size: $uni-font-size-base;
    color: $uni-text-color;
    text-align: right;
    word-break: break-all;

    &.dark {
      color: $dark-text-color;
    }

    &.type {
      font-weight: bold;
      color: $uni-color-primary;

      &.dark {
        color: #4d9fff;
      }
    }
  }

  .info-value-wrap {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10rpx;
    flex: 1;
    min-width: 0;
  }

  .info-help-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    &:active {
      opacity: 0.75;
    }
  }

  /* 尿酸 / 血糖等级颜色，与 uric.vue 保持一致 */
  .uric-level-normal {
    color: $uni-color-success;
  }

  .uric-level-warn {
    color: $uni-color-warning;
  }

  .uric-level-danger {
    color: $uni-color-error;
  }

  .uric-level-critical {
    color: #c0392b;
    font-weight: bold;
  }
</style>
