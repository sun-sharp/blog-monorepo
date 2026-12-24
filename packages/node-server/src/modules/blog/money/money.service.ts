import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { groupArray, sumArrayToMoney, uniqueArray } from 'src/common/array';
import { ApiCode } from 'src/common/enums/api-code.enum';
import { AliPayService } from './ali-pay/ali-pay.service';
import { BankService } from './bank/bank.service';
import { WeChatService } from './we-chat/we-chat.service';
import { billTypeEnum } from 'src/common/enums/money.enum';
import { categoryTypeEnum } from 'src/common/enums/category.enum';
import { CategoryService } from 'src/modules/capital/category/category.service';
import {
  ApiAliPayAndWeChatChild,
  ApiBankFlow,
  ApiBankFlowResult,
  ApiBankVoucherBalance,
  ApiFlowChart,
  ApiInflowOrOutflowMoneyResult,
  ApiMoneyBalanceResult,
} from '/#/api/blog/money';
import { ApiAggregateBillItem } from '/#/api/blog/money/aggregate';
import { ApiBank } from '/#/api/blog/money/bank';
import { IResponse } from '/#/common/common';
import { useCustomConfig } from 'src/config';
import { StatisticsStartEndTimeDto } from 'src/common/dto/statistics-start-end-time.dto';
import { Bank } from 'src/schemas/blog/money/bank.schema';
import { AliPay } from 'src/schemas/blog/money/ali-pay.schema';
import { WeChat } from 'src/schemas/blog/money/we-chat.schema';
import { ManualBill } from 'src/schemas/blog/money/manual-bill.schema';
import { BankCard } from 'src/schemas/blog/money/bank-card.schema';
import { PaginateHandle } from 'src/common/paginate/paginate-handle';
import { nowDateFun } from 'src/common/date';
import { PageAggregateBillDto } from './dto/page-aggregate-bill.dto';
import { UpdateAggregateBillDto } from './dto/update-aggregate-bill.dto';
import { format } from 'date-fns';

const customConfig = useCustomConfig();
const { blogDatabaseName } = customConfig;

/**
 * billMethod 已知名称映射
 * - 与历史 5 家银行保持向后兼容（1~5）
 * - 未在映射中的 billMethod 会动态展示为「银行方式X」，并自动出现在统计结果中
 * - 后续如有字典表/分类表维护 billMethod 名称，可替换为从字典读取
 */
const BANK_METHOD_LABEL: Record<number, string> = {
  1: '工商银行',
  2: '农业银行',
  3: '建设银行',
  4: '民生银行',
  5: '招商银行',
};

/** 已知的 billMethod 兜底列表（无数据时也返回空项，兼容前端固定展示） */
const KNOWN_BANK_METHODS = Object.keys(BANK_METHOD_LABEL).map(Number);

/** 取 billMethod 展示名称 */
const getBillMethodName = (billMethod: number): string => BANK_METHOD_LABEL[billMethod] ?? `账单方式${billMethod}`;

@Injectable()
export class MoneyService {
  private readonly logger = new Logger(MoneyService.name);

  constructor(
    @InjectModel(Bank.name, blogDatabaseName) private readonly bankModel: Model<Bank>,
    @InjectModel(AliPay.name, blogDatabaseName) private readonly aliPayModel: Model<AliPay>,
    @InjectModel(WeChat.name, blogDatabaseName) private readonly weChatModel: Model<WeChat>,
    @InjectModel(ManualBill.name, blogDatabaseName) private readonly manualBillModel: Model<ManualBill>,
    @InjectModel(BankCard.name, blogDatabaseName) private readonly bankCardModel: Model<BankCard>,
    private readonly bankService: BankService,
    private readonly weChatService: WeChatService,
    private readonly aliPayService: AliPayService,
    private readonly categoryService: CategoryService,
  ) {}

  index() {
    return '金钱内容';
  }

