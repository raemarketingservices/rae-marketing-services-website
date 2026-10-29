import { useState } from 'react';
import { api } from '../lib/api';

export function InviteUser() {
  const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);
  return <form className="p-5 border border-blue-100 rounded-2xl bg-blue-50 space-y-4" onSubmit={async event=>{
    event.preventDefault();const form=event.currentTarget;setBusy(true);setMessage('');
    try {const result=await api('businesses/invite','POST',Object.fromEntries(new FormData(form)));setMessage(result.emailStatus==='sent'?'Invitación temporal enviada.':'Usuario creado. No se pudo enviar el correo; verifica Resend.');form.reset();window.dispatchEvent(new Event('rae-refresh'));}
    catch(e:any){setMessage(e.message);}finally{setBusy(false);}
  }}><h4 className="font-bold text-brand-navy">Invitar un cliente</h4><p className="text-sm text-slate-600">Recibirá un usuario y un enlace temporal para elegir su contraseña en Clerk.</p><div className="grid md:grid-cols-3 gap-3">{[['name','Negocio'],['ownerName','Nombre del cliente'],['email','Email']].map(([name,label])=><label key={name} className="text-xs font-semibold">{label}<input name={name} type={name==='email'?'email':'text'} required maxLength={100} className="w-full mt-1 border border-blue-200 rounded-lg p-3 bg-white"/></label>)}</div><button disabled={busy} className="bg-brand-blue text-white font-bold text-sm rounded-xl px-5 py-3">{busy?'Enviando…':'Crear y enviar invitación'}</button>{message&&<p role="status" className="text-sm text-brand-navy">{message}</p>}</form>;
}
