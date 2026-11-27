<template>
  <u-config-provider :dark-mode="mode">
    <view class="role-edit-page" :class="{ dark: isDark }">
      <scroll-view scroll-y class="role-edit-scroll">
        <u-form ref="formRef" :model="form" :rules="rules" label-position="top">
          <view class="role-edit-card card" :class="{ dark: isDark }">
            <text class="role-edit-section-title" :class="{ dark: isDark }">角色信息</text>
            <u-form-item label="角色名称" prop="name" required>
              <u-input v-model="form.name" placeholder="请输入角色名称" :cursor-spacing="20" />
            </u-form-item>
            <u-form-item label="角色编码" prop="roleCode" required>
              <u-input v-model="form.roleCode" placeholder="请输入角色编码" :cursor-spacing="20" />
            </u-form-item>
            <u-form-item label="角色类型" prop="roleType" required>
              <view class="role-edit-select" @click="showRoleTypeSelect = true">
                <text :class="form.roleType ? 'role-edit-select-value' : 'role-edit-select-placeholder'">
                  {{ roleTypeLabel || '请选择角色类型' }}
                </text>
                <u-icon name="arrow-right" size="28" color="#999" />
              </view>
            </u-form-item>
            <template v-if="form.roleType === 2">
              <u-form-item label="pc端菜单权限">
                <MultiLevelMultiPicker v-model="form.menuPermission" :data="menuData" show-path title="选择PC端菜单权限" />
              </u-form-item>
              <u-form-item label="接口权限">
                <MultiLevelMultiPicker v-model="form.apiPermission" :data="apiAllData" show-path title="选择接口权限" />
              </u-form-item>
              <u-form-item label="移动端权限">
                <MultiLevelMultiPicker v-model="form.mobilePermission" :data="mobilePermissionData" show-path title="选择移动端权限" />
              </u-form-item>
            </template>
          </view>
        </u-form>
      </scroll-view>

      <share-select v-model="showRoleTypeSelect" :current-value="form.roleType" :list="roleTypeList" title="选择角色类型" @confirm="onRoleTypeConfirm" />

      <view class="fixed-bottom-btn" :class="{ dark: isDark }">
        <u-button type="primary" shape="circle" :loading="loading" @click="handleSave">保存</u-button>
      </view>
    </view>
  </u-config-provider>
</template>

<script lang="ts" setup>
  import { ref, reactive, computed } from 'vue';
  import { setRefreshFlag } from '../../../composables/useRefreshFlag';
  import { onLoad } from '@dcloudio/uni-app';
  import { roleApi, menuApi } from '../../../api';
  import { roleTypeOption } from '../../../../shared/src/constants/api-type';
  import { useAppTheme } from '../../../composables/useAppTheme';
  import MultiLevelMultiPicker from '../../../components/MultiLevelMultiPicker/MultiLevelMultiPicker.vue';
  import type { TreeNode } from '../../../components/MultiLevelMultiPicker/types';
  import { levelMenu } from '../../../utils/menu';
  import { ALL_MOBILE_MENUS } from '../../../../shared/src/constants/menu-const';

  const apiAllData = ref<TreeNode[]>([]);
  const menuData = ref<TreeNode[]>([]);
  const mobilePermissionData = ref<TreeNode[]>(levelMenu(ALL_MOBILE_MENUS));
  const { isDark, mode } = useAppTheme();
  const formRef = ref();
  const loading = ref(false);
  const editId = ref('');
  const showRoleTypeSelect = ref(false);

  const roleTypeList = roleTypeOption.map((item) => ({ label: item.label, value: item.value }));

  const form = reactive({
    name: '',
    roleCode: '',
    roleType: 0 as number,
    menuPermission: [] as string[],
    apiPermission: [] as string[],
    mobilePermission: [] as string[],
  });

  const roleTypeLabel = computed(() => {
    const item = roleTypeList.find((r) => r.value === form.roleType);
    return item?.label || '';
  });

  const rules = {
    name: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
    roleCode: [{ required: true, message: '请输入角色编码', trigger: 'blur' }],
    roleType: [{ required: true, type: 'number', message: '请选择角色类型', trigger: 'change' }],
  };

  function onRoleTypeConfirm(e: any) {
    form.roleType = e[0]?.value ?? 0;
  }

  async function loadRole(roleId: string) {
    try {
      const role = await roleApi.getOne(roleId);
      if (role) {
        form.name = role.name;
        form.roleCode = role.roleCode;
        form.roleType = role.roleType;
        form.menuPermission = role.menuPermission || [];
        form.apiPermission = role.apiPermission || [];
        form.mobilePermission = role.mobilePermission || [];
      }
    } catch (e) {
      console.error(e);
    }
  }

  const loadApiAll = async () => {
    try {
      const res = await roleApi.getApiAll();
      apiAllData.value = (res || [])
        .map((m) => {
          let children: TreeNode[] = [];
          if (m.children && m.children.length > 0) {
            children = m.children.filter((f) => f.jwt).map((c) => ({ key: c.operationId || '', label: `${c.method}__${c.summary}` }));
          }
          return {
            children,
            key: m.tagId,
            label: m.tagName,
          };
        })
        .filter((f) => f.children.length > 0);
    } catch (e) {
      console.error(e);
    }
  };

  // 获取菜单列表
  const loadMenuList = async () => {
    try {
      const res = await menuApi.getMenuList();
      menuData.value = levelMenu(res);
    } catch (e) {
      console.error(e);
    }
  };

  async function handleSave() {
    try {
      await formRef.value?.validate();
    } catch {
      return;
    }
    loading.value = true;
    try {
      const data = { ...form };
      if (editId.value) {
        await roleApi.update({ ...data, roleId: editId.value });
      } else {
        await roleApi.save(data);
      }
      uni.showToast({ title: '保存成功', icon: 'success' });
      setRefreshFlag('role');
      setTimeout(() => uni.navigateBack(), 500);
    } finally {
      loading.value = false;
    }
  }

  onLoad((options) => {
    loadApiAll();
    loadMenuList();
    if (options?.id) {
      editId.value = options.id;
      uni.setNavigationBarTitle({ title: '编辑角色' });
      loadRole(options.id);
    } else {
      uni.setNavigationBarTitle({ title: '新建角色' });
    }
  });
</script>

<style lang="scss" scoped>
  .role-edit-page {
    display: flex;
    flex-direction: column;
    height: 100vh;
    overflow: hidden;
    /* #ifdef H5 */
    height: 100%;
    /* #endif */
    background-color: $uni-bg-color-grey;

    &.dark {
      background-color: $dark-page-bg;
    }
  }

  .role-edit-scroll {
    flex: 1;
    height: 0;
    padding: 20rpx 20rpx 0;
    box-sizing: border-box;
  }

  .role-edit-card {
    padding: 24rpx;
    margin-bottom: 16rpx;
  }

  .role-edit-section-title {
    font-size: $uni-font-size-lg;
    font-weight: 600;
    color: $uni-text-color;
    display: block;
    margin-bottom: 20rpx;

    &.dark {
      color: $dark-text-color;
    }
  }

  .role-edit-select {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 72rpx;
    padding: 0 24rpx;
    background-color: #f5f5f5;
    border-radius: 12rpx;
  }

  .role-edit-select-value {
    font-size: $uni-font-size-base;
    color: $uni-text-color;
  }

  .role-edit-select-placeholder {
    font-size: $uni-font-size-base;
    color: $uni-text-color-placeholder;
  }
</style>