  /**
   * @description: 统计银行数据的流动（按 billMethod 动态分组）
   * @param {string} userId
   * @param {StatisticsStartEndTimeDto} query
   * @return {Promise<IResponse>}
   */
  public statisticsBankFlow(userId: string, query?: StatisticsStartEndTimeDto): Promise<IResponse> {
    return Promise.resolve({ userId, query })
      .then(async ({ userId, query }) => {
        // 查询银行账单
        const bankModelAll = await this.bankService.findModelAll(userId, query.startTime, query.endTime);

        // 计算单个 billMethod 分组下的流水
        const bankFlowFun = (flowArr: ApiBank[]): ApiBankFlow => {
          const bankFlow: ApiBankFlow = {
            voucherNum: 0,
            startBalance: 0,
            endBalance: 0,
            inflowMoneyAmount: 0,
            outflowMoneyAmount: 0,
          };
          if (flowArr.length > 0) {
            const voucherArr = uniqueArray(flowArr.map((m) => `${m.voucherType}--${m.voucherNo}`));
            const voucherNum = voucherArr.length;
            bankFlow.voucherNum = voucherNum;
            const voucherArrChildren = voucherArr.map((m) => {
              const voucherTypeM = Number(m.split('--')[0]) || 0;
              const voucherNoM = m.split('--')[1] || '';
              const item = {
                startBalance: 0,
                endBalance: 0,
                inflowMoneyAmount: 0,
                outflowMoneyAmount: 0,
                voucherNo: voucherNoM,
                voucherType: voucherTypeM,
              };
              const voucherFlowArr = flowArr.filter((f) => f.voucherType === voucherTypeM && f.voucherNo === voucherNoM);
              if (voucherFlowArr.length > 0) {
                const firstObjCh = voucherFlowArr[0];
                let startBalanceNum = 0;
                if (firstObjCh.inflowOrOutflow === 1) {
                  startBalanceNum = firstObjCh.balance - firstObjCh.moneyAmount;
                } else if (firstObjCh.inflowOrOutflow === 2) {
                  startBalanceNum = firstObjCh.balance + firstObjCh.moneyAmount;
                }
                item.startBalance = Number(startBalanceNum.toFixed(2));
                item.endBalance = voucherFlowArr[voucherFlowArr.length - 1].balance;
                item.inflowMoneyAmount = sumArrayToMoney(
                  voucherFlowArr.filter((f) => f.inflowOrOutflow === 1),
                  'moneyAmount',
                );
                item.outflowMoneyAmount = sumArrayToMoney(
                  voucherFlowArr.filter((f) => f.inflowOrOutflow === 2),
                  'moneyAmount',
                );
              }
              return item;
            });
            bankFlow.startBalance = sumArrayToMoney(voucherArrChildren, 'startBalance');
            bankFlow.endBalance = sumArrayToMoney(voucherArrChildren, 'endBalance');
            bankFlow.inflowMoneyAmount = sumArrayToMoney(voucherArrChildren, 'inflowMoneyAmount');
            bankFlow.outflowMoneyAmount = sumArrayToMoney(voucherArrChildren, 'outflowMoneyAmount');
            if (voucherNum > 1) {
              bankFlow.children = voucherArrChildren;
            }
          }
          return bankFlow;
        };

        // 按 billMethod 动态分组
        const grouped: { billMethod: number; children: ApiBank[] }[] = groupArray(bankModelAll, 'children', ['billMethod']);

        // 补齐 5 家已知银行（无数据时也返回空项，兼容前端固定展示）
        const existingMethods = new Set(grouped.map((g) => g.billMethod));
        KNOWN_BANK_METHODS.forEach((method) => {
          if (!existingMethods.has(method)) {
            grouped.push({ billMethod: method, children: [] });
          }
        });

        // 按 billMethod 升序排列，保证输出顺序稳定
        grouped.sort((a, b) => a.billMethod - b.billMethod);

        const result: ApiBankFlowResult[] = grouped.map((g) => ({
          name: getBillMethodName(g.billMethod),
          ...bankFlowFun(g.children),
        }));

        return {
          code: ApiCode.SUCCESS,
          result,
          message: '获取成功！',
        };
      })
      .catch((err) => {
        this.logger.error(`统计银行数据的流动 失败! ${err}`);
        return {
          code: ApiCode.ERROR,
          message: err || '获取失败！',
        };
      });
  }

