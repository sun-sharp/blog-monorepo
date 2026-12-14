<template>
  <u-popup :model-value="modelValue" mode="bottom" :border-radius="24" :safe-area-inset-bottom="true" @close="close">
    <view class="finance-filter-popup">
      <view class="finance-filter-popup-header">
        <text class="finance-filter-popup-title">筛选</text>
        <view class="finance-filter-popup-close" @click="close">
          <u-icon name="close" size="36" color="var(--y-text-color-3, #999)" />
        </view>
      </view>
      <scroll-view scroll-y class="finance-filter-popup-body">
        <view class="finance-filter-popup-row">
          <text class="finance-filter-popup-label">来源</text>
          <u-subsection
            :list="sourceOptions"
            :current="localSource"
            mode="button"
            :active-color="primaryColor"
            inactive-color="var(--y-text-color-2, #666666)"
            bg-color="var(--y-bg-hover, #f5f5f5)"
            size="mini"
            @change="onSourceChange" />
        </view>
        <view class="finance-filter-popup-row">
          <text class="finance-filter-popup-label">收支</text>
          <u-subsection
            :list="flowOptions"
            :current="localFlow"
            mode="button"
            :active-color="primaryColor"
            inactive-color="var(--y-text-color-2, #666666)"
            bg-color="var(--y-bg-hover, #f5f5f5)"
            size="mini"
            @change="(i) => (localFlow = i)" />
        </view>

        <!-- 账单类型：所有来源都可选（原 bankBillType 已合并到这里） -->
        <view class="finance-filter-popup-row">
          <view class="finance-filter-popup-label-row">
            <text class="finance-filter-popup-label">账单类型</text>
            <u-icon v-if="localBillType" name="close-circle-fill" size="28" color="var(--y-text-color-3, #999)" @click="localBillType = undefined" />
          </view>
          <view class="finance-filter-popup-select" @click="openSelect('billType')">
            <text :class="['finance-filter-popup-select-value', !localBillType && 'placeholder']">
              {{ localBillType ? getBillTypeLabel(localBillType) : '全部' }}
            </text>
            <u-icon name="arrow-right" size="24" color="var(--y-text-color-3, #999)" />
          </view>
        </view>

        <!-- 账单方式：所有来源都可选（原 bankType 已合并到这里） -->
        <view class="finance-filter-popup-row">
          <view class="finance-filter-popup-label-row">
            <text class="finance-filter-popup-label">账单方式</text>
            <u-icon v-if="localBillMethod" name="close-circle-fill" size="28" color="var(--y-text-color-3, #999)" @click="localBillMethod = undefined" />
          </view>
          <view class="finance-filter-popup-select" @click="openSelect('billMethod')">
            <text :class="['finance-filter-popup-select-value', !localBillMethod && 'placeholder']">
              {{ localBillMethod ? getBillMethodLabel(localBillMethod) : '全部' }}
            </text>
            <u-icon name="arrow-right" size="24" color="var(--y-text-color-3, #999)" />
          </view>
        </view>
      </scroll-view>
      <view class="finance-filter-popup-footer">
        <u-button @click="reset">重置</u-button>
        <u-button type="primary" :color="primaryColor" @click="confirm">确定</u-button>
      </view>
    </view>
  </u-popup>

  <!-- 内部复用 OptionSelect 选择器 -->
  <option-select
    ref="filterSelectRef"
    v-model="filterSelectVisible"
    :title="filterSelectTitle"
    :list="filterSelectList"
    :current-value="filterSelectCurrent"
    :full-top-inset="true"
    @confirm="onFilterSelectConfirm" />
</template>

