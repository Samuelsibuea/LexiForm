import { config } from '../config';

jest.mock('web-push', () => ({
  setVapidDetails: jest.fn(),
  sendNotification: jest.fn(),
}));

import * as webpush from 'web-push';
import {
  initPush,
  isPushConfigured,
  subscribe,
  unsubscribe,
  sendNotification,
} from '../lib/push';
import { getPushSubscriptions } from '../lib/db';
import { v4 as uuidv4 } from 'uuid';

describe('push lib', () => {
  const origPub = config.vapidPublicKey;
  const origPriv = config.vapidPrivateKey;

  afterEach(() => {
    (config as any).vapidPublicKey = origPub;
    (config as any).vapidPrivateKey = origPriv;
    jest.clearAllMocks();
  });

  it('initPush no-op without keys', () => {
    (config as any).vapidPublicKey = '';
    (config as any).vapidPrivateKey = '';
    initPush();
    expect(isPushConfigured()).toBe(false);
  });

  it('initPush configures + subscribe/unsubscribe', () => {
    (config as any).vapidPublicKey = 'pub';
    (config as any).vapidPrivateKey = 'priv';
    initPush();
    expect(isPushConfigured()).toBe(true);
    expect(webpush.setVapidDetails).toHaveBeenCalled();

    // push_subscriptions.user_id may FK → users
    const { createUser } = require('../lib/db');
    const user = createUser({
      email: `pushlib-${Date.now()}@t.test`,
      passwordHash: 'h',
    });
    const userId = user.id;
    subscribe(userId, {
      endpoint: 'https://push.example/e1',
      keys: { p256dh: 'p', auth: 'a' },
    });
    expect(getPushSubscriptions(userId)).toHaveLength(1);
    unsubscribe(userId, 'https://push.example/e1');
    expect(getPushSubscriptions(userId)).toHaveLength(0);
  });

  it('sendNotification throws if not configured', async () => {
    (config as any).vapidPublicKey = '';
    (config as any).vapidPrivateKey = '';
    initPush(); // clears module-level configured flag when keys absent
    expect(isPushConfigured()).toBe(false);
    await expect(sendNotification(uuidv4(), { title: 't', body: 'b' })).rejects.toThrow(
      'PUSH_NOT_CONFIGURED',
    );
  });

  it('sendNotification success + 410 cleanup + other fail', async () => {
    (config as any).vapidPublicKey = 'pub';
    (config as any).vapidPrivateKey = 'priv';
    initPush();
    const { createUser } = require('../lib/db');
    const user = createUser({
      email: `pushsend-${Date.now()}@t.test`,
      passwordHash: 'h',
    });
    const userId = user.id;
    subscribe(userId, {
      endpoint: 'https://push.example/ok',
      keys: { p256dh: 'p', auth: 'a' },
    });
    subscribe(userId, {
      endpoint: 'https://push.example/gone',
      keys: { p256dh: 'p2', auth: 'a2' },
    });
    subscribe(userId, {
      endpoint: 'https://push.example/fail',
      keys: { p256dh: 'p3', auth: 'a3' },
    });

    (webpush.sendNotification as jest.Mock)
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(Object.assign(new Error('gone'), { statusCode: 410 }))
      .mockRejectedValueOnce(Object.assign(new Error('boom'), { statusCode: 500 }));

    const r = await sendNotification(userId, { title: 'T', body: 'B' });
    expect(r.sent).toBe(1);
    expect(r.failed).toBe(2);
    // 410 removed
    const remaining = getPushSubscriptions(userId).map((s) => s.endpoint);
    expect(remaining).not.toContain('https://push.example/gone');
  });
});
