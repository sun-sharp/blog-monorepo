<template>
  <view class="article-page">
    <view class="article-toolbar">
      <u-search
        v-model="keyword"
        placeholder="搜索文章标题"
        shape="round"
        :show-action="true"
        action-text="搜索"
        bg-color="var(--y-bg-hover, #f5f5f5)"
        input-color="var(--y-text-color, #333)"
        color="var(--y-text-color, #333)"
        @search="handleSearch"
        @custom="handleSearch"
        @clear="handleClear" />
      <view class="article-toolbar-actions">
        <view class="article-toolbar-btn" @click="openFilterPopup">
          <!-- ✅ 激活时跟随主色，未激活时跟随文本辅助色变量 -->
          <u-icon name="setting" size="36" :color="hasActiveFilter ? primaryColor : 'var(--y-text-color-2, #666)'" />
        </view>
      </view>
    </view>

    <view v-if="activeFilterTags.length > 0" class="article-filter">
      <!-- ✅ 动态主色 + 统一透明度 -->
      <view
        v-for="tag in activeFilterTags"
        :key="tag.field"
        class="article-filter-tag"
        :style="{
          backgroundColor: `${primaryColor}1a`,
          borderColor: `${primaryColor}4d`,
        }"
        @click="clearFilterTag(tag.field)">
        <text class="article-filter-tag-text" :style="{ color: primaryColor }">{{ tag.label }}</text>
        <u-icon name="close" size="24" color="var(--y-text-color-3, #999)" />
      </view>
    </view>

    <scroll-view
      scroll-y
      class="article-list-scroll"
      :refresher-enabled="true"
      :refresher-triggered="isRefreshing"
      :refresher-default-style="'black'"
      @refresherrefresh="onPullDownRefresh"
      @scrolltolower="onReachBottom">
      <view v-if="loading && list.length === 0" class="article-loading">
        <u-loading mode="circle" size="60" :color="primaryColor" />
        <text class="article-loading-text">加载中...</text>
      </view>
      <view v-if="!loading && list.length === 0" class="article-empty">
        <u-empty mode="data" text="暂无文章" icon-size="160" />
      </view>
      <view v-if="list.length > 0" class="article-list">
        <view v-for="item in list" :key="item.articleId" class="article-item card" @click="goToDetail(item.articleId)">
          <view class="article-item-main">
            <view class="article-item-icon" :class="item.isPrivate ? 'article-item-icon-private' : 'article-item-icon-public'">
              <u-icon :name="item.isPrivate ? 'lock' : 'file-text'" size="32" color="#fff" />
            </view>
            <view class="article-item-content">
              <view class="article-item-header">
                <text class="article-item-title">{{ item.title }}</text>
                <u-tag v-if="item.isPrivate" text="加密" type="warning" size="mini" plain />
              </view>
              <text v-if="item.brief" class="article-item-brief">{{ item.brief }}</text>
              <view class="article-item-footer">
                <view class="article-item-meta">
                  <u-icon name="calendar" size="22" color="var(--y-text-color-3, #999)" />
                  <text class="article-item-time">{{ item.createTime?.slice(0, 10) }}</text>
                </view>
                <view class="article-item-meta">
                  <u-icon name="account" size="22" color="var(--y-text-color-3, #999)" />
                  <text class="article-item-author">{{ item.authorNickname || '未知作者' }}</text>
                </view>
              </view>
            </view>
          </view>
          <view v-if="item.categoryVal" class="article-item-tags">
            <u-tag :text="getCategoryLabel(item.categoryVal)" size="mini" plain />
          </view>
        </view>
        <u-loadmore :status="loadMoreStatus" @loadmore="loadMore" />
      </view>
    </scroll-view>

    <!-- #ifndef MP-WEIXIN -->
    <view class="tab-article-fab" :style="{ background: `linear-gradient(135deg, ${primaryColor}, ${primaryColor}cc)` }" @click="goToAdd">
      <u-icon name="plus" size="44" color="#fff" />
    </view>
    <!-- #endif -->

    <u-popup v-model="showFilterPopup" mode="bottom" :border-radius="24" :safe-area-inset-bottom="true" @close="showFilterPopup = false">
      <view class="article-filter-popup">
        <view class="article-filter-popup-header">
          <text class="article-filter-popup-title">筛选</text>
          <view class="article-filter-popup-close" @click="showFilterPopup = false">
            <u-icon name="close" size="36" color="var(--y-text-color-3, #999)" />
          </view>
        </view>
        <scroll-view scroll-y class="article-filter-popup-body">
          <view class="article-filter-popup-row">
            <view class="article-filter-popup-label-row">
              <text class="article-filter-popup-label">分类</text>
              <u-icon v-if="draftCategory" name="close-circle-fill" size="28" color="var(--y-text-color-3, #999)" @click="draftCategory = ''" />
            </view>
            <view class="article-filter-popup-select" @click="showCategorySelect = true">
              <text :class="['article-filter-popup-select-value', !draftCategory && 'placeholder']">
                {{ getCategoryOptionLabel(draftCategory) || '全部分类' }}
              </text>
              <u-icon name="arrow-right" size="24" color="var(--y-text-color-3, #999)" />
            </view>
          </view>
          <view class="article-filter-popup-row">
            <view class="article-filter-popup-label-row">
              <text class="article-filter-popup-label">状态</text>
              <u-icon v-if="draftStatus" name="close-circle-fill" size="28" color="var(--y-text-color-3, #999)" @click="draftStatus = 0" />
            </view>
            <!-- ✅ 使用 CSS 变量自动适配暗色背景与文本色 -->
            <u-subsection
              :list="statusOptions"
              :current="draftStatus"
              mode="button"
              :active-color="primaryColor"
              inactive-color="var(--y-text-color-2, #666666)"
              bg-color="var(--y-bg-hover, #f5f5f5)"
              size="mini"
              @change="onStatusChange" />
          </view>
        </scroll-view>
        <view class="article-filter-popup-footer">
          <u-button @click="clearAllFilters">重置</u-button>
          <u-button type="primary" :color="primaryColor" @click="onFilterConfirm">确定</u-button>
        </view>
      </view>
    </u-popup>

    <option-select
      ref="categorySelectRef"
      v-model="showCategorySelect"
      title="选择分类"
      :list="categoryOptionList"
      :current-value="draftCategory || undefined"
      :full-top-inset="true"
      @confirm="onCategoryConfirm" />
  </view>
