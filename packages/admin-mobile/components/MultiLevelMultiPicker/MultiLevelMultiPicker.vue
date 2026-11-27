<template>
  <view class="multi-level-multi-picker">
    <!-- 触发器 -->
    <view class="trigger" @click="openPopup">
      <text v-if="selectedLabels.length" class="trigger-text">
        {{ selectedLabels.join('、') }}
      </text>
      <text v-else class="trigger-placeholder">{{ placeholder }}</text>
      <u-icon name="arrow-right" size="28" color="#999" />
    </view>

    <u-popup v-model="visible" mode="bottom" length="80%" :border-radius="24" :safe-area-inset-bottom="true">
      <view class="picker">
        <!-- 头部 -->
        <view class="picker-header">
          <text class="btn-cancel" @click="handleCancel">取消</text>
          <text class="picker-title">{{ title }}</text>
          <text class="btn-confirm" @click="handleConfirm">确定</text>
        </view>

        <!-- 面包屑 -->
        <scroll-view v-if="breadcrumbs.length" scroll-x class="breadcrumb">
          <view class="breadcrumb-inner">
            <text class="breadcrumb-item" @click="backToRoot">全部</text>
            <text v-for="(crumb, i) in breadcrumbs" :key="crumb.key" class="breadcrumb-item" @click="backTo(i)">
              <text class="breadcrumb-sep">/</text>
              <text>{{ crumb.label }}</text>
            </text>
          </view>
        </scroll-view>

        <view class="picker-body">
          <!-- 左侧：根节点（可勾选，可切换右侧） -->
          <scroll-view scroll-y class="sidebar">
            <view v-for="(item, index) in data" :key="item.key" class="sidebar-item" :class="{ active: currentIndex === index }">
              <!-- 根节点勾选框：支持全选 / 半选 -->
              <view
                class="checkbox sidebar-checkbox"
                :class="{
                  checked: isNodeChecked(item),
                  indeterminate: isNodeIndeterminate(item),
                  disabled: item.disabled,
                }"
                @click.stop="toggleNode(item)">
                <u-icon v-if="isNodeChecked(item)" name="checkmark" size="24" color="#fff" />
                <u-icon v-else-if="isNodeIndeterminate(item)" name="minus" size="20" color="#fff" />
              </view>

              <!-- 标签区：点击切换右侧列表 -->
              <view class="sidebar-main" @click="switchRoot(index)">
                <text class="sidebar-label">{{ item.label }}</text>
                <text v-if="getSelectedCount(item) > 0" class="sidebar-badge">
                  {{ getSelectedCount(item) }}
                </text>
              </view>
            </view>
          </scroll-view>

          <!-- 右侧：当前层列表 -->
          <scroll-view scroll-y class="content">
            <view class="row select-all-row" @click="toggleSelectAll">
              <view class="checkbox" :class="{ checked: isAllSelected }">
                <u-icon v-if="isAllSelected" name="checkmark" size="24" color="#fff" />
              </view>
              <text style="margin-left: 20rpx" class="row-label">全选本类</text>
            </view>

            <view v-for="node in currentList" :key="node.key" class="row" :class="{ disabled: node.disabled }">
              <!-- 勾选框：目录节点也有，支持半选 -->
              <view
                class="checkbox"
                :class="{
                  checked: isNodeChecked(node),
                  indeterminate: isNodeIndeterminate(node),
                }"
                @click.stop="toggleNode(node)">
                <u-icon v-if="isNodeChecked(node)" name="checkmark" size="24" color="#fff" />
                <u-icon v-else-if="isNodeIndeterminate(node)" name="minus" size="20" color="#fff" />
              </view>

              <!-- 标签区：目录点击下钻，叶子点击切换勾选 -->
              <view class="row-main" @click="onRowClick(node)">
                <text class="row-label">{{ node.label }}</text>
                <u-icon v-if="hasChildren(node)" name="arrow-right" size="28" color="#999" />
              </view>
            </view>

            <view v-if="!currentList.length" class="empty">暂无数据</view>
          </scroll-view>
        </view>
      </view>
    </u-popup>
  </view>