  /**
   * @description: 统计各个方式的余额（按 billMethod 动态分组）
   * @param {string} userId
   * @return {Promise<IResponse>}
   */
  public statisticsMoneyBalance(userId: string): Promise<IResponse> {
    return Promise.resolve()
      .then(async () => {
        // 微信零钱
        const weChat = await this.weChatService.findLastOneBalance(userId);
        // 查询银行账单
        const bankModelAll = await this.bankService.findModelAll(userId);
        // 查询已报废的卡号（不参与余额合计）
        const retiredCards = await this.bankCardModel.find({ userId, status: 2 }).lean();
        // 构造「billMethod--voucherType--cardNo」集合，用于过滤报废卡
        const retiredCardSet = new Set<string>(retiredCards.map((c) => `${c.billMethod}--${c.voucherType}--${c.cardNo}`));
        const filterRetired = (arr: ApiBank[]): ApiBank[] => arr.filter((f) => !retiredCardSet.has(`${f.billMethod}--${f.voucherType}--${f.voucherNo}`));

        // 获取单个 billMethod 分组下每个凭证的余额
        const bankVoucherBalanceFun = (balanceArr: ApiBank[]): ApiBankVoucherBalance[] => {
          if (balanceArr.length > 0) {
            const voucherArr = uniqueArray(balanceArr.map((m) => `${m.voucherType}--${m.voucherNo}`));
            const voucherArrChildren = voucherArr.map((m) => {
              const voucherTypeM = Number(m.split('--')[0]) || 0;
              const voucherNoM = m.split('--')[1] || '';
              let voucherMap: ApiBank;
              const voucherBalanceArr = balanceArr.filter((f) => f.voucherType === voucherTypeM && f.voucherNo === voucherNoM);
              if (voucherBalanceArr.length > 0) {
                voucherMap = voucherBalanceArr[voucherBalanceArr.length - 1];
              }
              return {
                type: voucherNoM.slice(-4),
                time: nowDateFun(voucherMap?.tradeTime || ''),
                value: voucherMap?.balance || 0,
              };
            });
            return voucherArrChildren;
          }
          return [];
        };

        // 支付宝余额
        const aliPayBalance = await this.aliPayService.findLastOneBalance(userId, 'balance');
        // 支付宝余额宝
        const aliPayBalanceBaby = await this.aliPayService.findLastOneBalance(userId, 'balanceBaby');

        const firstWeChat = weChat.length > 0 ? weChat[0] : { tradeTime: '', balance: 0 };
        const firstAliPayBalance = aliPayBalance.length > 0 ? aliPayBalance[0] : { tradeTime: '', balance: 0 };
        const firstAliPayBalanceBaby = aliPayBalanceBaby.length > 0 ? aliPayBalanceBaby[0] : { tradeTime: '', balanceBaby: 0 };

        // 过滤报废卡后按 billMethod 动态分组
        const grouped: { billMethod: number; children: ApiBank[] }[] = groupArray(filterRetired(bankModelAll), 'children', ['billMethod']);

        // 补齐 5 家已知银行（无数据时也返回空项）
        const existingMethods = new Set(grouped.map((g) => g.billMethod));
        KNOWN_BANK_METHODS.forEach((method) => {
          if (!existingMethods.has(method)) {
            grouped.push({ billMethod: method, children: [] });
          }
        });

        // 按 billMethod 升序排列
        grouped.sort((a, b) => a.billMethod - b.billMethod);

        // 组装银行结果
        const bankResults: ApiMoneyBalanceResult[] = grouped.map((g) => {
          const voucherData = bankVoucherBalanceFun(g.children);
          const voucherMap = voucherData.length > 0 ? voucherData[0] : { type: '', time: '', value: 0 };
          return {
            name: getBillMethodName(g.billMethod),
            time: voucherMap.time,
            value: sumArrayToMoney(voucherData.map((m) => m.value)),
            voucher: voucherData,
          };
        });

        const result: ApiMoneyBalanceResult[] = [
          {
            name: '微信零钱',
            time: nowDateFun(firstWeChat.tradeTime),
            value: weChat.length > 0 ? weChat[0].balance : 0,
          },
          {
            name: '支付宝余额',
            time: nowDateFun(firstAliPayBalance.tradeTime),
            value: aliPayBalance.length > 0 ? aliPayBalance[0].balance : 0,
          },
          {
            name: '支付宝余额宝',
            time: nowDateFun(firstAliPayBalanceBaby.tradeTime),
            value: aliPayBalanceBaby.length > 0 ? aliPayBalanceBaby[0].balanceBaby : 0,
          },
          ...bankResults,
        ];

        return {
          code: ApiCode.SUCCESS,
          result,
          message: '获取成功！',
        };
      })
      .catch((err) => {
        this.logger.error(`统计各个的方式的余额 失败! ${err}`);
        return {
          code: ApiCode.ERROR,
          message: err || '获取失败！',
        };
      });
  }

