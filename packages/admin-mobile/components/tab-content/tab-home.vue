<template>
  <scroll-view scroll-y class="home-page" :class="{ dark: isDark }">
    <!-- 快捷功能区 (增加至4列) -->
    <view class="home-quick-nav card" :class="{ dark: isDark }">
      <text class="home-section-title" :class="{ dark: isDark }">快捷功能</text>
      <u-grid :col="4" :border="false">
        <u-grid-item :bg-color="isDark ? '#303030' : ''" @click="navigateTo('/pages/blog/schedule/schedule')">
          <view class="nav-icon-wrap nav-icon-green">
            <u-icon name="calendar" size="40" color="#fff" />
          </view>
          <text class="nav-label" :class="{ dark: isDark }">日程</text>
        </u-grid-item>
        <u-grid-item :bg-color="isDark ? '#303030' : ''" @click="navigateTo('/pages/finance/upload/upload')">
          <view class="nav-icon-wrap nav-icon-orange">
            <u-icon name="download" size="40" color="#fff" />
          </view>
          <text class="nav-label" :class="{ dark: isDark }">导入</text>
        </u-grid-item>
        <u-grid-item :bg-color="isDark ? '#303030' : ''" @click="navigateTo('/pages/finance/summary/summary')">
          <view class="nav-icon-wrap nav-icon-blue">
            <u-icon name="grid" size="40" color="#fff" />
          </view>
          <text class="nav-label" :class="{ dark: isDark }">汇总</text>
        </u-grid-item>
        <!-- 新增：统计图标（路径已更新） -->
        <u-grid-item :bg-color="isDark ? '#303030' : ''" @click="navigateTo('/pages/system/statistics/statistics')">
          <view class="nav-icon-wrap nav-icon-purple">
            <u-icon name="trending-up" size="40" color="#fff" />
          </view>
          <text class="nav-label" :class="{ dark: isDark }">统计</text>
        </u-grid-item>
      </u-grid>
    </view>

    <!-- 根据图片还原的打卡 UI 区域 -->
    <view class="record-container">
      <!-- 顶部日期滑动条 -->
      <scroll-view scroll-x class="date-scroll" :show-scrollbar="false">
        <view class="date-list">
          <view 
            v-for="(day, index) in dateList" 
            :key="index" 
            class="date-item" 
            :class="{ active: currentDate === index, 'today': day.date === '今' }"
            @click="currentDate = index"
          >
            <text class="date-num">{{ day.date }}</text>
            <view v-if="currentDate === index" class="date-indicator"></view>
          </view>
        </view>
      </scroll-view>

      <!-- 用药/喝水 Tab -->
      <view class="record-tabs">
        <view class="tab-btn" :class="{ active: activeTab === 0 }" @click="activeTab = 0">用药(4)</view>
        <view class="tab-btn" :class="{ active: activeTab === 1 }" @click="activeTab = 1">喝水(0)</view>
      </view>

      <!-- 列表内容 -->
      <view class="record-list" v-if="activeTab === 0">
        <view v-for="(group, gIndex) in recordData" :key="gIndex" class="time-group">
          <!-- 时间与一键打卡 -->
          <view class="time-header">
            <text class="time-text">{{ group.time }}</text>
            <view v-if="group.showOneClick" class="one-click-btn">
              <text>一键打卡</text>
            </view>
          </view>

          <!-- 药品卡片 -->
          <view class="med-card" v-for="(item, iIndex) in group.items" :key="iIndex">
            <view class="med-image">
              <image class="med-img" :src="item.image" mode="aspectFill"></image>
            </view>
            <view class="med-info">
              <text class="med-name">{{ item.name }}</text>
              <view class="med-desc">
                <text class="tag">本人</text>
                <text class="dosage">{{ item.dosage }}</text>
              </view>
            </view>
            <!-- 打卡圆圈 -->
            <view class="check-btn">
              <view class="circle"></view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 右下角悬浮按钮 -->
    <view class="fab-container">
      <view class="fab-tooltip">
        <u-icon name="edit-pen" size="32" color="#4b5563" />
        <text class="tooltip-text">记一下</text>
      </view>
      <view class="fab-btn">
        <u-icon name="plus" size="48" color="#fff" />
      </view>
    </view>
  </scroll-view>
</template>

<script lang="ts" setup>
import { ref, watch, onMounted } from 'vue';
import { useUserStore } from '../../store';
import { useAppTheme } from '../../composables/useAppTheme';
import { consumeRefreshFlag } from '../../composables/useRefreshFlag';

const props = defineProps<{ active: boolean }>();

const userStore = useUserStore();
const { isDark } = useAppTheme();
const inited = ref(false);

// --- 页面打卡 UI 逻辑与数据 ---
const activeTab = ref(0);
const currentDate = ref(1); // 默认选中“今”

const dateList = ref([
  { date: '7' },
  { date: '今' }, 
  { date: '9' },
  { date: '10' },
  { date: '11' },
  { date: '12' },
  { date: '13' }
]);

