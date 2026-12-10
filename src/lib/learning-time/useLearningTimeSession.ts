'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useLearner } from '@/context/LearnerContext';
import {
  ActiveLearningSession,
  advanceActiveLearningSession,
  canAcquireOrHoldLease,
  createActiveLearningSession,
  LEARNING_CHANNEL_NAME,
  LEARNING_LEASE_STORAGE_KEY,
  LearningLease,
} from '@/lib/learning-time/tracker';
import type { LearningActivityType } from '@/types/curriculum';

const HEARTBEAT_INTERVAL_MS = 15_000;

function readLease(): LearningLease | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LEARNING_LEASE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LearningLease>;
    if (
      typeof parsed.tabId === 'string' &&
      typeof parsed.sessionId === 'string' &&
      typeof parsed.heartbeatAtMs === 'number'
    ) {
      return parsed as LearningLease;
    }
    return null;
  } catch {
    return null;
  }
}

function writeLease(lease: LearningLease | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!lease) {
      window.localStorage.removeItem(LEARNING_LEASE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(LEARNING_LEASE_STORAGE_KEY, JSON.stringify(lease));
    }
  } catch {
    // Ignore storage quota/blocked errors for ephemeral lease
  }
}

export function useLearningTimeSession(params: {
  enabled: boolean;
  defaultActivityType: LearningActivityType;
  bookId?: string;
  chapterId?: string;
  title?: string;
}) {
  const { enabled, defaultActivityType, bookId, chapterId, title } = params;
  const { hydrated, recordLearningTimeDelta } = useLearner();

  const tabIdRef = useRef<string>('');
  const sessionRef = useRef<ActiveLearningSession | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const flushSession = useCallback(
    (forcePause = false, releaseLease = false) => {
      const sess = sessionRef.current;
      if (!sess) return;
      const nowMs = Date.now();
      const visible =
        !forcePause &&
        (typeof document === 'undefined' || document.visibilityState === 'visible');

      const lease = readLease();
      const holdsLease = canAcquireOrHoldLease(lease, tabIdRef.current, nowMs, false);
      if (!holdsLease) {
        sessionRef.current = { ...sess, paused: true, lastAccountedMs: nowMs };
        return;
      }

      const { nextSession, deltaSeconds, dateKey } = advanceActiveLearningSession(
        sess,
        nowMs,
        visible
      );
      sessionRef.current = nextSession;
      if (deltaSeconds > 0) {
        recordLearningTimeDelta({
          session: nextSession,
          deltaSeconds,
          dateKey,
          endedAtMs: nowMs,
        });
      }

      if (releaseLease || nextSession.paused) {
        const cur = readLease();
        if (cur?.tabId === tabIdRef.current) {
          writeLease(null);
        }
      } else {
        writeLease({
          tabId: tabIdRef.current,
          sessionId: nextSession.id,
          heartbeatAtMs: nowMs,
        });
      }
    },
    [recordLearningTimeDelta]
  );

  const signalActivity = useCallback(
    (nextActivityType?: LearningActivityType) => {
      if (!enabled || !hydrated) return;
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      const nowMs = Date.now();

      // If activity type changed (e.g., reading -> coding/experiment/assessment), flush & switch cleanly
      if (
        sessionRef.current &&
        nextActivityType &&
        sessionRef.current.activityType !== nextActivityType
      ) {
        flushSession(true, false);
        sessionRef.current = createActiveLearningSession({
          id: `ls-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
          activityType: nextActivityType,
          bookId,
          chapterId,
          title,
          nowMs,
        });
      } else if (!sessionRef.current) {
        sessionRef.current = createActiveLearningSession({
          id: `ls-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
          activityType: nextActivityType ?? defaultActivityType,
          bookId,
          chapterId,
          title,
          nowMs,
        });
      } else if (sessionRef.current.paused) {
        sessionRef.current = {
          ...sessionRef.current,
          paused: false,
          lastInteractionMs: nowMs,
          lastAccountedMs: nowMs,
        };
      } else {
        sessionRef.current = {
          ...sessionRef.current,
          lastInteractionMs: nowMs,
        };
      }

      writeLease({
        tabId: tabIdRef.current,
        sessionId: sessionRef.current.id,
        heartbeatAtMs: nowMs,
      });
      try {
        channelRef.current?.postMessage({
          type: 'claim',
          tabId: tabIdRef.current,
          atMs: nowMs,
        });
      } catch {
        // Ignore closed channel
      }
    },
    [bookId, chapterId, defaultActivityType, enabled, flushSession, hydrated, title]
  );

  useEffect(() => {
    if (!enabled || !hydrated) return;
    if (!tabIdRef.current) {
      tabIdRef.current = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }
    const nowMs = Date.now();
    const isVisible = typeof document === 'undefined' || document.visibilityState === 'visible';
    const currentLease = readLease();
    const canStart = isVisible && canAcquireOrHoldLease(currentLease, tabIdRef.current, nowMs, false);

    const newSess = createActiveLearningSession({
      id: `ls-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
      activityType: defaultActivityType,
      bookId,
      chapterId,
      title,
      nowMs,
    });
    newSess.paused = !canStart;
    sessionRef.current = newSess;

    if (canStart) {
      writeLease({
        tabId: tabIdRef.current,
        sessionId: newSess.id,
        heartbeatAtMs: nowMs,
      });
    }

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        channel = new BroadcastChannel(LEARNING_CHANNEL_NAME);
        channelRef.current = channel;
        channel.onmessage = (ev) => {
          const data = ev.data as { type?: string; tabId?: string } | null;
          if (data?.type === 'claim' && data.tabId && data.tabId !== tabIdRef.current) {
            flushSession(true, false);
          }
        };
      } catch {
        channelRef.current = null;
      }
    }

    const onInteract = () => signalActivity();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushSession(true, true);
      } else {
        signalActivity();
      }
    };
    const onPageHide = () => flushSession(true, true);
    const onBeforeUnload = () => flushSession(true, true);

    window.addEventListener('pointerdown', onInteract, { passive: true });
    window.addEventListener('keydown', onInteract);
    window.addEventListener('scroll', onInteract, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onBeforeUnload);

    const timer = window.setInterval(() => {
      flushSession(false, false);
    }, HEARTBEAT_INTERVAL_MS);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pointerdown', onInteract);
      window.removeEventListener('keydown', onInteract);
      window.removeEventListener('scroll', onInteract);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
      flushSession(true, true);
      sessionRef.current = null;
      if (channel) {
        channel.close();
        channelRef.current = null;
      }
    };
  }, [bookId, chapterId, defaultActivityType, enabled, flushSession, hydrated, signalActivity, title]);

  return { signalActivity };
}
