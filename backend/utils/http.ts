export interface ControllerResult<T = unknown> {
  status: number;
  body: T;
  headers?: Record<string, string>;
  cookieAction?:
    | { type: 'set'; name: string; value: string; maxAge: number }
    | { type: 'clear'; name: string };
}

export function jsonResponse<T>(status: number, body: T): ControllerResult<T> {
  return { status, body };
}

export function errorResponse(status: number, error: string): ControllerResult<{ success: false; error: string }> {
  return {
    status,
    body: { success: false, error },
  };
}
