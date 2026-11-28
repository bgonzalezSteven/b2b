import type { Request } from 'express';

/**
 * Creates a Passport JWT extractor that reads a token from a named cookie.
 */
export function extractCookieFromRequest(cookieName: string) {
  return (req: Request): string | null => {
    const cookies = req?.cookies as
      Record<string, string | undefined> | undefined;
    return cookies?.[cookieName] ?? null;
  };
}
