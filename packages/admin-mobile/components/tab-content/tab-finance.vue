<template>
  <view class="finance-page">
    <FinanceSummaryHeader :inflow-total="inflowTotal" :outflow-total="outflowTotal" />

    <view class="finance-toolbar">
      <u-search
        v-model="keyword"
        placeholder="搜索交易对方/说明"
        shape="round"
        :show-action="true"
        action-text="搜索"
        bg-color="var(--y-bg-hover, #f5f5f5)"
        input-color="var(--y-text-color, #333)"
        color="var(--y-text-color, #333)"
        @search="handleSearch"
        @custom="handleSearch"
        @clear="handleClear" />
      <view class="finance-toolbar-actions">
        <view class="finance-toolbar-btn" @click="showTimeSelect = true">
          <u-icon name="calendar" size="36" :color="timeLabel ? primaryColor : 'var(--y-text-color-2, #666)'" />
        </view>
        <view class="finance-toolbar-btn" @click="showFilterPopup = true">
          <u-icon name="setting" size="36" :color="hasActiveFilter ? primaryColor : 'var(--y-text-color-2, #666)'" />
        </view>
      </view>
    </view>

    <!-- 筛选标签展示 -->
    <view v-if="timeLabel || hasActiveFilter" class="finance-filter">
      <view
        v-if="timeLabel"
        class="finance-filter-time-tag"
        :style="{ backgroundColor: `${primaryColor}1a`, borderColor: `${primaryColor}4d` }"
        @click="clearTimeRange">
        <u-icon name="calendar" size="24" :color="primaryColor" />
        <text class="finance-filter-time-text" :style="{ color: primaryColor }">{{ timeLabel }}</text>
        <u-icon name="close" size="24" color="var(--y-text-color-3, #999)" />
      </view>
      <view
        v-for="tag in activeFilterTags"
        :key="tag.field"
        class="finance-filter-time-tag"
        :style="{ backgroundColor: `${primaryColor}1a`, borderColor: `${primaryColor}4d` }"
        @click="clearFilterTag(tag.field)">
        <text class="finance-filter-time-text" :style="{ color: primaryColor }">{{ tag.label }}</text>
        <u-icon name="close" size="24" color="var(--y-text-color-3, #999)" />
      </view>
    </view>

    <!-- 账单列表 -->
    <scroll-view
      scroll-y
      class="finance-list-scroll"
      :style="scrollStyle"
      :refresher-enabled="true"
      :refresher-triggered="isRefreshing"
      :refresher-default-style="'black'"
      @refresherrefresh="onPullDownRefresh"
      @scrolltolower="onReachBottom">
      <view v-if="loading && list.length === 0" class="finance-loading">
        <u-loading mode="circle" size="60" :color="primaryColor" />
        <text class="finance-loading-text">加载中...</text>
      </view>
      <view v-if="!loading && list.length === 0" class="finance-empty">
        <u-empty mode="data" text="暂无账单" icon-size="160" />
      </view>
      <view v-if="list.length > 0" class="finance-list">
        <template v-for="(group, date) in groupedByDate" :key="date">
          <view class="finance-date-header">
            <text class="finance-date-text">{{ date }}</text>
          </view>
          <!-- 使用抽取的账单组件 -->
          <FinanceBillItem v-for="item in group" :key="`${item.source}_${item.billId}`" :item="item" @click="goToDetail" />
        </template>
        <u-loadmore :status="loadMoreStatus" @loadmore="loadMore" />
      </view>
    </scroll-view>

    <!-- 悬浮按钮 -->
    <view class="tab-finance-fab" :style="{ background: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}cc)` }" @click="showFabMenu = true">
      <u-icon name="plus" size="44" color="#fff" />
    </view>

    <!-- 弹出层组件 -->
    <FinanceFabPopup v-model="showFabMenu" @action="onFabAction" />

    <FinanceFilterPopup
      ref="filterPopupRef"
      v-model="showFilterPopup"
      :source="appliedSource"
      :flow="appliedFlow"
      :bill-type="appliedBillType"
      :bill-method="appliedBillMethod"
      :bank-type="appliedBankType"
      :bank-bill-type="appliedBankBillType"
      @confirm="onFilterConfirm" />

    <money-time-select v-model:show="showTimeSelect" @confirm="onTimeConfirm" />
    <money-time-select v-model:show="showBalanceTimeSelect" @confirm="onBalanceTimeConfirm" />
  </view>
</template>

