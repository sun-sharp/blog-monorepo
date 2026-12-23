<template>
  <view class="mobile-page">
    <scroll-view scroll-y class="mobile-scroll">
      <view class="mobile-scroll-content">
        <template v-if="article">
          <view class="article-detail-info card" :class="{ dark: isDark }">
            <view class="info-row" :class="{ dark: isDark }">
              <text class="info-label" :class="{ dark: isDark }">标题</text>
              <text class="info-value" :class="{ dark: isDark }">{{ article.title || '--' }}</text>
            </view>
            <view class="info-row" :class="{ dark: isDark }">
              <text class="info-label" :class="{ dark: isDark }">分类</text>
              <text class="info-value" :class="{ dark: isDark }">{{ categoryLabel || '--' }}</text>
            </view>
            <view class="info-row" :class="{ dark: isDark }">
              <text class="info-label" :class="{ dark: isDark }">作者</text>
              <text class="info-value" :class="{ dark: isDark }">{{ article.authorNickname || '--' }}</text>
            </view>
            <view class="info-row" :class="{ dark: isDark }">
              <text class="info-label" :class="{ dark: isDark }">创建时间</text>
              <text class="info-value" :class="{ dark: isDark }">{{ article.createTime?.slice(0, 10) || '--' }}</text>
            </view>
            <view class="info-row" :class="{ dark: isDark }">
              <text class="info-label" :class="{ dark: isDark }">是否加密</text>
              <text class="info-value" :class="{ dark: isDark }">{{ article.isPrivate ? '加密' : '公开' }}</text>
            </view>
            <view class="info-row" :class="{ dark: isDark }">
              <text class="info-label" :class="{ dark: isDark }">文章css的名称</text>
              <text class="info-value" :class="{ dark: isDark }">{{ article.cssName }}</text>
            </view>
            <view v-if="article.brief" class="info-row" :class="{ dark: isDark }">
              <text class="info-label" :class="{ dark: isDark }">简介</text>
              <text class="info-value" :class="{ dark: isDark }">{{ article.brief }}</text>
            </view>
          </view>

          <!-- #ifndef MP-WEIXIN -->
          <view class="article-detail-action">
            <u-button type="primary" shape="circle" icon="eye" @click="goToHtmlCont(article.pid)">详细内容</u-button>
          </view>
          <!-- #endif -->
        </template>

        <view v-else class="article-detail-empty">
          <u-empty mode="data" text="文章不存在" />
        </view>
      </view>
    </scroll-view>

    <view v-if="article" class="article-detail-footer" :class="{ dark: isDark }">
      <view class="article-detail-action-btn" @click="handleCopyMd">
        <u-icon name="copy" size="30" color="var(--u-type-primary)" custom-prefix="sharp-icon" />
        <text class="article-detail-action-text">复制内容</text>
      </view>
      <view class="article-detail-action-btn" @click="goToEdit">
        <u-icon name="edit-pen" size="30" color="var(--u-type-primary)" />
        <text class="article-detail-action-text">编辑</text>
      </view>
      <view class="article-detail-action-btn article-detail-action-btn-danger" @click="handleDelete">
        <u-icon name="trash" size="30" color="var(--u-type-error)" />
        <text class="article-detail-action-text article-detail-action-text-danger">删除</text>
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { onLoad, onShow } from '@dcloudio/uni-app';
  import { articleAPi } from '../../../api';
  import { setRefreshFlag, consumeRefreshFlag } from '../../../composables/useRefreshFlag';
  import { useApiTypeStore } from '../../../store/modules/api-type';
  import { useAppTheme } from '../../../composables/useAppTheme';
  import { DARK_NAV_BAR_FRONT_COLOR, DARK_NAV_BAR_BG_COLOR, LIGHT_NAV_BAR_FRONT_COLOR, LIGHT_NAV_BAR_BG_COLOR } from '../../../../shared/src/constants';

  import type { ApiArticleMobileDetails } from '/#/api/blog/article';
  import { useLoadingStore } from '../../../store/modules/loading';

  const apiTypeStore = useApiTypeStore();
  const { isDark } = useAppTheme();
  const article = ref<ApiArticleMobileDetails | null>(null);
  const loading = useLoadingStore();
  const articleId = ref('');

  const categoryLabel = computed(() => {
    if (!article.value?.categoryVal) return '';
    const opt = apiTypeStore.getArticleCategoryOption.find((item) => item.value === article.value!.categoryVal);
    return opt?.label || '';
  });

  async function loadArticle(id: string) {
    loading.show('加载中...');
    try {
      const res = await articleAPi.getDetails(id);
      article.value = res || null;
    } catch (e) {
      console.error('文章加载失败', e);
      article.value = null;
    } finally {
      loading.hide();
    }
  }

  function goToEdit() {
    uni.navigateTo({ url: `/pages/blog/article-edit/article-edit?id=${articleId.value}` });
  }

  function goToHtmlCont(pid: string) {
    uni.navigateTo({ url: `/pages/blog/web/full?pid=${pid}&&title=${encodeURIComponent(article.value?.title || '')}` });
  }

  function handleCopyMd() {
    const md = article.value?.markdownContent || '';
    if (!md) {
      uni.showToast({ title: '暂无内容可复制', icon: 'none' });
      return;
    }
    uni.setClipboardData({
      data: md,
      success: () => {
        uni.showToast({ title: '复制成功', icon: 'success' });
      },
    });
  }

  function handleDelete() {
    uni.showModal({
      title: '确认删除',
      content: `确定删除文章「${article.value?.title}」？`,
      success: async (res) => {
        if (res.confirm) {
          await articleAPi.remove(articleId.value);
          uni.showToast({ title: '删除成功', icon: 'success' });
          setTimeout(() => {
            setRefreshFlag('article');
            uni.navigateBack();
          }, 500);
        }
      },
    });
  }

  onLoad(async (options: any) => {
    await apiTypeStore.getArticleCategory();
    if (options?.id) {
      articleId.value = options.id;
      loadArticle(options.id);
    } else {
      console.warn('缺少文章ID');
    }
    // 根据主题设置导航栏颜色
    uni.setNavigationBarColor({
      frontColor: isDark.value ? DARK_NAV_BAR_FRONT_COLOR : LIGHT_NAV_BAR_FRONT_COLOR,
      backgroundColor: isDark.value ? DARK_NAV_BAR_BG_COLOR : LIGHT_NAV_BAR_BG_COLOR,
    });
  });

  onShow(() => {
    if (articleId.value && consumeRefreshFlag('article')) {
      loadArticle(articleId.value);
      setRefreshFlag('article');
    }
  });
