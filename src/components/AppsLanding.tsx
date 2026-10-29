import { Receipt, Package, BarChart3, FolderLock, ArrowRight, CheckCircle2 } from 'lucide-react';
import { AppsAccess } from './AppsAccess';

export function AppsLanding({onOpenPortal}:{onOpenPortal:()=>void}) {
  return <main id="main-content" className="bg-white pt-32 pb-20">
    <section className="max-w-7xl mx-auto px-6 grid lg:grid-cols-2 gap-12 items-center">
      <div><span className="inline-block px-4 py-2 rounded-full bg-blue-50 text-brand-blue font-bold text-sm">RAE APPS · TU NEGOCIO EN UN SOLO LUGAR</span><h1 className="mt-6 text-4xl md:text-5xl font-extrabold text-brand-navy leading-tight">Menos tareas.<br/><span className="text-brand-blue">Más control de tu negocio.</span></h1><p className="mt-6 text-lg text-slate-600">Factura, organiza tus productos y consulta tus resultados con herramientas creadas para tus operaciones diarias.</p><button onClick={onOpenPortal} className="mt-7 px-7 py-4 bg-brand-blue text-white rounded-full font-bold inline-flex gap-2 items-center">Abrir mis aplicaciones <ArrowRight size={18}/></button><p className="mt-4 text-sm text-slate-500">Registro gratuito. Acceso y período de prueba sujetos a aprobación.</p></div>
      <div className="rounded-3xl p-8 bg-blue-50 border border-blue-100"><p className="font-bold text-brand-blue uppercase text-xs tracking-widest">Así comienzas</p>{['Entra con Google o crea tu cuenta con correo','Solicita acceso para tu negocio','RAE aprueba las apps y los días de prueba','Recibe tu acceso temporal por correo'].map((line,index)=><div key={line} className="flex gap-4 items-center mt-6"><span className="bg-white text-brand-blue rounded-full w-9 h-9 flex items-center justify-center font-bold shrink-0">{index+1}</span><p className="font-semibold text-brand-navy">{line}</p></div>)}</div>
    </section>
    <section className="max-w-7xl mx-auto px-6 py-16"><h2 className="text-3xl font-bold text-brand-navy mb-8">Apps para trabajar mejor</h2><div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">{[
      [Receipt,'Facturación','Crea facturas, registra partidas, aplica impuestos y exporta a PDF.'],
      [Package,'Inventario','Registra productos, costos y cantidades para controlar tu stock.'],
      [BarChart3,'Reportes y gastos','Consulta ingresos y egresos con los datos reales de tu negocio.'],
      [FolderLock,'Archivos','Guarda tus documentos en tu espacio privado de Cloudflare.'],
    ].map(([Icon,title,description])=>{const Component=Icon as typeof Receipt;return <article key={String(title)} className="border border-blue-100 rounded-2xl p-6"><Component className="text-brand-blue mb-5" size={30}/><h3 className="font-bold text-brand-navy text-lg">{String(title)}</h3><p className="mt-3 text-sm text-slate-600 leading-relaxed">{String(description)}</p></article>;})}</div></section>
    <section className="max-w-3xl mx-auto px-6" id="registro"><div className="text-center"><CheckCircle2 className="mx-auto text-brand-blue" size={30}/><h2 className="text-3xl font-bold text-brand-navy mt-4">Tu próximo paso comienza aquí</h2></div><AppsAccess initialMode={new URLSearchParams(location.search).has('registro')?'register':'login'}/></section>
  </main>;
}
