<template>
  <u-popup v-model="visible" mode="bottom" round closeable>
    <view class="help-popup" :class="{ dark }">
      <!-- 尿酸说明 -->
      <template v-if="type === 'uric'">
        <text class="help-popup-title" :class="{ dark }">尿酸值分级说明</text>
        <text class="help-popup-sub" :class="{ dark }">单位：umol/L（通用保守参考，非临床诊断）</text>
        <view class="help-list">
          <view class="help-item">
            <text class="help-range uric-level-warn">&lt; 180</text>
            <view class="help-item-body">
              <text class="help-item-title" :class="{ dark }">偏低</text>
              <text class="help-item-desc" :class="{ dark }">尿酸过低也需关注，可能与营养不良、某些药物或肾小管问题相关。</text>
            </view>
          </view>
          <view class="help-item">
            <text class="help-range uric-level-normal">180 ~ 360</text>
            <view class="help-item-body">
              <text class="help-item-title" :class="{ dark }">理想区间</text>
              <text class="help-item-desc" :class="{ dark }">低于高尿酸血症诊断线，属于安全范围。</text>
            </view>
          </view>
          <view class="help-item">
            <text class="help-range uric-level-warn">360 ~ 420</text>
            <view class="help-item-body">
              <text class="help-item-title" :class="{ dark }">临界 / 偏高</text>
              <text class="help-item-desc" :class="{ dark }">已接近或达到高尿酸血症诊断线（男性 &gt;420、女性 &gt;360），建议关注饮食。</text>
            </view>
          </view>
          <view class="help-item">
            <text class="help-range uric-level-danger">420 ~ 540</text>
            <view class="help-item-body">
              <text class="help-item-title" :class="{ dark }">高尿酸血症</text>
              <text class="help-item-desc" :class="{ dark }">超过 420 即达诊断标准，痛风风险上升。</text>
            </view>
          </view>
          <view class="help-item">
            <text class="help-range uric-level-critical">&gt; 540</text>
            <view class="help-item-body">
              <text class="help-item-title" :class="{ dark }">显著升高</text>
              <text class="help-item-desc" :class="{ dark }">临床常作为启动降尿酸药物治疗的参考阈值，痛风 / 肾损害风险明显增高。</text>
            </view>
          </view>
        </view>
      </template>

      <!-- 血糖说明 -->
      <template v-else-if="type === 'blood'">
        <text class="help-popup-title" :class="{ dark }">血糖值分级说明</text>
        <text class="help-popup-sub" :class="{ dark }">单位：mmol/L（通用参考，非临床诊断）</text>

        <text class="help-section-title" :class="{ dark }">低血糖判断（不分时段）</text>
        <view class="help-list">
          <view class="help-item">
            <text class="help-range uric-level-danger">&lt; 3.9</text>
            <view class="help-item-body">
              <text class="help-item-title" :class="{ dark }">低血糖</text>
              <text class="help-item-desc" :class="{ dark }">3.9 为低血糖诊断切点，无论空腹还是餐后都属危险，需及时处理。</text>
            </view>
          </view>
        </view>

        <text class="help-section-title" :class="{ dark }">空腹血糖</text>
        <view class="help-list">
          <view class="help-item">
            <text class="help-range uric-level-normal">3.9 ~ 6.1</text>
            <view class="help-item-body">
              <text class="help-item-title" :class="{ dark }">正常</text>
              <text class="help-item-desc" :class="{ dark }">空腹血糖正常。</text>
            </view>
          </view>
          <view class="help-item">
            <text class="help-range uric-level-warn">6.1 ~ 7.0</text>
            <view class="help-item-body">
              <text class="help-item-title" :class="{ dark }">空腹血糖受损（IFG）</text>
              <text class="help-item-desc" :class="{ dark }">属糖尿病前期，需生活方式干预。</text>
            </view>
          </view>
          <view class="help-item">
            <text class="help-range uric-level-danger">≥ 7.0</text>
            <view class="help-item-body">
              <text class="help-item-title" :class="{ dark }">达到糖尿病诊断切点</text>
              <text class="help-item-desc" :class="{ dark }">空腹 ≥7.0 mmol/L 达诊断切点，需复查确认。</text>
            </view>
          </view>
        </view>

        <text class="help-section-title" :class="{ dark }">非空腹（餐后）</text>
        <view class="help-list">
          <view class="help-item">
            <text class="help-range uric-level-normal">3.9 ~ 7.8</text>
            <view class="help-item-body">
              <text class="help-item-title" :class="{ dark }">正常</text>
              <text class="help-item-desc" :class="{ dark }">餐后 2 小时 血糖正常。</text>
            </view>
          </view>
          <view class="help-item">
            <text class="help-range uric-level-warn">7.8 ~ 11.1</text>
            <view class="help-item-body">
              <text class="help-item-title" :class="{ dark }">糖耐量异常（IGT）</text>
              <text class="help-item-desc" :class="{ dark }">糖调节受损，属糖尿病前期。</text>
            </view>
          </view>
          <view class="help-item">
            <text class="help-range uric-level-danger">≥ 11.1</text>
            <view class="help-item-body">
              <text class="help-item-title" :class="{ dark }">达到糖尿病诊断切点</text>
              <text class="help-item-desc" :class="{ dark }">餐后 2h ≥11.1 mmol/L 达诊断切点，需复查确认。</text>
            </view>
          </view>
        </view>
      </template>
    </view>
  </u-popup>