  /**
   * @description: 统计某时间范围内的方式流入/流出的金额
   * @param {string} userId
   * @param {StatisticsStartEndTimeDto} query
   * @return {Promise<IResponse>}
   */
  public statisticsInflowOrOutflowMoney(userId: string, query?: StatisticsStartEndTimeDto): Promise<IResponse> {
    return Promise.resolve({ userId, query })
      .then(async ({ userId, query }) => {
        // 获取账单的类型分类
        const billTypeOptions = await this.categoryService.findByType(categoryTypeEnum.moneyBillType);
        // 查询某时间范围内的银行账单
        const bankModelAll = await this.bankService.findModelAll(userId, query.startTime, query.endTime);
        //* 银行除现金外，其它方式 */
        const bankOtherMoneyArr = bankModelAll.filter(
          (f) => ![billTypeEnum.cashSpend, billTypeEnum.cashPartTransit, billTypeEnum.cashTransit].includes(f.billType),
        );
        //* 查询某时间范围内的微信账单 */
        const weChatModelAll = await this.weChatService.findModelAll(userId, query.startTime, query.endTime);
        //* 查询某时间范围内的支付宝账单 */
        const aliPayModelAll = await this.aliPayService.findModelAll(userId, query.startTime, query.endTime);
        const aliPayAndWeChatArr = groupArray(
          weChatModelAll
            .map((m) => ({
              billType: m.billType,
              inflowOrOutflow: m.inflowOrOutflow,
              moneyAmount: m.moneyAmount,
            }))
            .concat(
              aliPayModelAll.map((m) => ({
                billType: m.billType,
                inflowOrOutflow: m.inflowOrOutflow,
                moneyAmount: m.moneyAmount,
              })),
            )
            .concat(
              bankOtherMoneyArr.map((m) => ({
                billType: m.billType,
                inflowOrOutflow: m.inflowOrOutflow,
                moneyAmount: m.moneyAmount,
              })),
            ),
          'children',
          ['billType'],
        );
        const aliPayAndWeChatInflowOrOutflowArr = aliPayAndWeChatArr.map((gr: { billType: number; children: ApiAliPayAndWeChatChild[] }) => {
          const sumMoneyArr = gr.children.map((m) => {
            if (m.inflowOrOutflow === 1) {
              return 0 - m.moneyAmount;
            } else if (m.inflowOrOutflow === 2) {
              return m.moneyAmount;
            } else {
              return 0;
            }
          });
          const sumMoney = sumArrayToMoney(sumMoneyArr);
          const billTypeFind = billTypeOptions.find((f) => f.value === gr.billType);
          const billTypeName = billTypeFind ? billTypeFind.label : String(gr.billType);
          return {
            name: billTypeName,
            billType: gr.billType,
            outflowMoney: sumMoney > 0 ? sumMoney : 0,
            inflowMoney: sumMoney < 0 ? 0 - sumMoney : 0,
          };
        });
        // 汇总流出的数据
        const outflowFilter = aliPayAndWeChatInflowOrOutflowArr.filter(
          (f) =>
            ![
              billTypeEnum.aliPayBalanceBabyRecharge,
              billTypeEnum.withdrawBusiness,
              billTypeEnum.withdrawAgriculture,
              billTypeEnum.withdrawBuild,
              billTypeEnum.withdrawCivil,
              billTypeEnum.withdrawAttractInvestment,
              billTypeEnum.bankAliPayUse,
              billTypeEnum.bankWeChatUse,
              billTypeEnum.invalid,
            ].includes(f.billType),
        );
        const outflowMoneyArr = outflowFilter
          .map((m) => ({
            name: m.name,
            billType: m.billType,
            money: m.outflowMoney,
          }))
          .filter((f: { money: number }) => f.money !== 0);
        const outflowChart: ApiFlowChart[] = [].concat(outflowMoneyArr);
        const outflowSumTotal = sumArrayToMoney(outflowFilter.map((m: { outflowMoney: number }) => m.outflowMoney).concat([]));
        // 汇总流入的数据
        const inflowFilterArr = aliPayAndWeChatInflowOrOutflowArr.filter(
          (f) =>
            ![
              billTypeEnum.weChatChangeRecharge,
              billTypeEnum.aliPayBalanceRecharge,
              billTypeEnum.withdrawBusiness,
              billTypeEnum.withdrawAgriculture,
              billTypeEnum.withdrawBuild,
              billTypeEnum.withdrawCivil,
              billTypeEnum.withdrawAttractInvestment,
              billTypeEnum.invalid,
            ].includes(f.billType),
        );
        const inflowMoneyArr = inflowFilterArr
          .map((m) => ({
            name: m.name,
            billType: m.billType,
            money: m.inflowMoney,
          }))
          .filter((f: { money: number }) => f.money !== 0);
        const inflowChart: ApiFlowChart[] = [].concat(inflowMoneyArr);
        const inflowSumTotal = sumArrayToMoney(inflowFilterArr.map((m: { inflowMoney: number }) => m.inflowMoney).concat([]));
        // 结果
        const result: ApiInflowOrOutflowMoneyResult = {
          outflowSumTotal,
          outflowChart,
          inflowSumTotal,
          inflowChart,
        };
        return {
          code: ApiCode.SUCCESS,
          result,
          message: '获取成功！',
        };
      })
      .catch((err) => {
        this.logger.error(`统计某时间范围内的方式流入/流出的金额 失败! ${err}`);
        return {
          code: ApiCode.ERROR,
          message: err || '获取失败！',
        };
      });
  }

