import { useAuth } from '@clerk/react';
import { useEffect,useState } from 'react';
import { api } from '../lib/api';

export function VaultFiles() {
  const {getToken}=useAuth();const [files,setFiles]=useState<{key:string,content_type:string}[]>([]);const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  useEffect(()=>{getToken().then(token=>api('files','GET',undefined,token)).then(setFiles).catch(e=>setError(e.message));},[getToken]);
  return <section className="bg-white border border-blue-100 rounded-2xl p-6 space-y-5"><h3 className="font-bold text-xl text-brand-navy">Tus archivos</h3><p className="text-sm text-slate-600">Documentos PDF e imágenes de hasta 10 MB. El acceso es privado para tu negocio.</p>
    <label className="block text-sm font-semibold">Subir archivo<input type="file" accept="application/pdf,image/png,image/jpeg,image/webp" disabled={busy} className="block mt-3 w-full" onChange={async event=>{
      const file=event.target.files?.[0];if(!file)return;setBusy(true);setError('');
      try {const form=new FormData();form.append('file',file);const token=await getToken();await api('files','POST',form,token);setFiles(await api('files','GET',undefined,token));}
      catch(e:any){setError(e.message);}finally{setBusy(false);event.target.value='';}
    }}/></label>
    {busy&&<p>Guardando…</p>}{error&&<p role="alert" className="text-red-700">{error}</p>}
    {!files.length&&!busy&&<p className="text-slate-500 text-sm">Todavía no has subido archivos.</p>}
    <ul className="space-y-2">{files.map(file=><li key={file.key}><button className="text-brand-blue text-sm underline" onClick={async()=>{
      try {const response=await fetch(`/api/files/${file.key}`,{headers:{Authorization:`Bearer ${await getToken()}`}});if(!response.ok)throw new Error('No se pudo descargar.');const url=URL.createObjectURL(await response.blob());const a=document.createElement('a');a.href=url;a.download=`${file.key.split('/').pop()}.${file.content_type==='application/pdf'?'pdf':file.content_type.split('/')[1]}`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e:any){setError(e.message);}
    }}>{file.content_type==='application/pdf'?'Documento PDF':'Imagen'} · {file.key.split('/').pop()?.slice(0,8)} ↓</button></li>)}</ul>
  </section>;
}
