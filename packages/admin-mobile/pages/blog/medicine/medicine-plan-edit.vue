<template>
  <view class="plan-edit-page">
    <view class="top-spacer"></view>

    <scroll-view scroll-y class="scroll-content">
      <!-- 药品信息 -->
      <view class="med-info card">
        <image :src="medImage || defaultIcon" class="med-icon" mode="aspectFill"></image>
        <text class="med-name">{{ medName || '未知药品' }}</text>
      </view>

      <!-- 表单配置 -->
      <view class="form-group card">
        <!-- 频次 -->
        <view class="form-row">
          <text class="label">频次</text>
          <view class="value-box">
            <picker :range="freqRange" @change="onFreqChange">
              <text class="val">{{ freqText }}</text>
            </picker>
          </view>
        </view>

        <!-- 每次用量 -->
        <view class="form-row">
          <text class="label">每次用量</text>
          <view class="value-box">
            <input v-model="form.dosage" type="digit" class="input-right" />
            <text class="unit">{{ medUnit }}</text>
          </view>
        </view>

        <!-- 提醒时间 -->
        <view class="form-row">
          <text class="label">提醒时间</text>
          <view class="value-box" @click="showTimePopup = true">
            <text class="val" :class="{ placeholder: !form.time }">{{ form.time || '请选择时间' }}</text>
            <text class="arrow">></text>
          </view>
        </view>

        <!-- 日期范围 -->
        <picker mode="date" @change="(e) => (form.startDate = e.detail.value)">
          <view class="form-row">
            <text class="label">开始日期</text>
            <view class="value-box">
              <text class="val">{{ form.startDate }}</text>
              <text class="arrow">></text>
            </view>
          </view>
        </picker>
        <picker mode="date" @change="(e) => (form.endDate = e.detail.value)">
          <view class="form-row">
            <text class="label">结束日期</text>
            <view class="value-box">
              <text class="val">{{ form.endDate }}</text>
              <text class="arrow">></text>
            </view>
          </view>
        </picker>
      </view>

      <!-- 删除按钮 (如果在编辑模式下) -->
      <view v-if="isEditPlan" class="delete-btn" @click="deletePlan">删除该用药提醒</view>

      <view style="height: 160rpx"></view>
    </scroll-view>

    <!-- 底部按钮 -->
    <view class="bottom-actions">
      <button class="btn-primary" @click="save">保存计划</button>
    </view>

    <!-- 时间选择弹窗 -->
    <view v-if="showTimePopup" class="custom-mask" @click.self="showTimePopup = false">
      <view class="bottom-sheet">
        <view class="sheet-header">
          <text class="cancel" @click="showTimePopup = false">取消</text>
          <text class="title">选择时间</text>
          <text class="confirm" @click="confirmTime">确定</text>
        </view>
        <picker-view :value="[hourIndex, minuteIndex]" class="time-picker" @change="onTimeChange">
          <picker-view-column>
            <view v-for="(h, i) in hours" :key="i" class="picker-item">{{ h }} 时</view>
          </picker-view-column>
          <picker-view-column>
            <view v-for="(m, i) in minutes" :key="i" class="picker-item">{{ m }} 分</view>
          </picker-view-column>
        </picker-view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
  import { ref, computed } from 'vue';
  import { onLoad } from '@dcloudio/uni-app';
  import { format } from 'date-fns';

  const isEditPlan = ref(false);
  const medId = ref('');
  const medName = ref('');
  const medImage = ref('');
  const medUnit = ref('片');
  const defaultIcon = 'https://via.placeholder.com/120?text=药';

  // 时间选择器数据
  const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
  const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
  const hourIndex = ref(21); // 默认 21
  const minuteIndex = ref(0); // 默认 00
  const showTimePopup = ref(false);

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const nextMonthStr = format(new Date(new Date().setMonth(new Date().getMonth() + 1)), 'yyyy-MM-dd');

  const form = ref({
    id: '',
    time: '',
    dosage: 1,
    startDate: todayStr,
    endDate: nextMonthStr,
  });

  // 频次选择
  const freqRange = ['每日1次', '每日2次', '每日3次', '隔日1次'];
  const freqIndex = ref(0);
  const freqText = computed(() => freqRange[freqIndex.value]);
  const onFreqChange = (e: any) => {
    freqIndex.value = e.detail.value;
  };

  onLoad((options: any) => {
    // 假设从上一个页面传入了 medicineId 和必要的展示信息（实际项目可能需要根据ID请求详情）
    medId.value = options.medicineId;
    medName.value = options.medName || '阿达帕林凝胶';
    medImage.value = options.medImage || '';

    if (options.planId) {
      isEditPlan.value = true;
      form.value.id = options.planId;
      // 模拟回显
      form.value.time = '21:00';
      hourIndex.value = 21;
      minuteIndex.value = 0;
    }
  });

  const onTimeChange = (e: any) => {
    const val = e.detail.value;
    hourIndex.value = val[0];
    minuteIndex.value = val[1];
  };

  const confirmTime = () => {
    form.value.time = `${hours[hourIndex.value]}:${minutes[minuteIndex.value]}`;
    showTimePopup.value = false;
  };

  const deletePlan = () => {
    uni.showModal({
      title: '提示',
      content: '确认删除该提醒吗？',
      success: (res) => {
        if (res.confirm) {
          /* 调用删除API */ uni.navigateBack();
        }
      },
    });
  };

  const save = async () => {
    if (!form.value.time) return uni.showToast({ title: '请选择提醒时间', icon: 'none' });
    if (form.value.dosage <= 0) return uni.showToast({ title: '用量必须大于0', icon: 'none' });

    try {
      uni.showLoading({ title: '保存中...' });
      // const res = await saveMedicationPlan({ medicineId: medId.value, ...form.value });
      uni.showToast({ title: '保存成功', icon: 'success' });
      setTimeout(() => uni.navigateBack({ delta: 2 }), 1000); // 返回药品详情页并刷新
    } finally {
      uni.hideLoading();
    }
  };
