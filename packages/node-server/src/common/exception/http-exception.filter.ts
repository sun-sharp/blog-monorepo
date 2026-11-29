import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import { sendError } from './send-error';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost): void {
    const status = exception.getStatus();
    const res = exception.getResponse();

    // HttpException.getResponse() 可能是字符串，也可能是对象
    // ValidationPipe 抛出的 BadRequestException 里 message 是 string[]
    let rawMessage: string;
    if (typeof res === 'string') {
      rawMessage = res;
    } else {
      const msg = (res as any)?.message;
      if (Array.isArray(msg)) {
        rawMessage = msg.join('，');
      } else if (typeof msg === 'string') {
        rawMessage = msg;
      } else {
        rawMessage = exception.message;
      }
    }

    return sendError(host, status, rawMessage);
  }
}