<script lang="ts" setup>
  import { ref, computed, watch, onMounted } from 'vue';
  import { consumeRefreshFlag } from '../../composables/useRefreshFlag';
  import { aggregateBillApi, weChatApi, aliPayApi } from '../../api';
  import { useApiTypeStore } from '../../store';
  import { useAppTheme } from '../../composables/useAppTheme';
  import type { ApiAggregateBillItem } from '/#/api/blog/money/aggregate';
  import MoneyTimeSelect from '../money-time-select/money-time-select.vue';
  import FinanceSummaryHeader from '../finance/FinanceSummaryHeader.vue';
  import FinanceBillItem from '../finance/FinanceBillItem.vue';
  import FinanceFabPopup from '../finance/FinanceFabPopup.vue';
  import FinanceFilterPopup from '../finance/FinanceFilterPopup.vue';

  const props = defineProps<{ active: boolean; externalFilter?: { source?: string; bankType?: number; billType?: number } | null }>();

  const apiTypeStore = useApiTypeStore();
  const { currentTheme } = useAppTheme();
  const primaryColor = computed(() => currentTheme.value?.color?.primary || '#007aff');

  const keyword = ref('');
  const list = ref<ApiAggregateBillItem[]>([]);
  const loading = ref(false);
  const isRefreshing = ref(false);
  const total = ref(0);
  const currentPage = ref(1);
  const pageSize = 20;

  const showTimeSelect = ref(false);
  const showFabMenu = ref(false);
  const showFilterPopup = ref(false);
  const showBalanceTimeSelect = ref(false);
  const balanceAction = ref('');
  const timeRange = ref<{ startTime: string; endTime: string } | null>(null);
  const inflowTotal = ref('0.00');
  const outflowTotal = ref('0.00');
  const inited = ref(false);

  // 筛选应用值
  const appliedSource = ref(0);
  const appliedFlow = ref(0);
  const appliedBillType = ref<number | undefined>(undefined);
  const appliedBillMethod = ref<number | undefined>(undefined);
  const appliedBankType = ref<number | undefined>(undefined);
  const appliedBankBillType = ref<number | undefined>(undefined);
  const filterPopupRef = ref();

  const scrollTopOffset = ref(0);
  const scrollStyle = computed(() => (scrollTopOffset.value > 0 ? { height: `calc(100vh - ${scrollTopOffset.value}px)` } : {}));

  const sourceOptions = ['全部', '银行', '支付宝', '微信', '人工录入'];
  const flowOptions = ['全部', '收入', '支出'];
  const sourceValueMap: (undefined | 'bank' | 'aliPay' | 'weChat' | 'manual')[] = [undefined, 'bank', 'aliPay', 'weChat', 'manual'];

  const timeLabel = computed(() => (timeRange.value ? `${timeRange.value.startTime} ~ ${timeRange.value.endTime}` : ''));

  const loadMoreStatus = computed(() => {
    if (loading.value) return 'loading';
    if (list.value.length >= total.value && total.value > 0) return 'nomore';
    return 'loadmore';
  });

  const groupedByDate = computed(() => {
    const groups: Record<string, ApiAggregateBillItem[]> = {};
    list.value.forEach((item) => {
      const date = item.tradeTime?.slice(0, 10) || '未知日期';
      if (!groups[date]) groups[date] = [];
      groups[date].push(item);
    });
    const sorted: Record<string, ApiAggregateBillItem[]> = {};
    Object.keys(groups)
      .sort((a, b) => b.localeCompare(a))
      .forEach((key) => {
        sorted[key] = groups[key];
      });
    return sorted;
  });

  function getBillTypeLabel(val: number) {
    return apiTypeStore.getBillTypeOption.find((o) => o.value === val)?.label || '';
  }
  function getBillMethodLabel(val: number) {
    return apiTypeStore.getBillMethodOption.find((o) => o.value === val)?.label || '';
  }
  function getBankTypeLabel(val: number) {
    return apiTypeStore.getBankTypeOption.find((o) => o.value === val)?.label || '';
  }

  const hasActiveFilter = computed(() => {
    return !!(
      appliedBillType.value ||
      appliedBillMethod.value ||
      appliedBankType.value ||
      appliedBankBillType.value ||
      appliedSource.value !== 0 ||
      appliedFlow.value !== 0
    );
  });

  const activeFilterTags = computed(() => {
    const tags: { field: string; label: string }[] = [];
    if (appliedSource.value !== 0) tags.push({ field: 'source', label: sourceOptions[appliedSource.value] });
    if (appliedFlow.value !== 0) tags.push({ field: 'flow', label: flowOptions[appliedFlow.value] });
    if (appliedBillType.value) tags.push({ field: 'billType', label: getBillTypeLabel(appliedBillType.value) });
    if (appliedBillMethod.value) tags.push({ field: 'billMethod', label: getBillMethodLabel(appliedBillMethod.value) });
    if (appliedBankType.value) tags.push({ field: 'bankType', label: getBankTypeLabel(appliedBankType.value) });
    if (appliedBankBillType.value) tags.push({ field: 'bankBillType', label: getBillTypeLabel(appliedBankBillType.value) });
    return tags;
  });

  function clearFilterTag(field: string) {
    if (field === 'source') appliedSource.value = 0;
    else if (field === 'flow') appliedFlow.value = 0;
    else if (field === 'billType') appliedBillType.value = undefined;
    else if (field === 'billMethod') appliedBillMethod.value = undefined;
    else if (field === 'bankType') appliedBankType.value = undefined;
    else if (field === 'bankBillType') appliedBankBillType.value = undefined;
    loadData(true);
  }

  function onFilterConfirm(data: any) {
    showFilterPopup.value = false;
    appliedSource.value = data.source;
    appliedFlow.value = data.flow;
    appliedBillType.value = data.billType;
    appliedBillMethod.value = data.billMethod;
    appliedBankType.value = data.bankType;
    appliedBankBillType.value = data.bankBillType;
    loadData(true);
  }

  async function loadData(isRefresh = false) {
    if (loading.value) return;
    if (isRefresh) {
      currentPage.value = 1;
      list.value = [];
    }
    loading.value = true;
    try {
      const params: any = { current: currentPage.value, size: pageSize };
      if (keyword.value) params.tradeOtherPerson = keyword.value;
      if (appliedFlow.value === 1) params.inflowOrOutflow = 1;
      else if (appliedFlow.value === 2) params.inflowOrOutflow = 2;

      const sourceVal = sourceValueMap[appliedSource.value];
      if (sourceVal) params.source = sourceVal;
      if (timeRange.value) {
        params.startTime = timeRange.value.startTime;
        params.endTime = timeRange.value.endTime;
      }
      if (appliedBillType.value) params.billType = appliedBillType.value;
      if (appliedBillMethod.value) params.billMethod = appliedBillMethod.value;
      if (appliedBankType.value) params.bankType = appliedBankType.value;
      if (appliedBankBillType.value) params.bankBillType = appliedBankBillType.value;

      const res = await aggregateBillApi.findAggregatePage(params);
      if (isRefresh) list.value = res.list || [];
      else list.value = [...list.value, ...(res.list || [])];
      total.value = res.total || 0;

      inflowTotal.value = list.value
        .filter((b) => b.inflowOrOutflow === 1)
        .reduce((sum, b) => sum + (b.moneyAmount || 0), 0)
        .toFixed(2);
      outflowTotal.value = list.value
        .filter((b) => b.inflowOrOutflow === 2)
        .reduce((sum, b) => sum + (b.moneyAmount || 0), 0)
        .toFixed(2);
    } catch (e) {
      console.error(e);
    } finally {
      loading.value = false;
      isRefreshing.value = false;
    }
  }

  function loadMore() {
    if (list.value.length < total.value) {
      currentPage.value++;
      loadData();
    }
  }
  function onPullDownRefresh() {
    isRefreshing.value = true;
    loadData(true);
  }
  function onReachBottom() {
    if (!loading.value && list.value.length < total.value) {
      currentPage.value++;
      loadData();
    }
  }
  function handleSearch() {
    loadData(true);
  }
  function handleClear() {
    keyword.value = '';
    loadData(true);
  }
  function onTimeConfirm(params: { startTime: string; endTime: string }) {
    timeRange.value = params;
    loadData(true);
  }
  function clearTimeRange() {
    timeRange.value = null;
    loadData(true);
  }

  function goToDetail(item: ApiAggregateBillItem) {
    uni.navigateTo({ url: `/pages/finance/bill-detail/bill-detail?source=${item.source}&id=${item.billId}` });
  }

  function onFabAction(action: string) {
    switch (action) {
      case 'manual':
        uni.navigateTo({ url: '/pages/finance/manual-edit/manual-edit' });
        break;
      case 'upload':
        uni.navigateTo({ url: '/pages/finance/upload/upload' });
        break;
      case 'summary':
        uni.navigateTo({ url: '/pages/finance/summary/summary' });
        break;
      case 'weChatBalance':
      case 'aliPayBalance':
      case 'aliPayBalanceBaby':
        balanceAction.value = action;
        showBalanceTimeSelect.value = true;
        break;
    }
  }

  async function onBalanceTimeConfirm(params: { startTime: string; endTime: string }) {
    const apiParams = {
      startTime: params.startTime ? `${params.startTime} 00:00:00` : '',
      endTime: params.endTime ? `${params.endTime} 23:59:59` : '',
    };
    uni.showLoading({ title: '处理中...' });
    try {
      if (balanceAction.value === 'weChatBalance') await weChatApi.updateBalance(apiParams);
      else if (balanceAction.value === 'aliPayBalance') await aliPayApi.updateBalance(apiParams);
      else if (balanceAction.value === 'aliPayBalanceBaby') await aliPayApi.updateBalanceBaby(apiParams);
      uni.hideLoading();
      uni.showToast({ title: '处理成功', icon: 'success' });
      loadData(true);
    } catch (e: any) {
      uni.hideLoading();
      uni.showToast({ title: e?.message || '处理失败', icon: 'none' });
    }
  }

  function calcScrollHeight() {
    try {
      const sysInfo = uni.getSystemInfoSync();
      scrollTopOffset.value = (sysInfo.statusBarHeight || 0) + 44 + 200 + 50;
    } catch {
      scrollTopOffset.value = 0;
    }
  }

  onMounted(async () => {
    calcScrollHeight();
    await Promise.all([apiTypeStore.getBillType(), apiTypeStore.getBillMethod(), apiTypeStore.getBankType()]);
    loadData(true);
    inited.value = true;
  });

  function checkRefresh() {
    if (inited.value && consumeRefreshFlag('bill')) loadData(true);
  }

  watch(
    () => props.externalFilter,
    (filter) => {
      if (!filter) return;
      const sourceMap: Record<string, number> = { bank: 1, aliPay: 2, weChat: 3, manual: 4 };
      if (filter.source && sourceMap[filter.source] !== undefined) {
        appliedSource.value = sourceMap[filter.source];
        appliedBankType.value = undefined;
      }
      if (filter.bankType) {
        appliedSource.value = 1;
        appliedBankType.value = filter.bankType;
      }
      if (filter.billType) {
        appliedBillType.value = filter.billType;
      }
      if (inited.value) loadData(true);
    }
  );

  watch(
    () => props.active,
    (val) => {
      if (val && inited.value && consumeRefreshFlag('bill')) loadData(true);
    }
  );

  defineExpose({
    checkRefresh,
    isFullFilterVisible: () => filterPopupRef.value?.isFullFilterVisible?.(),
    closeFullFilter: () => filterPopupRef.value?.closeFullFilter?.(),
  });
