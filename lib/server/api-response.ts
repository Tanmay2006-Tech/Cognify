import { NextResponse } from 'next/server';

export type ApiCode =
  | 'OK'
  | 'UNAUTHORIZED'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'INTERNAL_ERROR';

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ success: true, code: 'OK', data }, { status: 200, ...init });
}

export function created<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ success: true, code: 'OK', data }, { status: 201, ...init });
}

export function fail(code: ApiCode, message: string, status: number, details?: unknown) {
  return NextResponse.json(
    {
      success: false,
      code,
      error: message,
      ...(details ? { details } : {}),
    },
    { status }
  );
}

export function unauthorized(message = 'Unauthorized') {
  return fail('UNAUTHORIZED', message, 401);
}

export function notFound(message = 'Not found') {
  return fail('NOT_FOUND', message, 404);
}

export function internalError(message = 'Internal server error') {
  return fail('INTERNAL_ERROR', message, 500);
}
