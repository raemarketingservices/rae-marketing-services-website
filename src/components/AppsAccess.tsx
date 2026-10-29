import { SignIn, SignUp, UserButton, useAuth, useSignIn } from '@clerk/react';
import { useEffect, useRef, useState } from 'react';
import { useSite } from '../context/SiteContext';
import { api } from '../lib/api';

export function AppsAccess({initialMode='login',redirectToProfile=true}:{initialMode?:'login'|'register';redirectToProfile?:boolean}) {
  const {isLoaded,isSignedIn,getToken}=useAuth();
  const {signIn}=useSignIn();
  const {activeBusiness}=useSite();
  const [mode,setMode]=useState(initialMode);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [submitted,setSubmitted]=useState(false);
  const ticketStarted=useRef(false);
  useEffect(()=>{
    if(isLoaded && isSignedIn && redirectToProfile && location.pathname!=='/perfil') location.assign('/perfil');
  },[isLoaded,isSignedIn,redirectToProfile]);
  useEffect(()=>{
    const ticket=new URLSearchParams(location.search).get('ticket');
    if(ticket && signIn && !isSignedIn && !ticketStarted.current) {
      ticketStarted.current=true;
      signIn.ticket({ticket}).then(async result=>{
        if(result.error) throw result.error;
        if(signIn.status==='complete') await signIn.finalize();
        history.replaceState({},'',location.pathname);
      }).catch(()=>{setError('El enlace temporal venció o ya fue utilizado. Entra con tu contraseña.');history.replaceState({},'',location.pathname);});
    }
  },[signIn,isSignedIn]);
  if(!isLoaded) return <p role="status" className="p-6 text-center text-slate-500">Cargando tu cuenta…</p>;
  if(!isSignedIn) return <div className="p-6 flex flex-col items-center gap-5">
    <div className="flex gap-3"><button className="px-4 py-2 rounded-full border border-blue-200 text-brand-blue" onClick={()=>setMode('login')}>Iniciar sesión</button><button className="px-4 py-2 rounded-full bg-brand-blue text-white" onClick={()=>setMode('register')}>Crear cuenta</button></div>
    <p className="max-w-md text-center text-slate-600">Entra con Google o con tu correo y contraseña. Irás directamente a tu perfil; el acceso a las aplicaciones requiere aprobación de RAE.</p>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {mode==='register'?<SignUp appearance={{options:{socialButtonsVariant:'blockButton'}}} routing="hash" signInUrl="/apps" forceRedirectUrl="/perfil" />:<SignIn appearance={{options:{socialButtonsVariant:'blockButton'}}} routing="hash" signUpUrl="/apps?registro=1" forceRedirectUrl="/perfil" />}
  </div>;
  const approved=activeBusiness && (activeBusiness.status==='active' || (activeBusiness.status==='trial' && Date.parse(activeBusiness.trialEndsAt)>Date.now()));
  if(approved) return <div className="max-w-lg mx-auto p-6 space-y-5"><div className="flex justify-between"><h2 className="text-xl font-bold text-brand-navy">Tu acceso está listo</h2><UserButton/></div><p>{activeBusiness.name}{activeBusiness.status==='trial' && ` · Prueba hasta ${new Date(activeBusiness.trialEndsAt).toLocaleDateString('es')}`}</p><a href="/portal" className="inline-block px-6 py-3 rounded-full bg-brand-blue text-white font-bold">Entrar a mis aplicaciones</a></div>;
  return <div className="max-w-lg mx-auto p-6 space-y-5">
    <div className="flex items-center justify-between"><h2 className="text-xl font-bold text-brand-navy">Tu acceso a RAE Apps</h2><UserButton /></div>
    {activeBusiness || submitted ? <div className="p-6 bg-blue-50 border border-blue-100 rounded-2xl"><h3 className="font-bold text-brand-navy">{activeBusiness?.status==='suspended'?'Acceso suspendido':activeBusiness?.status==='trial'?'Período de prueba vencido':'Solicitud pendiente de aprobación'}</h3><p className="mt-2">El administrador revisará tu negocio y asignará las aplicaciones y los días de prueba. Recibirás un correo cuando tu acceso esté listo.</p></div> :
      <form className="space-y-4" onSubmit={async event=>{
        event.preventDefault();setBusy(true);setError('');
        const values=Object.fromEntries(new FormData(event.currentTarget));
        try {await api('businesses/register','POST',values,await getToken());setSubmitted(true);window.dispatchEvent(new Event('rae-refresh'));}
        catch(e:any){setError(e.message);}finally{setBusy(false);}
      }}>
        <p className="text-slate-600">Completa la solicitud para habilitar la facturación de tu negocio.</p>
        {[["name","Nombre del negocio",true],["ownerName","Tu nombre",true],["rnc","RNC",false],["whatsapp","Teléfono",false]].map(([name,label,required])=><label key={String(name)} className="block text-sm font-semibold">{label}<input name={String(name)} required={Boolean(required)} maxLength={100} className="mt-1 w-full border border-blue-200 rounded-xl px-4 py-3" /></label>)}
        <button disabled={busy} className="w-full bg-brand-blue text-white rounded-xl px-4 py-3 font-bold">{busy?'Enviando…':'Solicitar acceso a Facturación'}</button>
      </form>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
  </div>;
}
