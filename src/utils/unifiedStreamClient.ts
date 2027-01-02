type StreamListener = (event: MessageEvent) => void;

let sharedSource: EventSource | null = null;
let subscriberCount = 0;
const listenersByEvent = new Map<string, Set<StreamListener>>();

function dispatchToListeners(eventName: string, ev: MessageEvent): void {
  const set = listenersByEvent.get(eventName);
  if (!set) return;
  for (const fn of set) {
    try {
      fn(ev);
    } catch {
      // Isolate individual listener errors
    }
  }
}

const attachedEvents = new Set<string>();

function ensureEventBound(source: EventSource, eventName: string): void {
  if (attachedEvents.has(eventName)) return;
  attachedEvents.add(eventName);
  source.addEventListener(eventName, (ev) => {
    dispatchToListeners(eventName, ev as MessageEvent);
  });
}

function acquireSource(): EventSource | null {
  if (typeof EventSource === 'undefined') return null;
  if (!sharedSource) {
    sharedSource = new EventSource('/api/unified-server/stream');
    attachedEvents.clear();
    for (const eventName of listenersByEvent.keys()) {
      ensureEventBound(sharedSource, eventName);
    }
  }
  return sharedSource;
}

/**
 * Shares a single HTTP/1.1 SSE connection to /api/unified-server/stream across
 * all dashboard panels so the browser's 6-connection-per-origin pool is never exhausted.
 */
export function subscribeUnifiedStream(
  eventName: string,
  handler: StreamListener
): () => void {
  let set = listenersByEvent.get(eventName);
  if (!set) {
    set = new Set();
    listenersByEvent.set(eventName, set);
  }
  set.add(handler);
  subscriberCount += 1;

  const source = acquireSource();
  if (source) {
    ensureEventBound(source, eventName);
  }

  let closed = false;
  return () => {
    if (closed) return;
    closed = true;
    const current = listenersByEvent.get(eventName);
    current?.delete(handler);
    subscriberCount = Math.max(0, subscriberCount - 1);
    if (subscriberCount === 0 && sharedSource) {
      sharedSource.close();
      sharedSource = null;
      attachedEvents.clear();
    }
  };
}