</template>

<script lang="ts" setup>
  import { ref, computed, watch, onMounted } from 'vue';
  import { consumeRefreshFlag } from '../../composables/useRefreshFlag';
  import { articleAPi } from '../../api';
  import { useApiTypeStore } from '../../store';
  import { useAppTheme } from '../../composables/useAppTheme';
  import type { ApiLiteArticleItem } from '/#/api/blog/article';
  import OptionSelect from '../option-select/option-select.vue';

  const props = defineProps<{ active: boolean }>();

  const apiTypeStore = useApiTypeStore();

  const keyword = ref('');
  const list = ref<ApiLiteArticleItem[]>([]);
  const loading = ref(false);
  const isRefreshing = ref(false);
  const current = ref(1);
  const total = ref(0);
  const inited = ref(false);
  const showFilterPopup = ref(false);
  const showCategorySelect = ref(false);
  const categorySelectRef = ref();
  // 已生效筛选
  const appliedCategory = ref<number | string>('');
  const appliedStatus = ref(0);
  // 弹窗草稿
  const draftCategory = ref<number | string>('');
  const draftStatus = ref(0);

  const pageSize = 20;

  const articleCategoryOption = computed(() => apiTypeStore.getArticleCategoryOption);
  const categoryOptionList = computed(() => articleCategoryOption.value as unknown as { label: string; value: number | string }[]);
  const statusOptions = ['全部', '公开', '加密'];

  const loadMoreStatus = computed(() => {
    if (loading.value) return 'loading';
    if (list.value.length >= total.value && total.value > 0) return 'nomore';
    return 'loadmore';
  });

  // ✅ 只解构 currentTheme，完全去掉 isDark
  const { currentTheme } = useAppTheme();
  const primaryColor = computed(() => currentTheme.value?.color?.primary || '#007aff');

  function getCategoryOptionLabel(categoryVal: number | string | undefined): string {
    if (categoryVal === undefined || categoryVal === '' || categoryVal === null) return '';
    const item = articleCategoryOption.value.find((opt) => opt.value === categoryVal);
    return item?.label || '';
  }

  const hasActiveFilter = computed(() => appliedCategory.value !== '' || appliedStatus.value !== 0);

  const activeFilterTags = computed(() => {
    const tags: { field: string; label: string }[] = [];
    if (appliedCategory.value !== '') {
      tags.push({ field: 'categoryVal', label: getCategoryOptionLabel(appliedCategory.value) || '全部分类' });
    }
    if (appliedStatus.value !== 0) {
      tags.push({ field: 'status', label: statusOptions[appliedStatus.value] });
    }
    return tags;
  });

  function openFilterPopup() {
    draftCategory.value = appliedCategory.value;
    draftStatus.value = appliedStatus.value;
    showFilterPopup.value = true;
  }

  function clearAllFilters() {
    draftCategory.value = '';
    draftStatus.value = 0;
  }

  function clearFilterTag(field: string) {
    if (field === 'categoryVal') {
      appliedCategory.value = '';
    } else if (field === 'status') {
      appliedStatus.value = 0;
    }
    loadData(true);
  }

  function onFilterConfirm() {
    showFilterPopup.value = false;
    appliedCategory.value = draftCategory.value;
    appliedStatus.value = draftStatus.value;
    loadData(true);
  }

  function getCategoryLabel(categoryVal: number | string) {
    const item = articleCategoryOption.value.find((opt) => opt.value === categoryVal);
    return item?.label || categoryVal;
  }

  async function loadData(isRefresh = false) {
    if (loading.value) return;
    if (isRefresh) {
      current.value = 1;
      list.value = [];
    }
    loading.value = true;
    try {
      const params: any = {
        current: current.value,
        size: pageSize,
      };
      if (keyword.value) {
        params.keywords = keyword.value;
      }
      if (appliedCategory.value) {
        params.categoryVal = appliedCategory.value;
      }
      if (appliedStatus.value === 1) {
        params.isPrivate = false;
      } else if (appliedStatus.value === 2) {
        params.isPrivate = true;
      }
      const res = await articleAPi.getLitePage(params);
      if (isRefresh) {
        list.value = res.list || [];
      } else {
        list.value = [...list.value, ...(res.list || [])];
      }
      total.value = res.total || 0;
    } catch (e) {
      console.error(e);
    } finally {
      loading.value = false;
      isRefreshing.value = false;
    }
  }

  function loadMore() {
    if (list.value.length < total.value) {
      current.value++;
      loadData();
    }
  }

  function onPullDownRefresh() {
    isRefreshing.value = true;
    loadData(true);
  }

  function onReachBottom() {
    if (!loading.value && list.value.length < total.value) {
      current.value++;
      loadData();
    }
  }

  function handleSearch() {
    loadData(true);
  }

  function handleClear() {
    keyword.value = '';
    loadData(true);
  }

  function onStatusChange(index: number) {
    draftStatus.value = index;
  }

  function onCategoryConfirm(item: any) {
    const selected = Array.isArray(item) ? item[0] : item;
    draftCategory.value = selected?.value ?? '';
  }

  function goToAdd() {
    // #ifndef MP-WEIXIN
    uni.navigateTo({ url: '/pages/blog/article-edit/article-edit' });
    // #endif
  }

  function goToDetail(articleId: string) {
    uni.navigateTo({ url: `/pages/blog/article-detail/article-detail?id=${articleId}` });
  }

  onMounted(() => {
    apiTypeStore.getArticleCategory();
    loadData(true);
    inited.value = true;
  });

  function checkRefresh() {
    if (inited.value && consumeRefreshFlag('article')) {
      loadData(true);
    }
  }

  watch(
    () => props.active,
    (val) => {
      if (val && inited.value && consumeRefreshFlag('article')) {
        loadData(true);
      }
    }
  );

  defineExpose({
    checkRefresh,
    isFullFilterVisible: () => {
      const sel = categorySelectRef.value;
      return !!(sel && typeof sel.isFullFilterVisible === 'function' && sel.isFullFilterVisible());
    },
    closeFullFilter: () => {
      const sel = categorySelectRef.value;
      if (sel && typeof sel.closeFullFilter === 'function' && sel.isFullFilterVisible()) {
        sel.closeFullFilter();
        return true;
      }
      return false;
    },
  });
