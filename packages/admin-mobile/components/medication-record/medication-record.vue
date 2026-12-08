<template>
  <view class="medication-record-wrapper" :class="{ dark: isDark }">
    <!-- 顶部日期 (固定) -->
    <view class="date-header">
      <scroll-view scroll-x class="date-scroll" :show-scrollbar="false" :scroll-into-view="scrollIntoView">
        <view class="date-list">
          <view 
            v-for="(day, index) in dateList" 
            :key="index" 
            :id="'date-' + index"
            class="date-item" 
            :class="{ active: currentDateIndex === index, 'today': day.label === '今' }"
            @click="changeDate(index)"
          >
            <text class="date-num">{{ day.label }}</text>
            <view v-if="currentDateIndex === index" class="date-indicator"></view>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 下方用药列表 -->
    <scroll-view scroll-y class="med-list-scroll" :refresher-enabled="true" @refresherrefresh="onRefresh" :refresher-triggered="isRefreshing">
      
      <!-- 骨架屏或加载中 -->
      <view v-if="loading && rawRecords.length === 0" class="loading-box">
        <text>加载中...</text>
      </view>

      <!-- 待打卡列表 -->
      <view class="record-list" v-else>
        <view v-for="(group, gIndex) in pendingData" :key="gIndex" class="time-group">
          <view class="time-header">
            <text class="time-text">{{ group.time }}</text>
            <view 
              v-if="group.items.length >= 2" 
              class="one-click-btn" 
              @click="handleCheckAll(group)"
            >
              <text>一键打卡</text>
            </view>
          </view>

          <view class="med-card" v-for="(item, iIndex) in group.items" :key="iIndex">
            <view class="med-image">
              <image class="med-img" :src="item.icon || defaultImg" mode="aspectFill"></image>
            </view>
            <view class="med-info">
              <text class="med-name">{{ item.name }}</text>
              <view class="med-desc">
                <text class="tag">本人</text>
                <text class="dosage">{{ item.dosageText }}</text>
              </view>
            </view>
            <!-- 打卡圆圈 -->
            <view class="check-btn" @click="handleCheck(item)">
              <view class="circle"></view>
            </view>
          </view>
        </view>

        <!-- 空状态提示 -->
        <view v-if="pendingData.length === 0" class="empty-state">
          <text>今日暂无待打卡的用药任务</text>
        </view>
      </view>

      <!-- 已完成与停服 -->
      <view v-if="completedData.length > 0" class="completed-section">
        <view class="completed-header" @click="showCompleted = !showCompleted">
          <text class="title">已完成与停服 ({{ completedCount }})</text>
          <text class="arrow" :class="{ down: showCompleted }">></text>
        </view>
        
        <view v-if="showCompleted" class="completed-list">
          <view v-for="(group, gIndex) in completedData" :key="gIndex" class="time-group">
            <text class="time-text">{{ group.time }}</text>
            <view class="med-card completed-card" v-for="(item, iIndex) in group.items" :key="iIndex">
              <view class="med-image">
                <image class="med-img" :src="item.icon || defaultImg" mode="aspectFill"></image>
              </view>
              <view class="med-info">
                <text class="med-name completed-text">{{ item.name }}</text>
                <view class="med-desc">
                  <text class="tag">本人</text>
                  <text class="dosage completed-text">{{ item.dosageText }}</text>
                </view>
              </view>
              <!-- 已打卡状态 -->
              <view class="checked-status">
                <view class="check-icon">✓</view>
                <text class="taken-time">{{ item.takenTime }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <view class="padding-bottom"></view>
    </scroll-view>
  </view>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue';
import { useAppTheme } from '../../composables/useAppTheme';
import { getDailyTasks, checkRecord, checkAllRecords } from '../../api/blog/medication'; // 注意调整引入路径
import type { ApiMedicationDailyGroup, ApiMedicationRecordItem } from '/#/api/blog/medication';
import { format, addDays } from 'date-fns';

const { isDark } = useAppTheme();

const defaultImg = 'https://via.placeholder.com/80?text=药';

// --- 日期相关 ---
const dateList = ref<{ label: string; fullDate: string }[]>([]);
const currentDateIndex = ref(3); // 默认选中今天（-3 到 +3 的中间）
const scrollIntoView = ref('date-3');

const initDates = () => {
  const today = new Date();
  const list = [];
  for (let i = -3; i <= 3; i++) {
    const d = addDays(today, i);
    list.push({
      label: i === 0 ? '今' : format(d, 'd'),
      fullDate: format(d, 'yyyy-MM-dd'),
    });
  }
  dateList.value = list;
};

// --- 数据相关 ---
const rawRecords = ref<ApiMedicationDailyGroup[]>([]);
const loading = ref(false);
const isRefreshing = ref(false);
const showCompleted = ref(false);

// 计算属性：待打卡数据
const pendingData = computed(() => {
  return rawRecords.value
    .map(group => ({
      ...group,
      items: group.items.filter(item => item.status === 0)
    }))
    .filter(group => group.items.length > 0);
});

// 计算属性：已完成数据
const completedData = computed(() => {
  return rawRecords.value
    .map(group => ({
      ...group,
      items: group.items.filter(item => item.status === 1)
    }))
    .filter(group => group.items.length > 0);
});

// 计算已完成总数
const completedCount = computed(() => {
  return completedData.value.reduce((acc, group) => acc + group.items.length, 0);
});

// --- 接口请求 ---
const fetchList = async (showLoading = true) => {
  const date = dateList.value[currentDateIndex.value].fullDate;
  if (showLoading) loading.value = true;
  
  try {
    // 假设你的 blogRequest 封装直接返回了 result 数据。如果返回 { code, result }，请更改为 res.result
    const res: any = await getDailyTasks(date);
    rawRecords.value = res || [];
  } catch (error) {
    uni.showToast({ title: '获取用药记录失败', icon: 'none' });
  } finally {
    loading.value = false;
    isRefreshing.value = false;
  }
};

// 切换日期
const changeDate = (index: number) => {
  currentDateIndex.value = index;
  rawRecords.value = []; // 切换时清空旧数据避免闪烁
  fetchList();
};

// 下拉刷新
const onRefresh = () => {
  isRefreshing.value = true;
  fetchList(false);
};

onMounted(() => {
  initDates();
  fetchList();
});

// --- 操作逻辑 ---

// 单条打卡
const handleCheck = async (item: ApiMedicationRecordItem) => {
  if (item.status === 1) return;
  
  try {
    uni.showLoading({ title: '打卡中...' });
    await checkRecord(item.recordId);
    
    // 局部更新状态，Vue 会自动将其移动到已完成区域
    item.status = 1;
    item.takenTime = format(new Date(), 'HH:mm');
    
    uni.hideLoading();
    uni.showToast({ title: '打卡成功', icon: 'success' });
  } catch (error) {
    uni.hideLoading();
    uni.showToast({ title: '打卡失败', icon: 'none' });
  }
};

// 一键打卡
const handleCheckAll = async (group: ApiMedicationDailyGroup) => {
  const date = dateList.value[currentDateIndex.value].fullDate;
  
  try {
    uni.showLoading({ title: '打卡中...' });
    await checkAllRecords(date, group.time);
    
    // 局部更新当前组所有未打卡的项
    const nowTime = format(new Date(), 'HH:mm');
    group.items.forEach(item => {
      if (item.status === 0) {
        item.status = 1;
        item.takenTime = nowTime;
      }
    });
    
    uni.hideLoading();
    uni.showToast({ title: '一键打卡成功', icon: 'success' });
  } catch (error) {
    uni.hideLoading();
    uni.showToast({ title: '打卡失败', icon: 'none' });
  }
};
</script>

<style lang="scss" scoped>
/* 核心布局保持不变 */
.medication-record-wrapper {
  display: flex;
  flex-direction: column;
  height: 100%; 
  overflow: hidden;
}

/* 顶部日期 */
.date-header {
  flex-shrink: 0;
  padding: 10rpx 0 24rpx 0;
}
.date-scroll {
  white-space: nowrap;
  width: 100%;
}
.date-list {
  display: inline-flex;
  gap: 12rpx;
  padding: 0 30rpx;
}
.date-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 86rpx;
  height: 96rpx;
  border-radius: 12rpx;
  background-color: #e6edf5;
  position: relative;
  transition: all 0.2s;
  
  &.today {
    background-color: #fdf0e6;
    .date-num { color: #d97706; }
  }
  &.active {
    background-color: #fff;
    box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
    border: 2rpx solid #007aff;
    .date-num { color: #007aff; font-weight: bold; }
    &.today { background-color: #e6f0ff; border-color: #007aff; }
  }
}
.date-num {
  font-size: 32rpx;
  color: #4b5563;
}
.date-indicator {
  position: absolute;
  bottom: 8rpx;
  width: 20rpx;
  height: 4rpx;
  border-radius: 2rpx;
  background-color: #007aff;
}

/* 滚动列表 */
.med-list-scroll {
  flex: 1;
  height: 0;
}
.padding-bottom {
  height: 60rpx;
}

/* 加载与空状态 */
.loading-box, .empty-state {
  padding: 100rpx 0;
  text-align: center;
  font-size: 28rpx;
  color: #9ca3af;
}

/* 时间组与卡片 */
.time-group { margin-bottom: 32rpx; }
.time-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16rpx;
}
.time-text {
  font-size: 32rpx;
  font-weight: 600;
  color: #111827;
  &.dark { color: #fff; }
}
.one-click-btn {
  border: 1rpx solid #10b981;
  color: #10b981;
  font-size: 24rpx;
  padding: 6rpx 24rpx;
  border-radius: 30rpx;
  background-color: #fff;
}

/* 药品卡片 */
.med-card {
  display: flex;
  align-items: center;
  background-color: #fff;
  border-radius: 20rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
  &.dark { background-color: #303030; }
}
.med-image {
  width: 80rpx;
  height: 80rpx;
  border-radius: 12rpx;
  margin-right: 24rpx;
  flex-shrink: 0;
  background-color: #f3f4f6;
  overflow: hidden;
}
.med-img { width: 100%; height: 100%; }
.med-info { flex: 1; display: flex; flex-direction: column; }
.med-name {
  font-size: 30rpx;
  font-weight: 500;
  color: #1f2937;
  &.dark { color: #fff; }
}
.med-desc {
  display: flex;
  align-items: center;
  margin-top: 12rpx;
  gap: 16rpx;
}
.tag {
  font-size: 20rpx;
  color: #4b5563;
  background-color: #f3f4f6;
  padding: 2rpx 12rpx;
  border-radius: 6rpx;
}
.dosage {
  font-size: 24rpx;
  color: #6b7280;
  border-bottom: 2rpx dashed #9ca3af;
  padding-bottom: 2rpx;
}

/* 打卡圆圈 */
.check-btn {
  width: 52rpx;
  height: 52rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2rpx solid #d1d5db;
  flex-shrink: 0;
}

/* 已完成面板 */
.completed-section {
  margin-top: 20rpx;
}
.completed-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20rpx 0;
  color: #6b7280;
  font-size: 28rpx;
  .arrow { transform: rotate(90deg); transition: 0.3s; }
  .arrow.down { transform: rotate(-90deg); }
}
.completed-card {
  opacity: 0.6;
  background-color: #f8fafc;
}
.completed-text {
  text-decoration: line-through;
  color: #9ca3af !important;
}
.checked-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  .check-icon {
    width: 48rpx;
    height: 48rpx;
    border-radius: 50%;
    background-color: #34d399;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 28rpx;
  }
  .taken-time {
    font-size: 20rpx;
    color: #34d399;
    margin-top: 4rpx;
  }
}
</style>