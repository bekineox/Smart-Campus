import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Response } from 'express';
import { ZodError } from 'zod';
import { isDatabaseConnectionError } from '../utils/db-errors';
import { UploadValidationError } from '../utils/upload-validation';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        response.status(status).json({ message: body });
        return;
      }
      response.status(status).json(body);
      return;
    }

    if (exception instanceof ZodError) {
      const firstMessage = exception.issues[0]?.message ?? 'Validation failed';
      response.status(HttpStatus.BAD_REQUEST).json({
        message: firstMessage,
        errors: exception.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
      return;
    }

    if (exception instanceof UploadValidationError) {
      response.status(exception.status).json({ message: exception.message });
      return;
    }

    if (isDatabaseConnectionError(exception)) {
      response.status(HttpStatus.SERVICE_UNAVAILABLE).json({
        message: 'Service temporarily unavailable. Please verify database connectivity.',
      });
      return;
    }

    console.error('Unhandled backend exception:', exception);
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      message: 'Internal server error',
    });
  }
}