</template>

<script lang="ts" setup>
  import { computed } from 'vue';

  interface Props {
    modelValue: boolean;
    type: 'uric' | 'blood';
    dark?: boolean;
  }

  const props = withDefaults(defineProps<Props>(), {
    dark: false,
  });

  const emit = defineEmits<{
    (e: 'update:modelValue', value: boolean): void;
  }>();

  // 双向绑定到 u-popup 的 v-model
  const visible = computed({
    get: () => props.modelValue,
    set: (val) => emit('update:modelValue', val),
  });
</script>

<style lang="scss" scoped>
  .help-popup {
    padding: 32rpx 32rpx calc(32rpx + env(safe-area-inset-bottom));
    max-height: 75vh;
    overflow-y: auto;
    box-sizing: border-box;
    background-color: #ffffff;

    &.dark {
      background-color: $dark-card-bg;
    }
  }

  .help-popup-title {
    display: block;
    font-size: $uni-font-size-lg;
    font-weight: 600;
    color: $uni-text-color;

    &.dark {
      color: $dark-text-color;
    }
  }

  .help-popup-sub {
    display: block;
    margin-top: 8rpx;
    font-size: $uni-font-size-sm;
    color: $uni-text-color-grey;

    &.dark {
      color: $dark-text-color-3;
    }
  }

  .help-section-title {
    display: block;
    margin: 24rpx 0 4rpx;
    font-size: $uni-font-size-base;
    font-weight: 600;
    color: $uni-text-color;

    &.dark {
      color: $dark-text-color;
    }
  }

  .help-list {
    margin-top: 16rpx;
  }

  .help-item {
    display: flex;
    align-items: flex-start;
    gap: 20rpx;
    padding: 18rpx 0;
    border-bottom: 1rpx solid $uni-border-color;

    &:last-child {
      border-bottom: none;
    }

    .help-popup.dark & {
      border-bottom-color: $dark-border-color;
    }
  }

  .help-range {
    flex-shrink: 0;
    min-width: 160rpx;
    font-size: $uni-font-size-base;
    font-weight: bold;
    line-height: 1.5;
  }

  .help-item-body {
    flex: 1;
    min-width: 0;
  }

  .help-item-title {
    display: block;
    font-size: $uni-font-size-base;
    font-weight: 500;
    color: $uni-text-color;

    &.dark {
      color: $dark-text-color;
    }
  }

  .help-item-desc {
    display: block;
    margin-top: 6rpx;
    font-size: $uni-font-size-sm;
    line-height: 1.6;
    color: $uni-text-color-grey;

    &.dark {
      color: $dark-text-color-3;
    }
  }

  /* 与页面 uric-level-* 颜色保持一致 */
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
