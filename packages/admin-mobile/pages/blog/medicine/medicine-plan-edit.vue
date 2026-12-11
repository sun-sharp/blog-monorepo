<template>
  <view class="mobile-page">
    <scroll-view scroll-y class="mobile-scroll">
      <u-form ref="formRef" class="mobile-scroll-content" :model="form" :rules="rules" label-position="top">
        
        <!-- 药品信息展示 -->
        <view class="mobile-edit-card card">
          <view class="medicine-info">
            <image :src="medImage || defaultIcon" class="med-icon" mode="aspectFill"></image>
            <text class="med-name">{{ medName || '未知药品' }}</text>
          </view>
        </view>

        <!-- 计划配置 -->
        <view class="mobile-edit-card card">
          <text class="mobile-edit-section-title">用药计划</text>
          
          <u-form-item label="频次" prop="freq">
            <view class="mobile-edit-select" @click="showFreqPicker = true">
              <text class="mobile-edit-select-value">{{ freqList[freqIndex] }}</text>
              <u-icon name="arrow-right" size="28" color="#999" />
            </view>
          </u-form-item>

          <u-form-item label="每次用量" prop="dosage" required>
            <view class="dosage-input-group">
              <u-input v-model.number="form.dosage" type="number" placeholder="请输入用量" border="none" class="dosage-input" />
              <text class="dosage-unit">{{ medUnit }}</text>
            </view>
          </u-form-item>

          <u-form-item label="提醒时间" prop="time" required>
            <view class="mobile-edit-select" @click="showTimePicker = true">
              <text :class="form.time ? 'mobile-edit-select-value' : 'mobile-edit-select-placeholder'">
                {{ form.time || '请选择提醒时间' }}
              </text>
              <u-icon name="arrow-right" size="28" color="#999" />
            </view>
          </u-form-item>
          
          <u-form-item label="开始日期" prop="startDate" required>
            <view class="mobile-edit-select" @click="showStartDatePicker = true">
              <text :class="form.startDate ? 'mobile-edit-select-value' : 'mobile-edit-select-placeholder'">
                {{ form.startDate || '请选择开始日期' }}
              </text>
              <u-icon name="arrow-right" size="28" color="#999" />
            </view>
          </u-form-item>

          <u-form-item label="结束日期" prop="endDate" required>
            <view class="mobile-edit-select" @click="showEndDatePicker = true">
              <text :class="form.endDate ? 'mobile-edit-select-value' : 'mobile-edit-select-placeholder'">
                {{ form.endDate || '请选择结束日期' }}
              </text>
              <u-icon name="arrow-right" size="28" color="#999" />
            </view>
          </u-form-item>
        </view>

        <!-- 删除按钮 (仅在编辑模式下显示) -->
        <view v-if="isEditPlan" class="delete-plan-btn" @click="handleDelete">
          <text>删除该用药计划</text>
        </view>

      </u-form>
    </scroll-view>

    <!-- 底部固定按钮 -->
    <view class="fixed-bottom-btn">
      <u-button type="primary" shape="circle" :loading="loading" @click="handleSave">保存计划</u-button>
    </view>

    <!-- 时间选择 -->
    <u-datetime-picker
      v-model="showTimePicker"
      mode="time"
      :default-value="timeDefaultValue"
      @confirm="onTimeConfirm"
      @close="showTimePicker = false"
    />

    <!-- 日期选择 (开始) -->
    <u-datetime-picker
      v-model="showStartDatePicker"
      mode="date"
      :default-value="form.startDate ? new Date(form.startDate).getTime() : Date.now()"
      @confirm="(e) => onDateConfirm(e, 'startDate')"
      @close="showStartDatePicker = false"
    />

    <!-- 日期选择 (结束) -->
    <u-datetime-picker
      v-model="showEndDatePicker"
      mode="date"
      :default-value="form.endDate ? new Date(form.endDate).getTime() : Date.now()"
      @confirm="(e) => onDateConfirm(e, 'endDate')"
      @close="showEndDatePicker = false"
    />

    <!-- 频次选择 -->
    <u-action-sheet
      :actions="freqActions"
      :show="showFreqPicker"
      cancelText="取消"
      @close="showFreqPicker = false"
      @select="onFreqSelect"
    />
  </view>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { saveMedicationPlan, removeMedicationPlan } from '../../../api/blog/medication';
import { format } from 'date-fns';

const formRef = ref();
const loading = ref(false);
const isEditPlan = ref(false);
const defaultIcon = 'https://via.placeholder.com/120?text=药';

// 接收上个页面的参数
const medId = ref('');
const medName = ref('');
const medImage = ref('');
const medUnit = ref('片');

// 表单数据
const form = reactive({
  id: '',
  time: '',
  dosage: 1,
  startDate: '',
  endDate: '',
});

