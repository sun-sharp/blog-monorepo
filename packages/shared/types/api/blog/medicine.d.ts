// 药品/药箱基础实体
export interface ApiMedicineItem {
  _id: string;
  userId: string;
  name: string;
  spec?: string;
  icon?: string;
  images?: string[];
  stock: number;
  unit: string;
  stockThreshold: number;
  boxType?: string;
  category?: string;
  expireDate?: string;
  remark?: string;
  status: number;
  createTime: string;
  updateTime: string;
}

// 药箱列表项 (后端动态计算了额外的字段)
export interface ApiMedicineBoxItem extends ApiMedicineItem {
  canTakeUntil: string; // "12-19"
  isLowStock: boolean;  // 是否低于阈值
}

// 新增/编辑药品提交数据
export interface ApiMedicineSaveData {
  id?: string;
  name: string;
  spec?: string;
  icon?: string;
  images?: string[];
  stock: number;
  unit: string;
  stockThreshold: number;
  boxType?: string;
  category?: string;
  expireDate?: string;
  remark?: string;
}