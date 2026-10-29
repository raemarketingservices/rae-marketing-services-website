interface AnalyticsEnv { GA_PROPERTY_ID?: string; GA_SERVICE_ACCOUNT_JSON?: string }
const encode = (value: string | Uint8Array) => btoa(typeof value === 'string' ? value : String.fromCharCode(...value)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');

export async function analyticsReport(env: AnalyticsEnv, period: string) {
  if (!env.GA_PROPERTY_ID || !env.GA_SERVICE_ACCOUNT_JSON) return {configured:false};
  if (!/^\d+$/.test(env.GA_PROPERTY_ID)) throw new Error('El ID de la propiedad GA4 debe ser numérico.');
  const account = JSON.parse(env.GA_SERVICE_ACCOUNT_JSON);
  const now = Math.floor(Date.now()/1000);
  const jwt = `${encode(JSON.stringify({alg:'RS256',typ:'JWT'}))}.${encode(JSON.stringify({iss:account.client_email,scope:'https://www.googleapis.com/auth/analytics.readonly',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600}))}`;
  const pem = account.private_key.replace(/-----[^-]+-----/g,'').replace(/\s/g,'');
  const key = await crypto.subtle.importKey('pkcs8',Uint8Array.from(atob(pem),c=>c.charCodeAt(0)),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,new TextEncoder().encode(jwt));
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:`${jwt}.${encode(new Uint8Array(signature))}`})});
  const token:any = await tokenResponse.json();
  if (!tokenResponse.ok) throw new Error('Google rechazó las credenciales de Analytics.');
  const startDate = ({day:'today',week:'6daysAgo',month:'29daysAgo',year:'364daysAgo'} as Record<string,string>)[period];
  if (!startDate) throw new Error('Período no válido.');
  const dateRanges = [{startDate,endDate:'today'}];
  const timeDimension = period==='year'?'yearMonth':'date';
  const headers = {Authorization:`Bearer ${token.access_token}`,'Content-Type':'application/json'};
  const run = async (dimension?:string) => {
    const response = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${env.GA_PROPERTY_ID}:runReport`,{method:'POST',headers,body:JSON.stringify({dateRanges,metrics:[{name:'sessions'},{name:'totalUsers'},{name:'screenPageViews'}],...(dimension?{dimensions:[{name:dimension}],orderBys:[{dimension:{dimensionName:dimension}}]}:{})})});
    const report:any=await response.json();
    if (!response.ok) throw new Error('No se pudo consultar Analytics. Comprueba el permiso Lector y que Google Analytics Data API esté habilitada.');
    return {rows:(report.rows||[]).map((row:any)=>({label:row.dimensionValues?.[0]?.value||'',sessions:Number(row.metricValues[0].value),users:Number(row.metricValues[1].value),views:Number(row.metricValues[2].value)})),thresholded:!!report.metadata?.subjectToThresholding};
  };
  const [totals,timeline,gender,age] = await Promise.all([run(),run(timeDimension),run('userGender').catch(()=>null),run('userAgeBracket').catch(()=>null)]);
  return {configured:true,period,totals:totals.rows[0]||{sessions:0,users:0,views:0},timeline,gender,age,updatedAt:new Date().toISOString()};
}
