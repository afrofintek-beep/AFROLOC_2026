import type {LeafletEventHandlerFnMap} from 'leaflet';
import {LayersControl,TileLayer,ZoomControl} from 'react-leaflet';
import {t} from './i18n';

export function AddressMapLayers({tileEvents}:{tileEvents?:LeafletEventHandlerFnMap}) {
 return <>
  <ZoomControl zoomInTitle={t('Aproximar')} zoomOutTitle={t('Afastar')}/>
  <LayersControl position="topright" collapsed={false}>
   <LayersControl.BaseLayer checked name={t('Mapa')}>
    <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} eventHandlers={tileEvents}
     attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'/>
   </LayersControl.BaseLayer>
   <LayersControl.BaseLayer name={t('Satélite')}>
    <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" maxZoom={19} eventHandlers={tileEvents}
     attribution="Tiles &copy; Esri — Esri, Maxar, Earthstar Geographics, GIS User Community"/>
   </LayersControl.BaseLayer>
  </LayersControl>
 </>;
}
