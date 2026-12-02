import {useEffect,useMemo,useState} from 'react';
import {MapContainer,useMapEvents} from 'react-leaflet';
import {AddressMapLayers} from './AddressMapLayers';
import {t} from './i18n';
import 'leaflet/dist/leaflet.css';

export type AddressPoint = {latitude:number; longitude:number};
type MapView = {point:AddressPoint; zoom:number};

const minimumSelectionZoom = 17;

function MapSelection({onChange}:{onChange:(view:MapView)=>void}) {
 const map=useMapEvents({
  click:({latlng})=>map.panTo(latlng,{animate:false}),
  moveend:()=>{
   const {lat,lng}=map.getCenter();
   onChange({point:{latitude:lat,longitude:lng},zoom:map.getZoom()});
  },
 });

 useEffect(()=>{
  map.attributionControl?.setPrefix('NJILA Maps');
  const container=map.getContainer();
  container.setAttribute('role','region');
  container.setAttribute('aria-label',t('Mapa NJILA para escolher a localização'));
  const observer=new ResizeObserver(()=>map.invalidateSize({pan:false,debounceMoveend:true}));
  observer.observe(container);
  return ()=>observer.disconnect();
 },[map]);

 return null;
}

export function TemporaryAddressMap({point,inLuanda,onConfirm,onCancel}:{
 point:AddressPoint|null;
 inLuanda:boolean;
 onConfirm:(point:AddressPoint)=>void;
 onCancel:()=>void;
}) {
 const [initial]=useState<MapView>(()=>point?{point,zoom:18}:inLuanda
  ?{point:{latitude:-8.839,longitude:13.289},zoom:12}
  :{point:{latitude:-12,longitude:18},zoom:6});
 const [view,setView]=useState(initial);
 const [tiles,setTiles]=useState<'loading'|'ready'|'error'>('loading');
 const tileEvents=useMemo(()=>({
  loading:()=>setTiles('loading'),
  tileload:()=>setTiles('ready'),
  tileerror:()=>setTiles(current=>current==='ready'?current:'error'),
 }),[]);
 const {latitude,longitude}=view.point;
 const inAngola=latitude>=-18.1&&latitude<=-4.3&&longitude>=11.3&&longitude<=24.1;
 const canConfirm=tiles==='ready'&&view.zoom>=minimumSelectionZoom&&inAngola;

 return <section id="xp-temporary-address-map" className="xp-temporary-map">
  <p>{t('Arraste o mapa ou toque num ponto para o colocar sob a mira.')}</p>
  <div className="xp-temporary-map-canvas">
   <MapContainer center={[initial.point.latitude,initial.point.longitude]} zoom={initial.zoom}
    minZoom={5} maxZoom={19} maxBounds={[[-19,10],[-3,25]]} maxBoundsViscosity={1}
    zoomControl={false} scrollWheelZoom={false} zoomAnimation={false}>
    <MapSelection onChange={setView}/>
    <AddressMapLayers tileEvents={tileEvents}/>
   </MapContainer>
   <span className="xp-temporary-map-crosshair" aria-hidden="true"/>
  </div>
  {!canConfirm&&<p role="status">{t(tiles==='error'?'Não foi possível carregar o mapa. Experimente a outra vista.':
   tiles==='loading'?'A carregar o mapa…':view.zoom<minimumSelectionZoom?
    'Aproxime o mapa para confirmar o ponto.':'Escolha um ponto em Angola.')}</p>}
  <div className="xp-location-buttons">
   <button type="button" onClick={onCancel}>{t('Cancelar')}</button>
   <button type="button" className="xp-primary" disabled={!canConfirm} onClick={()=>onConfirm(view.point)}>
    {t('Confirmar este ponto')}
   </button>
  </div>
 </section>;
}
