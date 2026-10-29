import { useEffect, useState } from 'react';
import { api } from '../lib/api';

type Row = {label:string;sessions:number;users:number;views:number};
type Breakdown = {rows:Row[];thresholded:boolean};
type Report = {configured:boolean;totals?:Row;timeline?:Breakdown;gender?:Breakdown|null;age?:Breakdown|null;updatedAt?:string};
const periods = [{id:'day',label:'Hoy'},{id:'week',label:'Últimos 7 días'},{id:'month',label:'Últimos 30 días'},{id:'year',label:'Últimos 365 días'}];
const number = (value:number) => value.toLocaleString('es');
const label = (value:string) => ({male:'Masculino',female:'Femenino',unknown:'Desconocido','(not set)':'Sin datos'} as Record<string,string>)[value]||value;

function Demographics({title,data}:{title:string;data?:Breakdown|null}) {
  return <section className="bg-white border border-blue-100 rounded-2xl p-5">
    <h4 className="font-bold text-brand-navy mb-4">{title}</h4>
    {!data ? <p className="text-sm text-slate-500">Google no proporcionó este informe. Revisa Google Signals y los permisos de la propiedad.</p> : !data.rows.length ? <p className="text-sm text-slate-500">Todavía no hay datos demográficos disponibles.</p> : <ul className="space-y-3">{data.rows.map(row=><li key={row.label} className="flex justify-between gap-4 text-sm"><span>{label(row.label)}</span><span className="font-bold text-brand-blue">{number(row.users)} usuarios</span></li>)}</ul>}
    {data?.thresholded && <p className="text-xs text-slate-500 mt-4">Google aplica límites de privacidad; algunos datos pueden estar ocultos.</p>}
  </section>;
}

export function AnalyticsDashboard() {
  const [period,setPeriod]=useState('week');
  const [report,setReport]=useState<Report|null>(null);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(true);
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let active=true;
    setLoading(true);setError('');setReport(null);
    api<Report>(`admin/analytics?period=${period}`).then(data=>{if(active)setReport(data);}).catch(err=>{if(active)setError(err.message);}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[period,refresh]);
  const max=Math.max(1,...(report?.timeline?.rows||[]).map(row=>row.sessions));
  const dateLabel=(value:string)=>value.length===6?`${value.slice(4)}/${value.slice(0,4)}`:`${value.slice(6)}/${value.slice(4,6)}/${value.slice(0,4)}`;
  return <div className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h3 className="text-xl font-extrabold text-brand-navy">Visitas a la web</h3><p className="text-sm text-slate-500 mt-1">Informes de Google Analytics · G-KVSCGGE2JC</p></div><button type="button" onClick={()=>setRefresh(value=>value+1)} disabled={loading} className="text-sm font-bold text-brand-blue disabled:opacity-50">Actualizar</button></div>
    <div className="flex flex-wrap gap-2" aria-label="Período del informe">{periods.map(item=><button type="button" key={item.id} onClick={()=>setPeriod(item.id)} aria-pressed={period===item.id} className={`px-4 py-2 rounded-xl text-sm font-bold ${period===item.id?'bg-brand-blue text-white':'bg-white border border-blue-100 text-brand-navy'}`}>{item.label}</button>)}</div>
    {loading && <p role="status" className="text-slate-500">Consultando Analytics…</p>}
    {error && <p role="alert" className="bg-white border border-blue-100 rounded-xl p-4 text-sm">{error}</p>}
    {report && !report.configured && <div className="bg-white border border-blue-100 rounded-2xl p-6 space-y-3"><h4 className="font-bold text-brand-navy">Pendiente de conectar los informes</h4><p className="text-sm text-slate-600">El tag está instalado. Para consultar visitas aquí, falta configurar el ID numérico de la propiedad GA4 y una cuenta de servicio con permiso Lector.</p><a href="https://analytics.google.com/" target="_blank" rel="noreferrer" className="inline-block text-brand-blue font-bold text-sm">Abrir Google Analytics ↗</a><p className="text-xs text-slate-500">Edad y género dependen de Google Signals y los límites de privacidad. No se estiman datos que Google no proporciona.</p></div>}
    {report?.configured && <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{[{key:'sessions',name:'Visitas (sesiones)'},{key:'users',name:'Usuarios'},{key:'views',name:'Páginas vistas'}].map(item=><div key={item.key} className="bg-white border border-blue-100 rounded-2xl p-5"><p className="text-sm text-slate-500">{item.name}</p><p className="text-3xl font-extrabold text-brand-navy mt-2">{number(report.totals?.[item.key as keyof Pick<Row,'sessions'|'users'|'views'>]||0)}</p></div>)}</div>
      <section className="bg-white border border-blue-100 rounded-2xl p-5"><h4 className="font-bold text-brand-navy mb-4">Visitas {period==='year'?'por mes':'por día'}</h4>{!report.timeline?.rows.length?<p className="text-sm text-slate-500">Sin visitas registradas en este período.</p>:<div className="space-y-2 max-h-80 overflow-y-auto">{report.timeline.rows.map(row=><div key={row.label} className="flex items-center gap-3 text-xs"><span className="w-20 shrink-0 text-slate-500">{dateLabel(row.label)}</span><div className="flex-1 h-5 bg-blue-50 rounded"><div className="bg-brand-blue h-full rounded" style={{width:`${row.sessions/max*100}%`}} /></div><span className="w-12 text-right font-bold text-brand-navy">{number(row.sessions)}</span></div>)}</div>}</section>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><Demographics title="Género" data={report.gender}/><Demographics title="Edad" data={report.age}/></div>
      <p className="text-xs text-slate-500">Datos procesados por Google Analytics; pueden llegar con retraso. Consultado: {new Date(report.updatedAt!).toLocaleString('es')}.</p>
    </>}
  </div>;
}
