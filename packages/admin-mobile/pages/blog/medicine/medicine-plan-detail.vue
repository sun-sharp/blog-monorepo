<template>
  <view class="mobile-page">
    <!-- 关键修改：改为 mobile-show-scroll -->
    <scroll-view scroll-y class="mobile-show-scroll">
      <view class="mobile-scroll-content">
        
        <!-- 药品与用法详情卡片 -->
        <view class="card">
          <view class="medicine-header">
            <text class="medicine-name">{{ medicine.name || '未知药品' }}</text>
            <view class="status-tag">正在服用</view>
          </view>
          
          <view class="info-row">
            <text class="info-label">服用人</text>
            <text class="info-value">本人</text>
          </view>
          <view class="info-row">
            <text class="info-label">用法用量</text>
            <text class="info-value type">{{ planText || '未设置' }}</text>
          </view>
          <view class="info-row">
            <text class="info-label">提醒方式</text>
            <text class="info-value">App 推送</text>
          </view>
          <view class="info-row">
            <text class="info-label">备注</text>
            <text class="info-value">{{ medicine.remark || '--' }}</text>
          </view>
          <view class="info-row">
            <text class="info-label">药品余量</text>
            <text class="info-value">
              {{ medicine.stock }} {{ medicine.unit }} 
              <text v-if="canTakeDays !== '--'" class="sub-text">(可服{{ canTakeDays }}天)</text>
            </text>
          </view>
        </view>

        <!-- 用药打卡日历 -->
        <view class="card calendar-card">
          <text class="section-title">用药记录</text>
          <view class="date-range">{{ startDate }} - {{ endDate }} · 每天</view>
          
          <view class="month-header">
            <u-icon name="arrow-left" color="var(--u-tips-color)" size="28"></u-icon>
            <text class="month-text">2026年12月</text>
            <u-icon name="arrow-right" color="var(--u-tips-color)" size="28"></u-icon>
          </view>

          <view class="week-row">
            <text>一</text><text>二</text><text>三</text><text>四</text><text>五</text><text>六</text><text>日</text>
          </view>

          <view class="days-grid">
            <!-- 模拟日历数据 -->
            <view class="day-item blue">1</view>
            <view class="day-item green">2</view>
            <view class="day-item green">3</view>
            <view class="day-item green">4</view>
            <view class="day-item green">5</view>
            <view class="day-item green">6</view>
            <view class="day-item yellow">7</view>
            <view class="day-item gray">8</view>
            <view class="day-item gray">9</view>
            <view class="day-item gray">10</view>
            <view class="day-item gray">11</view>
            <!-- 省略 -->
          </view>

          <view class="legend">
            <view class="legend-item"><view class="dot blue"></view>准时打完</view>
            <view class="legend-item"><view class="dot green"></view>已打完</view>
            <view class="legend-item"><view class="dot yellow"></view>未打全</view>
            <view class="legend-item"><view class="dot gray"></view>漏服</view>
          </view>

          <view class="stat-row">
            <view class="stat-item">
              <text class="num">11<text class="unit">天</text></text>
              <text class="label">记录天数</text>
            </view>
            <view class="divider"></view>
            <view class="stat-item">
              <text class="num green">100<text class="unit">%</text></text>
              <text class="label">依从率</text>
            </view>
          </view>
        </view>

      </view>
    </scroll-view>

    <!-- 底部操作按钮 -->
    <view class="uric-detail-footer">
      <view class="uric-detail-action-btn" @click="goToEditPlan">
        <u-icon name="edit-pen" size="30" color="#007aff" />
        <text class="uric-detail-action-text">编辑计划</text>
      </view>
      <view class="uric-detail-action-btn uric-detail-action-btn-danger" @click="onDeletePlan">
        <u-icon name="trash" size="30" color="#dd524d" />
        <text class="uric-detail-action-text uric-detail-action-text-danger">删除计划</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { getMedicineOne } from '../../../api/blog/medicine';
import { getPlansByMedicine, removeMedicationPlan } from '../../../api/blog/medication';

const medicineId = ref('');
const medicine = ref<any>({});
const plans = ref<any[]>([]);

const startDate = ref('2026-10-20');
const endDate = ref('2027-10-20');

const planText = computed(() => {
  if (plans.value.length === 0) return '未设置';
  const totalDosage = plans.value.reduce((sum, p) => sum + Number(p.dosage), 0);
  return `每日${plans.value.length}次 · 每次${totalDosage}${medicine.value.unit}`;
});

const canTakeDays = computed(() => {
  if (plans.value.length === 0) return '--';
  const totalDosage = plans.value.reduce((sum, p) => sum + Number(p.dosage), 0);
  if (totalDosage === 0) return '--';
  return (medicine.value.stock / totalDosage).toFixed(1);
});

async function loadData() {
  if (!medicineId.value) return;
  try {
    const medDetail: any = await getMedicineOne(medicineId.value);
    medicine.value = medDetail || {};
    
    const planList: any = await getPlansByMedicine(medicineId.value);
    plans.value = planList || [];
  } catch (e) {
    console.error(e);
  }
}