</template>

<script setup lang="ts">
  import { ref, computed } from 'vue';
  import type { TreeNode, SelectedIds } from './types';

  defineOptions({ name: 'MultiLevelMultiPicker' });

  const props = withDefaults(
    defineProps<{
      data?: TreeNode[];
      modelValue?: SelectedIds;
      showPath?: boolean;
      title?: string;
      placeholder?: string;
    }>(),
    {
      data: () => [] as TreeNode[],
      modelValue: () => [] as SelectedIds,
      showPath: false,
      title: '选择分类',
      placeholder: '请选择',
    }
  );

  const emit = defineEmits<{
    (e: 'update:modelValue', value: SelectedIds): void;
    (e: 'confirm', value: SelectedIds): void;
  }>();

  /* ---------- 状态 ---------- */
  const visible = ref<boolean>(false);
  const currentIndex = ref<number>(0);
  const pathStack = ref<TreeNode[]>([]);
  const tempSelected = ref<SelectedIds>([]);

  /* ---------- 基础工具 ---------- */
  function hasChildren(node: TreeNode): boolean {
    return !!node.children && node.children.length > 0;
  }

  function getAllSelectableIds(node: TreeNode): SelectedIds {
    const ids: SelectedIds = [];
    const walk = (n: TreeNode): void => {
      if (!n.disabled) ids.push(n.key);
      n.children?.forEach(walk);
    };
    walk(node);
    return ids;
  }

  /* ---------- 当前列表 ---------- */
  const currentList = computed<TreeNode[]>(() => {
    const root = props.data[currentIndex.value];
    if (!root) return [];
    if (!pathStack.value.length) return root.children ?? [];
    return pathStack.value[pathStack.value.length - 1].children ?? [];
  });

  const breadcrumbs = computed<TreeNode[]>(() => pathStack.value);

  const selectedSet = computed<Set<string | number>>(() => new Set(tempSelected.value));

  /* ---------- 选中状态 ---------- */
  function isNodeChecked(node: TreeNode): boolean {
    return selectedSet.value.has(node.key);
  }

  function isNodeIndeterminate(node: TreeNode): boolean {
    if (node.disabled) return false;
    if (isNodeChecked(node)) return false;
    if (!hasChildren(node)) return false;
    return hasSelectedDescendant(node);
  }

  function hasSelectedDescendant(node: TreeNode): boolean {
    if (!node.children) return false;
    return node.children.some((child) => {
      if (selectedSet.value.has(child.key)) return true;
      return hasSelectedDescendant(child);
    });
  }

  /* ---------- 全选本类 ---------- */
  const isAllSelected = computed<boolean>(() => {
    const nodes = currentList.value.filter((n) => !n.disabled);
    if (nodes.length === 0) return false;
    return nodes.every((n) => selectedSet.value.has(n.key));
  });

  function toggleSelectAll(): void {
    const ids = currentList.value.flatMap((n) => getAllSelectableIds(n));
    if (isAllSelected.value) {
      const idSet = new Set(ids);
      tempSelected.value = tempSelected.value.filter((key) => !idSet.has(key));
    } else {
      ids.forEach((key) => {
        if (!tempSelected.value.includes(key)) tempSelected.value.push(key);
      });
    }
    syncAncestors();
  }

  /* ---------- 勾选核心：父子联动 ---------- */
  function toggleNode(node: TreeNode): void {
    if (node.disabled) return;
    const ids = getAllSelectableIds(node);
    const idSet = new Set(ids);

    if (isNodeChecked(node)) {
      tempSelected.value = tempSelected.value.filter((key) => !idSet.has(key));
    } else {
      ids.forEach((key) => {
        if (!tempSelected.value.includes(key)) tempSelected.value.push(key);
      });
    }

    syncAncestors();
  }

  /** 自底向上同步所有目录节点的选中状态 */
  function syncAncestors(): void {
    const selectedSetTmp = new Set(tempSelected.value);

    const syncNode = (node: TreeNode): boolean => {
      if (node.disabled) return true;

      const activeChildren = (node.children ?? []).filter((c) => !c.disabled);
      if (activeChildren.length === 0) {
        return selectedSetTmp.has(node.key);
      }

      const allChecked = activeChildren.every((child) => syncNode(child));

      if (allChecked) {
        if (!selectedSetTmp.has(node.key)) {
          selectedSetTmp.add(node.key);
          tempSelected.value.push(node.key);
        }
        return true;
      } else {
        if (selectedSetTmp.has(node.key)) {
          selectedSetTmp.delete(node.key);
          const i = tempSelected.value.indexOf(node.key);
          if (i > -1) tempSelected.value.splice(i, 1);
        }
        return false;
      }
    };

    props.data.forEach((root) => syncNode(root));
  }

  /* ---------- 触发器回填 ---------- */
  const selectedLabels = computed<string[]>(() => {
    const labels: string[] = [];
    const selectedSetTmp = new Set(props.modelValue);

    const walk = (nodes: TreeNode[], parentPath: string[]): void => {
      for (const node of nodes) {
        const currentPath = [...parentPath, node.label];
        if (selectedSetTmp.has(node.key)) {
          labels.push(props.showPath ? currentPath.join('/') : node.label);
        } else if (node.children) {
          walk(node.children, currentPath);
        }
      }
    };
    walk(props.data, []);
    return labels;
  });

  /* ---------- 左侧 badge ---------- */
  const selectedCountMap = computed<Map<string | number, number>>(() => {
    const map = new Map<string | number, number>();
    const selectedSetTmp = new Set(tempSelected.value);
    props.data.forEach((root) => {
      let count = 0;
      const walk = (node: TreeNode): void => {
        if (selectedSetTmp.has(node.key) && !hasChildren(node)) count++;
        node.children?.forEach(walk);
      };
      walk(root);
      map.set(root.key, count);
    });
    return map;
  });

  function getSelectedCount(node: TreeNode): number {
    return selectedCountMap.value.get(node.key) ?? 0;
  }

  /* ---------- 打开 / 取消 / 确定 ---------- */
  function openPopup(): void {
    tempSelected.value = [...props.modelValue];
    const idx = props.data.findIndex((root) => {
      if (tempSelected.value.includes(root.key)) return true;
      return hasSelectedDescendant(root);
    });
    currentIndex.value = idx >= 0 ? idx : 0;
    pathStack.value = [];
    visible.value = true;
  }

  function handleCancel(): void {
    visible.value = false;
  }

  function handleConfirm(): void {
    emit('update:modelValue', [...tempSelected.value]);
    emit('confirm', [...tempSelected.value]);
    visible.value = false;
  }

  /* ---------- 导航 ---------- */
  function switchRoot(index: number): void {
    currentIndex.value = index;
    pathStack.value = [];
  }

  function onRowClick(node: TreeNode): void {
    if (node.disabled) return;
    if (hasChildren(node)) {
      pathStack.value.push(node);
    } else {
      toggleNode(node);
    }
  }

  function backToRoot(): void {
    pathStack.value = [];
  }

  function backTo(index: number): void {
    pathStack.value = pathStack.value.slice(0, index + 1);
  }
