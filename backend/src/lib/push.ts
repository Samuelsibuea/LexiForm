import * as webpush from 'web-push';
import { config } from '../config';
import { getPushSubscriptions, savePushSubscription, removePushSubscription } from './db';
import logger from './logger';

let configured = false;

export function initPush(): void {
  if (!config.vapidPublicKey || !config.vapidPrivateKey) {
    configured = false;
    logger.warn('VAPID keys not set — push notifications disabled');
    return;
  }
  webpush.setVapidDetails(config.vapidSubject, config.vapidPublicKey, config.vapidPrivateKey);
  configured = true;
  logger.info('web-push configured');
}

export function isPushConfigured(): boolean {
  return configured;
}

export function subscribe(userId: string, subscription: {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}): void {
  savePushSubscription({
    userId,
    endpoint: subscription.endpoint,
    keysP256dh: subscription.keys.p256dh,
    keysAuth: subscription.keys.auth,
  });
  logger.info({ userId, endpoint: subscription.endpoint }, 'push subscription saved');
}

export function unsubscribe(userId: string, endpoint: string): void {
  removePushSubscription(userId, endpoint);
  logger.info({ userId, endpoint }, 'push subscription removed');
}

export async function sendNotification(userId: string, payload: {
  title: string;
  body: string;
  url?: string;
}): Promise<{ sent: number; failed: number }> {
  if (!configured) {
    throw new Error('PUSH_NOT_CONFIGURED');
  }
  const subs = getPushSubscriptions(userId);
  let sent = 0;
  let failed = 0;

  const message = JSON.stringify(payload);

  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.keys_p256dh, auth: sub.keys_auth },
        },
        message,
      );
      sent++;
    } catch (e: any) {
      failed++;
      // 410/404 → subscription expired, remove
      if (e.statusCode === 410 || e.statusCode === 404) {
        removePushSubscription(userId, sub.endpoint);
        logger.info({ endpoint: sub.endpoint }, 'expired push subscription removed');
      } else {
        logger.error({ err: e.message, statusCode: e.statusCode }, 'push send failed');
      }
    }
  }
  return { sent, failed };
}
