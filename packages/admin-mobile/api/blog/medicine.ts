import { blogRequest } from '../../utils/request';
import type { ApiMedicineBoxItem, ApiMedicineSaveData, ApiMedicineItem } from '/#/api/blog/medicine';

const basic = '/medication/medicine';

// 获取药箱列表
export const getMedicineBox = (): Promise<ApiMedicineBoxItem[]> => {
  return blogRequest({ url: `${basic}/box`, method: 'GET' });
};

// 获取单个药品详情 (用于编辑回显)
export const getMedicineOne = (id: string): Promise<ApiMedicineItem> => {
  return blogRequest({ url: `${basic}/one/${id}`, method: 'GET' });
};

// 新增或编辑保存药品
export const saveMedicine = (data: ApiMedicineSaveData): Promise<undefined> => {
  return blogRequest({ url: `${basic}/save`, method: 'POST', data, isShowSuccessMessage: true });
};
