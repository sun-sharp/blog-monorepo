<template>
  <view class="medicine-edit-page">
    <view class="page-header">
      <text class="title">{{ isEdit ? '编辑药品' : '新增药品' }}</text>
      <text class="close-btn" @click="goBack">✕</text>
    </view>

    <scroll-view scroll-y class="scroll-content">
      <!-- 基础信息 -->
      <view class="base-info card">
        <view class="icon-box">
          <image :src="form.icon || defaultIcon" mode="aspectFill" class="icon-img"></image>
          <view class="change-icon">✎ 换图标</view>
        </view>
        <view class="name-box">
          <text class="label">药品名称</text>
          <input class="name" v-model="form.name" placeholder="点击输入药品名称" />
          <input class="spec" v-model="form.spec" placeholder="点击修改规格" />
        </view>
      </view>

      <!-- 实拍图片 -->
      <view class="row-item card" @click="choosePhoto">
        <text class="label">📷 药品实拍图片</text>
        <view class="right-value">
          <text class="placeholder" v-if="!form.images || form.images.length === 0">添加照片</text>
          <image v-else :src="form.images[0]" class="preview-img"></image>
          <text class="arrow">></text>
        </view>
      </view>

      <!-- 余量面板 -->
      <view class="stock-panel">
        <view class="stock-header">
          <text class="label">当前余量</text>
          <text class="record-link">消耗记录 ></text>
        </view>
        <view class="stock-main">
          <view class="num-box">
            <input type="number" class="num" v-model="form.stock" />
            <input class="unit" v-model="form.unit" placeholder="单位" />
          </view>
          <view class="refill-btn" @click="refill">+ 补充</view>
        </view>
      </view>

      <!-- 参数列表 -->
      <view class="form-group card">
        <view class="form-row">
          <text class="label">余量阈值</text>
          <input type="number" class="input-right" v-model="form.stockThreshold" />
        </view>
        <view class="form-row">
          <text class="label">所属药箱</text>
          <input class="input-right" v-model="form.boxType" placeholder="如：皮肤" />
        </view>
        <view class="form-row">
          <text class="label">药品归类</text>
          <input class="input-right" v-model="form.category" placeholder="如：痤疮" />
        </view>
        <picker mode="date" @change="onDateChange">
          <view class="form-row">
            <text class="label">过期时间</text>
            <view class="value-box">
              <text>{{ form.expireDate || '未设置' }}</text>
              <text class="arrow">></text>
            </view>
          </view>
        </picker>
        <view class="form-row">
          <text class="label">用药提醒</text>
          <view class="value-box">
            <text class="plan-text">未设置 ></text>
          </view>
        </view>
      </view>

      <!-- 备注 -->
      <view class="remark-section">
        <text class="section-title">备注</text>
        <textarea class="remark-input card" v-model="form.remark" placeholder="记录用药说明..."></textarea>
      </view>
    </scroll-view>

    <!-- 底部按钮 -->
    <view class="bottom-actions">
      <button class="btn-outline">新增用药提醒</button>
      <button class="btn-primary" @click="save">保存</button>
    </view>
  </view>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { request } from '@/utils/request';

// 通过页面传参判断
const isEdit = ref(false);
const defaultIcon = 'https://via.placeholder.com/120?text=药';

const form = ref({
  id: '',
  name: '',
  spec: '',
  icon: '',
  images: [],
  stock: 0,
  unit: '片',
  stockThreshold: 1,
  boxType: '',
  category: '',
  expireDate: '',
  remark: ''
});

onMounted((options) => {
  if (options && options.id) {
    isEdit.value = true;
    form.value.id = options.id;
    // TODO: 调用接口获取详情回显
  }
});

const goBack = () => uni.navigateBack();
const choosePhoto = () => { /* uni.chooseImage 逻辑 */ };
const refill = () => { /* 弹窗输入数字加上去 */ };
const onDateChange = (e) => { form.value.expireDate = e.detail.value; };