const rules = {
  dosage: [{ required: true, message: '请输入每次用量', trigger: 'blur' }],
  time: [{ required: true, message: '请选择提醒时间', trigger: 'change' }],
  startDate: [{ required: true, message: '请选择开始日期', trigger: 'change' }],
  endDate: [{ required: true, message: '请选择结束日期', trigger: 'change' }],
};

// --- 频次选择相关 ---
const freqList = ['每日1次', '每日2次', '每日3次', '隔日1次'];
const freqIndex = ref(0);
const showFreqPicker = ref(false);

const freqActions = computed(() => {
  return freqList.map((label, index) => ({
    name: label,
    index,
    color: freqIndex.value === index ? '#007aff' : '#333'
  }));
});

const onFreqSelect = (item: any) => {
  freqIndex.value = item.index;
  showFreqPicker.value = false;
};

// --- 时间与日期选择 ---
const showTimePicker = ref(false);
const showStartDatePicker = ref(false);
const showEndDatePicker = ref(false);

// 计算时间选择器的默认值（将 HH:mm 转为时间戳）
const timeDefaultValue = computed(() => {
  const d = new Date();
  if (form.time) {
    const [h, m] = form.time.split(':');
    d.setHours(Number(h), Number(m));
  }
  return d.getTime();
});

const onTimeConfirm = (e: any) => {
  const date = new Date(e.value);
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  form.time = `${h}:${m}`;
  showTimePicker.value = false;
};

const onDateConfirm = (e: any, field: 'startDate' | 'endDate') => {
  const date = new Date(e.value);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  form[field] = `${y}-${m}-${d}`;
  
  if (field === 'startDate') showStartDatePicker.value = false;
  else showEndDatePicker.value = false;
};

// --- 初始化与保存 ---
onLoad((options) => {
  medId.value = options?.medicineId || '';
  // 解码参数防止中文乱码
  medName.value = options?.medName ? decodeURIComponent(options.medName) : '未知药品';
  medImage.value = options?.medImage ? decodeURIComponent(options.medImage) : '';
  medUnit.value = options?.medUnit ? decodeURIComponent(options.medUnit) : '片';

  const today = new Date();
  const nextMonth = new Date();
  nextMonth.setMonth(today.getMonth() + 1);

  if (options?.planId) {
    // 编辑模式
    isEditPlan.value = true;
    form.id = options.planId;
    form.time = options.time || '08:00';
    form.dosage = Number(options.dosage) || 1;
    form.startDate = options.startDate || format(today, 'yyyy-MM-dd');
    form.endDate = options.endDate || format(nextMonth, 'yyyy-MM-dd');
    uni.setNavigationBarTitle({ title: '编辑用药计划' });
  } else {
    // 新增模式
    form.startDate = format(today, 'yyyy-MM-dd');
    form.endDate = format(nextMonth, 'yyyy-MM-dd');
    uni.setNavigationBarTitle({ title: '新增用药计划' });
  }
});

async function handleSave() {
  try {
    await formRef.value?.validate();
  } catch {
    return;
  }
  loading.value = true;
  try {
    const submitData = {
      id: form.id,
      medicineId: medId.value,
      time: form.time,
      dosage: Number(form.dosage) || 1,
      startDate: form.startDate,
      endDate: form.endDate,
    };
    await saveMedicationPlan(submitData);
    uni.showToast({ title: '保存成功', icon: 'success' });
    setTimeout(() => uni.navigateBack(), 500);
  } finally {
    loading.value = false;
  }
}

function handleDelete() {
  uni.showModal({
    title: '确认删除',
    content: '确定要删除这个用药计划吗？',
    success: async (res) => {
      if (res.confirm && form.id) {
        try {
          await removeMedicationPlan(form.id);
          uni.showToast({ title: '删除成功', icon: 'success' });
          setTimeout(() => uni.navigateBack(), 500);
        } catch (e) {
          console.error(e);
        }
      }
    }
  });
}
</script>

<style lang="scss" scoped>
/* 药品信息头部 */
.medicine-info {
  display: flex;
  align-items: center;
  gap: 20rpx;
  .med-icon { width: 100rpx; height: 100rpx; border-radius: 12rpx; background: #f0f0f0; }
  .med-name { font-size: 32rpx; font-weight: bold; color: #333; }
}

.dosage-input-group {
  display: flex;
  align-items: center;
  width: 100%;
  .dosage-input { flex: 1; }
  .dosage-unit { font-size: 30rpx; color: #666; margin-left: 20rpx; }
}

/* 删除按钮 */
.delete-plan-btn {
  text-align: center;
  padding: 30rpx;
  margin-top: 20rpx;
  color: #dd524d;
  font-size: 30rpx;
  background: #fff;
  border-radius: 20rpx;
  &:active { background: #f9f9f9; }
}
</style>