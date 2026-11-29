import { ArgumentsHost } from '@nestjs/common';
import { checkCode, checkHttpLog, checkMessage } from './check-http';

/**
 * 统一出口：格式化响应 + 记录日志
 */
export function sendError(host: ArgumentsHost, status: number, rawMessage: string): void {
  const ctx = host.switchToHttp();
  const request = ctx.getRequest();
  const response = ctx.getResponse();

  const message = checkMessage(status, rawMessage);
  const code = checkCode(status);

  checkHttpLog(status, request.method, request.url, `${message} ${rawMessage}`);

  response.status(status).json({ code, message });
}
