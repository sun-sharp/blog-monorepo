import { FormItemRule } from 'naive-ui';

/**
 * @description:  银行账单 编辑表单 输入参数
 */
export interface BankItemForm {
  tradeTime: string;
  tradeType: string;
  billMethod: number | null;
  voucherType: number | null;
  voucherNo: string;
  tradeOtherPerson: string;
  tradeOtherPersonAccount: string;
  tradeOtherPersonRemarks: string;
  incomeOrPay: string;
  moneyAmount: number;
  balance: number;
  otherCost: number;
  billStatement: string;
  place: string;
  inflowOrOutflow: number | null;
  billType: number | null;
}

/**
 * @description: 银行账单 编辑表单 输入权限
 */
export interface BankFormRules {
  inflowOrOutflow: FormItemRule;
  billType: FormItemRule;
}
