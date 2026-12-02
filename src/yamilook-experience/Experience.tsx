import {t,locale} from './i18n';
import {useEffect,useRef,useState,type MouseEvent} from 'react';
import {request,YAMILOOK_ORIGIN} from './bridge';
import {OwnerMap} from './OwnerMap';
import {AddressDetails} from './AddressDetails';
import {TemporaryAddressMap,type AddressPoint} from './TemporaryAddressMap';
type Address={id:string;label:string;code:string;neighborhood:string;status:string;expires_at:string;review_note?:string;is_own?:boolean};
type Division={level:number;code:string;name:string;parent_code:string|null};
const statuses:Record<string,string>={pending:'A aguardar revisão local da Yamilook',approved:'Revisto pela Yamilook',rejected:'Revisão local não aprovada',closed:'Encerrado'};
export function YamilookExperience(){
 const [addresses,setAddresses]=useState<Address[]>([]),[queue,setQueue]=useState<Address[]>([]),[divisions,setDivisions]=useState<Division[]>([]),[canReview,setCanReview]=useState(false);
 const [message,setMessage]=useState(''),[busy,setBusy]=useState(false),[map,setMap]=useState(''),[consent,setConsent]=useState(false),[point,setPoint]=useState<AddressPoint|null>(null);
 const [choosingPoint,setChoosingPoint]=useState(false);
 const choosePointButton=useRef<HTMLButtonElement>(null);
 const [view,setView]=useState<'addresses'|'review'>('addresses');
 useEffect(()=>{const receive=(e:MessageEvent)=>{
  if(e.origin!==YAMILOOK_ORIGIN||e.source!==window.parent||e.data?.type!=='yamilook-afroloc-navigation')return;
  if(e.data.action==='addresses'){setMap('');setView('addresses')}
  if(e.data.action==='map'&&typeof e.data.id==='string'&&/^[a-zA-Z0-9-]{1,64}$/.test(e.data.id)){setMap(e.data.id);setView('addresses')}
 };window.addEventListener('message',receive);return()=>window.removeEventListener('message',receive)},[]);
 const [form,setForm]=useState({label:t('Casa'),province:'',municipality:'',commune:'',neighborhood:''});
 const attempt=useRef<{id:string;payload:string}|null>(null),alive=useRef(true);
 const load=async()=>{const d=await request('list');if(alive.current){setAddresses(d.addresses);setCanReview(d.canReview)}};
 const run=async(fn:()=>Promise<void>)=>{if(busy)return;setBusy(true);setMessage('');try{await fn()}catch(e){setMessage((e as Error).message)}finally{if(alive.current)setBusy(false)}};
 useEffect(()=>{alive.current=true;void run(async()=>{const d=await request('catalog');if(alive.current)setDivisions(d.divisions);await load()});return()=>{alive.current=false}},[]);
 const change=(field:string,value:string)=>setForm(f=>({...f,[field]:value,...(field==='province'?{municipality:'',commune:''}:field==='municipality'?{commune:''}:{})}));
 const communeOptions=divisions.filter(d=>d.level===3&&d.parent_code===form.municipality);
 function create(event:MouseEvent<HTMLButtonElement>) {
  // The embedded experience uses the Yamilook bridge inside a sandbox without allow-forms.
  if(choosingPoint||!point||!consent||!event.currentTarget.form?.reportValidity())return;
  void run(async()=>{
   const data={...form,...point,consent};
   const payload=JSON.stringify(data);
   if(attempt.current?.payload!==payload)attempt.current={id:crypto.randomUUID(),payload};
   await request('create',{...data,id:attempt.current.id});
   attempt.current=null;
   setPoint(null);
   setConsent(false);
   await load();
   setMessage('Endereço guardado na sua conta. A revisão não constitui certificação de residência.');
  });
 }
 function closePicker() {
  setChoosingPoint(false);
  choosePointButton.current?.focus();
 }
 function locate() {
  if(!navigator.geolocation){setMessage('Localização indisponível.');return;}
  setBusy(true);
  setMessage('');
  navigator.geolocation.getCurrentPosition(({coords})=>{
   setPoint({latitude:coords.latitude,longitude:coords.longitude});
   setChoosingPoint(false);
   setBusy(false);
  },()=>{
   setMessage('Permita a localização e tente novamente.');
   setBusy(false);
  },{enableHighAccuracy:true,maximumAge:0,timeout:20000});
 }
 if(window.parent===window)return <main className="xp"><section className="xp-card"><h1>{t("O meu endereço AFROLOC")}</h1><p>{t("Entre com a sua conta Yamilook para criar e recuperar os seus endereços.")}</p><a href={YAMILOOK_ORIGIN+'/afroloc?lang='+locale()}>{t("Entrar pela Yamilook")}</a></section></main>;
 return <div className="xp xp-address-manager" lang={locale()} dir={locale()==='ar'?'rtl':'ltr'}><header className="xp-header"><strong>AFROLOC</strong><span>{t("Gestão de endereços")}</span></header><main>
 <div className="xp-address-tools"><h1>{t(view==='review'?'Revisão de endereços':'Os meus endereços')}</h1><button disabled={busy} onClick={()=>void run(load)}>{t("Actualizar a lista")}</button></div>
 {message&&<p role="status">{t(message)}</p>}
 {view==='review'&&<button onClick={()=>{setMap('');setView('addresses')}}>{t("Voltar aos meus endereços")}</button>}
 {map?<OwnerMap id={map} onClose={()=>setMap('')}/>:view==='addresses'&&addresses.map(a=><article className="xp-card" key={a.id}><p className="xp-badge">{t("Endereço temporário · Finalidade não indicada")}</p><h2>{a.label}</h2><p className="xp-code">{a.code}</p><AddressDetails code={a.code} neighborhood={a.neighborhood} divisions={divisions}/><p>{t("Revisão local:")} {t(statuses[a.status]||'Estado não confirmado')}</p><p>{Number.isFinite(Date.parse(a.expires_at))?t(Date.parse(a.expires_at)<=Date.now()?'Este endereço temporário expirou em {{date}} (hora de Angola).':'Este endereço temporário expira em {{date}} (hora de Angola).',{date:new Date(a.expires_at).toLocaleString(locale(),{timeZone:'Africa/Luanda'})}):t('Validade do endereço temporário não confirmada.')}</p><p>{t("Este prazo refere-se ao endereço temporário. As autorizações de acesso têm prazos próprios.")}</p>{a.review_note&&<p>{t("Nota da revisão local:")} {a.review_note}</p>}{a.status!=='closed'&&Date.parse(a.expires_at)>Date.now()&&<><button onClick={()=>setMap(a.id)}>{t("Ver o meu endereço no mapa NJILA")}</button><details><summary>{t("Gerir endereço")}</summary><button disabled={busy} onClick={()=>void run(async()=>{await request('close',{id:a.id});await load()})}>{t("Encerrar endereço")}</button></details></>}<p>{t("A criação e a revisão local não certificam residência.")}</p></article>)}
 {!map&&view==='addresses'&&<details className="xp-card"><summary>{t("Adicionar endereço temporário")}</summary><form><label>{t("Nome do local")}<input required maxLength={120} value={form.label} onChange={e=>change('label',e.target.value)}/></label>
 {([['province','Província',1,null],['municipality','Município',2,form.province],['commune','Comuna',3,form.municipality]] as const).map(([key,label,level,parent])=><label key={key}>{t(label)}<select required={key!=='commune'||communeOptions.length>0} disabled={!divisions.length||(level>1&&!parent)||(key==='commune'&&!communeOptions.length)} value={form[key]} onChange={e=>change(key,e.target.value)}><option value="">{key==='commune'&&form.municipality&&!communeOptions.length?t('Sem comunas'):t('Seleccione')}</option>{divisions.filter(d=>d.level===level&&(level===1||d.parent_code===parent)).map(d=><option key={d.code} value={d.code}>{d.name}</option>)}</select></label>)}
 <label>{t("Bairro / zona")}<input required maxLength={120} value={form.neighborhood} onChange={e=>change('neighborhood',e.target.value)}/></label>
 <div className="xp-location-buttons">
  <button type="button" disabled={busy||choosingPoint} onClick={locate}>{t(point?'Actualizar localização':'Usar a minha localização')}</button>
  <button ref={choosePointButton} type="button" disabled={busy} aria-expanded={choosingPoint}
   aria-controls={choosingPoint?'xp-temporary-address-map':undefined}
   onClick={()=>{setMessage('');setChoosingPoint(!choosingPoint)}}>{t('Escolher no mapa')}</button>
 </div>
 {choosingPoint?<TemporaryAddressMap point={point} inLuanda={form.province==='AO-LDA'}
  onCancel={closePicker} onConfirm={location=>{setPoint(location);closePicker()}}/>:
  <p role="status">{t(point?'Localização registada.':'Use a sua localização ou escolha o ponto no mapa.')}</p>}
 <label className="xp-check"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/>{t("Autorizo guardar este endereço temporário na minha conta e a revisão pelos responsáveis autorizados da Yamilook.")}</label><button type="button" disabled={busy||choosingPoint||!point||!consent} onClick={create}>{t("Criar endereço")}</button></form><p>{t("Até três endereços activos, com validade de 30 dias. Não substituem a certificação oficial de residência.")}</p></details>}
 {!map&&view==='addresses'&&<details className="xp-card"><summary>{t("Sobre estes endereços")}</summary><p>{t("Um endereço temporário não altera a sua residência principal. A criação e a revisão local não certificam residência.")}</p></details>}
 {!map&&view==='addresses'&&canReview&&<details className="xp-card"><summary>{t("Área administrativa")}</summary><p>{t("Acesso reservado à revisão de pedidos.")}</p><button onClick={()=>setView('review')}>{t("Área administrativa · Revisão de endereços")}</button></details>}
 {!map&&view==='review'&&canReview&&<section className="xp-card"><h2>{t("Revisão de endereços")}</h2><button disabled={busy} onClick={()=>void run(async()=>setQueue((await request('queue')).addresses))}>{t("Consultar pedidos pendentes")}</button>{queue.map(a=><Review key={a.id} address={a} busy={busy} onReview={(decision,note)=>void run(async()=>{await request('review',{id:a.id,decision,note,confirmed:true});setQueue((await request('queue')).addresses);await load()})}/>)}</section>}
 </main><footer>AFROLOC · Yamilook · NJILA</footer></div>;
}
function Review({address:a,busy,onReview}:{address:Address;busy:boolean;onReview:(decision:string,note:string)=>void}){
 const [note,setNote]=useState(''),[confirmed,setConfirmed]=useState(false);
 return <article><h3>{a.label}</h3><p>{a.code} · {a.neighborhood}</p>{a.is_own?<p>{t("Outro responsável terá de rever o seu pedido.")}</p>:<><label>{t("Fundamentação")}<textarea minLength={3} maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label><label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{t("Confirmei a ligação do titular ao local. Esta revisão não emite um certificado de residência.")}</label>{[['approved','Aprovar revisão'],['rejected','Rejeitar']].map(([decision,label])=><button key={decision} disabled={busy||!confirmed||note.trim().length<3} onClick={()=>onReview(decision,note)}>{t(label)}</button>)}</>}</article>;
}