// 模拟图片上的用药数据
const recordData = ref([
  {
    time: '21:00',
    showOneClick: true,
    items: [
      { name: '尿酸测试条', dosage: '本次1片', image: 'https://via.placeholder.com/80?text=Uric' },
      { name: '非布司他片', dosage: '本次1片', image: 'https://via.placeholder.com/80?text=Febu' }
    ]
  },
  {
    time: '21:30',
    showOneClick: false,
    items: [
      { name: '布地奈德福莫特罗粉吸...', dosage: '本次1吸', image: 'https://via.placeholder.com/80?text=Bud' }
    ]
  },
  {
    time: '22:30',
    showOneClick: false,
    items: [
      { name: '阿达帕林凝胶', dosage: '本次适量', image: 'https://via.placeholder.com/80?text=Ada' }
    ]
  }
]);

function navigateTo(url: string) {
  uni.navigateTo({ url });
}

function checkRefresh() {
  if (inited.value && consumeRefreshFlag('bill')) {
    // 后续有实际业务刷新需求可加在这里
  }
}

onMounted(() => {
  inited.value = true;
});

watch(
  () => props.active,
  (val) => {
    if (val && inited.value && userStore.getUserInfo.userId) {
      // 刷新逻辑
    }
  }
);

defineExpose({
  checkRefresh,
});
</script>

<style lang="scss" scoped>
.home-page {
  height: 100%;
  padding: 0 20rpx;
  padding-bottom: 120rpx; /* 给底部悬浮按钮留出空间 */
  box-sizing: border-box;
  background-color: #f4f8fb; /* 匹配图片的浅蓝背景 */
  
  /* 如果需要暗黑模式背景 */
  &.dark {
    background-color: #121212;
  }
}

.home-section-title {
  font-size: 30rpx;
  font-weight: 700;
  color: #1f2937;
  &.dark { color: $dark-text-color; }
}

.nav-icon-wrap {
  width: 88rpx;
  height: 88rpx;
  border-radius: 26rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.nav-icon-blue { background: linear-gradient(135deg, #4facfe, #007aff); }
.nav-icon-green { background: linear-gradient(135deg, #43e97b, #38f9d7); }
.nav-icon-orange { background: linear-gradient(135deg, #fa709a, #fee140); }
.nav-icon-purple { background: linear-gradient(135deg, #a18cd1, #fbc2eb); }

.nav-label {
  font-size: 26rpx;
  font-weight: 600;
  color: #374151;
  margin-top: 14rpx;
  &.dark { color: $dark-text-color-2; }
}

/* --- 打卡 UI 区域样式 --- */
.record-container {
  margin-top: 24rpx;
}

/* 顶部日期滑动条 */
.date-scroll {
  white-space: nowrap;
  width: 100%;
  margin-bottom: 24rpx;
}
.date-list {
  display: inline-flex;
  gap: 12rpx;
}
.date-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 86rpx;
  height: 96rpx;
  border-radius: 12rpx;
  background-color: #e6edf5; /* 未选中时的灰蓝色背景 */
  position: relative;
  transition: all 0.2s;
  
  &.today {
    background-color: #fdf0e6; /* “今”未选中时的特殊淡橙色背景 */
    .date-num { color: #d97706; }
  }

  &.active {
    background-color: #fff;
    box-shadow: 0 4rpx 12rpx rgba(0, 0, 0, 0.05);
    border: 2rpx solid #007aff;
    
    .date-num { color: #007aff; font-weight: bold; }
    .date-day { color: #007aff; }
    
    /* 覆盖 today 的样式，选中时统一变蓝色 */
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

/* 用药/喝水 Tab */
.record-tabs {
  display: flex;
  gap: 16rpx;
  margin-bottom: 30rpx;
}
.tab-btn {
  padding: 10rpx 36rpx;
  border-radius: 30rpx;
  font-size: 28rpx;
  color: #6b7280;
  background-color: #e6edf5;
  transition: all 0.2s;
  
  &.active {
    background-color: #fff;
    color: #007aff;
    font-weight: bold;
    box-shadow: 0 2rpx 8rpx rgba(0,0,0,0.05);
  }
}

/* 时间轴列表 */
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
}
.med-image {
  width: 80rpx;
  height: 80rpx;
  border-radius: 12rpx;
  margin-right: 24rpx;
  flex-shrink: 0;
  background-color: #f3f4f6; /* 占位背景 */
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
  border-bottom: 2rpx dashed #9ca3af; /* 虚线底边 */
  padding-bottom: 2rpx;
}
.check-btn {
  width: 52rpx;
  height: 52rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2rpx solid #d1d5db; /* 空心圆圈 */
  flex-shrink: 0;
}

/* 悬浮按钮 */
.fab-container {
  position: fixed;
  bottom: 80rpx;
  right: 40rpx;
  display: flex;
  align-items: center;
  z-index: 99;
}
.fab-tooltip {
  background-color: #fff;
  padding: 12rpx 24rpx;
  border-radius: 30rpx;
  display: flex;
  align-items: center;
  gap: 8rpx;
  margin-right: -20rpx; 
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.08);
  z-index: 1;
}
.tooltip-text {
  font-size: 26rpx;
  color: #1f2937;
  font-weight: 500;
}
.fab-btn {
  width: 108rpx;
  height: 108rpx;
  background-color: #2563eb;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8rpx 24rpx rgba(37, 99, 235, 0.4);
  z-index: 2;
  position: relative;
}
</style>