import { createElement, useEffect, useRef, useState } from 'react';

import { type MapEvent, mapHtml, type MapState } from './html';

export type { MapState, Pin } from './html';

/** Browser version, used while developing. Phones use MapView.tsx. */
export function MapView({ state, onPin, onMove }: { state: MapState; onPin?: (id: number) => void; onMove?: (lat: number, lng: number) => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const handlers = useRef({ onPin, onMove });
  useEffect(() => {
    handlers.current = { onPin, onMove };
  });
  useEffect(() => {
    const listen = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || !e.data?.kailashMap) return;
      const event = JSON.parse(e.data.kailashMap) as MapEvent;
      if (event.type === 'ready') setReady(true);
      else if (event.type === 'pin') handlers.current.onPin?.(event.id);
      else handlers.current.onMove?.(event.lat, event.lng);
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, []);
  const json = JSON.stringify(state);
  useEffect(() => {
    if (ready) frame.current?.contentWindow?.postMessage({ kailashState: JSON.parse(json) }, '*');
  }, [ready, json]);
  return createElement('iframe', { ref: frame, srcDoc: mapHtml, title: 'Map', style: { border: 0, width: '100%', height: '100%', flex: 1 } });
}
