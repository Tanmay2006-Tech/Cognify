type EventLevel = 'info' | 'warn' | 'error';

export interface TelemetryEvent {
  name: string;
  level?: EventLevel;
  userId?: string | null;
  requestId?: string;
  metadata?: Record<string, unknown>;
}

export function createRequestId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function trackEvent(event: TelemetryEvent) {
  const payload = {
    ts: new Date().toISOString(),
    name: event.name,
    level: event.level ?? 'info',
    userId: event.userId ?? null,
    requestId: event.requestId ?? null,
    metadata: event.metadata ?? {},
  };

  if (payload.level === 'error') {
    console.error('[telemetry]', JSON.stringify(payload));
    return;
  }

  if (payload.level === 'warn') {
    console.warn('[telemetry]', JSON.stringify(payload));
    return;
  }

  console.info('[telemetry]', JSON.stringify(payload));
}