<script setup lang="ts">
  import { ref, computed, watch } from 'vue';
  import { useApiTypeStore } from '../../store';
  import { useAppTheme } from '../../composables/useAppTheme';
  import OptionSelect from '../option-select/option-select.vue';

  const props = defineProps<{
    modelValue: boolean;
    source: number;
    flow: number;
    billType?: number;
    billMethod?: number;
  }>();

  const emit = defineEmits<{
    (e: 'update:modelValue', v: boolean): void;
    (e: 'confirm', data: any): void;
  }>();

  const apiTypeStore = useApiTypeStore();
  const { currentTheme } = useAppTheme();
  const primaryColor = computed(() => currentTheme.value?.color?.primary || '#007aff');

  const sourceOptions = ['全部', '银行', '支付宝', '微信', '人工录入'];
  const flowOptions = ['全部', '收入', '支出'];

  // 本地状态，避免直接修改 props
  const localSource = ref(0);
  const localFlow = ref(0);
  const localBillType = ref<number | undefined>(undefined);
  const localBillMethod = ref<number | undefined>(undefined);

  // 监听父组件打开弹窗，同步本地状态
  watch(
    () => props.modelValue,
    (val) => {
      if (val) {
        localSource.value = props.source;
        localFlow.value = props.flow;
        localBillType.value = props.billType;
        localBillMethod.value = props.billMethod;
      }
    }
  );

  function onSourceChange(index: number) {
    localSource.value = index;
    // 切换来源时清空类型/方式（不同来源使用的码段可能不同）
    localBillType.value = undefined;
    localBillMethod.value = undefined;
  }

  function getBillTypeLabel(val: number) {
    return apiTypeStore.getBillTypeOption.find((o) => o.value === val)?.label || '';
  }
  function getBillMethodLabel(val: number) {
    return apiTypeStore.getBillMethodOption.find((o) => o.value === val)?.label || '';
  }

  // 子选择器逻辑
  const filterSelectVisible = ref(false);
  const filterSelectTitle = ref('');
  const filterSelectList = ref<any[]>([]);
  const filterSelectField = ref<'billType' | 'billMethod' | ''>('');
  const filterSelectRef = ref();

  const filterSelectCurrent = computed(() => {
    if (filterSelectField.value === 'billType') return localBillType.value;
    if (filterSelectField.value === 'billMethod') return localBillMethod.value;
    return undefined;
  });

  function openSelect(field: 'billType' | 'billMethod') {
    filterSelectField.value = field;
    if (field === 'billType') {
      filterSelectList.value = apiTypeStore.getBillTypeOption;
      filterSelectTitle.value = '选择账单类型';
    } else if (field === 'billMethod') {
      filterSelectList.value = apiTypeStore.getBillMethodOption;
      filterSelectTitle.value = '选择账单方式';
    }
    filterSelectVisible.value = true;
  }

  function onFilterSelectConfirm(item: any) {
    const val = (Array.isArray(item) ? item[0] : item)?.value as number;
    if (filterSelectField.value === 'billType') localBillType.value = val;
    else if (filterSelectField.value === 'billMethod') localBillMethod.value = val;
  }

  function reset() {
    localSource.value = 0;
    localFlow.value = 0;
    localBillType.value = undefined;
    localBillMethod.value = undefined;
  }

  function confirm() {
    emit('confirm', {
      source: localSource.value,
      flow: localFlow.value,
      billType: localBillType.value,
      billMethod: localBillMethod.value,
    });
  }

  function close() {
    emit('update:modelValue', false);
  }

  defineExpose({
    isFullFilterVisible: () => filterSelectRef.value?.isFullFilterVisible?.(),
    closeFullFilter: () => filterSelectRef.value?.closeFullFilter?.(),
  });
</script>

<style lang="scss" scoped>
  .finance-filter-popup {
    display: flex;
    flex-direction: column;
    max-height: 70vh;
    width: 100%;
    box-sizing: border-box;
    background-color: var(--y-card-bg, #ffffff);
  }
  .finance-filter-popup-header {
    display: flex;
    justify-content: center;
    align-items: center;
    position: relative;
    padding: 32rpx 30rpx 16rpx;
  }
  .finance-filter-popup-title {
    font-size: 32rpx;
    font-weight: 600;
    color: var(--y-text-color, #333);
  }
  .finance-filter-popup-close {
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
  .finance-filter-popup-body {
    flex: 1;
    padding: 0 30rpx;
    max-height: 50vh;
    overflow-x: hidden;
    box-sizing: border-box;
  }
  .finance-filter-popup-row {
    padding: 20rpx 0;
    border-bottom: 1rpx solid var(--y-border-color, #f0f0f0);
    &:last-child {
      border-bottom: none;
    }
  }
  .finance-filter-popup-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12rpx;
  }
  .finance-filter-popup-label {
    font-size: 26rpx;
    color: var(--y-text-color-2, #666);
  }
  .finance-filter-popup-select {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16rpx 20rpx;
    background-color: var(--y-bg-hover, #f5f5f5);
    border-radius: 12rpx;
  }
  .finance-filter-popup-select-value {
    font-size: 26rpx;
    color: var(--y-text-color, #333);
    &.placeholder {
      color: var(--y-text-color-3, #999);
    }
  }
  .finance-filter-popup-footer {
    display: flex;
    gap: 20rpx;
    padding: 20rpx 30rpx;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
    border-top: 1rpx solid var(--y-border-color, #f0f0f0);
  }
</style>
