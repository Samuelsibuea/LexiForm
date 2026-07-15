/**
 * Analytics event tracking — placeholder for Plausible/Umami/PostHog
 * Replace window.plausible / window.umami with actual provider when ready.
 */

export type AnalyticsEvent =
  | 'quiz_generated'
  | 'quiz_started'
  | 'quiz_completed'
  | 'quiz_shared'
  | 'question_answered'
  | 'theme_toggled'
  | 'auth_login'
  | 'auth_register'
  | 'push_subscribed'
  | 'push_unsubscribed'
  | 'quiz_generated_topic'
  | 'quiz_generated_pdf';

interface EventProperties {
  [key: string]: string | number | boolean | undefined;
}

export function trackEvent(event: AnalyticsEvent, properties?: EventProperties): void {
  // Plausible
  if (typeof window !== 'undefined' && 'plausible' in window) {
    (window as unknown as { plausible: (e: string, props?: EventProperties) => void }).plausible(
      event,
      properties
    );
  }

  // Umami
  if (typeof window !== 'undefined' && 'umami' in window) {
    (window as unknown as { umami: { track: (e: string, props?: EventProperties) => void } }).umami.track(
      event,
      properties
    );
  }

  // Console log for development
  if (process.env.NODE_ENV === 'development') {
    console.debug(`[analytics] ${event}`, properties);
  }
}
