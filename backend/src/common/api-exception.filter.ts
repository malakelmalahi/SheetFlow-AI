import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

/**
 * Normalizes Multer file-size errors and unexpected HttpExceptions into docs/api.md error format
 * without leaking stack traces.
 */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();

      if (status === HttpStatus.PAYLOAD_TOO_LARGE) {
        response.status(HttpStatus.BAD_REQUEST).json({
          error: {
            code: 'FILE_TOO_LARGE',
            message: 'Uploaded CSV exceeds the 5 MB MVP file size limit.',
          },
        });
        return;
      }

      if (typeof body === 'object' && body !== null && 'error' in body) {
        response.status(status).json(body);
        return;
      }

      const msg =
        typeof body === 'string'
          ? body
          : ((body as { message?: string }).message ?? 'Request failed');

      response.status(status).json({
        error: {
          code: 'REQUEST_ERROR',
          message: Array.isArray(msg) ? msg.join('; ') : msg,
        },
      });
      return;
    }

    const err = exception as { code?: string };
    if (err?.code === 'LIMIT_FILE_SIZE') {
      response.status(HttpStatus.BAD_REQUEST).json({
        error: {
          code: 'FILE_TOO_LARGE',
          message: 'Uploaded CSV exceeds the 5 MB MVP file size limit.',
        },
      });
      return;
    }

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred.',
      },
    });
  }
}