const save = async () => {
  if (!form.value.name) return uni.showToast({ title: '请输入药名', icon: 'none' });
  const res = await request.post('/medication/medicine/save', form.value);
  if (res.code === 200) {
    uni.showToast({ title: '保存成功' });
    setTimeout(() => uni.navigateBack(), 1000);
  }
};
</script>

<style lang="scss" scoped>
/* 沿用前文的样式，重点表单改造 */
.medicine-edit-page { display: flex; flex-direction: column; height: 100vh; background: #f5f7fa; }
.page-header { background: #fff; padding: 20rpx; text-align: center; position: relative; .title { font-size: 34rpx; font-weight: bold; } .close-btn { position: absolute; right: 30rpx; top: 20rpx; font-size: 36rpx; color: #999; } }
.scroll-content { flex: 1; padding: 20rpx; }
.card { background: #fff; border-radius: 20rpx; margin-bottom: 20rpx; padding: 30rpx; }
.base-info { display: flex; align-items: center; }
.icon-box { width: 120rpx; height: 120rpx; border-radius: 16rpx; background: #f0f0f0; position: relative; margin-right: 24rpx; .icon-img { width: 100%; height: 100%; border-radius: 16rpx; } .change-icon { position: absolute; bottom: -30rpx; width: 100%; text-align: center; font-size: 20rpx; color: #007aff; } }
.name-box { flex: 1; display: flex; flex-direction: column; gap: 8rpx; .label { font-size: 22rpx; color: #999; } .name { font-size: 36rpx; font-weight: bold; color: #333; } .spec { font-size: 24rpx; color: #999; } }
.row-item { display: flex; justify-content: space-between; align-items: center; .label { font-size: 30rpx; color: #333; } .right-value { display: flex; align-items: center; .placeholder { font-size: 26rpx; color: #999; } .preview-img { width: 60rpx; height: 60rpx; border-radius: 8rpx; } .arrow { color: #ccc; margin-left: 10rpx; } } }
.stock-panel { background: #eef5ff; border-radius: 20rpx; padding: 30rpx; margin-bottom: 20rpx; .stock-header { display: flex; justify-content: space-between; margin-bottom: 20rpx; .label { color: #6b7280; } .record-link { color: #007aff; } } .stock-main { display: flex; justify-content: space-between; align-items: center; .num-box { display: flex; align-items: baseline; .num { font-size: 60rpx; font-weight: bold; color: #007aff; width: 120rpx; } .unit { font-size: 28rpx; color: #007aff; width: 80rpx; } } .refill-btn { background: #dbeafe; color: #007aff; padding: 10rpx 30rpx; border-radius: 30rpx; } } }
.form-group { padding: 0 30rpx; .form-row { display: flex; justify-content: space-between; padding: 30rpx 0; border-bottom: 1rpx solid #f0f0f0; &:last-child { border-bottom: none; } .label { font-size: 30rpx; color: #333; } .input-right { text-align: right; font-size: 30rpx; color: #666; } .value-box { display: flex; align-items: center; color: #666; .arrow { margin-left: 10rpx; color: #ccc; } } } }
.remark-section { .section-title { font-size: 28rpx; color: #666; margin-bottom: 16rpx; display: block; } .remark-input { width: 100%; height: 160rpx; background: #eef5ff; font-size: 28rpx; } }
.bottom-actions { position: fixed; bottom: 0; left: 0; right: 0; background: #fff; padding: 20rpx 30rpx 60rpx; display: flex; gap: 20rpx; box-shadow: 0 -2rpx 10rpx rgba(0,0,0,0.05); button { flex: 1; height: 88rpx; line-height: 88rpx; border-radius: 44rpx; font-size: 32rpx; } .btn-outline { background: #fff; color: #007aff; border: 1rpx solid #007aff; } .btn-primary { background: #007aff; color: #fff; } }
</style>