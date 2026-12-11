<template>
  <view class="mobile-page">
    <scroll-view scroll-y class="mobile-scroll">
      <view class="mobile-scroll-content">
        
        <!-- ================= 新增模式 ================= -->
        <view v-if="!isEdit" class="add-mode">
          <!-- 拍照识别 -->
          <view class="photo-tip">
            <text class="tip-text">拍摄处方单、医嘱、药盒等可智能识别和保存</text>
            <view class="tag">首张自动填表，再拍只存图片</view>
          </view>
          <view class="photo-uploader" @click="choosePhoto">
            <text class="icon">📷</text>
          </view>

          <!-- 药名输入 -->
          <view class="form-group card">
            <view class="form-row">
              <text class="required">*</text>
              <input class="name-input" v-model="form.name" placeholder="请输入药物名称" />
            </view>
          </view>

          <!-- 余量面板 (新增模式) -->
          <view class="stock-panel">
            <text class="stock-label">当前余量</text>
            <view class="stock-input-row">
              <input type="digit" class="stock-input" v-model="form.stock" placeholder="请输入余量" />
              <picker mode="selector" :range="unitList" @change="onUnitChange">
                <view class="unit-picker">选择单位 <u-icon name="arrow-down" color="var(--u-type-primary)" size="28"></u-icon></view>
              </picker>
            </view>
          </view>

          <!-- 参数列表 -->
          <view class="form-group card">
            <view class="form-row" @click="openThresholdPopup">
              <text class="label">余量提醒</text>
              <text class="value">{{ form.stockThreshold }}%</text>
            </view>
            <view class="form-row">
              <text class="label">药箱</text>
              <input class="input-right" v-model="form.boxType" placeholder="请选择药箱" />
            </view>
            <view class="form-row">
              <text class="label">归类</text>
              <input class="input-right" v-model="form.category" placeholder="请选择类别" />
            </view>
            <picker mode="date" @change="(e) => form.expireDate = e.detail.value" :value="form.expireDate">
              <view class="form-row">
                <text class="label">过期时间</text>
                <text class="value">{{ form.expireDate || '请选择时间' }}</text>
              </view>
            </picker>
          </view>

          <!-- 备注 -->
          <view class="remark-section card">
            <text class="label">备注</text>
            <input class="remark-input" v-model="form.remark" placeholder="填写药品备注信息，如饭前使用" />
          </view>
        </view>

        <!-- ================= 编辑模式 ================= -->
        <view v-else class="edit-mode">
          <!-- 基础信息 -->
          <view class="base-info card">
            <view class="icon-box">
              <image :src="form.icon || defaultIcon" mode="aspectFill" class="icon-img"></image>
            </view>
            <view class="name-box" @click="openNamePopup">
              <text class="label">药品名称</text>
              <text class="name">{{ form.name || '点击输入药品名称' }}</text>
              <text class="spec">点击修改名称或规格</text>
            </view>
            <view class="edit-action" @click="openNamePopup">📄</view>
          </view>

          <!-- 实拍图片 -->
          <view class="row-item card" @click="choosePhoto">
            <text class="label">📷 药品实拍图片</text>
            <view class="right-value">
              <text class="placeholder" v-if="!form.images || form.images.length === 0">添加照片</text>
              <image v-else :src="form.images[0]" class="preview-img"></image>
              <u-icon name="arrow-right" color="var(--u-tips-color)" size="28"></u-icon>
            </view>
          </view>

          <!-- 余量面板 (编辑模式) -->
          <view class="stock-panel">
            <view class="stock-header">
              <text class="label">当前余量</text>
              <text class="record-link">消耗记录 <u-icon name="arrow-right" color="var(--u-type-primary)" size="28"></u-icon></text>
            </view>
            <view class="stock-main">
              <view class="num-box" @click="openStockPopup">
                <text class="num">{{ form.stock }}</text>
                <text class="unit">{{ form.unit }}</text>
                <text class="edit-pen">✎</text>
              </view>
              <view class="refill-btn" @click="openRefillPopup">+ 补充</view>
            </view>
          </view>

          <!-- 参数列表 -->
          <view class="form-group card">
            <view class="form-row" @click="openThresholdPopup">
              <text class="label">余量阈值</text>
              <view class="value-box">
                <text>{{ form.stockThreshold }}</text>
                <u-icon name="arrow-right" color="var(--u-tips-color)" size="28"></u-icon>
              </view>
            </view>
            <view class="form-row">
              <text class="label">所属药箱</text>
              <input class="input-right" v-model="form.boxType" placeholder="如：皮肤" />
            </view>
            <view class="form-row">
              <text class="label">药品归类</text>
              <input class="input-right" v-model="form.category" placeholder="如：痤疮" />
            </view>
            <picker mode="date" @change="(e) => form.expireDate = e.detail.value" :value="form.expireDate">
              <view class="form-row">
                <text class="label">过期时间</text>
                <view class="value-box">
                  <text>{{ form.expireDate || '未设置' }}</text>
                  <u-icon name="arrow-right" color="var(--u-tips-color)" size="28"></u-icon>
                </view>
              </view>
            </picker>
            <view class="form-row" @click="goToPlanDet">
              <text class="label">用药提醒</text>
              <view class="value-box">
                <text class="plan-text" :class="{ active: hasPlan }">{{ planText }}</text>
                <u-icon name="arrow-right" color="var(--u-tips-color)" size="28"></u-icon>
              </view>
            </view>
          </view>

          <!-- 备注 -->
          <view class="remark-section">
            <text class="section-title">备注</text>
            <textarea class="remark-input card" v-model="form.remark" placeholder="记录用药说明..."></textarea>
          </view>
        </view>

      </view>
    </scroll-view>

    <!-- 底部按钮 -->
    <view class="fixed-bottom-btn">
      <u-button v-if="isEdit" plain @click="goToPlan">新增用药提醒</u-button>
      <u-button @click="save">保存</u-button>
    </view>

    <!-- ================= 弹窗区域 ================= -->
    <!-- 1. 修改药品名称弹窗 -->
    <view class="custom-mask" v-if="showNamePopup" @click.self="showNamePopup = false">
      <view class="dialog-box">
        <text class="dialog-title">修改药品名称</text>
        <input class="dialog-input" v-model="tempName" focus />
        <view class="dialog-btns">
          <button class="btn-cancel" @click="showNamePopup = false">取消</button>
          <button class="btn-confirm" @click="confirmName">确定</button>
        </view>
      </view>
    </view>

    <!-- 2. 修改余量弹窗 -->
    <view class="custom-mask" v-if="showStockPopup" @click.self="showStockPopup = false">
      <view class="bottom-sheet">
        <view class="sheet-header">
          <text class="cancel" @click="showStockPopup = false">取消</text>
          <text class="title">余量</text>
          <text class="confirm" @click="confirmStock">确定</text>
        </view>
        <view class="sheet-content stock-content">
          <input type="digit" class="big-input" v-model="tempStock" focus />
          <view class="unit-list">
            <view class="unit-item" :class="{ active: tempUnit === '单位' }" @click="tempUnit = '单位'">单位</view>
            <view class="unit-item" :class="{ active: tempUnit === '片' }" @click="tempUnit = '片'">片</view>
            <view class="unit-item" :class="{ active: tempUnit === '吸' }" @click="tempUnit = '吸'">吸</view>
            <view class="unit-item" :class="{ active: tempUnit === '克(g)' }" @click="tempUnit = '克(g)'">克(g)</view>
          </view>
        </view>
      </view>
    </view>

    <!-- 3. 补充余量弹窗 -->
    <view class="custom-mask" v-if="showRefillPopup" @click.self="showRefillPopup = false">
      <view class="bottom-sheet">
        <view class="sheet-header">
          <text class="title">补充余量</text>
        </view>
        <view class="refill-form">
          <text class="label">补充数量</text>
          <input type="digit" class="refill-input" placeholder="请输入补充数量" v-model="tempRefill" focus />
          <text class="unit">{{ form.unit }}</text>
        </view>
        <view class="sheet-btns">
          <button class="btn-cancel" @click="showRefillPopup = false">取消</button>
          <button class="btn-confirm" @click="confirmRefill">确认</button>
        </view>
      </view>
    </view>

    <!-- 4. 余量阈值弹窗 -->
    <view class="custom-mask" v-if="showThresholdPopup" @click.self="showThresholdPopup = false">
      <view class="dialog-box">
        <text class="dialog-title">余量阈值</text>
        <text class="dialog-subtitle">余量低于该值时提醒你补充</text>
        
        <view class="slider-box">
          <slider :min="1" :max="100" :value="thresholdPercent" activeColor="#007aff" block-size="24" @changing="onSliderChange" @change="onSliderChange" />
          <text class="percent">{{ thresholdPercent }}%</text>
        </view>

        <view class="threshold-input-box">
          <text class="label">对应数量</text>
          <input type="digit" class="threshold-input" v-model="tempThreshold" />
        </view>

        <view class="dialog-btns">
          <button class="btn-cancel" @click="showThresholdPopup = false">取消</button>
          <button class="btn-confirm" @click="confirmThreshold">确认</button>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onLoad } from '@dcloudio/uni-app';
