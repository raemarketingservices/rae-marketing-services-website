import assert from 'node:assert/strict';
import { mayAccess, normalizeRecord } from '../functions/api/[[path]].ts';

const now=Date.now();
const trial={status:'trial',trialEndsAt:new Date(now+1000).toISOString(),allowedApps:['invoicing']};
assert.equal(mayAccess(trial,'invoicing',now),true);
assert.equal(mayAccess(trial,'inventory',now),false);
assert.equal(mayAccess(trial,'invoicing',now+1000),false);
assert.equal(mayAccess({...trial,status:'pending'},'invoicing',now),false);
assert.equal(mayAccess({...trial,status:'suspended'},'invoicing',now),false);
assert.equal(mayAccess(null,'invoicing',now),false);
const invoice=normalizeRecord('invoices',{businessId:'attacker',clientName:'Check',status:'pending',items:[{description:'Item',quantity:3,price:1.25}],subtotal:999,itbis:1,propinaLegal:1,total:999},'owner');
assert.equal(invoice.businessId,'owner');assert.equal(invoice.subtotal,3.75);assert.equal(invoice.itbis,0.68);assert.equal(invoice.propinaLegal,0.38);assert.equal(invoice.total,4.81);
assert.throws(()=>normalizeRecord('invoices',{clientName:'Check',status:'paid',items:[{description:'Item',quantity:-1,price:10}]},'owner'));
assert.throws(()=>normalizeRecord('expenses',{description:'Check',amount:-10},'owner'));
console.log('Access, trial expiry, tenant ownership and invoice totals: passed.');
