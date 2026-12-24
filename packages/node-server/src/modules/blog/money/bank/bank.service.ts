import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { join } from 'path';
import { existsSync, mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'fs';
import { Response } from 'express';
import { bankExcelCellMap } from 'src/common/constant/excel';
import { storeDirStr } from 'src/common/constant/config';
import { ApiCode } from 'src/common/enums/api-code.enum';
import { parseSheetFromWorkbook, twoArrForTimeSameFilter } from 'src/common/excel';
import { PaginateHandle } from 'src/common/paginate/paginate-handle';
import { Bank } from 'src/schemas/blog/money/bank.schema';
import { CreateBankBatchDto } from './dto/create-bank.dto';
import { PageBankDto } from './dto/page-bank.dto';
import { batchRemoveDto } from './dto/remove-bank.dto';
import { UpdateBankDto } from './dto/update-bank.dto';
import { ApiBank, ApiBankItem, ApiBankUpload } from '/#/api/blog/money/bank';
import { IResponse } from '/#/common/common';
import { useCustomConfig } from 'src/config';
import { format } from 'date-fns';
import { getTimeStamp, isDateFormat, nowDateFun } from 'src/common/date';
import { logger } from 'src/common/journal';
import { BillUploadService } from '../bill-upload/bill-upload.service';
import { billUploadTypeEnum } from 'src/common/enums/money.enum';
import { runCode } from 'src/common/string';
import * as ExcelJS from 'exceljs';

const BANK_UPLOAD_DIR = join(storeDirStr, 'bank-upload');

const customConfig = useCustomConfig();
const { blogDatabaseName } = customConfig;

@Injectable()
export class BankService {
  constructor(
    @InjectModel(Bank.name, blogDatabaseName) private readonly bankModel: Model<Bank>,
    private readonly billUploadService: BillUploadService,
  ) {}

  /**
   * @description: 银行账单导入
   * @param {any} file
   * @param {number} billMethod 账单方式(1-工商 2-农业 3-建设 4-民生 5-招商)
   * @param {number} size
   * @return {Promise<IResponse>}
   */
  public upload(file: any, billMethod?: number, size: number = 50): Promise<IResponse> {
    return (
      Promise.resolve()
        // 导入数据处理
        .then(async () => {
          const originalName = file.originalname;
          logger.log(`银行账单 上传文件名: ${originalName}`);
          const selectBillMethod = Number(billMethod);
          const bankMap = bankExcelCellMap[selectBillMethod];
          if (!bankMap) throw '请先选择银行方式！';
          if (!/\.(xls|xlsx)$/i.test(originalName)) {
            throw '上传的文件类型必须为 XLSX 或 XLS！';
          }
          const { sheetName, excelCellHandle } = bankMap;
          const { buffer } = file;

          // ===== 预加载 workbook（只加载一次） =====
          const workbook = new ExcelJS.Workbook();
          await workbook.xlsx.load(buffer);
          logger.log(`银行账单文件 预加载 workbook 成功！`);
          // 校验对应银行的 sheet 表是否存在
          if (!workbook.getWorksheet(sheetName)) {
            throw `Excel 中不存在「${sheetName}」表！`;
          }
          // 只解析所选银行对应的 sheet
          const excelArr = await parseSheetFromWorkbook({
            sheetName,
            workbook,
            startNum: 2,
            cellHandler: excelCellHandle,
            otherObj: { billMethod: selectBillMethod },
          });
          if (!excelArr) throw sheetName + '表导入的数据失败！';
          const listFilter = excelArr.filter(
            (f) =>
              typeof f.balance !== 'number' ||
              typeof f.moneyAmount !== 'number' ||
              typeof f.voucherType !== 'number' ||
              !f.voucherNo ||
              !isDateFormat(f.tradeTime),
          );
          if (listFilter.length > 0) throw `${sheetName} 表里的时间 ${listFilter.map((m) => m.tradeTime)} 的数据出错！`;
          if (excelArr.length === 0) throw '导入的数据为空！';
          logger.log(`银行账单文件 导入的数据 成功！共 ${excelArr.length} 个`);
          // 过滤掉相同的数据
          // 2. 找出 Excel 中最早和最晚的交易时间
          const times = excelArr.map((m) => new Date(m.tradeTime).getTime());
          const minTime = new Date(Math.min(...times));
          const maxTime = new Date(Math.max(...times));
          // 3. 只查询这个时间范围内的数据（利用数据库索引）
          const find = await this.bankModel.find({
            tradeTime: {
              $gte: minTime,
              $lte: maxTime,
            },
          });
          const result: ApiBankUpload[] = twoArrForTimeSameFilter(excelArr, find, 'tradeTime', ['voucherType', 'voucherNo', 'moneyAmount', 'incomeOrPay']);
          if (result.length === 0) throw '导入的数据全部和数据库的相同！';
          // 对数据进行排序，排序优先级（交易时间）
          result.sort(function (a, b) {
            return b.tradeTime > a.tradeTime ? -1 : 1;
          });
          logger.log(`银行账单 导入数据处理 成功！共 ${result.length} 个`);
          return result;
        })
        // 对数据进行批量处理
        .then(async (list) => {
          const total = list.length;
          const listSlice = list.slice(0, size);
          const billUploadList = await this.billUploadService.getDataByBillUploadType(billUploadTypeEnum.bank);
          logger.log(`银行账单 查询账单导入配置 成功！共 ${billUploadList.length} 个`);
          // 处理每项数据
          const formatBillUploadItem = (m: ApiBankUpload) => {
            const item = { ...m };
            const codeIt = { ...m };
            for (let i = 0; i < billUploadList.length; i++) {
              const f = billUploadList[i];
              // 提取 code 中所有 item.xxx 属性名并去重，判断是否都为字符串类型，如果不是，并且为空，那么给它赋值
              const itemProps = [...new Set([...f.code.matchAll(/item\.(\w+)/g)].map((m) => m[1]))];
              itemProps.forEach((prop) => {
                if (typeof codeIt[prop] !== 'string' && !codeIt[prop]) {
                  codeIt[prop] = '';
                }
              });
              // if (!itemProps.every((prop) => typeof item[prop] === 'string')) continue;
              // 判断是否赋值
              let runResult: any;
              try {
                runResult = runCode(f.code, { item: codeIt, isAssignment: false });
              } catch (err) {
                throw `规则执行失败 [规则ID: ${f._id}, handleType: ${f.handleType}, billType: ${f.billType}, billMethod: ${f.billMethod}, codeIt: ${JSON.stringify(codeIt)}], 错误: ${err}`;
              }
              const isAssignment = runResult.isAssignment;
              if (isAssignment) {
                if (f.handleType === 'inflowOrOutflow') {
                  // 存在则不再次赋值
                  if (!item.inflowOrOutflow) {
                    item.inflowOrOutflow = f.inflowOrOutflow;
                  }
                  continue;
                } else if (isAssignment && f.handleType === 'billType') {
                  // 存在则不再次赋值
                  if (!item.billType) {
                    item.billType = f.billType;
                  }
                  continue;
                }
              }
            }
            return item;
          };
          const result = listSlice.map((m) => {
            return formatBillUploadItem(m);
          });
          logger.log(`银行账单导入${total}个`);
          // 保存文件到 api_store_dir/bank-upload/{billMethod}/
          if (!existsSync(BANK_UPLOAD_DIR)) mkdirSync(BANK_UPLOAD_DIR, { recursive: true });
          const selectBillMethod = Number(billMethod);
          const bankMap = bankExcelCellMap[selectBillMethod];
          const billMethodDir = join(BANK_UPLOAD_DIR);
          if (!existsSync(billMethodDir)) mkdirSync(billMethodDir, { recursive: true });
          const saveFileName = `${bankMap.sheetName}.xlsx`;
          const existingFiles = readdirSync(billMethodDir).filter((f) => f.startsWith(bankMap.sheetName));
          existingFiles.forEach((f) => unlinkSync(join(billMethodDir, f)));
          writeFileSync(join(billMethodDir, saveFileName), file.buffer);
          logger.log(`报错文件保存成功！路径: ${join(billMethodDir, saveFileName)}`);
          return {
            code: ApiCode.SUCCESS,
            result: {
              total,
              list: result,
            },
            message: '导入成功！',
          };
        })
        // 返回错误
        .catch((err) => {
          logger.error(`银行账单导入 失败! ${err}`);
          return {
            code: ApiCode.ERROR,
            message: `${err}` || '导入失败！',
          };
        })
    );
  }

  /**
   * @description: 下载银行账单模版文件（按银行）
   * @param {Response} res
   * @param {number} billMethod 银行方式(1-工商 2-农业 3-建设 4-民生 5-招商)
   * @return {IResponse | void}
   */
  public downloadFile(res: Response, billMethod?: number): void {
    const selectBillMethod = Number(billMethod);
    const bankMap = bankExcelCellMap[selectBillMethod];
    if (!bankMap) {
      res.status(404).json({ code: ApiCode.ERROR, message: '请先选择银行方式！' });
      return;
    }
    const filePath = join(BANK_UPLOAD_DIR, `${bankMap.sheetName}.xlsx`);
    logger.log(`filePath: ${filePath}`);
    if (!existsSync(filePath)) {
      res.status(404).json({ code: ApiCode.ERROR, message: '文件不存在！' });
      return;
    }
    res.download(filePath, `${bankMap.typeName}_${getTimeStamp()}.xlsx`); // 第二个参数指定下载文件名
  }

  /**
   * @description: 批量新增银行账单
   * @param {string} userId
   * @param {CreateBankBatchDto} createBankBatchDto
   * @return {Promise<IResponse>}
   */
  public batchSave(userId: string, createBankBatchDto: CreateBankBatchDto): Promise<IResponse> {
    return (
      Promise.resolve({ userId, body: createBankBatchDto })
        // 添加
        .then(async ({ userId, body }) => {
          const { batches } = body;
          // 过滤掉相同的数据
          const find = await this.bankModel.find();
          const filterArr = twoArrForTimeSameFilter(batches, find, 'tradeTime', ['voucherType', 'voucherNo', 'moneyAmount', 'incomeOrPay']);
          if (filterArr.length === 0) throw '新增的数据全部和数据库的相同！';
          await this.bankModel.create(
            ...filterArr.map((m) => ({
              ...m,
              tradeTime: new Date(m.tradeTime),
              userId,
            })),
          );
          return {
            code: ApiCode.SUCCESS,
            message: '添加成功！',
          };
        })
        // 返回错误
        .catch((err) => {
          logger.error(`批量新增银行账单 失败! ${err}`);
          return {
            code: ApiCode.ERROR,
            message: `${err}` || '添加失败！',
          };
        })
    );
  }

  /**
   * @description: 条件并分页获取银行账单
   * @param {string} userId
   * @param {PageBankDto} body
   * @return {Promise<IResponse>}
   */
  public findPage(userId: string, body: PageBankDto): Promise<IResponse> {
    return (
      Promise.resolve({ userId, body })
        // 分页查询
        .then(async ({ userId, body }) => {
          const { size, current, tradeTime, tradeOtherPerson, inflowOrOutflow, billType, billMethod } = body;
          const { limit, skip } = PaginateHandle(size, current);
          const findData: FilterQuery<Bank> = { userId };
          if (tradeTime) {
            // 筛选当天的数据
            const startTime = format(new Date(tradeTime), `yyyy-MM-dd 00:00:00`);
            const endTime = format(new Date(tradeTime), `yyyy-MM-dd 23:59:59`);
            findData.tradeTime = { $gte: startTime, $lte: endTime };
          }
          if (tradeOtherPerson) findData.$or = [{ tradeOtherPerson: { $regex: tradeOtherPerson } }, { tradeOtherPersonRemarks: { $regex: tradeOtherPerson } }];
          if (inflowOrOutflow) findData.inflowOrOutflow = inflowOrOutflow;
          if (billType) findData.billType = billType;
          if (billMethod) findData.billMethod = billMethod;
          const total = await this.bankModel.find(findData).count();
          const findArr = await this.bankModel.find(findData).sort({ tradeTime: -1 }).limit(limit).skip(skip);
          const list: ApiBankItem[] = findArr.map(
            ({
              _id,
              userId,
              tradeTime,
              tradeType,
              billMethod,
              voucherType,
              voucherNo,
              tradeOtherPerson,
              tradeOtherPersonAccount,
              tradeOtherPersonRemarks,
              incomeOrPay,
              moneyAmount,
              balance,
              otherCost,
              inflowOrOutflow,
              billStatement,
              place,
              billType,
            }) => ({
              bankId: _id,
              userId,
              tradeTime: nowDateFun(tradeTime),
              tradeType,
              billMethod: billMethod,
              voucherType,
              voucherNo,
              tradeOtherPerson,
              tradeOtherPersonAccount,
              tradeOtherPersonRemarks,
              incomeOrPay,
              moneyAmount,
              balance,
              otherCost,
              inflowOrOutflow,
              billStatement,
              place,
              billType,
            }),
          );
          return {
            code: ApiCode.SUCCESS,
            result: { current, list, size, total },
            message: '查询成功！',
          };
        })
        // 返回错误
        .catch((err) => {
          logger.error(`条件并分页获取银行账单 失败! ${err}`);
          return {
            code: ApiCode.ERROR,
            message: `${err}` || '查询失败！',
          };
        })
    );
  }

  /**
   * @description: 修改银行账单
   * @param {UpdateBankDto} body
   * @return {Promise<IResponse>}
   */
  public update(body: UpdateBankDto): Promise<IResponse> {
    return (
      Promise.resolve({ body })
        .then(async ({ body }) => {
          const { bankId, tradeOtherPersonRemarks, inflowOrOutflow, billStatement, place, billType, otherCost } = body;
          await this.bankModel.updateOne({ _id: bankId }, { tradeOtherPersonRemarks, inflowOrOutflow, billStatement, place, billType, otherCost });
          return {
            code: ApiCode.SUCCESS,
            message: '修改成功！',
          };
        })
        // 返回错误
        .catch((err) => {
          logger.error(`修改银行账单 失败! ${err}`);
          return {
            code: ApiCode.ERROR,
            message: `${err}` || '修改失败！',
          };
        })
    );
  }

  /**
   * @description: 根据交易时间范围查询全部银行账单
   * @param {string} userId
   * @param {string} startTime?
   * @param {string} endTime?
   * @return {Promise<ApiBank[]>}
   */
  public findModelAll(userId: string, startTime?: string, endTime?: string): Promise<ApiBank[]> {
    return (
      Promise.resolve()
        .then(async () => {
          const findData: FilterQuery<Bank> = { userId };
          if (startTime && endTime) findData.tradeTime = { $gte: startTime, $lte: endTime };
          const list = await this.bankModel.find(findData).sort({ tradeTime: 1 }).lean();
          return list.map((m) => ({
            ...m,
            tradeTime: nowDateFun(m.tradeTime),
          }));
        })
        // 返回错误
        .catch((err) => {
          logger.error(`根据交易时间范围查询全部银行账单 失败! ${err}`);
          return err;
        })
    );
  }

  /**
   * @description: 批量删除银行账单的数据
   * @param {batchRemoveDto} body
   * @return {Promise<IResponse>}
   */
  public batchRemove(body: batchRemoveDto): Promise<IResponse> {
    return (
      Promise.resolve(body)
        .then(async ({ bankIdArr }) => {
          await this.bankModel.deleteMany({ _id: { $in: bankIdArr } });
          return {
            code: ApiCode.SUCCESS,
            message: '删除成功！',
          };
        })
        // 返回错误
        .catch((err) => {
          logger.error(`批量删除银行账单的数据 失败! ${err}`);
          return {
            code: ApiCode.ERROR,
            message: `${err}` || '删除失败！',
          };
        })
    );
  }

  /**
   * @description: 删除银行账单的数据
   * @param {string} bankId
   * @return {Promise<IResponse>}
   */
  public remove(bankId: string): Promise<IResponse> {
    return (
      Promise.resolve(bankId)
        .then(async (bankId) => {
          await this.bankModel.deleteOne({ _id: bankId });
          return {
            code: ApiCode.SUCCESS,
            message: '删除成功！',
          };
        })
        // 返回错误
        .catch((err) => {
          logger.error(`删除银行账单的数据 失败! ${err}`);
          return {
            code: ApiCode.ERROR,
            message: `${err}` || '删除失败！',
          };
        })
    );
  }

  /**
   * @description: 获取文章数据库信息
   * @return {Promise<Bank>}
   */
  public findAllToData(): Promise<Bank> {
    return (
      Promise.resolve()
        // 分页查询
        .then(async () => {
          const list = await this.bankModel.find();
          return list;
        })
        // 返回错误
        .catch((err) => {
          logger.error(`获取文章数据库信息 失败! ${err}`);
          return err;
        })
    );
  }
}
