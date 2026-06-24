import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';

/**
 * Recursively escapes HTML entities in all string fields of an object
 * to prevent XSS attacks when user input is later rendered in the UI.
 *
 * Usage: apply at controller level or per-method with @UsePipes(SanitizeHtmlPipe)
 */
@Injectable()
export class SanitizeHtmlPipe implements PipeTransform {
  private readonly escapeMap: Record<string, string> = {
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
  };

  private escapeHtml(str: string): string {
    return str.replace(/[<>&"']/g, (char) => this.escapeMap[char]);
  }

  private sanitize(value: unknown): unknown {
    if (typeof value === 'string') {
      return this.escapeHtml(value);
    }
    if (Array.isArray(value)) {
      return value.map((item) => this.sanitize(item));
    }
    if (value !== null && typeof value === 'object') {
      const sanitized: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(value)) {
        sanitized[key] = this.sanitize(val);
      }
      return sanitized;
    }
    return value;
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  transform(value: unknown, _metadata: ArgumentMetadata) {
    return this.sanitize(value);
  }
}
