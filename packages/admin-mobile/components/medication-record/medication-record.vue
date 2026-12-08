<template>
  <view class="medication-record-wrapper" :class="{ dark: isDark }">
    <!-- 顶部日期 (固定在组件顶部) -->
    <view class="date-header">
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
    </view>

    <!-- 下方用药列表 (单独滚动，不影响上方) -->
    <scroll-view scroll-y class="med-list-scroll">
      <view class="record-list">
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
    </scroll-view>
  </view>
</template>

<script lang="ts" setup>
import { ref } from 'vue';
import { useAppTheme } from '../../composables/useAppTheme';

const { isDark } = useAppTheme();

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
</script>

<style lang="scss" scoped>
/* 核心：占满父容器，内部使用 flex 上下分布 */
.medication-record-wrapper {
  display: flex;
  flex-direction: column;
  height: 100%; 
  overflow: hidden;
  
  &.dark {
    /* 背景色已在父级处理，这里可不设 */
  }
}

/* 顶部日期滑动条固定区域 */
.date-header {
  flex-shrink: 0; /* 防止被下方列表挤压 */
  padding: 10rpx 0 24rpx 0;
}

.date-scroll {
  white-space: nowrap;
  width: 100%;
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
    .date-day { color: #007aff; }
    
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

/* 滚动列表区域 */
.med-list-scroll {
  flex: 1;
  height: 0; /* 必须 */
  padding-bottom: 40rpx;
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
  &.dark { color: #fff; }
}
.one-click-btn {
  border: 1rpx solid #10b981;
  color: #10b981;
  font-size: 24rpx;
  padding: 6rpx 24rpx;
  border-radius: 30rpx;
  background-color: #fff;
  &.dark { background-color: #303030; border-color: #10b981; }
}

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
  &.dark { background-color: #4b5563; color: #d1d5db; }
}
.dosage {
  font-size: 24rpx;
  color: #6b7280;
  border-bottom: 2rpx dashed #9ca3af;
  padding-bottom: 2rpx;
  &.dark { color: #9ca3af; border-color: #6b7280; }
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
  &.dark { border-color: #555; }
}
</style>