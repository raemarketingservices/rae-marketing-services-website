import assert from 'node:assert/strict';
import { analyticsReport } from '../server/analytics.ts';
import { onRequest } from '../functions/api/[[path]].ts';
assert.deepEqual(await analyticsReport({}, 'week'), {configured:false});
const denied = await onRequest({request:new Request('https://raemarketingservices.com/api/admin/analytics'),env:{DB:{}},params:{path:['admin','analytics']}});
assert.equal(denied.status,401);
const pair = await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const der=new Uint8Array(await crypto.subtle.exportKey('pkcs8',pair.privateKey));
const private_key=`-----BEGIN PRIVATE KEY-----\n${Buffer.from(der).toString('base64')}\n-----END PRIVATE KEY-----`;
const originalFetch=globalThis.fetch;
const ranges=[];
globalThis.fetch=async (url,options)=>{
  if(String(url).includes('oauth2')) {
    const assertion=options.body.get('assertion');
    const [head,body,signature]=assertion.split('.');
    assert.equal(await crypto.subtle.verify('RSASSA-PKCS1-v1_5',pair.publicKey,Buffer.from(signature,'base64url'),new TextEncoder().encode(`${head}.${body}`)),true);
    return Response.json({access_token:'test-token'});
  }
  assert.equal(options.headers.Authorization,'Bearer test-token');
  assert.ok(String(url).includes('/properties/123456:runReport'));
  const body=JSON.parse(options.body);ranges.push(body.dateRanges[0]);
  const dim=body.dimensions?.[0]?.name;
  if(dim==='userGender')return Response.json({error:{}},{status:403});
  return Response.json({rows:[{dimensionValues:dim?[{value:dim==='userAgeBracket'?'25-34':'20261004'}]:[],metricValues:[{value:'8'},{value:'5'},{value:'12'}]}],metadata:{subjectToThresholding:dim==='userAgeBracket'}});
};
try {
  const result=await analyticsReport({GA_PROPERTY_ID:'123456',GA_SERVICE_ACCOUNT_JSON:JSON.stringify({client_email:'test@example.com',private_key})},'week');
  assert.equal(result.totals.sessions,8);assert.equal(result.totals.users,5);assert.equal(result.totals.views,12);
  assert.equal(result.gender,null);assert.equal(result.age.thresholded,true);
  assert.ok(ranges.every(range=>range.startDate==='6daysAgo'&&range.endDate==='today'));
} finally {globalThis.fetch=originalFetch;}
console.log('Analytics: admin protection, configuration state, JWT signature, reporting and unavailable demographics passed.');
