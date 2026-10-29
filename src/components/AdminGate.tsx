import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export function AdminGate({children,onClose}:{children:React.ReactNode,onClose:()=>void}) {
  const [authenticated,setAuthenticated]=useState(false);
  const [password,setPassword]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{api('admin/session').then(data=>setAuthenticated(data.authenticated)).catch(e=>setError(e.message));},[]);
  if(authenticated) return <>{children}</>;
  return <div className="fixed inset-0 z-50 bg-brand-navy/70 backdrop-blur flex items-center justify-center p-5" role="dialog" aria-modal="true" aria-label="Acceso de administrador">
    <form className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl" onSubmit={async event=>{
      event.preventDefault();setBusy(true);setError('');
      try {await api('admin/login','POST',{password});setPassword('');setAuthenticated(true);window.dispatchEvent(new Event('rae-refresh'));}
      catch(e:any){setError(e.message);}finally{setBusy(false);}
    }}>
      <div className="flex justify-between items-center mb-5"><h2 className="text-xl font-bold text-brand-navy">Panel de administrador</h2><button type="button" onClick={onClose} aria-label="Cerrar">✕</button></div>
      <label className="block font-semibold mb-2" htmlFor="admin-password">Contraseña</label>
      <input id="admin-password" type="password" autoComplete="current-password" autoFocus required value={password} onChange={e=>setPassword(e.target.value)} className="w-full rounded-xl border border-blue-200 px-4 py-3" />
      {error && <p role="alert" className="text-red-700 mt-3 text-sm">{error}</p>}
      <button disabled={busy} className="mt-5 bg-brand-blue text-white font-bold px-5 py-3 rounded-xl w-full">{busy?'Comprobando…':'Entrar al panel'}</button>
    </form>
  </div>;
}
