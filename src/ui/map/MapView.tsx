import Constants from 'expo-constants';
import { type ComponentType, type RefAttributes, useEffect, useRef, useState } from 'react';
import { WebView } from 'react-native-webview';
import type { AndroidWebViewProps } from 'react-native-webview/lib/WebViewTypes';

import { type MapEvent, mapHtml, type MapState } from './html';

export type { MapState, Pin } from './html';

/** The package's own prop type joins every platform and comes out empty, so it is narrowed to what both phones share. */
const Web = WebView as unknown as ComponentType<AndroidWebViewProps & RefAttributes<WebView>>;

/** OpenStreetMap, the same map source as the Kotlin apps. It needs no map key. */
export function MapView({ state, onPin, onMove }: { state: MapState; onPin?: (id: number) => void; onMove?: (lat: number, lng: number) => void }) {
  const view = useRef<WebView>(null);
  const [ready, setReady] = useState(false);
  const json = JSON.stringify(state);
  useEffect(() => {
    if (ready) view.current?.injectJavaScript(`window.apply(${json});true;`);
  }, [ready, json]);
  const appId = Constants.expoConfig?.android?.package ?? 'com.srrsmart.user';
  return (
    <Web
      ref={view}
      style={{ flex: 1, backgroundColor: '#e9ecf4' }}
      originWhitelist={['*']}
      source={{ html: mapHtml, baseUrl: `https://${appId}/` }}
      applicationNameForUserAgent={`${appId}/${Constants.expoConfig?.version ?? '2'}`}
      nestedScrollEnabled
      onMessage={(e) => {
        const event = JSON.parse(e.nativeEvent.data) as MapEvent;
        if (event.type === 'ready') setReady(true);
        else if (event.type === 'pin') onPin?.(event.id);
        else onMove?.(event.lat, event.lng);
      }}
    />
  );
}
