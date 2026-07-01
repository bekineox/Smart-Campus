import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { DomainException } from '../../domain';

/**
 * Standard error response envelope returned by the API.
 *
 * The `code` field is machine-readable (e.g. 'ISSUE_NOT_FOUND')
 * while `message` is human-readable (e.g. 'Issue with ID abc not found').
 */
interface ErrorResponseBody {
  statusCode: number;
  code: string;
  message: string;
  timestamp: string;
  path: string;
}

/**
 * Global Exception Filter
 *
 * Catches ALL exceptions and normalizes them into a consistent JSON envelope.
 * Three tiers of handling:
 *
 * 1. DomainException     → Maps to the statusCode declared in the exception itself.
 * 2. NestJS HttpException  → Delegates to NestJS's built-in handling (400, 404, etc.).
 * 3. Unknown errors        → 500 Internal Server Error + server-side logging.
 *
 * Usage: Registered in bootstrap() via app.useGlobalFilters()
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const ctx = host.switchToHttp();
    const request = ctx.getRequest();
    const response = ctx.getResponse();

    let statusCode: number;
    let code: string;
    let message: string;

    if (exception instanceof DomainException) {
      // Tier 1: Domain exception — map to the HTTP code it carries
      statusCode = exception.statusCode;
      code = exception.code;
      message = exception.message;
    } else if (exception instanceof HttpException) {
      // Tier 2: NestJS built-in HTTP exceptions
      statusCode = exception.getStatus();
      code = HttpStatus[statusCode] ?? 'HTTP_ERROR';
      const responseBody = exception.getResponse();
      const responseMessage =
        typeof responseBody === 'string'
          ? responseBody
          : (responseBody as Record<string, unknown>)?.message ??
            exception.message;
      message = typeof responseMessage === 'string' ? responseMessage : String(responseMessage);
    } else {
      // Tier 3: Unknown / unexpected runtime errors
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      code = 'INTERNAL_SERVER_ERROR';
      message = 'An unexpected error occurred';

      // Log full details for debugging — never leak to client
      this.logger.error(
        `Unhandled exception: ${(exception as Error)?.message ?? 'Unknown error'}`,
        (exception as Error)?.stack ?? 'No stack trace',
      );
    }

    const errorBody: ErrorResponseBody = {
      statusCode,
      code,
      message,
      timestamp: new Date().toISOString(),
      path: (request as any)?.url ?? httpAdapter.getRequestUrl(request) ?? '',
    };

    httpAdapter.reply(response, errorBody, statusCode);
  }
}
