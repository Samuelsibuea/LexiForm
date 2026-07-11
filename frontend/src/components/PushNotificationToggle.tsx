'use client';

import React, { useState, useEffect } from 'react';
import { useQuizStore } from '../store/quizStore';
import { subscribePush, unsubscribePush } from '../lib/api';
import { useToast } from './Toast';
import { Bell, BellOff, Loader2 } from 'lucide-react';

export function PushNotificationToggle() {
  const { user } = useQuizStore();
  const { showToast } = useToast();
  const [supported] = useState(
    typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window
  );
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);

  useEffect(() => {
    let active = true;
    if (!supported) return;
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => {
        if (!active || !sub) return;
        setSubscribed(true);
        setSubscription(sub);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [supported]);

  const handleToggle = async () => {
    if (!user) {
      showToast('Please sign in to enable notifications', 'info');
      return;
    }
    if (!supported) {
      showToast('Push notifications not supported in this browser', 'error');
      return;
    }

    setLoading(true);

    try {
      if (subscribed && subscription) {
        await subscription.unsubscribe();
        await unsubscribePush(subscription.endpoint);
        setSubscribed(false);
        setSubscription(null);
        showToast('Notifications disabled', 'info');
      } else {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') {
          showToast('Notification permission denied', 'error');
          return;
        }

        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(
            'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U'
          ) as unknown as BufferSource,
        });

        const subJson = sub.toJSON();
        await subscribePush({
          endpoint: subJson.endpoint!,
          keys: {
            p256dh: subJson.keys!.p256dh!,
            auth: subJson.keys!.auth!,
          },
        });

        setSubscribed(true);
        setSubscription(sub);
        showToast('Notifications enabled!', 'success');
      }
    } catch {
      showToast('Failed to toggle notifications. VAPID key may not be configured.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="rounded-xl border p-4"
      style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-lg"
            style={{ background: subscribed ? 'var(--success-soft)' : 'var(--accent-soft)' }}
          >
            {subscribed ? (
              <Bell className="h-5 w-5" style={{ color: 'var(--success)' }} />
            ) : (
              <BellOff className="h-5 w-5" style={{ color: 'var(--accent)' }} />
            )}
          </div>
          <div>
            <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
              Push Notifications
            </div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {supported
                ? subscribed
                  ? 'You will receive quiz reminders and updates'
                  : 'Get notified when quizzes are shared with you'
                : 'Not supported in this browser'}
            </div>
          </div>
        </div>

        <button
          onClick={handleToggle}
          disabled={!supported || loading}
          className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-40"
          style={{ background: subscribed ? 'var(--success)' : 'var(--bg-tertiary)' }}
          role="switch"
          aria-checked={subscribed}
          aria-label="Toggle push notifications"
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              subscribed ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      {loading && (
        <div className="mt-2 flex items-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
          <Loader2 className="h-3 w-3 animate-spin" />
          Processing…
        </div>
      )}
    </div>
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
