<template>
  <view class="medicine-box-wrapper">
    <!-- 顶部搜索 -->
    <view class="header-search">
      <view class="search-input">
        <text class="icon">🔍</text>
        <input v-model="keyword" placeholder="搜索药品名" />
      </view>
    </view>

    <view class="main-content">
      <!-- 左侧分类 -->
      <scroll-view scroll-y class="sidebar">
        <view
          v-for="(cat, index) in categories"
          :key="index"
          class="category-item"
          :class="{ active: currentCategory === cat.id }"
          @click="currentCategory = cat.id">
          <text>{{ cat.name }}</text>
        </view>
      </scroll-view>

      <!-- 右侧药品列表 -->
      <scroll-view scroll-y class="med-list">
        <view v-for="item in filteredList" :key="item._id" class="med-card" @click="goToEdit(item._id)">
          <view class="med-img-box">
            <image :src="item.icon || defaultImg" mode="aspectFill" class="med-img"></image>
            <view class="status-tag">服用中</view>
          </view>

          <view class="med-info">
            <view class="title-row">
              <text class="med-name">{{ item.name }}</text>
              <text class="more-btn">...</text>
            </view>
            <view class="stock-info">
              <text class="label">余：</text>
              <text class="stock-num" :class="{ warning: item.isLowStock }">{{ item.stock }}</text>
              <text class="unit">{{ item.unit }}</text>
            </view>
            <view v-if="item.canTakeUntil" class="expire-info">
              <text class="days">可服至{{ item.canTakeUntil }}</text>
            </view>
            <view v-else-if="item.expireDate" class="expire-date">有效期至 {{ item.expireDate }}</view>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 悬浮新增 -->
    <view class="fab-btn" @click="goToEdit()">
      <text class="plus">+</text>
    </view>
  </view>
</template>

<script setup lang="ts">
  import { ref, computed, onMounted } from 'vue';
  // 修复：正确的相对路径引入 api
  import { getMedicineBox } from '../../../api/blog/medicine';
  import type { ApiMedicineBoxItem } from '/#/api/blog/medicine';

  const keyword = ref('');
  const currentCategory = ref('all');
  const defaultImg = 'https://via.placeholder.com/120?text=无图';

  const medList = ref<ApiMedicineBoxItem[]>([]);

  const categories = ref([
    { id: 'all', name: '全部' },
    { id: '高尿酸', name: '高尿酸' },
    { id: '皮肤', name: '皮肤' },
    { id: '仪器', name: '仪器' },
  ]);

  const fetchData = async () => {
    try {
      // 直接调用 API 方法
      const res: any = await getMedicineBox();
      medList.value = res || [];
    } catch (error) {
      console.error('获取药箱失败', error);
    }
  };

  onMounted(fetchData);

  const filteredList = computed(() => {
    return medList.value.filter((item) => {
      const matchCat = currentCategory.value === 'all' || item.boxType === currentCategory.value;
      const matchKw = item.name.includes(keyword.value);
      return matchCat && matchKw;
    });
  });

  const goToEdit = (id?: string) => {
    uni.navigateTo({ url: `/pages/blog/medicine/medicine-edit${id ? '?id=' + id : ''}` });
  };
</script>

<style lang="scss" scoped>
  .medicine-box-wrapper {
    height: 100vh;
    display: flex;
    flex-direction: column;
    background-color: #f5f7fa;
  }
  .header-search {
    padding: 20rpx;
    background-color: #fff;
  }
  .search-input {
    background: #f3f4f6;
    border-radius: 30rpx;
    padding: 10rpx 20rpx;
    display: flex;
    align-items: center;
  }
  .main-content {
    flex: 1;
    display: flex;
    overflow: hidden;
  }
  .sidebar {
    width: 180rpx;
    background-color: #f5f7fa;
    height: 100%;
  }
  .category-item {
    padding: 30rpx 20rpx;
    font-size: 28rpx;
    color: #4b5563;
    position: relative;
    &.active {
      background-color: #fff;
      color: #007aff;
      font-weight: bold;
      &::before {
        content: '';
        position: absolute;
        left: 0;
        top: 20%;
        height: 60%;
        width: 6rpx;
        background-color: #007aff;
        border-radius: 0 6rpx 6rpx 0;
      }
    }
  }
  .med-list {
    flex: 1;
    height: 100%;
    background-color: #fff;
    padding: 20rpx;
    padding-bottom: 120rpx;
  }
  .med-card {
    display: flex;
    margin-bottom: 30rpx;
    background: #fff;
    border-radius: 16rpx;
    padding: 20rpx;
    box-shadow: 0 2rpx 12rpx rgba(0, 0, 0, 0.02);
  }
  .med-img-box {
    width: 120rpx;
    height: 120rpx;
    position: relative;
    border-radius: 12rpx;
    overflow: hidden;
    margin-right: 20rpx;
  }
  .med-img {
    width: 100%;
    height: 100%;
  }
  .status-tag {
    position: absolute;
    bottom: 0;
    width: 100%;
    background: rgba(0, 122, 255, 0.8);
    color: #fff;
    font-size: 20rpx;
    text-align: center;
    padding: 4rpx 0;
  }
  .med-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .title-row {
    display: flex;
    justify-content: space-between;
    .med-name {
      font-size: 32rpx;
      font-weight: 500;
      color: #111;
    }
    .more-btn {
      color: #999;
    }
  }
  .stock-info {
    font-size: 26rpx;
    color: #6b7280;
    .stock-num {
      font-size: 32rpx;
      color: #111;
      font-weight: bold;
      &.warning {
        color: #ef4444;
      }
    }
  }
  .expire-info {
    font-size: 24rpx;
    color: #10b981;
    border-bottom: 2rpx dashed #10b981;
    display: inline-block;
    width: fit-content;
  }
  .expire-date {
    font-size: 22rpx;
    color: #9ca3af;
    margin-top: 6rpx;
  }
  .fab-btn {
    position: fixed;
    right: 40rpx;
    bottom: 80rpx;
    width: 100rpx;
    height: 100rpx;
    background-color: #007aff;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 8rpx 20rpx rgba(0, 122, 255, 0.3);
    .plus {
      color: #fff;
      font-size: 60rpx;
      line-height: 1;
      margin-top: -6rpx;
    }
  }
</style>
