import { color } from '../theme';
import { leafletCss, leafletJs } from './leaflet.gen';

export interface Pin { id: number; lat: number; lng: number; label: string }
export interface MapState {
  center: { lat: number; lng: number };
  zoom: number;
  pins: Pin[];
  selected?: number | null;
  /** The pin stays in the middle and the map moves under it. */
  picking?: boolean;
  accuracyM?: number | null;
  me?: { lat: number; lng: number } | null;
}
export type MapEvent = { type: 'ready' } | { type: 'pin'; id: number } | { type: 'move'; lat: number; lng: number };

/** The page posts events out, and takes a whole new state through window.apply(state). */
export const mapHtml = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>${leafletCss}
html,body,#m{height:100%;margin:0;background:#e9ecf4;font-family:system-ui,sans-serif}
.p{background:#fff;color:${color.indigo};border:1.5px solid ${color.indigo};border-radius:16px;font-weight:700;font-size:13px;padding:4px 9px;white-space:nowrap;transform:translate(-50%,-50%);display:inline-block;box-shadow:0 2px 6px rgba(16,26,71,.25)}
.p.on{background:${color.indigo};color:#fff}
.c{position:absolute;left:50%;top:50%;width:36px;height:44px;margin:-42px 0 0 -18px;z-index:900;pointer-events:none;display:none}
.leaflet-control-attribution{font-size:10px}</style></head><body><div id="m"></div>
<svg class="c" id="c" viewBox="0 0 36 44"><path d="M18 43C18 43 33 27 33 16A15 15 0 0 0 3 16C3 27 18 43 18 43Z" fill="${color.saffron}" stroke="#fff" stroke-width="2"/><circle cx="18" cy="16" r="5.5" fill="#fff"/></svg>
<script>${leafletJs}</script><script>
var post=function(e){var s=JSON.stringify(e);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(s);else parent.postMessage({kailashMap:s},'*')};
var map=L.map('m',{zoomControl:false}),group=L.layerGroup().addTo(map),ring=null,meDot=null,picking=false,last='',fromUser=false,busy=false;
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap',referrerPolicy:'strict-origin-when-cross-origin'}).addTo(map);
map.on('dragstart zoomstart',function(){if(!busy)fromUser=true});
map.on('moveend',function(){if(picking&&fromUser){fromUser=false;var c=map.getCenter();last=c.lat+','+c.lng;post({type:'move',lat:c.lat,lng:c.lng})}});
window.apply=function(s){busy=true;picking=!!s.picking;document.getElementById('c').style.display=picking?'block':'none';
var k=s.center.lat+','+s.center.lng;if(k!==last){last=k;fromUser=false;map.setView([s.center.lat,s.center.lng],s.zoom,{animate:false})}
fromUser=false;busy=false;
group.clearLayers();s.pins.forEach(function(p){var d=document.createElement('div');d.className='p'+(p.id===s.selected?' on':'');d.textContent=p.label;
L.marker([p.lat,p.lng],{icon:L.divIcon({html:d,className:'',iconSize:[0,0]}),zIndexOffset:p.id===s.selected?999:0}).on('click',function(){post({type:'pin',id:p.id})}).addTo(group)});
if(ring){ring.remove();ring=null}if(s.accuracyM)ring=L.circle([s.center.lat,s.center.lng],{radius:s.accuracyM,color:'${color.royal}',weight:1,fillOpacity:.12}).addTo(map);
if(meDot){meDot.remove();meDot=null}if(s.me)meDot=L.circleMarker([s.me.lat,s.me.lng],{radius:7,color:'#fff',weight:2,fillColor:'${color.royal}',fillOpacity:1}).addTo(map)};
window.addEventListener('message',function(e){if(e.data&&e.data.kailashState)window.apply(e.data.kailashState)});
post({type:'ready'});
</script></body></html>`;
