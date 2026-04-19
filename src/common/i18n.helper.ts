export interface BilingualMessage {
  en: string;
  rw: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: BilingualMessage;
  data?: T;
}

export function buildResponse<T>(
  success: boolean,
  en: string,
  rw: string,
  data?: T,
): ApiResponse<T> {
  return {
    success,
    message: { en, rw },
    ...(data !== undefined && { data }),
  };
}