</script>

<style lang="scss" scoped>
  .plan-edit-page {
    display: flex;
    flex-direction: column;
    height: 100vh;
    background: #f5f7fa;
  }
  .top-spacer {
    height: 40rpx;
  }
  .scroll-content {
    flex: 1;
    padding: 0 20rpx 20rpx;
    box-sizing: border-box;
  }
  .card {
    background: #fff;
    border-radius: 20rpx;
    margin-bottom: 20rpx;
    padding: 30rpx;
  }

  /* 药品信息 */
  .med-info {
    display: flex;
    align-items: center;
    gap: 20rpx;
  }
  .med-icon {
    width: 100rpx;
    height: 100rpx;
    border-radius: 12rpx;
    background: #eee;
  }
  .med-name {
    font-size: 32rpx;
    font-weight: bold;
    color: #333;
  }

  /* 表单 */
  .form-group {
    padding: 0 30rpx;
  }
  .form-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 30rpx 0;
    border-bottom: 1rpx solid #f0f0f0;
    &:last-child {
      border-bottom: none;
    }
    .label {
      font-size: 30rpx;
      color: #333;
    }
    .value-box {
      display: flex;
      align-items: center;
      color: #333;
      font-size: 30rpx;
      .val {
        color: #333;
      }
      .val.placeholder {
        color: #999;
      }
      .input-right {
        text-align: right;
        font-size: 30rpx;
        width: 120rpx;
      }
      .unit {
        color: #666;
        margin-left: 10rpx;
      }
      .arrow {
        margin-left: 10rpx;
        color: #ccc;
      }
    }
  }

  .delete-btn {
    text-align: center;
    color: #ef4444;
    font-size: 30rpx;
    padding: 30rpx;
    margin-top: 20rpx;
  }

  .bottom-actions {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background: #fff;
    padding: 20rpx 30rpx 60rpx;
    box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
    .btn-primary {
      width: 100%;
      height: 88rpx;
      line-height: 88rpx;
      border-radius: 44rpx;
      font-size: 32rpx;
      background: #007aff;
      color: #fff;
    }
  }

  /* 时间选择弹窗 */
  .custom-mask {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.4);
    z-index: 999;
  }
  .bottom-sheet {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    background: #fff;
    border-radius: 32rpx 32rpx 0 0;
    padding-bottom: 60rpx;
    .sheet-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 30rpx 40rpx;
      border-bottom: 1rpx solid #f0f0f0;
      .cancel {
        color: #ef4444;
      }
      .title {
        font-size: 32rpx;
        font-weight: bold;
      }
      .confirm {
        color: #007aff;
      }
    }
    .time-picker {
      width: 100%;
      height: 400rpx;
    }
    .picker-item {
      line-height: 80rpx;
      text-align: center;
      font-size: 32rpx;
    }
  }
</style>
