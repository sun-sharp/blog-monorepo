<template>
  <view class="main-page" :style="{ paddingTop: customNavHeight + 'px' }">
    <view class="main-content">
      <tab-home v-show="currentTab === 0" ref="tabHomeRef" :active="currentTab === 0" />
      <tab-article v-show="currentTab === 1" ref="tabArticleRef" :active="currentTab === 1" />
      <tab-finance v-show="currentTab === 2" ref="tabFinanceRef" :active="currentTab === 2" :external-filter="financeInitialFilter" />
      <tab-mine v-show="currentTab === 3" :active="currentTab === 3" />
    </view>

    <view class="custom-tabbar">
      <view v-for="(item, index) in tabs" :key="index" class="custom-tabbar__item" @tap="onTap(index)">
        <u-icon :name="index === currentTab ? item.selectedIcon : item.icon" :size="44" :color="getTabColor(index === currentTab)" />
        <text class="custom-tabbar__text" :style="{ color: getTabColor(index === currentTab) }">
          {{ item.text }}
        </text>
      </view>
    </view>

    <global-loading />
  </view>
</template>

<script lang="ts" setup>
  import { ref, watch, computed } from 'vue';
  import { onShow, onBackPress, onLoad } from '@dcloudio/uni-app';
  import TabHome from '../../components/tab-content/tab-home.vue';
  import TabArticle from '../../components/tab-content/tab-article.vue';
  import TabFinance from '../../components/tab-content/tab-finance.vue';
  import TabMine from '../../components/tab-content/tab-mine.vue';
  import { useAppTheme } from '../../composables/useAppTheme';
  import { getCustomNavHeight } from '../../utils/custom-nav';
  import { switchTabBusVersion, consumeSwitchTab } from '../../composables/useTabBus';

  const currentTab = ref(0);
  const customNavHeight = getCustomNavHeight();
  const tabArticleRef = ref();
  const tabFinanceRef = ref();
  const tabHomeRef = ref();

  /**
   * 传给 tab-finance 的初始筛选
   * 已合并旧字段：bankType → billMethod；bankBillType → billType
   */
  const financeInitialFilter = ref<{ source?: string; billMethod?: number; billType?: number } | null>(null);

  // ✅ 从 useAppTheme 获取状态和当前主题
  const { isDark, currentTheme } = useAppTheme();

  // ✅ 动态获取当前主题的主色作为选中色，若没有则默认蓝色
  const activeColor = computed(() => currentTheme.value?.color?.primary || '#007aff');

  // ✅ 动态计算颜色
  function getTabColor(isActive: boolean) {
    if (isActive) return activeColor.value;
    return isDark.value ? '#b0b3b8' : '#333333';
  }

  const tabs = [
    { icon: 'home', selectedIcon: 'home-fill', text: '首页' },
    { icon: 'file-text', selectedIcon: 'file-text-fill', text: '博客' },
    { icon: 'red-packet', selectedIcon: 'red-packet-fill', text: '财务' },
    { icon: 'account', selectedIcon: 'account-fill', text: '我的' },
  ];

  function onTap(index: number) {
    currentTab.value = index;
  }

  watch(
    () => switchTabBusVersion(),
    () => {
      const payload = consumeSwitchTab();
      const target = payload.target;
      if (target >= 0) {
        currentTab.value = target;
      }
      // 合并后：payload 用 billMethod / billType（旧 payload.bankType 需在发送方同步改）
      if (target === 2 && (payload.source || payload.billMethod || payload.billType)) {
        financeInitialFilter.value = {
          source: payload.source,
          billMethod: payload.billMethod,
          billType: payload.billType,
        };
      }
    }
  );

  onLoad((options) => {
    if (options?.tab === 'finance') {
      currentTab.value = 2;
      const filter: { billMethod?: number; billType?: number } = {};
      if (options.billType) filter.billType = Number(options.billType);
      if (options.billMethod) filter.billMethod = Number(options.billMethod);
      if (Object.keys(filter).length > 0) {
        financeInitialFilter.value = filter;
      }
    }
  });

  onShow(() => {
    if (currentTab.value === 0) tabHomeRef.value?.checkRefresh();
    if (currentTab.value === 1) tabArticleRef.value?.checkRefresh();
    if (currentTab.value === 2) tabFinanceRef.value?.checkRefresh();
  });

  onBackPress(() => {
    const activeTab = currentTab.value === 1 ? tabArticleRef.value : currentTab.value === 2 ? tabFinanceRef.value : null;
    if (activeTab && typeof activeTab.isFullFilterVisible === 'function' && activeTab.isFullFilterVisible()) {
      activeTab.closeFullFilter();
      return true;
    }
    return false;
  });
</script>

<style lang="scss" scoped>
  .main-page {
    display: flex;
    flex-direction: column;
    height: 100vh;
    /* #ifdef H5 */
    height: 100%;
    /* #endif */
    /* ✅ 替换为自定义主题变量，随主题色/暗色变化 */
    background-color: $u-bg-color;
    transition: background-color 0.2s;
  }

  .main-content {
    flex: 1;
    overflow: hidden;
  }

  .custom-tabbar {
    display: flex;
    align-items: center;
    justify-content: space-around;
    min-height: 120rpx;
    /* ✅ 替换为卡片背景变量 */
    background-color: var(--y-card-bg, #ffffff);
    /* ✅ 替换为边框变量 */
    border-top: 1rpx solid var(--y-border-color, #c8c7cc);
    padding-bottom: env(safe-area-inset-bottom);
    flex-shrink: 0;
    transition:
      background-color 0.2s,
      border-color 0.2s;
  }

  .custom-tabbar__item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    flex: 1;
    padding: 10rpx 0 6rpx;
  }

  .custom-tabbar__text {
    font-size: 22rpx;
    margin-top: 4rpx;
    line-height: 1;
  }
</style>