const goToEditPlan = () => {
  const name = encodeURIComponent(medicine.value.name || '');
  const unit = encodeURIComponent(medicine.value.unit || '单位');
  const image = encodeURIComponent(medicine.value.icon || '');
  
  if (plans.value.length > 0) {
    const p = plans.value[0];
    uni.navigateTo({
      url: `/pages/blog/medicine/medicine-plan-edit?planId=${p.id || p._id}&medicineId=${medicineId.value}&medName=${name}&medUnit=${unit}&medImage=${image}&time=${p.time}&dosage=${p.dosage}&startDate=${p.startDate}&endDate=${p.endDate}`
    });
  } else {
    uni.navigateTo({
      url: `/pages/blog/medicine/medicine-plan-edit?medicineId=${medicineId.value}&medName=${name}&medUnit=${unit}&medImage=${image}`
    });
  }
};

const onDeletePlan = () => {
  uni.showModal({
    title: '确认删除',
    content: '确定删除该用药计划吗？',
    success: async (res) => {
      if (res.confirm && plans.value.length > 0) {
        try {
          await removeMedicationPlan(plans.value[0].id || plans.value[0]._id);
          uni.showToast({ title: '删除成功', icon: 'success' });
          setTimeout(() => uni.navigateBack(), 500);
        } catch (e) {
          console.error(e);
        }
      }
    }
  });
};

onLoad((options) => {
  if (options?.medicineId) {
    medicineId.value = options.medicineId;
    uni.setNavigationBarTitle({ title: '用药详情' });
    loadData();
  }
});
</script>

<style lang="scss" scoped>
/* 顶部信息样式 */
.medicine-header {
  display: flex;
  align-items: center;
  gap: 20rpx;
  margin-bottom: 10rpx;
  .medicine-name { font-size: 34rpx; font-weight: bold; color: #333; }
  .status-tag { background: #e6f7ec; color: #10b981; font-size: 24rpx; padding: 4rpx 16rpx; border-radius: 30rpx; }
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 20rpx 0;
  border-bottom: 1rpx solid $u-border-color;
  &:last-child { border-bottom: none; }
}
.info-label { flex-shrink: 0; font-size: $uni-font-size-base; color: $u-content-color; margin-right: 24rpx; }
.info-value { font-size: $uni-font-size-base; color: $u-main-color; text-align: right; word-break: break-all;
  &.type { font-weight: bold; color: $u-type-primary; }
  .sub-text { font-size: 24rpx; color: #999; margin-left: 10rpx; }
}

/* 日历区样式 */
.calendar-card {
margin-top: 16rpx;
  .section-title { font-size: 32rpx; font-weight: bold; color: #333; margin-bottom: 10rpx; display: block; }
  .date-range { font-size: 24rpx; color: #999; margin-bottom: 30rpx; }
  .month-header { display: flex; justify-content: center; align-items: center; gap: 40rpx; margin-bottom: 20rpx; .arrow { color: #999; font-size: 28rpx; } .month-text { font-size: 30rpx; font-weight: bold; } }
  
  .week-row { display: flex; justify-content: space-between; margin-bottom: 20rpx; text { font-size: 24rpx; color: #999; width: 14%; text-align: center; } }
  
  .days-grid {
    display: flex; flex-wrap: wrap; gap: 12rpx; margin-bottom: 30rpx;
    .day-item {
      width: calc(14.28% - 12rpx); height: 64rpx; display: flex; align-items: center; justify-content: center;
      border-radius: 12rpx; font-size: 26rpx; color: #333; background: #f5f7fa;
      &.green { background: #34d399; color: #fff; }
      &.blue { background: #60a5fa; color: #fff; }
      &.yellow { background: #fde047; color: #333; }
      &.gray { background: #e5e7eb; color: #9ca3af; }
    }
  }

  .legend {
    display: flex; justify-content: center; gap: 20rpx; margin-bottom: 30rpx;
    .legend-item { display: flex; align-items: center; gap: 8rpx; font-size: 22rpx; color: #666; 
      .dot { width: 16rpx; height: 16rpx; border-radius: 4rpx; }
      .dot.green { background: #34d399; }
      .dot.blue { background: #60a5fa; }
      .dot.yellow { background: #fde047; }
      .dot.gray { background: #e5e7eb; }
    }
  }

  .stat-row {
    display: flex; justify-content: center; align-items: center; padding-top: 30rpx; border-top: 1rpx solid #f0f0f0;
    .stat-item { display: flex; flex-direction: column; align-items: center; padding: 0 60rpx;
      .num { font-size: 40rpx; font-weight: bold; color: #333; 
        .unit { font-size: 24rpx; font-weight: normal; margin-left: 4rpx; }
        &.green { color: #10b981; }
      }
      .label { font-size: 24rpx; color: #999; margin-top: 10rpx; }
    }
    .divider { width: 1rpx; height: 60rpx; background: #f0f0f0; }
  }
}

/* 底部操作栏 */
.uric-detail-footer {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20rpx;
  padding: 20rpx 24rpx;
  padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
  background-color: var(--y-card-bg, #ffffff);
  border-top: 1rpx solid var(--y-border-color, #e5e5e5);
}

.uric-detail-action-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  padding: 16rpx 28rpx;
  border-radius: 44rpx;
  min-width: 150rpx;
  border: 1rpx solid #e5e5e5;
}

.uric-detail-action-text {
  font-size: $uni-font-size-base;
  color: $u-type-primary;
}

.uric-detail-action-btn-danger {
  border-color: #ffcccc;
  background-color: #fff5f5;
}
.uric-detail-action-text-danger {
  color: $u-type-error;
}
</style>