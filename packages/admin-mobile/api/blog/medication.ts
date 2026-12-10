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