  /**
   * @description: 三表聚合分页查询账单列表
   * @param {string} userId
   * @param {PageAggregateBillDto} body
   * @return {Promise<IResponse>}
   */
  public findAggregatePage(userId: string, body: PageAggregateBillDto): Promise<IResponse> {
    return Promise.resolve({ userId, body })
      .then(async ({ userId, body }) => {
        const { size, current, tradeOtherPerson, inflowOrOutflow, source, startTime, endTime, billType, billMethod } = body;
        const { limit, skip } = PaginateHandle(size, current);

        // 构建通用查询条件
        const buildMatch = (extra?: Record<string, any>): Record<string, any> => {
          const match: Record<string, any> = { userId: userId.toString(), ...extra };
          if (tradeOtherPerson) {
            match.$or = [
              { tradeOtherPerson: { $regex: tradeOtherPerson } },
              { tradeOtherPersonRemarks: { $regex: tradeOtherPerson } },
              { billStatement: { $regex: tradeOtherPerson } },
            ];
          }
          if (inflowOrOutflow) match.inflowOrOutflow = inflowOrOutflow;
          if (billType) match.billType = billType;
          if (billMethod) match.billMethod = billMethod;
          if (startTime && endTime) {
            const sTime = format(new Date(startTime), `yyyy-MM-dd 00:00:00`);
            const eTime = format(new Date(endTime), `yyyy-MM-dd 23:59:59`);
            match.tradeTime = { $gte: new Date(sTime), $lte: new Date(eTime) };
          }
          return match;
        };

        // 映射函数：将各表数据统一为 ApiAggregateBillItem
        const mapBank = (m: any): ApiAggregateBillItem => ({
          source: 'bank',
          billId: m._id,
          tradeTime: nowDateFun(m.tradeTime),
          tradeType: m.tradeType,
          tradeOtherPerson: m.tradeOtherPerson,
          tradeOtherPersonRemarks: m.tradeOtherPersonRemarks,
          incomeOrPay: m.incomeOrPay,
          moneyAmount: m.moneyAmount,
          otherCost: m.otherCost,
          inflowOrOutflow: m.inflowOrOutflow,
          billStatement: m.billStatement,
          place: m.place,
          balance: m.balance,
          billMethod: m.billMethod,
          voucherType: m.voucherType,
          voucherNo: m.voucherNo,
          tradeOtherPersonAccount: m.tradeOtherPersonAccount,
          billType: m.billType,
        });

        const mapAliPay = (m: any): ApiAggregateBillItem => ({
          source: 'aliPay',
          billId: m._id,
          tradeTime: nowDateFun(m.tradeTime),
          tradeType: m.tradeType,
          tradeOtherPerson: m.tradeOtherPerson,
          tradeOtherPersonRemarks: m.tradeOtherPersonRemarks,
          incomeOrPay: m.incomeOrPay,
          moneyAmount: m.moneyAmount,
          otherCost: m.otherCost,
          inflowOrOutflow: m.inflowOrOutflow,
          billStatement: m.billStatement,
          place: m.place,
          balance: m.balance,
          balanceBaby: m.balanceBaby,
          productDescription: m.productDescription,
          paymentMethod: m.paymentMethod,
          oppositeAccount: m.oppositeAccount,
          billType: m.billType,
          billMethod: m.billMethod,
        });

        const mapWeChat = (m: any): ApiAggregateBillItem => ({
          source: 'weChat',
          billId: m._id,
          tradeTime: nowDateFun(m.tradeTime),
          tradeType: m.tradeType,
          tradeOtherPerson: m.tradeOtherPerson,
          tradeOtherPersonRemarks: m.tradeOtherPersonRemarks,
          incomeOrPay: m.incomeOrPay,
          moneyAmount: m.moneyAmount,
          otherCost: m.otherCost,
          inflowOrOutflow: m.inflowOrOutflow,
          billStatement: m.billStatement,
          place: m.place,
          balance: m.balance,
          goods: m.goods,
          paymentMethod: m.paymentMethod,
          currentStatus: m.currentStatus,
          remarks: m.remarks,
          billType: m.billType,
          billMethod: m.billMethod,
        });

        const mapManual = (m: any): ApiAggregateBillItem => ({
          source: 'manual',
          billId: m._id,
          tradeTime: nowDateFun(m.tradeTime),
          tradeType: m.tradeType,
          tradeOtherPerson: m.tradeOtherPerson,
          incomeOrPay: m.incomeOrPay,
          moneyAmount: m.moneyAmount,
          otherCost: m.otherCost,
          inflowOrOutflow: m.inflowOrOutflow,
          billStatement: m.billStatement,
          place: m.place,
          balance: m.balance,
          billType: m.billType,
          billMethod: m.billMethod,
        });

        const mapperMap: Record<string, (m: any) => ApiAggregateBillItem> = {
          bank: mapBank,
          aliPay: mapAliPay,
          weChat: mapWeChat,
          manual: mapManual,
        };
        const modelMap: Record<string, Model<any>> = {
          bank: this.bankModel,
          aliPay: this.aliPayModel,
          weChat: this.weChatModel,
          manual: this.manualBillModel,
        };

        // 指定来源：单表分页查询
        if (source) {
          const findData = buildMatch();
          const [total, arr] = await Promise.all([
            modelMap[source].find(findData).count(),
            modelMap[source].find(findData).sort({ tradeTime: -1 }).limit(limit).skip(skip).lean(),
          ]);
          return {
            code: ApiCode.SUCCESS,
            result: { current, list: arr.map(mapperMap[source]), size, total },
            message: '查询成功！',
          };
        }

        // 全部来源：使用 $unionWith 在数据库端聚合四表，统一排序分页
        const sources = ['bank', 'aliPay', 'weChat', 'manual'] as const;
        const pipeline: any[] = [];

        sources.forEach((src, idx) => {
          const matchStage = buildMatch();
          const setStage = { $set: { _src: src } };
          if (idx === 0) {
            pipeline.push({ $match: matchStage }, setStage);
          } else {
            pipeline.push({
              $unionWith: { coll: modelMap[src].collection.name, pipeline: [{ $match: matchStage }, setStage] },
            });
          }
        });

        pipeline.push({ $sort: { tradeTime: -1 } });
        pipeline.push({
          $facet: {
            metadata: [{ $count: 'total' }],
            data: [{ $skip: skip }, { $limit: limit }],
          },
        });

        const aggResult = await this.bankModel.aggregate(pipeline).exec();
        const facetData = aggResult[0] || { metadata: [], data: [] };
        const total = facetData.metadata[0]?.total || 0;
        const rawList: any[] = facetData.data || [];
        const list: ApiAggregateBillItem[] = rawList.map((m) => {
          if (m._src === 'manual') return mapManual(m);
          if (m._src === 'bank') return mapBank(m);
          if (m._src === 'aliPay') return mapAliPay(m);
          return mapWeChat(m);
        });
        this.logger.log(`三表聚合分页查询账单列表 成功! ${total}条`);
        return {
          code: ApiCode.SUCCESS,
          result: { current, list, size, total },
          message: '查询成功！',
        };
      })
      .catch((err) => {
        this.logger.error(`三表聚合分页查询账单列表 失败! ${err}`);
        return { code: ApiCode.ERROR, message: err || '查询失败！' };
      });
  }

