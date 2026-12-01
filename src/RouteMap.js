import React from 'react';
import { View, Platform } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors } from './theme';

// Approximate centre points for each neighbourhood (lat, lng).
export const coords = {
  Asokoro: [9.0333, 7.5303],
  'Central Area': [9.0579, 7.4951],
  Garki: [9.0300, 7.4900],
  Gwarinpa: [9.1105, 7.4035],
  Jabi: [9.0764, 7.4208],
  Kubwa: [9.1530, 7.3236],
  Lokogoma: [8.9720, 7.4560],
  Lugbe: [8.9830, 7.3860],
  Maitama: [9.0950, 7.4930],
  Utako: [9.0680, 7.4400],
  Wuse: [9.0700, 7.4700],
  'Wuse 2': [9.0800, 7.4700],
};

// OpenStreetMap tiles via Leaflet: no API key needed. Straight line between the
// two areas is a visual aid only, not a driving route.
function html(origin, destination) {
  const a = coords[origin];
  const b = coords[destination];
  const pts = [a, b].filter(Boolean);
  const data = JSON.stringify({ pts, names: [origin, destination] });
  return `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css">
<style>html,body,#m{height:100%;margin:0}</style></head><body><div id="m"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
<script>
var d=${data};
var map=L.map('m',{zoomControl:true}).setView([9.0579,7.4951],11);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
var cols=['${colors.ink}','${colors.ochreDark}'];
d.pts.forEach(function(p,i){
  L.circleMarker(p,{radius:9,color:'#fff',weight:2,fillColor:cols[i],fillOpacity:1}).addTo(map).bindTooltip(d.names[i],{permanent:true,direction:'top'});
});
if(d.pts.length==2){L.polyline(d.pts,{color:'${colors.indigo}',weight:3,dashArray:'6 8'}).addTo(map);map.fitBounds(d.pts,{padding:[40,40]});}
else if(d.pts.length==1){map.setView(d.pts[0],13);}
</script></body></html>`;
}

const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

// Google Maps JavaScript API (needs "Maps JavaScript API" enabled; the driving
// route additionally needs "Directions API" and falls back to a straight line).
function googleHtml(origin, destination) {
  const pts = [coords[origin], coords[destination]].filter(Boolean);
  const data = JSON.stringify({ pts: pts.map(([lat, lng]) => ({ lat, lng })), names: [origin, destination] });
  return `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body,#m{height:100%;margin:0}</style></head><body><div id="m"></div>
<script>
var d=${data};
function init(){
  var map=new google.maps.Map(document.getElementById('m'),{center:{lat:9.0579,lng:7.4951},zoom:11,streetViewControl:false,mapTypeControl:false});
  var bounds=new google.maps.LatLngBounds();
  d.pts.forEach(function(p,i){
    new google.maps.Marker({position:p,map:map,label:i?'B':'A',title:d.names[i]});
    bounds.extend(p);
  });
  if(d.pts.length==2){
    var line=new google.maps.Polyline({path:d.pts,map:map,strokeColor:'${colors.indigo}',strokeWeight:3});
    new google.maps.DirectionsService().route({origin:d.pts[0],destination:d.pts[1],travelMode:'DRIVING'},function(r,s){
      if(s==='OK'){line.setMap(null);new google.maps.DirectionsRenderer({map:map,directions:r,suppressMarkers:true,polylineOptions:{strokeColor:'${colors.indigo}'}});}
    });
    map.fitBounds(bounds,60);
  } else if(d.pts.length==1){map.setCenter(d.pts[0]);map.setZoom(13);}
}
</script>
<script async src="https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(GOOGLE_KEY || '')}&callback=init"></script>
</body></html>`;
}

export function RouteMap({ origin, destination, height = 220 }) {
  // Google Maps when EXPO_PUBLIC_GOOGLE_MAPS_API_KEY is set, otherwise OpenStreetMap.
  const src = GOOGLE_KEY ? googleHtml(origin, destination) : html(origin, destination);
  const label = `Map of ${origin || 'start'} to ${destination || 'destination'}`;
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={{ height, borderRadius: 16, overflow: 'hidden', borderWidth: 1.5, borderColor: colors.line, backgroundColor: '#EBE6D6' }}
    >
      {Platform.OS === 'web' ? (
        React.createElement('iframe', {
          title: label, srcDoc: src,
          style: { border: 0, width: '100%', height: '100%' },
        })
      ) : (
        <WebView originWhitelist={['*']} source={{ html: src }} style={{ flex: 1 }} scrollEnabled={false} />
      )}
    </View>
  );
}