import { saveMedicine, getMedicineOne } from '../../../api/blog/medicine';
import { getPlansByMedicine } from '../../../api/blog/medication';

const isEdit = ref(false);
const defaultIcon = 'https://via.placeholder.com/120?text=药';
const unitList = ['片', '单位', '吸', '克(g)', '毫升'];

const form = ref({
  id: '', name: '', spec: '', icon: '', images: [] as string[],
  stock: null as number | null, unit: '单位', stockThreshold: 10, boxType: '', category: '', expireDate: '', remark: ''
});

const hasPlan = ref(false);
const planText = ref('未设置');

// 弹窗控制
const showNamePopup = ref(false);
const tempName = ref('');

const showStockPopup = ref(false);
const tempStock = ref('');
const tempUnit = ref('');

const showRefillPopup = ref(false);
const tempRefill = ref('');

const showThresholdPopup = ref(false);
const tempThreshold = ref('');
const thresholdPercent = ref(10);

onLoad(async (options: any) => {
  if (options && options.id) {
    isEdit.value = true;
    form.value.id = options.id;
    uni.setNavigationBarTitle({ title: '编辑药品' });
    try {
      uni.showLoading({ title: '加载中...' });
      const detail: any = await getMedicineOne(options.id);
      if (detail) {
        form.value = { ...form.value, ...detail };
      }
      
      const plans: any = await getPlansByMedicine(options.id);
      if (plans && plans.length > 0) {
        hasPlan.value = true;
        const dosages = plans.map((p: any) => p.dosage).join('/');
        planText.value = `服用中 · 每日${plans.length}次 · 每次${dosages}${detail.unit} >`;
      } else {
        planText.value = '未设置 >';
      }
    } finally {
      uni.hideLoading();
    }
  } else {
    uni.setNavigationBarTitle({ title: '添加药物' });
  }
});

