// 收/支枚举
export const INCOME_OR_PAY = ['收入', '支出', '不计收支', '/'] as const;

// 流入/流出枚举
export const INFLOW_OR_OUTFLOW = [1, 2] as const;

// 需处理类型
export const HANDLE_TYPE = ['inflowOrOutflow', 'billType', 'billMethod'] as const;