</script>

<style scoped lang="scss">
  .multi-level-multi-picker {
    display: block;
  }

  /* ---------- 触发器 ---------- */
  .trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 72rpx;
    padding: 16rpx 24rpx;
    background-color: #f5f5f5;
    border-radius: 12rpx;
  }
  .trigger-text {
    font-size: $uni-font-size-base;
    color: $uni-text-color;
  }
  .trigger-placeholder {
    font-size: $uni-font-size-base;
    color: $uni-text-color-placeholder;
  }

  /* ---------- 弹窗容器 ---------- */
  .picker {
    height: 75vh;
    display: flex;
    flex-direction: column;
    background: #fff;
    overflow: hidden;
  }
  .picker-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 24rpx 32rpx;
    border-bottom: 1rpx solid #f0f0f0;
    flex-shrink: 0;
  }
  .picker-title {
    font-size: 30rpx;
    font-weight: 600;
    color: #303133;
  }
  .btn-cancel {
    color: #909399;
    font-size: 28rpx;
  }
  .btn-confirm {
    color: #2979ff;
    font-size: 28rpx;
    font-weight: 600;
  }

  /* ---------- 面包屑 ---------- */
  .breadcrumb {
    flex-shrink: 0;
    padding: 16rpx 32rpx;
    border-bottom: 1rpx solid #f5f5f5;
    background: #fafafa;
    white-space: nowrap;
  }
  .breadcrumb-inner {
    display: inline-flex;
    align-items: center;
    font-size: 24rpx;
    color: #909399;
  }
  .breadcrumb-item {
    display: inline-flex;
    align-items: center;
    color: #2979ff;
  }
  .breadcrumb-item:last-child {
    color: #303133;
    font-weight: 500;
  }
  .breadcrumb-sep {
    margin: 0 8rpx;
    color: #c0c4cc;
  }

  /* ---------- 左右两栏 ---------- */
  .picker-body {
    display: flex;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  /* 左侧：加宽到 280rpx 容纳勾选框 + 标签 + badge */
  .sidebar {
    width: 280rpx;
    height: 100%;
    background: #f7f8fa;
  }
  .sidebar-item {
    position: relative;
    display: flex;
    align-items: center;
    padding: 24rpx 16rpx;
    font-size: 28rpx;
    color: #606266;
    box-sizing: border-box;
  }
  .sidebar-item.active {
    background: #fff;
    color: #2979ff;
    font-weight: 600;
  }
  .sidebar-item.active::before {
    content: '';
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 6rpx;
    height: 32rpx;
    background: #2979ff;
    border-radius: 0 4rpx 4rpx 0;
  }
  .sidebar-checkbox {
    margin-right: 12rpx;
    width: 36rpx;
    height: 36rpx;
  }
  .sidebar-checkbox.disabled {
    opacity: 0.4;
  }
  .sidebar-main {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-width: 0;
  }
  .sidebar-label {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sidebar-badge {
    flex-shrink: 0;
    min-width: 32rpx;
    height: 32rpx;
    padding: 0 8rpx;
    margin-left: 8rpx;
    border-radius: 16rpx;
    background: #2979ff;
    color: #fff;
    font-size: 20rpx;
    line-height: 32rpx;
    text-align: center;
  }

  /* ---------- 右侧列表 ---------- */
  .content {
    flex: 1;
    height: 100%;
    padding: 0 24rpx;
    box-sizing: border-box;
  }
  .row {
    display: flex;
    align-items: center;
    padding: 26rpx 0;
    border-bottom: 1rpx solid #f5f5f5;
  }
  .select-all-row {
    border-bottom: 1rpx solid #ebeef5;
  }
  .row.disabled {
    opacity: 0.4;
  }
  .row-main {
    flex: 1;
    display: flex;
    align-items: center;
    margin-left: 20rpx;
    min-width: 0;
  }
  .row-label {
    flex: 1;
    font-size: 28rpx;
    color: #303133;
    word-break: break-all;
  }
  .row-arrow {
    flex-shrink: 0;
    margin-left: 8rpx;
    color: #c0c4cc;
    font-size: 32rpx;
  }
  .empty {
    padding: 60rpx 0;
    text-align: center;
    color: #c0c4cc;
    font-size: 26rpx;
  }

  /* ---------- 自定义勾选框 ---------- */
  .checkbox {
    width: 40rpx;
    height: 40rpx;
    flex-shrink: 0;
    border-radius: 50%;
    border: 2rpx solid #c8c9cc;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.15s;
  }
  .checkbox.checked,
  .checkbox.indeterminate {
    background: #2979ff;
    border-color: #2979ff;
  }
  .check-mark {
    color: #fff;
    font-size: 24rpx;
    line-height: 1;
    transform: translateY(-1rpx);
  }
  .indeterminate-mark {
    color: #fff;
    font-size: 28rpx;
    line-height: 1;
    font-weight: 700;
  }
</style>