</script>

<style lang="scss" scoped>
  .article-detail-loading,
  .article-detail-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding-top: 200rpx;
  }

  .article-detail-loading-text {
    margin-top: 20rpx;
    color: $uni-text-color-grey;
    font-size: $uni-font-size-sm;
  }

  .article-detail-info {
    padding: 10rpx 24rpx;
  }

  .info-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding: 20rpx 0;
    border-bottom: 1rpx solid $u-border-color;

    &:last-child {
      border-bottom: none;
    }
  }

  .info-label {
    flex-shrink: 0;
    font-size: $uni-font-size-base;
    color: $u-content-color;
    margin-right: 24rpx;
  }

  .info-value {
    font-size: $uni-font-size-base;
    color: $u-main-color;
    text-align: right;
    word-break: break-all;
  }

  .article-detail-action {
    margin-top: 30rpx;
    padding-bottom: calc(40rpx + env(safe-area-inset-bottom));
  }

  .article-detail-footer {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 20rpx;
    padding: 20rpx 24rpx;
    padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
    background-color: var(--y-card-bg);
    border-top: 1rpx solid $u-border-color;
    transition: background-color 0.2s;
  }

  .article-detail-action-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8rpx;
    padding: 16rpx 28rpx;
    border-radius: 44rpx;
    min-width: 150rpx;
  }

  .article-detail-action-text {
    font-size: $uni-font-size-base;
    color: $u-type-primary;
  }

  .article-detail-action-text-danger {
    color: $u-type-error;
  }
</style>
