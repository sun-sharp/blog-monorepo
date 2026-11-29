// src/common/interceptors/response.interceptor.ts
import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiCode } from 'src/common/enums/api-code.enum'; // 按你的实际路径调整

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((data) => {
        // 如果 controller 已经手动返回了标准格式，则原样透传，避免二次包装
        if (data && typeof data === 'object' && 'code' in data && 'message' in data) {
          return data;
        } else if (data && typeof data === 'object' && 'status' in data && data.status === 'success') {
          return {
            code: ApiCode.SUCCESS,
            result: data,
            message: data.message ?? '接口处理成功！',
          };
        }
        // 否则自动包装成标准格式
        return {
          code: ApiCode.ERROR,
          result: data,
          message: data.message ?? '接口处理失败！',
        };
      }),
    );
  }
}
