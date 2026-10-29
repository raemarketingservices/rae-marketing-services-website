import { createClerkClient } from '@clerk/backend';
import { analyticsReport } from '../../server/analytics.ts';

interface Env {
  DB: D1Database; FILES: R2Bucket; ADMIN_PASSWORD: string;
  CLERK_SECRET_KEY: string; CLERK_PUBLISHABLE_KEY: string;
  RESEND_API_KEY: string; RESEND_FROM?: string; APP_URL: string;
  GA_PROPERTY_ID?: string; GA_SERVICE_ACCOUNT_JSON?: string;
}
const apps = ['invoicing', 'expenses', 'dashboard', 'inventory', 'employees', 'vault'];
const kinds: Record<string,string> = {invoices:'invoicing',expenses:'expenses',employees:'employees',inventory:'inventory'};
const json = (data: unknown, status = 200, headers = {}) => Response.json(data, {status,headers: {'Cache-Control':'no-store',...headers}});
const fail = (message: string, status = 400): never => { throw Object.assign(new Error(message), {status}); };
const hash = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(x=>x.toString(16).padStart(2,'0')).join('');
const text = (value: unknown, max=500) => typeof value === 'string' && value.length <= max ? value.trim() : fail('Datos no válidos.');
const read = async (request: Request) => {
  if (Number(request.headers.get('content-length') || 0)>100000) fail('Solicitud demasiado grande.',413);
  const raw = await request.text();
  if (raw.length>100000) fail('Solicitud demasiado grande.',413);
  try { const body = JSON.parse(raw); if(!body || Array.isArray(body) || typeof body !== 'object') fail('Datos no válidos.'); return body; }
  catch { return fail('JSON no válido.'); }
};
const loadBusinesses = async (env: Env) => (await env.DB.prepare('SELECT data FROM businesses').all<{data:string}>()).results.map(x=>JSON.parse(x.data));
const validApps = (value: unknown): string[] => {
  if (!Array.isArray(value) || value.some(x=>!apps.includes(x))) fail('Aplicaciones no válidas.');
  return [...new Set(value as string[])];
};
export function mayAccess(business: any, app?: string, now = Date.now()) {
  return !!business && (business.status==='active' || (business.status==='trial' && Date.parse(business.trialEndsAt)>now)) && (!app || business.allowedApps.includes(app));
}
export function normalizeRecord(kind:string,body:any,businessId:string) {
  const data:any={...body,id:crypto.randomUUID(),businessId};
  if(kind==='invoices') {
    if(!Array.isArray(data.items)||!data.items.length||data.items.length>100) fail('Incluye entre 1 y 100 partidas.');
    data.clientName=text(data.clientName,300);if(!data.clientName) fail('Escribe el nombre del cliente.');
    if(!['paid','pending'].includes(data.status)) fail('Estado de factura no válido.');
    data.invoiceNumber=`RAE-${new Date().getFullYear()}-${data.id.slice(0,8).toUpperCase()}`;
    data.items=data.items.map((item:any)=>{const quantity=Number(item.quantity),price=Number(item.price);if(!Number.isFinite(quantity)||quantity<=0||!Number.isFinite(price)||price<0||quantity*price>1e12) fail('Cantidades o precios no válidos.');const description=text(item.description,500);if(!description) fail('Describe cada partida.');return {description,quantity,price,total:Math.round(quantity*price*100)/100};});
    data.subtotal=Math.round(data.items.reduce((sum:number,item:any)=>sum+item.total,0)*100)/100;
    data.itbis=body.itbis>0?Math.round(data.subtotal*18)/100:0;data.propinaLegal=body.propinaLegal>0?Math.round(data.subtotal*10)/100:0;
    data.total=Math.round((data.subtotal+data.itbis+data.propinaLegal)*100)/100;
  } else {
    const keys=kind==='expenses'?['amount']:kind==='employees'?['salary']:['quantity','minQuantity','costPrice','salePrice'];
    for(const key of keys) {const value=Number(data[key]);if(!Number.isFinite(value)||value<0||value>1e12) fail('Importe o cantidad no válido.');data[key]=value;}
    const key=kind==='expenses'?'description':kind==='employees'?'fullName':'name';data[key]=text(data[key]);if(!data[key]) fail('Completa el nombre o descripción.');
  }
  return data;
}
async function sendAccess(env:Env,business:any) {
  if(!env.RESEND_FROM) return 'missing_sender';
  try {
    const clerk = createClerkClient({secretKey:env.CLERK_SECRET_KEY,publishableKey:env.CLERK_PUBLISHABLE_KEY});
    let url:string;
    if(business.clerkId.startsWith('invite_')) {
      const invitation=await clerk.invitations.createInvitation({emailAddress:business.email,redirectUrl:`${env.APP_URL}/apps?registro=1`,notify:false,expiresInDays:1,ignoreExisting:true});
      url=invitation.url!;
    } else {
      const link = await clerk.signInTokens.createSignInToken({userId:business.clerkId,expiresInSeconds:86400});
      url = `${env.APP_URL}/apps?ticket=${encodeURIComponent(link.token)}`;
    }
    const response = await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:env.RESEND_FROM,to:[business.email],subject:'Tu acceso a RAE Apps',text:`Hola ${business.ownerName},\n\nTu cuenta ${business.email} tiene acceso aprobado.\nPeríodo de prueba: ${business.trialDays} días.\nEntra con este enlace temporal de un solo uso (válido por 24 horas):\n${url}\n\nTambién puedes entrar con tu contraseña de Clerk en ${env.APP_URL}/apps.\nRAE Marketing Services`})});
    const status = response.ok ? 'sent' : 'failed';
    await env.DB.prepare('INSERT INTO email_log VALUES (?,?,?,?)').bind(crypto.randomUUID(),business.id,status,new Date().toISOString()).run();
    return status;
  } catch { return 'failed'; }
}
export const onRequest: PagesFunction<Env> = async ({request,env,params}) => {
  try {
    const url = new URL(request.url);
    const origin = request.headers.get('origin');
    const allowed = [url.origin,env.APP_URL,'http://127.0.0.1:5174','http://localhost:5174'];
    if (!['GET','HEAD'].includes(request.method) && (!origin || !allowed.includes(origin))) fail('Origen no autorizado.',403);
    const path = (Array.isArray(params.path)?params.path.join('/'):params.path || '') as string;
    const method = request.method;
    const cookie = request.headers.get('cookie')?.match(/(?:^|;\s*)rae_admin=([^;]+)/)?.[1];
    const admin = cookie ? !!await env.DB.prepare('SELECT token_hash FROM admin_sessions WHERE token_hash=? AND expires>?').bind(await hash(cookie),Date.now()).first() : false;
    const requireAdmin = () => {if(!admin) fail('Inicia sesión como administrador.',401);};
    if(path==='admin/analytics' && method==='GET') {
      requireAdmin();
      const period = url.searchParams.get('period') || 'week';
      if(!['day','week','month','year'].includes(period)) fail('Período no válido.');
      try { return json(await analyticsReport(env,period)); }
      catch(error) { return json({error:error instanceof Error?error.message:'Analytics no disponible.'},502); }
    }
    const clerk = createClerkClient({secretKey:env.CLERK_SECRET_KEY,publishableKey:env.CLERK_PUBLISHABLE_KEY});
    let owner:any;
    const user = async () => {
      const auth = await clerk.authenticateRequest(request,{authorizedParties:allowed});
      const id = auth.toAuth()?.userId;
      if(!id) fail('Inicia sesión con Clerk.',401);
      return id!;
    };
    const business = async (app?:string) => {
      const id=await user();
      const row = await env.DB.prepare('SELECT data FROM businesses WHERE clerk_id=?').bind(id).first<{data:string}>();
      owner = row ? JSON.parse(row.data) : null;
      if(!mayAccess(owner,app)) fail('Acceso pendiente, suspendido, no autorizado o prueba vencida.',403);
      return owner;
    };
    if(path==='admin/session' && method==='GET') return json({authenticated:admin});
    if(path==='admin/login' && method==='POST') {
      const ip = request.headers.get('cf-connecting-ip') || 'local';
      const attempt = await env.DB.prepare('SELECT count,expires FROM login_attempts WHERE ip=?').bind(ip).first<{count:number,expires:number}>();
      if(attempt && attempt.expires>Date.now() && attempt.count>=5) fail('Espera 15 minutos antes de intentar otra vez.',429);
      const body=await read(request);
      if(await hash(text(body.password,200))!==await hash(env.ADMIN_PASSWORD)) {
        await env.DB.prepare('INSERT INTO login_attempts VALUES (?,1,?) ON CONFLICT(ip) DO UPDATE SET count=CASE WHEN expires>? THEN count+1 ELSE 1 END,expires=excluded.expires').bind(ip,Date.now()+900000,Date.now()).run();
        fail('Contraseña incorrecta.',401);
      }
      const token = crypto.randomUUID()+crypto.randomUUID();
      await env.DB.prepare('DELETE FROM admin_sessions WHERE expires<?').bind(Date.now()).run();
      await env.DB.prepare('INSERT INTO admin_sessions VALUES (?,?)').bind(await hash(token),Date.now()+3600000).run();
      await env.DB.prepare('DELETE FROM login_attempts WHERE ip=?').bind(ip).run();
      return json({authenticated:true},200,{'Set-Cookie':`rae_admin=${token}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=3600${url.protocol==='https:'?'; Secure':''}`});
    }
    if(path==='admin/logout' && method==='POST') {
      if(cookie) await env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash=?').bind(await hash(cookie)).run();
      return json({ok:true},200,{'Set-Cookie':'rae_admin=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0'});
    }
    if(path==='config') {
      if(method==='GET') {const row=await env.DB.prepare('SELECT data FROM site_config WHERE id=1').first<{data:string}>();return json(row?JSON.parse(row.data):null);}
      requireAdmin(); if(method!=='PATCH') fail('Método no permitido.',405);
      const patch=await read(request); const row=await env.DB.prepare('SELECT data FROM site_config WHERE id=1').first<{data:string}>();
      const data={...(row?JSON.parse(row.data):{}),...patch};
      if(data.hero) {data.hero.heroMode='image'; if(data.hero.customImageUrl && !/^https:\/\/|^\/api\/files\//.test(data.hero.customImageUrl)) fail('Usa un banner HTTPS o un archivo subido.');}
      await env.DB.prepare('INSERT INTO site_config VALUES (1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data').bind(JSON.stringify(data)).run();return json(data);
    }
    if(path==='contact' && method==='POST') {
      const body=await read(request); const data:any={id:crypto.randomUUID(),status:'unread',createdAt:new Date().toISOString()};
      for(const key of ['name','company','email','whatsapp','service','message']) data[key]=text(body[key]??'',key==='message'?5000:300);
      if(!data.name || !data.whatsapp) fail('Completa nombre y teléfono.');
      await env.DB.prepare('INSERT INTO messages VALUES (?,?)').bind(data.id,JSON.stringify(data)).run();return json({ok:true},201);
    }
    if(path==='messages') {
      requireAdmin();
      if(method==='GET') return json((await env.DB.prepare('SELECT data FROM messages').all<{data:string}>()).results.map(x=>JSON.parse(x.data)));
      const body=await read(request);const id=text(body.id);
      if(method==='DELETE') {await env.DB.prepare('DELETE FROM messages WHERE id=?').bind(id).run();return json({ok:true});}
      if(!['unread','read','replied','archived'].includes(body.status)) fail('Estado no válido.');
      const row=await env.DB.prepare('SELECT data FROM messages WHERE id=?').bind(id).first<{data:string}>();if(!row) fail('Mensaje no encontrado.',404);
      await env.DB.prepare('UPDATE messages SET data=? WHERE id=?').bind(JSON.stringify({...JSON.parse(row!.data),status:body.status}),id).run();return json({ok:true});
    }
    if(path==='businesses/register' && method==='POST') {
      const clerkId=await user(); const clerkUser=await clerk.users.getUser(clerkId);
      const email=clerkUser.emailAddresses.find(x=>x.id===clerkUser.primaryEmailAddressId);
      if(!email || email.verification?.status!=='verified') fail('Verifica tu correo en Clerk antes de solicitar acceso.',403);
      const body=await read(request);
      const invited=await env.DB.prepare('SELECT id,clerk_id,data FROM businesses WHERE email=?').bind(email!.emailAddress.toLowerCase()).first<{id:string,clerk_id:string,data:string}>();
      if(invited && invited.clerk_id.startsWith('invite_')) {
        const data={...JSON.parse(invited.data),clerkId};
        await env.DB.prepare('UPDATE businesses SET clerk_id=?,data=? WHERE id=?').bind(clerkId,JSON.stringify(data),invited.id).run();return json(data);
      }
      const data={id:crypto.randomUUID(),clerkId,email:email!.emailAddress.toLowerCase(),name:text(body.name),rnc:text(body.rnc??'',50),ownerName:text(body.ownerName),whatsapp:text(body.whatsapp??'',50),status:'pending',trialDays:0,trialEndsAt:'',allowedApps:[],createdAt:new Date().toISOString()};
      if(!data.name || !data.ownerName) fail('Completa el negocio y tu nombre.');
      await env.DB.prepare('INSERT INTO businesses VALUES (?,?,?,?)').bind(data.id,clerkId,data.email,JSON.stringify(data)).run();return json(data,201);
    }
    if(path==='businesses/me' && method==='GET') {
      const id=await user();const row=await env.DB.prepare('SELECT data FROM businesses WHERE clerk_id=?').bind(id).first<{data:string}>();
      return json(row?JSON.parse(row.data):null);
    }
    if(path==='businesses/invite' && method==='POST') {
      requireAdmin();const body=await read(request);const email=text(body.email,254).toLowerCase();
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Correo no válido.');
      if(!env.RESEND_FROM) fail('Configura el remitente de Resend.',503);
      if(await env.DB.prepare('SELECT id FROM businesses WHERE email=?').bind(email).first()) fail('Ya existe una cuenta con este correo.',409);
      const invitation=await clerk.invitations.createInvitation({emailAddress:email,redirectUrl:`${env.APP_URL}/apps?registro=1`,notify:false,expiresInDays:7});
      const id=crypto.randomUUID();const data={id,clerkId:`invite_${invitation.id}`,email,name:text(body.name),ownerName:text(body.ownerName),rnc:'',whatsapp:'',status:'pending',trialDays:0,trialEndsAt:'',allowedApps:[],createdAt:new Date().toISOString()};
      if(!data.name||!data.ownerName) fail('Completa nombre del negocio y del usuario.');
      await env.DB.prepare('INSERT INTO businesses VALUES (?,?,?,?)').bind(id,data.clerkId,email,JSON.stringify(data)).run();
      const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({from:env.RESEND_FROM,to:[email],subject:'Tu invitación a RAE Apps',text:`Hola ${data.ownerName},\nTu usuario es ${email}.\nActiva tu cuenta y elige tu contraseña usando este enlace temporal de 7 días:\n${invitation.url}\n\nRAE revisará y aprobará el acceso a las aplicaciones.\nRAE Marketing Services`})});
      return json({...data,emailStatus:response.ok?'sent':'failed'},201);
    }
    if(path==='businesses') {
      requireAdmin(); if(method==='GET') return json(await loadBusinesses(env));
      if(method!=='PATCH') fail('Método no permitido.',405);
      const body=await read(request);const row=await env.DB.prepare('SELECT data FROM businesses WHERE id=?').bind(text(body.id)).first<{data:string}>();if(!row) fail('Negocio no encontrado.',404);
      const data=JSON.parse(row!.data);const wasPending=data.status==='pending';
      if(body.status) {if(!['pending','trial','active','suspended'].includes(body.status)) fail('Estado no válido.');data.status=body.status;}
      if(body.status==='trial') {const days=Number(body.trialDays);if(!Number.isInteger(days)||days<1||days>365) fail('Elige entre 1 y 365 días.');data.trialDays=days;data.trialEndsAt=new Date(Date.now()+days*86400000).toISOString();}
      if(body.allowedApps) data.allowedApps=validApps(body.allowedApps);
      if(wasPending && ['trial','active'].includes(data.status) && !data.allowedApps.length) data.allowedApps=['invoicing','dashboard'];
      await env.DB.prepare('UPDATE businesses SET data=? WHERE id=?').bind(JSON.stringify(data),data.id).run();
      const emailStatus=wasPending && ['trial','active'].includes(data.status) ? await sendAccess(env,data) : undefined;
      return json({...data,emailStatus});
    }
    if(path==='businesses/send-access' && method==='POST') {requireAdmin();const body=await read(request);const row=await env.DB.prepare('SELECT data FROM businesses WHERE id=?').bind(text(body.id)).first<{data:string}>();if(!row) fail('Negocio no encontrado.',404);const data=JSON.parse(row!.data);if(!mayAccess(data)) fail('Primero aprueba el acceso.');return json({emailStatus:await sendAccess(env,data)});}
    if(path==='files' && method==='GET') {
      const biz=await business('vault');
      return json((await env.DB.prepare('SELECT key,content_type FROM files WHERE business_id=?').bind(biz.id).all()).results);
    }
    if(path==='files' && method==='POST') {
      if(!admin) await business('vault');
      const form=await request.formData();const entry=form.get('file');
      if(!(entry instanceof File)||entry.size>10*1024*1024||!entry.size) return fail('El archivo debe pesar entre 1 byte y 10 MB.');
      const file=entry as File;
      if(!['image/png','image/jpeg','image/webp','application/pdf'].includes(file.type)) fail('Solo PNG, JPEG, WebP o PDF.');
      if(admin && !file.type.startsWith('image/')) fail('El banner debe ser una imagen.');
      const key=`${admin?'banners':owner.id}/${crypto.randomUUID()}`;
      await env.FILES.put(key,file.stream(),{httpMetadata:{contentType:file.type}});
      await env.DB.prepare('INSERT INTO files VALUES (?,?,?)').bind(key,admin?null:owner.id,file.type).run();return json({url:`/api/files/${key}`,key},201);
    }
    if(path.startsWith('files/') && method==='GET') {
      const key=path.slice(6);const meta=await env.DB.prepare('SELECT business_id,content_type FROM files WHERE key=?').bind(key).first<{business_id:string|null,content_type:string}>();if(!meta) fail('Archivo no encontrado.',404);
      if(meta!.business_id && !admin) {const biz=await business('vault');if(biz.id!==meta!.business_id) fail('No autorizado.',403);}
      const file=await env.FILES.get(key);if(!file) fail('Archivo no encontrado.',404);
      return new Response(file!.body,{headers:{'Content-Type':meta!.content_type,'X-Content-Type-Options':'nosniff','Cache-Control':meta!.business_id?'private, no-store':'public, max-age=3600'}});
    }
    const kind=path.split('/')[0];
    if(kinds[kind]) {
      const biz=await business(kinds[kind]);
      if(method==='GET') return json((await env.DB.prepare('SELECT data FROM records WHERE business_id=? AND kind=?').bind(biz.id,kind).all<{data:string}>()).results.map(x=>JSON.parse(x.data)));
      const body=await read(request);
      if(method==='DELETE') {await env.DB.prepare('DELETE FROM records WHERE id=? AND business_id=? AND kind=?').bind(text(body.id),biz.id,kind).run();return json({ok:true});}
      if(method!=='POST') fail('Método no permitido.',405);
      const data=normalizeRecord(kind,body,biz.id);
      await env.DB.prepare('INSERT INTO records VALUES (?,?,?,?)').bind(data.id,biz.id,kind,JSON.stringify(data)).run();return json(data,201);
    }
    return json({error:'Ruta no encontrada.'},404);
  } catch(error:any) {
    if(error.message?.includes('UNIQUE constraint')) return json({error:'Ya existe una solicitud para esta cuenta.'},409);
    return json({error:error.status?error.message:'No se pudo completar la operación. Intenta de nuevo.'},error.status || 500);
  }
};