  /**
   * @description: 三表聚合查询单条账单详情
   * @param {string} source
   * @param {string} billId
   * @return {Promise<IResponse>}
   */
  public findAggregateOne(source: string, billId: string): Promise<IResponse> {
    return Promise.resolve({ source, billId })
      .then(async ({ source, billId }) => {
        let result: ApiAggregateBillItem | null = null;

        if (source === 'bank') {
          const m = await this.bankModel.findOne({ _id: billId }).lean();
          if (!m) throw '银行账单不存在';
          result = {
            source: 'bank',
            billId: m._id,
            tradeTime: nowDateFun(m.tradeTime),
            tradeType: m.tradeType,
            tradeOtherPerson: m.tradeOtherPerson,
            tradeOtherPersonRemarks: m.tradeOtherPersonRemarks,
            incomeOrPay: m.incomeOrPay,
            moneyAmount: m.moneyAmount,
            otherCost: m.otherCost,
            inflowOrOutflow: m.inflowOrOutflow,
            billStatement: m.billStatement,
            place: m.place,
            balance: m.balance,
            billMethod: m.billMethod,
            voucherType: m.voucherType,
            voucherNo: m.voucherNo,
            tradeOtherPersonAccount: m.tradeOtherPersonAccount,
            billType: m.billType,
          };
          // 附加银行卡片报废信息
          const bankCard = await this.bankCardModel.findOne({ userId: m.userId, billMethod: m.billMethod, cardNo: m.voucherNo }).lean();
          if (bankCard && bankCard.status === 2) {
            result.isRetiredBankCard = true;
            result.bankCardRemark = bankCard.cardRemark || '';
            result.replaceCardNo = bankCard.replaceCardNo || '';
          }
        } else if (source === 'aliPay') {
          const m = await this.aliPayModel.findOne({ _id: billId }).lean();
          if (!m) throw '支付宝账单不存在';
          result = {
            source: 'aliPay',
            billId: m._id,
            tradeTime: nowDateFun(m.tradeTime),
            tradeType: m.tradeType,
            tradeOtherPerson: m.tradeOtherPerson,
            tradeOtherPersonRemarks: m.tradeOtherPersonRemarks,
            incomeOrPay: m.incomeOrPay,
            moneyAmount: m.moneyAmount,
            otherCost: m.otherCost,
            inflowOrOutflow: m.inflowOrOutflow,
            billStatement: m.billStatement,
            place: m.place,
            balance: m.balance,
            balanceBaby: m.balanceBaby,
            productDescription: m.productDescription,
            paymentMethod: m.paymentMethod,
            oppositeAccount: m.oppositeAccount,
            billType: m.billType,
            billMethod: m.billMethod,
          };
        } else if (source === 'weChat') {
          const m = await this.weChatModel.findOne({ _id: billId }).lean();
          if (!m) throw '微信账单不存在';
          result = {
            source: 'weChat',
            billId: m._id,
            tradeTime: nowDateFun(m.tradeTime),
            tradeType: m.tradeType,
            tradeOtherPerson: m.tradeOtherPerson,
            tradeOtherPersonRemarks: m.tradeOtherPersonRemarks,
            incomeOrPay: m.incomeOrPay,
            moneyAmount: m.moneyAmount,
            otherCost: m.otherCost,
            inflowOrOutflow: m.inflowOrOutflow,
            billStatement: m.billStatement,
            place: m.place,
            balance: m.balance,
            goods: m.goods,
            paymentMethod: m.paymentMethod,
            currentStatus: m.currentStatus,
            remarks: m.remarks,
            billType: m.billType,
            billMethod: m.billMethod,
          };
        } else if (source === 'manual') {
          const m = await this.manualBillModel.findOne({ _id: billId }).lean();
          if (!m) throw '手写账单不存在';
          result = {
            source: 'manual',
            billId: m._id,
            tradeTime: nowDateFun(m.tradeTime),
            tradeType: m.tradeType,
            tradeOtherPerson: m.tradeOtherPerson,
            incomeOrPay: m.incomeOrPay,
            moneyAmount: m.moneyAmount,
            otherCost: m.otherCost,
            inflowOrOutflow: m.inflowOrOutflow,
            billStatement: m.billStatement,
            place: m.place,
            balance: m.balance,
            billType: m.billType,
            billMethod: m.billMethod,
          };
        } else {
          throw '账单来源不正确';
        }

        return { code: ApiCode.SUCCESS, result, message: '查询成功！' };
      })
      .catch((err) => {
        this.logger.error(`三表聚合查询单条账单详情 失败! ${err}`);
        return { code: ApiCode.ERROR, message: err || '查询失败！' };
      });
  }

