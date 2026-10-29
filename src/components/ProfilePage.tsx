import { UserProfile, useUser } from '@clerk/react';
import { AppsAccess } from './AppsAccess';

export function ProfilePage() {
  const {isLoaded,isSignedIn,user}=useUser();
  return <main id="main-content" className="bg-blue-50/40 pt-32 pb-20 px-6 min-h-screen">
    <div className="max-w-6xl mx-auto">
      <h1 className="text-3xl font-extrabold text-brand-navy">Mi perfil</h1>
      <p className="mt-3 mb-8 text-slate-600">{isSignedIn?`Hola${user.firstName?`, ${user.firstName}`:''}. Gestiona tu cuenta y tu acceso a RAE Apps.`:'Inicia sesión para acceder a tu perfil.'}</p>
      {!isLoaded?<p role="status">Cargando tu cuenta…</p>:isSignedIn?<>
        <div className="grid xl:grid-cols-[1fr_340px] gap-6 items-start">
          <UserProfile routing="hash" appearance={{elements:{rootBox:'w-full',cardBox:'w-full max-w-full'}}}/>
          <aside className="bg-white border border-blue-100 rounded-2xl"><AppsAccess redirectToProfile={false}/></aside>
        </div>
      </>:<AppsAccess redirectToProfile={false}/>}
    </div>
  </main>;
}
