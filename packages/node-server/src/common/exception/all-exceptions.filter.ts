import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { sendError } from './send-error';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    // 防御：万一 HttpException 漏到这里，不要硬盖成 500
    if (exception instanceof HttpException) {
      const res = exception.getResponse();
      const raw =
        typeof res === 'string' ? res : Array.isArray((res as any)?.message) ? (res as any).message.join('，') : ((res as any)?.message ?? exception.message);
      return sendError(host, exception.getStatus(), raw);
    }

    const message = exception instanceof Error ? exception.message : String(exception);
    this.logger.error(message, exception instanceof Error ? exception.stack : undefined);

    return sendError(host, HttpStatus.INTERNAL_SERVER_ERROR, '服务器内部错误');
  }
}