</script>

<style lang="scss" scoped>
  .finance-page {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding-top: 10rpx;
    background-color: var(--y-page-bg, #f8f8f8);
    transition: background-color 0.2s;
  }
  .finance-toolbar {
    display: flex;
    align-items: center;
    gap: 16rpx;
    margin: 16rpx 20rpx 0;
  }
  .finance-toolbar-actions {
    display: flex;
    align-items: center;
    gap: 20rpx;
    flex-shrink: 0;
  }
  .finance-toolbar-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 8rpx;
  }
  .finance-filter {
    margin: 12rpx 20rpx 0;
    display: flex;
    align-items: center;
    gap: 12rpx;
    flex-wrap: wrap;
  }
  .finance-filter-time-tag {
    display: inline-flex;
    align-items: center;
    gap: 8rpx;
    border-radius: 20rpx;
    padding: 8rpx 20rpx;
    border: 1rpx solid transparent;
    transition: all 0.2s;
  }
  .finance-filter-time-text {
    font-size: 24rpx;
  }
  .finance-list-scroll {
    flex: 1;
    height: 0;
    margin-top: 16rpx;
  }
  .finance-list {
    padding: 0 20rpx;
  }
  .finance-date-header {
    padding: 16rpx 8rpx 8rpx;
  }
  .finance-date-text {
    font-size: 24rpx;
    color: var(--y-text-color-3, #999);
    font-weight: bold;
  }
  .finance-loading,
  .finance-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding-top: 200rpx;
  }
  .finance-loading-text {
    margin-top: 20rpx;
    color: var(--y-text-color-2, #999);
    font-size: 24rpx;
  }
  .tab-finance-fab {
    position: fixed;
    right: 60rpx;
    bottom: calc(140rpx + env(safe-area-inset-bottom));
    width: 96rpx;
    height: 96rpx;
    border-radius: 50%;
    box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.2);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    transition:
      background 0.2s,
      transform 0.1s;
    &:active {
      transform: scale(0.9);
    }
  }
</style>
