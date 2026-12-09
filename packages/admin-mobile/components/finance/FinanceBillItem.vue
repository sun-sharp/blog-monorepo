<template>
  <view class="finance-bill-item card" @click="$emit('click', item)">
    <view class="finance-bill-left">
      <view :class="['finance-bill-icon', item.inflowOrOutflow === 1 ? 'finance-bill-icon-in' : 'finance-bill-icon-out']">
        <u-icon :name="getSourceIcon(item.source)" size="32" color="#fff" />
      </view>
      <view class="finance-bill-info">
        <text class="finance-bill-title">{{ item.tradeOtherPerson || item.explain || '--' }}</text>
        <view class="finance-bill-sub-row">
          <text class="finance-bill-sub">{{ getSourceLabel(item.source) }} · {{ item.tradeTime?.slice(11, 19) || '' }}</text>
        </view>
        <view class="finance-bill-sub-row">
          <text v-if="getBalanceLabel(item)" class="finance-bill-balance">余额 ¥{{ formatMoney(getBalanceValue(item)) }}</text>
          <text v-if="getBalanceBabyLabel(item)" class="finance-bill-balance">余额宝 ¥{{ formatMoney(getBalanceBabyValue(item)) }}</text>
        </view>
        <!-- 标签行 -->
        <view v-if="hasTags(item)" class="finance-bill-sub-tag-row">
          <text v-if="getBillTypeLabel(item)" class="finance-bill-tag">{{ getBillTypeLabel(item) }}</text>
          <text v-if="getBillMethodLabel(item)" class="finance-bill-tag">{{ getBillMethodLabel(item) }}</text>
          <text v-if="getBillBankTypeLabel(item)" class="finance-bill-tag">{{ getBillBankTypeLabel(item) }}</text>
        </view>
      </view>
    </view>
    <view class="finance-bill-right">
      <text :class="item.inflowOrOutflow === 1 ? 'money-inflow' : 'money-outflow'" class="finance-bill-amount">
        {{ item.inflowOrOutflow === 1 ? '+' : '-' }}¥{{ formatMoney(item.moneyAmount) }}
      </text>
    </view>
  </view>
</template>

<script setup lang="ts">
  import { useApiTypeStore } from '../../store';
  import type { ApiAggregateBillItem } from '/#/api/blog/money/aggregate';

  defineProps<{ item: ApiAggregateBillItem }>();
  defineEmits<{ (e: 'click', item: ApiAggregateBillItem): void }>();

  const apiTypeStore = useApiTypeStore();

  function getSourceLabel(source: string) {
    const map: Record<string, string> = { bank: '银行', aliPay: '支付宝', weChat: '微信', manual: '人工录入' };
    return map[source] || source;
  }

  function getSourceIcon(source: string) {
    const map: Record<string, string> = { bank: 'red-packet', aliPay: 'zhifubao', weChat: 'weixin-fill', manual: 'edit-pen' };
    return map[source] || 'list';
  }

  function getBillTypeLabel(item: ApiAggregateBillItem): string {
    const found = apiTypeStore.getBillTypeOption.find((o) => o.value === (item.billType || item.bankBillType));
    return found ? found.label : '';
  }

  function getBillMethodLabel(item: ApiAggregateBillItem): string {
    if (!item.billMethod) return '';
    const found = apiTypeStore.getBillMethodOption.find((o) => o.value === item.billMethod);
    return found ? found.label : '';
  }

  function getBillBankTypeLabel(item: ApiAggregateBillItem): string {
    if (!item.bankType) return '';
    const found = apiTypeStore.getBankTypeOption.find((o) => o.value === item.bankType);
    return found ? found.label : '';
  }

  function hasTags(item: ApiAggregateBillItem): boolean {
    return !!(getBillTypeLabel(item) || getBillMethodLabel(item) || getBillBankTypeLabel(item));
  }

  function formatMoney(val: number | undefined | null): string {
    if (val === undefined || val === null) return '0.00';
    return Number(val).toFixed(2);
  }

  function getBalanceValue(item: ApiAggregateBillItem) {
    return ['bank', 'weChat', 'aliPay', 'manual'].includes(item.source) ? item.balance : undefined;
  }
  function getBalanceLabel(item: ApiAggregateBillItem) {
    return getBalanceValue(item) !== undefined && getBalanceValue(item) !== null;
  }
  function getBalanceBabyValue(item: ApiAggregateBillItem) {
    return item.source === 'aliPay' ? item.balanceBaby : undefined;
  }
  function getBalanceBabyLabel(item: ApiAggregateBillItem) {
    return getBalanceBabyValue(item) !== undefined && getBalanceBabyValue(item) !== null;
  }
</script>

<style lang="scss" scoped>
  .finance-bill-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12rpx;
    padding: 20rpx 24rpx;
  }
  .finance-bill-left {
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 0;
  }
  .finance-bill-icon {
    width: 72rpx;
    height: 72rpx;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .finance-bill-icon-in {
    background: linear-gradient(135deg, #4cd964, #34c759);
  }
  .finance-bill-icon-out {
    background: linear-gradient(135deg, #ff6b6b, #ff3b30);
  }
  .finance-bill-info {
    margin-left: 20rpx;
    flex: 1;
    min-width: 0;
  }
  .finance-bill-title {
    font-size: 28rpx;
    font-weight: 500;
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--y-text-color, #333);
  }
  .finance-bill-sub {
    font-size: 24rpx;
    color: var(--y-text-color-2, #999);
    display: block;
  }
  .finance-bill-sub-row,
  .finance-bill-sub-tag-row {
    display: flex;
    align-items: center;
    gap: 12rpx;
    margin-top: 6rpx;
    flex-wrap: wrap;
  }
  .finance-bill-balance {
    font-size: 22rpx;
    color: var(--y-text-color-3, #999);
  }
  .finance-bill-tag {
    font-size: 20rpx;
    color: var(--y-text-color-2, #666);
    background-color: var(--y-bg-hover, #f5f5f5);
    padding: 2rpx 12rpx;
    border-radius: 6rpx;
    max-width: 240rpx;
  }
  .finance-bill-right {
    flex-shrink: 0;
    margin-left: 20rpx;
  }
  .finance-bill-amount {
    font-size: 32rpx;
    font-weight: bold;
  }
</style>
