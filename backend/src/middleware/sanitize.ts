import { Request, Response, NextFunction } from 'express';

/**
 * XSS sanitization middleware (NFR-05 / FR-10).
 * Strips ALL HTML tags + script/event handlers from `content` field.
 * We only need plain text — no HTML allowlist needed.
 */
export function sanitizeContent(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body.content === 'string') {
    let s = req.body.content;
    // Remove <script>...</script> blocks entirely
    s = s.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    // Remove <style>...</style> blocks
    s = s.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '');
    // Strip all remaining HTML tags
    s = s.replace(/<[^>]*>/g, '');
    // Decode common HTML entities to plain text
    s = s
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&#x27;/g, "'");
    // Remove null bytes and other control chars (except newline/tab)
    s = s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
    req.body.content = s.trim();
  }
  next();
}
