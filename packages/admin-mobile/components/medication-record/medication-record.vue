<template>
  <view class="medication-record-wrapper" :class="{ dark: isDark }">
    <!-- 顶部日期 (固定) -->
    <view class="date-header">
      <scroll-view scroll-x class="date-scroll" :show-scrollbar="false" :scroll-into-view="scrollIntoView">
        <view class="date-list">
          <view
            v-for="(day, index) in dateList"
            :id="'date-' + index"
            :key="index"
            class="date-item"
            :class="{ active: currentDateIndex === index, today: day.label === '今' }"
            @click="changeDate(index)">
            <text class="date-num">{{ day.label }}</text>
            <view v-if="currentDateIndex === index" class="date-indicator"></view>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 下方用药列表 -->
    <scroll-view scroll-y class="med-list-scroll" :refresher-enabled="true" :refresher-triggered="isRefreshing" @refresherrefresh="onRefresh">
      <!-- 加载中 -->
      <view v-if="loading && rawRecords.length === 0" class="loading-box">
        <text>加载中...</text>
      </view>

      <!-- 待打卡列表 -->
      <view v-else class="record-list">
        <view v-for="(group, gIndex) in pendingData" :key="gIndex" class="time-group">
          <view class="time-header">
            <text class="time-text">{{ group.time }}</text>
            <view v-if="group.items.length >= 2" class="one-click-btn" @click="handleCheckAll(group)">
              <text>一键打卡</text>
            </view>
          </view>

          <view v-for="(item, iIndex) in group.items" :key="iIndex" class="med-card">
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

        <!-- 空状态 -->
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
            <view v-for="(item, iIndex) in group.items" :key="iIndex" class="med-card completed-card">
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
  import { format, addDays } from 'date-fns';
  import { useAppTheme } from '../../composables/useAppTheme';
  // 修复：正确的相对路径引入 api
  import { getDailyTasks, checkRecord, checkAllRecords } from '../../api/blog/medication';
  import type { ApiMedicationDailyGroup, ApiMedicationRecordItem } from '/#/api/blog/medication';

  const { isDark } = useAppTheme();
  const defaultImg = 'https://via.placeholder.com/80?text=药';

  // --- 日期相关 ---
  const dateList = ref<{ label: string; fullDate: string }[]>([]);
  const currentDateIndex = ref(3); // 默认选中今天 (-3到+3的中间)
  const scrollIntoView = ref('date-3');

  const initDates = () => {
    const today = new Date();
    const list = [] as { label: string; fullDate: string }[];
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

  // 计算待打卡数据
  const pendingData = computed(() => {
    return rawRecords.value
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => item.status === 0),
      }))
      .filter((group) => group.items.length > 0);
  });

  // 计算已完成数据
  const completedData = computed(() => {
    return rawRecords.value
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => item.status === 1),
      }))
      .filter((group) => group.items.length > 0);
  });

  const completedCount = computed(() => {
    return completedData.value.reduce((acc, group) => acc + group.items.length, 0);
  });

  // --- 接口请求 ---
  const fetchList = async (showLoading = true) => {
    const date = dateList.value[currentDateIndex.value].fullDate;
    if (showLoading) loading.value = true;

    try {
      // 直接返回数据体
      const res: any = await getDailyTasks(date);
      rawRecords.value = res || [];
    } catch {
      uni.showToast({ title: '获取用药记录失败', icon: 'none' });
    } finally {
      loading.value = false;
      isRefreshing.value = false;
    }
  };

  const changeDate = (index: number) => {
    currentDateIndex.value = index;
    rawRecords.value = [];
    fetchList();
  };

  const onRefresh = () => {
    isRefreshing.value = true;
    fetchList(false);
  };

  onMounted(() => {
    initDates();
    fetchList();
  });

  // --- 操作逻辑 ---
  const handleCheck = async (item: ApiMedicationRecordItem) => {
    if (item.status === 1) return;

    try {
      uni.showLoading({ title: '打卡中...' });
      await checkRecord(item.recordId);
      item.status = 1;
      item.takenTime = format(new Date(), 'HH:mm');
      uni.hideLoading();
      uni.showToast({ title: '打卡成功', icon: 'success' });
    } catch {
      uni.hideLoading();
    }
  };

  const handleCheckAll = async (group: ApiMedicationDailyGroup) => {
    const date = dateList.value[currentDateIndex.value].fullDate;

    try {
      uni.showLoading({ title: '打卡中...' });
      await checkAllRecords(date, group.time);
      const nowTime = format(new Date(), 'HH:mm');
      group.items.forEach((item) => {
        if (item.status === 0) {
          item.status = 1;
          item.takenTime = nowTime;
        }
      });
      uni.hideLoading();
      uni.showToast({ title: '一键打卡成功', icon: 'success' });
    } catch {
      uni.hideLoading();
    }
  };
</script>

<style lang="scss" scoped>
  /* 你的原样式保持不变，这里省略以节省篇幅，直接复制之前的 style 即可 */
  .medication-record-wrapper {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow: hidden;
  }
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
      .date-num {
        color: #d97706;
      }
    }
    &.active {
      background-color: #fff;
      box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
      border: 2rpx solid #007aff;
      .date-num {
        color: #007aff;
        font-weight: bold;
      }
      &.today {
        background-color: #e6f0ff;
        border-color: #007aff;
      }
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
  .med-list-scroll {
    flex: 1;
    height: 0;
  }
  .padding-bottom {
    height: 60rpx;
  }
  .loading-box,
  .empty-state {
    padding: 100rpx 0;
    text-align: center;
    font-size: 28rpx;
    color: #9ca3af;
  }
  .time-group {
    margin-bottom: 32rpx;
  }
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
    &.dark {
      color: #fff;
    }
  }
  .one-click-btn {
    border: 1rpx solid #10b981;
    color: #10b981;
    font-size: 24rpx;
    padding: 6rpx 24rpx;
    border-radius: 30rpx;
    background-color: #fff;
  }
  .med-card {
    display: flex;
    align-items: center;
    background-color: #fff;
    border-radius: 20rpx;
    padding: 24rpx;
    margin-bottom: 16rpx;
    &.dark {
      background-color: #303030;
    }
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
  .med-img {
    width: 100%;
    height: 100%;
  }
  .med-info {
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  .med-name {
    font-size: 30rpx;
    font-weight: 500;
    color: #1f2937;
    &.dark {
      color: #fff;
    }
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
    .arrow {
      transform: rotate(90deg);
      transition: 0.3s;
    }
    .arrow.down {
      transform: rotate(-90deg);
    }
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
