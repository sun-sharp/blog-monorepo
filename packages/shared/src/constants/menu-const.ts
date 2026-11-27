import { ApiMenuItem } from '/#/api';

// 定义移动端菜单项
export const ALL_MOBILE_MENUS = [
  {
    menuId: '10001',
    parentId: '0',
    name: 'system',
    title: '系统管理',
    component: '/pages/setting/group-system/group-system',
  },
  {
    menuId: '10002',
    parentId: '10001',
    name: 'system:user',
    title: '用户管理',
    component: '/pages/system/user/user',
  },
  {
    menuId: '10003',
    parentId: '10001',
    name: 'system:role',
    title: '角色管理',
    component: '/pages/system/role/role',
  },
  {
    menuId: '10004',
    parentId: '10001',
    name: 'system:category',
    title: '分类管理',
    component: '/pages/system/category/category',
  },
  {
    menuId: '10005',
    parentId: '10001',
    name: 'system:run-log',
    title: '运行日志',
    component: '/pages/system/run-log/run-log',
  },
];
