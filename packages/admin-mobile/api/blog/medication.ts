import { blogRequest } from '../../utils/request';
import type { ApiMedicationDailyGroup } from '/#/api/blog/medication';

const basic = '/medication/record';

// 获取某天打卡任务
export const getDailyTasks = (date: string): Promise<ApiMedicationDailyGroup[]> => {
  return blogRequest({ url: `${basic}/daily`, method: 'GET', data: { date } });
};

// 单条打卡
export const checkRecord = (recordId: string): Promise<undefined> => {
  return blogRequest({ url: `${basic}/check`, method: 'POST', data: { recordId }, isShowSuccessMessage: true });
};

// 一键打卡
export const checkAllRecords = (date: string, time: string): Promise<undefined> => {
  return blogRequest({ url: `${basic}/check_all`, method: 'POST', data: { date, time }, isShowSuccessMessage: true });
};


// ================= 用药计划 =================
const planBasic = '/medication/plan';

export const saveMedicationPlan = (data: any): Promise<undefined> => {
  return blogRequest({ url: `${planBasic}/save`, method: 'POST', data, isShowSuccessMessage: true });
};

export const getPlansByMedicine = (medicineId: string): Promise<any[]> => {
  return blogRequest({ url: `${planBasic}/list-by-medicine`, method: 'GET', data: { medicineId } });
};

export const removeMedicationPlan = (id: string): Promise<undefined> => {
  return blogRequest({ url: `${planBasic}/${id}`, method: 'DELETE', isShowSuccessMessage: true });
};