  /**
   * @description: 三表聚合修改账单
   * @param {UpdateAggregateBillDto} body
   * @return {Promise<IResponse>}
   */
  public updateAggregate(body: UpdateAggregateBillDto): Promise<IResponse> {
    return Promise.resolve({ body })
      .then(async ({ body }) => {
        const { source, billId, tradeOtherPersonRemarks, inflowOrOutflow, billStatement, place, otherCost, billType, billMethod } = body;

        if (source === 'bank') {
          await this.bankModel.updateOne({ _id: billId }, { tradeOtherPersonRemarks, inflowOrOutflow, billStatement, place, otherCost, billType, billMethod });
        } else if (source === 'aliPay') {
          await this.aliPayModel.updateOne({ _id: billId }, { tradeOtherPersonRemarks, inflowOrOutflow, billStatement, place, billType, billMethod });
        } else if (source === 'weChat') {
          await this.weChatModel.updateOne({ _id: billId }, { tradeOtherPersonRemarks, inflowOrOutflow, billStatement, place, billType, billMethod });
        } else if (source === 'manual') {
          await this.manualBillModel.updateOne({ _id: billId }, { tradeOtherPersonRemarks, inflowOrOutflow, billStatement, place, billType, billMethod });
        } else {
          throw '账单来源不正确';
        }

        return { code: ApiCode.SUCCESS, message: '修改成功！' };
      })
      .catch((err) => {
        this.logger.error(`三表聚合修改账单 失败! ${err}`);
        return { code: ApiCode.ERROR, message: err || '修改失败！' };
      });
  }
}