const choosePhoto = () => { /* 图片上传 */ };

const onUnitChange = (e: any) => {
  form.value.unit = unitList[e.detail.value];
};

// --- 弹窗交互 ---
const openNamePopup = () => { tempName.value = form.value.name; showNamePopup.value = true; };
const confirmName = () => { form.value.name = tempName.value; showNamePopup.value = false; };

const openStockPopup = () => {
  tempStock.value = String(form.value.stock || '');
  tempUnit.value = form.value.unit;
  showStockPopup.value = true;
};
const confirmStock = () => {
  form.value.stock = Number(tempStock.value) || 0;
  form.value.unit = tempUnit.value;
  showStockPopup.value = false;
};

const openRefillPopup = () => { tempRefill.value = ''; showRefillPopup.value = true; };
const confirmRefill = () => {
  const addNum = Number(tempRefill.value);
  if (addNum > 0) form.value.stock = (Number(form.value.stock) || 0) + addNum;
  showRefillPopup.value = false;
};

const openThresholdPopup = () => {
  tempThreshold.value = String(form.value.stockThreshold || 10);
  const base = form.value.stock || 100;
  thresholdPercent.value = Math.min(100, Math.round(((form.value.stockThreshold || 10) / base) * 100));
  showThresholdPopup.value = true;
};
const onSliderChange = (e: any) => {
  const val = e.detail.value;
  thresholdPercent.value = val;
  const base = form.value.stock || 100;
  tempThreshold.value = String(Math.max(1, Math.floor((val / 100) * base)));
};
const confirmThreshold = () => {
  form.value.stockThreshold = Number(tempThreshold.value) || 1;
  showThresholdPopup.value = false;
};

