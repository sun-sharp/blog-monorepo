import { blogRequest } from '../../utils/request';
import type { ApiMedicineBoxItem, ApiMedicineSaveData, ApiMedicineItem } from '/#/api/blog/medicine';

const basic = '/medication/medicine'; // 对应后端 Controller 路径

export const getMedicineBox = (): Promise<ApiMedicineBoxItem[]> => {
  return blogRequest({ url: `${basic}/box`, method: 'GET' });
};

export const getMedicineOne = (id: string): Promise<ApiMedicineItem> => {
  return blogRequest({ url: `${basic}/one/${id}`, method: 'GET' });
};

export const saveMedicine = (data: ApiMedicineSaveData): Promise<undefined> => {
  return blogRequest({ url: `${basic}/save`, method: 'POST', data, isShowSuccessMessage: true });
};