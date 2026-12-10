// 单个打卡药品的卡片数据
export interface ApiMedicationRecordItem {
  recordId: string;
  medicineId: string;
  name: string;
  icon: string;
  dosage: number;      // 消耗量
  dosageText: string;  // "本次1片"
  status: number;      // 0 未打卡 / 1 已打卡
  takenTime: string;   // 打卡时间 "08:32"
}

// 按时间分组的打卡列表
export interface ApiMedicationDailyGroup {
  time: string;        // "21:00"
  items: ApiMedicationRecordItem[];
}