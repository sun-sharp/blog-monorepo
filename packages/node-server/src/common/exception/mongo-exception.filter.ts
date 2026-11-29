import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { MongoServerError } from 'mongodb';
import { sendError } from './send-error';

@Catch(MongoServerError)
export class MongoExceptionFilter implements ExceptionFilter {
  catch(exception: MongoServerError, host: ArgumentsHost): void {
    // 1) 唯一约束冲突（E11000）
    if (exception.code === 11000) {
      const fields = Object.keys(exception.keyPattern ?? {}).join(', ');
      return sendError(host, 409, `唯一约束冲突: ${fields} 组合已存在，重复为 ${JSON.stringify(exception.keyValue)}`);
    }

    // 2) 其他 Mongo 错误 → 500
    //    生产环境建议不要把 exception.message 直接暴露给客户端，
    //    这里只在日志里保留，对外返回通用文案
    return sendError(host, HttpStatus.INTERNAL_SERVER_ERROR, '数据库异常');
  }
}
