import { HttpErrorResponse } from '@angular/common/http';
import { ApiErrorResponse } from '../../core/models/domain.models';

export interface ParsedApiError {
  message: string;
  fieldErrors: Record<string, string>;
  status: number;
}

/**
 * Extracts user-friendly error messages and per-field validation errors
 * from Spring Boot's GlobalExceptionHandler ErrorResponse payload.
 */
export function parseApiError(err: unknown, fallback = 'Operation failed. Please try again.'): ParsedApiError {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return {
        status: 0,
        message: 'Unable to reach the Spring Boot API at http://localhost:8080/api. Ensure the backend server is running.',
        fieldErrors: {}
      };
    }

    const body = err.error as ApiErrorResponse | string | null | undefined;
    if (body && typeof body === 'object') {
      const fieldErrors = body.fieldErrors ?? {};
      const fieldMessages = Object.values(fieldErrors);
      const baseMessage = body.message || body.error || fallback;
      const message = fieldMessages.length > 0 && !body.message
        ? fieldMessages.join(' ')
        : baseMessage;
      return {
        status: err.status,
        message,
        fieldErrors
      };
    }

    if (typeof body === 'string' && body.trim().length > 0) {
      return { status: err.status, message: body, fieldErrors: {} };
    }

    return {
      status: err.status,
      message: err.message || fallback,
      fieldErrors: {}
    };
  }

  return { status: -1, message: fallback, fieldErrors: {} };
}

export function badgeClass(value: string | null | undefined): string {
  if (!value) return '';
  return value.trim().toLowerCase().replace(/\s+/g, '-');
}
