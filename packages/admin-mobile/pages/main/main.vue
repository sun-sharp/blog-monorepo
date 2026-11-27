<template>
  <u-config-provider :dark-mode="mode">
    <view class="main-page" :class="{ dark: isDark }" :style="{ paddingTop: customNavHeight + 'px' }">
      <view class="main-content">
        <tab-home v-show="currentTab === 0" ref="tabHomeRef" :active="currentTab === 0" />
        <tab-article v-show="currentTab === 1" ref="tabArticleRef" :active="currentTab === 1" />
        <tab-finance v-show="currentTab === 2" ref="tabFinanceRef" :active="currentTab === 2" :external-filter="financeInitialFilter" />
        <tab-mine v-show="currentTab === 3" :active="currentTab === 3" />
      </view>

      <view class="custom-tabbar" :class="{ dark: isDark }">
        <view v-for="(item, index) in tabs" :key="index" class="custom-tabbar__item" @tap="onTap(index)">
          <u-icon :name="index === currentTab ? item.selectedIcon : item.icon" :size="44" :color="getTabColor(index === currentTab, isDark)" />
          <text class="custom-tabbar__text" :style="{ color: getTabColor(index === currentTab, isDark) }">
            {{ item.text }}
          </text>
        </view>
      </view>

      <global-loading />
    </view>
  </u-config-provider>
</template>

<script lang="ts" setup>
  import { ref, watch } from 'vue';
  import { onShow, onBackPress, onLoad } from '@dcloudio/uni-app';
  import TabHome from '../../components/tab-content/tab-home.vue';
  import TabArticle from '../../components/tab-content/tab-article.vue';
  import TabFinance from '../../components/tab-content/tab-finance.vue';
  import TabMine from '../../components/tab-content/tab-mine.vue';
  import { useAppTheme } from '../../composables/useAppTheme';
  import { getCustomNavHeight } from '../../utils/custom-nav';
  import { switchTabBusVersion, consumeSwitchTab } from '../../composables/useTabBus';

  const { isDark, mode } = useAppTheme();
  const currentTab = ref(0);
  const customNavHeight = getCustomNavHeight();
  const tabArticleRef = ref();
  const tabFinanceRef = ref();
  const tabHomeRef = ref();
  const financeInitialFilter = ref<{ source?: string; bankType?: number; billType?: number } | null>(null);

  const activeColor = '#007aff';
  const inactiveColor = '#333333';

  function getTabColor(active: boolean, dark: boolean) {
    if (active) return activeColor;
    return dark ? '#b0b3b8' : inactiveColor;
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
      if (target === 2 && (payload.source || payload.bankType)) {
        financeInitialFilter.value = { source: payload.source, bankType: payload.bankType };
      }
    }
  );

  onLoad((options) => {
    if (options?.tab === 'finance') {
      currentTab.value = 2;
      if (options.billType) {
        financeInitialFilter.value = { billType: Number(options.billType) };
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
    background-color: $uni-bg-color-grey;
    transition: background-color 0.2s;

    &.dark {
      background-color: $dark-page-bg;
    }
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
    background-color: $uni-bg-color;
    border-top: 1rpx solid $uni-border-color;
    padding-bottom: env(safe-area-inset-bottom);
    flex-shrink: 0;
    transition: background-color 0.2s;

    &.dark {
      background-color: $dark-page-bg;
      border-top-color: $dark-border-color;
    }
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
