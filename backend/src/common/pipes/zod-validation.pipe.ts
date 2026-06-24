import { PipeTransform, BadRequestException } from '@nestjs/common';
import type { ZodSchema } from 'zod';

/**
 * NestJS pipe that validates incoming request body against a Zod schema.
 * Throws BadRequestException with the first validation error message on failure.
 *
 * Usage: @UsePipes(new ZodValidationPipe(MySchema))
 */
export class ZodValidationPipe implements PipeTransform {
  constructor(private schema: ZodSchema) {}

  transform(value: unknown) {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      const firstError = result.error.errors[0];
      throw new BadRequestException(
        firstError?.message || 'Validation failed',
      );
    }
    return result.data;
  }
}
