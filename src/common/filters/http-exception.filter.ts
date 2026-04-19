import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: any = {
      en: 'Internal server error',
      rw: 'Ikibazo cya sisitemu. Ongera ugerageze.',
    };

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'object' && (res as any).message) {
        message = (res as any).message;
      } else if (typeof res === 'string') {
        message = { en: res, rw: res };
      } else {
        message = res;
      }
    } else if (exception instanceof Error) {
      message = { en: exception.message, rw: exception.message };
    }

    response.status(status).json({
      success: false,
      statusCode: status,
      message,
      timestamp: new Date().toISOString(),
    });
  }
}