const goToPlan = () => {
  if (!form.value.id) return uni.showToast({ title: '请先保存药品信息', icon: 'none' });
  const name = encodeURIComponent(form.value.name || '');
  const unit = encodeURIComponent(form.value.unit || '单位');
  const image = encodeURIComponent(form.value.icon || '');
  uni.navigateTo({ url: `/pages/blog/medicine/medicine-plan-edit?medicineId=${form.value.id}&medName=${name}&medUnit=${unit}&medImage=${image}` });
};

const goToPlanDet = () => {
  uni.navigateTo({ url: `/pages/blog/medicine/medicine-plan-detail?medicineId=${form.value.id || 'new'}` });
};

const save = async () => {
  if (!form.value.name) return uni.showToast({ title: '请输入药名', icon: 'none' });
  try {
    uni.showLoading({ title: '保存中...' });
    const submitData = {
      ...form.value,
      stock: Number(form.value.stock) || 0,
      stockThreshold: Number(form.value.stockThreshold) || 10,
    };
    await saveMedicine(submitData);
    uni.showToast({ title: '保存成功', icon: 'success' });
    setTimeout(() => uni.navigateBack(), 500);
  } finally {
    uni.hideLoading();
  }
};
</script>

<style lang="scss" scoped>
/* ======= 新增模式样式 ======= */
.photo-tip { margin-bottom: 20rpx; .tip-text { font-size: 24rpx; color: #666; } .tag { display: inline-block; background: #eef5ff; color: #007aff; font-size: 22rpx; padding: 4rpx 12rpx; border-radius: 8rpx; margin-top: 10rpx; } }
.photo-uploader { width: 160rpx; height: 160rpx; border: 2rpx dashed #ccc; border-radius: 12rpx; display: flex; align-items: center; justify-content: center; margin-bottom: 30rpx; background: #fafafa; .icon { font-size: 50rpx; color: #999; } }
.required { color: #ef4444; font-size: 32rpx; margin-right: 10rpx; }
.name-input { flex: 1; font-size: 30rpx; }
.stock-panel {
margin-top: 16rpx;
background: #eef5ff; border-radius: 20rpx; padding: 30rpx; margin-bottom: 20rpx; .stock-label { font-size: 28rpx; color: #666; display: block; margin-bottom: 20rpx; } .stock-input-row { display: flex; justify-content: space-between; align-items: center; } .stock-input { flex: 1; font-size: 40rpx; color: #333; font-weight: bold; } .unit-picker { background: #fff; color: #007aff; padding: 10rpx 20rpx; border-radius: 30rpx; font-size: 26rpx; display: flex; align-items: center; gap: 8rpx; } }

/* ======= 编辑模式样式 ======= */
.base-info { display: flex; align-items: center; }
.icon-box { width: 120rpx; height: 120rpx; border-radius: 16rpx; margin-right: 24rpx; .icon-img { width: 100%; height: 100%; border-radius: 16rpx; } }
.name-box { flex: 1; display: flex; flex-direction: column; gap: 8rpx; .label { font-size: 22rpx; color: #999; } .name { font-size: 36rpx; font-weight: bold; color: #333; } .spec { font-size: 24rpx; color: #999; } }
.row-item { 
margin-top: 16rpx;
display: flex; justify-content: space-between; align-items: center; .label { font-size: 30rpx; color: #333; } .right-value { display: flex; align-items: center; .placeholder { font-size: 26rpx; color: #999; } .preview-img { width: 60rpx; height: 60rpx; border-radius: 8rpx; } .arrow { color: #ccc; margin-left: 10rpx; } } }
.stock-panel { 
margin-top: 16rpx;
background: #eef5ff; border-radius: 20rpx; padding: 30rpx; margin-bottom: 20rpx; .stock-header { display: flex; justify-content: space-between; margin-bottom: 20rpx; .label { color: #6b7280; font-size: 28rpx; } .record-link { color: #007aff; font-size: 26rpx; } } .stock-main { display: flex; justify-content: space-between; align-items: center; .num-box { display: flex; align-items: baseline; .num { font-size: 60rpx; font-weight: bold; color: #007aff; } .unit { font-size: 28rpx; color: #007aff; margin: 0 16rpx; } .edit-pen { font-size: 32rpx; color: #a0c4ff; } } .refill-btn { background: #dbeafe; color: #007aff; padding: 10rpx 30rpx; border-radius: 30rpx; font-size: 26rpx; } } }

/* 表单共用 */
.form-group { padding: 0 30rpx; .form-row { display: flex; justify-content: space-between; align-items: center; padding: 30rpx 0; border-bottom: 1rpx solid #f0f0f0; &:last-child { border-bottom: none; } .label { font-size: 30rpx; color: #333; } .input-right { text-align: right; font-size: 30rpx; color: #666; } .value { font-size: 30rpx; color: #666; } .plan-text { color: #999; } .plan-text.active { color: #10b981; } .value-box { display: flex; align-items: center; color: #666; font-size: 30rpx; .arrow { margin-left: 10rpx; color: #ccc; } } } }
.remark-section { 
margin-top: 16rpx;
background: #fff; border-radius: 20rpx; padding: 30rpx; .section-title { font-size: 28rpx; color: #666; margin-bottom: 16rpx; display: block; } .remark-input { width: 100%; font-size: 28rpx; } textarea.remark-input { height: 160rpx; background: #eef5ff; box-sizing: border-box; padding: 20rpx; border-radius: 12rpx; } .label { font-size: 30rpx; color: #333; margin-bottom: 20rpx; display: block; } input.remark-input { background: transparent; } }


/* 弹窗通用 */
.custom-mask { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0, 0, 0, 0.4); z-index: 999; display: flex; align-items: center; justify-content: center; }
.dialog-box { width: 600rpx; background: #fff; border-radius: 32rpx; padding: 40rpx; display: flex; flex-direction: column; align-items: center; .dialog-title { font-size: 34rpx; font-weight: bold; margin-bottom: 20rpx; } .dialog-subtitle { font-size: 26rpx; color: #999; margin-bottom: 30rpx; } .dialog-input { width: 100%; height: 80rpx; background: #f0f5ff; border-radius: 12rpx; padding: 0 20rpx; font-size: 30rpx; margin-bottom: 40rpx; } .slider-box { width: 100%; display: flex; align-items: center; gap: 20rpx; margin-bottom: 30rpx; slider { flex: 1; } .percent { color: #007aff; font-size: 28rpx; width: 60rpx; } } .threshold-input-box { width: 100%; display: flex; align-items: center; justify-content: space-between; margin-bottom: 40rpx; .label { font-size: 28rpx; color: #333; } .threshold-input { width: 300rpx; height: 80rpx; border: 1rpx solid #e5e7eb; border-radius: 12rpx; text-align: center; font-size: 30rpx; } } .dialog-btns { width: 100%; display: flex; gap: 20rpx; button { flex: 1; height: 80rpx; line-height: 80rpx; border-radius: 40rpx; font-size: 30rpx; } .btn-cancel { background: #f3f4f6; color: #666; } .btn-confirm { background: #007aff; color: #fff; } } }
.bottom-sheet { position: absolute; bottom: 0; left: 0; right: 0; background: #fff; border-radius: 32rpx 32rpx 0 0; padding: 30rpx 40rpx 60rpx; .sheet-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 40rpx; .cancel { color: #ef4444; font-size: 30rpx; } .title { font-size: 32rpx; font-weight: bold; } .confirm { color: #007aff; font-size: 30rpx; } } .stock-content { display: flex; align-items: center; justify-content: space-between; .big-input { width: 200rpx; font-size: 48rpx; text-align: center; border-bottom: 2rpx solid #e5e7eb; padding-bottom: 10rpx; } .unit-list { flex: 1; display: flex; flex-direction: column; gap: 20rpx; margin-left: 40rpx; .unit-item { font-size: 30rpx; color: #666; padding: 10rpx 0; text-align: center; border-radius: 8rpx; } .unit-item.active { color: #007aff; background: #f0f5ff; font-weight: bold; } } } .refill-form { display: flex; align-items: center; justify-content: space-between; margin-bottom: 40rpx; .label { font-size: 30rpx; color: #333; } .refill-input { flex: 1; height: 80rpx; border: 1rpx solid #e5e7eb; border-radius: 12rpx; padding: 0 20rpx; margin: 0 20rpx; font-size: 30rpx; } .unit { font-size: 30rpx; color: #666; width: 60rpx; text-align: right; } } .sheet-btns { display: flex; gap: 20rpx; button { flex: 1; height: 88rpx; line-height: 88rpx; border-radius: 44rpx; font-size: 32rpx; } .btn-cancel { background: #f3f4f6; color: #666; } .btn-confirm { background: #007aff; color: #fff; } } }
</style>