</script>

<style lang="scss" scoped>
  .article-page {
    display: flex;
    flex-direction: column;
    height: 100%;
    background-color: var(--y-page-bg, #f8f8f8);
    transition: background-color 0.2s;
  }

  .article-toolbar {
    display: flex;
    align-items: center;
    gap: 16rpx;
    padding: 16rpx 20rpx;
    background-color: var(--y-card-bg, #ffffff);
    transition: background-color 0.2s;
  }

  .article-toolbar-actions {
    display: flex;
    align-items: center;
    gap: 20rpx;
    flex-shrink: 0;
  }

  .article-toolbar-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 8rpx;
  }

  .article-filter {
    margin: 0 20rpx 16rpx;
    display: flex;
    align-items: center;
    gap: 12rpx;
    flex-wrap: wrap;
  }

  .article-filter-tag {
    display: inline-flex;
    align-items: center;
    gap: 8rpx;
    border-radius: 20rpx;
    padding: 8rpx 20rpx;
    border: 1rpx solid transparent;
    transition: all 0.2s;
  }

  .article-filter-tag-text {
    font-size: 24rpx;
  }

  .article-filter-popup {
    display: flex;
    flex-direction: column;
    max-height: 70vh;
    overflow: hidden;
    width: 100%;
    box-sizing: border-box;
    background-color: var(--y-card-bg, #ffffff);
    transition: background-color 0.2s;
  }

  .article-filter-popup-header {
    display: flex;
    justify-content: center;
    align-items: center;
    position: relative;
    padding: 32rpx 30rpx 16rpx;
  }

  .article-filter-popup-title {
    font-size: 32rpx;
    font-weight: 600;
    color: var(--y-text-color, #333);
    transition: color 0.2s;
  }

  .article-filter-popup-close {
    position: absolute;
    right: 24rpx;
    top: 50%;
    transform: translateY(-50%);
    width: 56rpx;
    height: 56rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background-color: var(--y-bg-hover, #f5f5f5);
    transition: background-color 0.2s;
  }

  .article-filter-popup-body {
    flex: 1;
    padding: 0 30rpx;
    max-height: 50vh;
    overflow-x: hidden;
    box-sizing: border-box;
  }

  .article-filter-popup-row {
    padding: 20rpx 0;
    border-bottom: 1rpx solid var(--y-border-color, #c8c7cc);
    overflow: hidden;
    transition: border-color 0.2s;

    &:last-child {
      border-bottom: none;
    }
  }

  .article-filter-popup-label-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12rpx;
  }

  .article-filter-popup-label {
    font-size: 26rpx;
    color: var(--y-text-color-2, #666);
    transition: color 0.2s;
  }

  .article-filter-popup-select {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16rpx 20rpx;
    background-color: var(--y-bg-hover, #f5f5f5);
    border-radius: 12rpx;
    transition: background-color 0.2s;
  }

  .article-filter-popup-select-value {
    font-size: 26rpx;
    color: var(--y-text-color, #333);

    &.placeholder {
      color: var(--y-text-color-3, #999);
    }
  }

  .article-filter-popup-footer {
    display: flex;
    gap: 20rpx;
    padding: 20rpx 30rpx;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
    border-top: 1rpx solid var(--y-border-color, #c8c7cc);
    transition: border-color 0.2s;
  }

  .article-list-scroll {
    flex: 1;
    height: 0;
  }

  .article-list {
    padding: 0 20rpx;
  }

  .article-loading,
  .article-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding-top: 200rpx;
  }

  .article-loading-text {
    margin-top: 20rpx;
    color: var(--y-text-color-3, #999);
    font-size: 24rpx;
  }

  .article-item {
    margin-bottom: 16rpx;
    padding: 24rpx;
    background-color: var(--y-card-bg, #ffffff);
    border-radius: 24rpx;
    transition: background-color 0.2s;

    &:first-child {
      margin-top: 10rpx;
    }
  }

  .article-item-main {
    display: flex;
    align-items: flex-start;
    gap: 20rpx;
  }

  .article-item-icon {
    width: 72rpx;
    height: 72rpx;
    border-radius: 16rpx;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .article-item-icon-public {
    background: linear-gradient(135deg, #4cd964, #34c759);
  }

  .article-item-icon-private {
    background: linear-gradient(135deg, #ff9500, #ff6b00);
  }

  .article-item-content {
    flex: 1;
    min-width: 0;
  }

  .article-item-header {
    display: flex;
    align-items: center;
    gap: 12rpx;
  }

  .article-item-title {
    font-size: 32rpx;
    font-weight: bold;
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--y-text-color, #333);
    transition: color 0.2s;
  }

  .article-item-brief {
    font-size: 26rpx;
    color: var(--y-text-color-3, #999);
    margin-top: 8rpx;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    transition: color 0.2s;
  }

  .article-item-footer {
    display: flex;
    align-items: center;
    gap: 24rpx;
    margin-top: 12rpx;
  }

  .article-item-meta {
    display: flex;
    align-items: center;
    gap: 6rpx;
  }

  .article-item-time,
  .article-item-author {
    font-size: 24rpx;
    color: var(--y-text-color-3, #999);
    transition: color 0.2s;
  }

  .article-item-tags {
    display: flex;
    align-items: center;
    gap: 8rpx;
    margin-top: 16rpx;
    padding-top: 16rpx;
    border-top: 1rpx solid var(--y-border-color, #c8c7cc);
    transition: border-color 0.2s;
  }

  .tab-article-fab {
    position: fixed;
    right: 60rpx;
    bottom: calc(140rpx + env(safe-area-inset-bottom));
    width: 96rpx;
    height: 96rpx;
    border-radius: 50%;
    box-shadow: 0 8rpx 24rpx rgba(0, 0, 0, 0.2);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    transition:
      background 0.2s,
      transform 0.1s;

    &:active {
      transform: scale(0.9);
    }
  }
</style>
