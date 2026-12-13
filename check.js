'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

function network(value){
  assert.equal(typeof value,'string');
  const m=/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/([1-9]|[12]\d|3[0-2])$/.exec(value);
  assert(m && m[0]===value);
  const pieces=m.slice(1,5);
  assert(pieces.every(n=>+n<=255 && String(+n)===n));
  const first=pieces.reduce((n,b)=>256*n+Number(b),0);
  const size=2**(32-Number(m[5]));
  assert(first%size===0);
  const end=first+size;
  assert([[10*2**24,2**24],[172*2**24+16*65536,2**20],[192*2**24+168*65536,65536]]
    .some(([start,width])=>first>=start&&end<=start+width));
  return [first,end];
}
function host(name){
  assert(typeof name==='string' && name.length<=253 && name.includes('.') &&
    !/[^0-9a-z.-]/.test(name) && /[a-z-]/.test(name) &&
    name.split('.').every(l=>l.length>0&&l.length<=63&&!l.startsWith('-')&&!l.endsWith('-')));
  return name;
}
function validate(raw,required){
  assert(Buffer.byteLength(raw)<=65536);
  const p=JSON.parse(raw);
  assert.deepEqual(Object.keys(p),['workloads']);
  assert(Array.isArray(p.workloads) && p.workloads.length>0 && p.workloads.length<=256);
  const seen=[];
  for(const w of p.workloads){
    assert(Object.keys(w).every(k=>['source','hosts','mode','require_original_ip'].includes(k)));
    assert(['observe','enforce'].includes(w.mode));
    if('require_original_ip' in w)assert.equal(typeof w.require_original_ip,'boolean');
    const [a,b]=network(w.source);
    assert(!seen.some(([x,y])=>x<b && a<y));seen.push([a,b]);
    assert(Array.isArray(w.hosts)&&w.hosts.length);
    const hosts=new Set(w.hosts.map(host));
    assert.equal(hosts.size,w.hosts.length);
    assert(required.every(h=>hosts.has(host(h))));
  }
  return seen.length;
}
function read(root,file){
  assert(!path.isAbsolute(file));
  let p=fs.realpathSync(root);
  for(const part of file.split(/[\\/]/)){
    assert(part&&part!=='.'&&part!=='..'&&!part.includes(':'));
    p=path.join(p,part);
    assert(!fs.lstatSync(p).isSymbolicLink());
  }
  const st=fs.statSync(p);
  assert(st.isFile()&&st.size<=65536&&st.nlink===1);
  return fs.readFileSync(p,'utf8');
}
if(require.main===module){
  try{
    const required=(process.env.INPUT_REQUIRED||'').split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
    const count=validate(read(process.env.GITHUB_WORKSPACE||process.cwd(),process.env.INPUT_POLICY||'policy.json'),required);
    console.log('Validated %d private workload rules. No network tests performed.',count);
  }catch{
    console.error('Policy check failed. Check the file path, JSON, networks, modes and exact lowercase hostnames. All required hosts must be present on each workload.');
    process.exitCode=1;
  }
}
module.exports={validate,read};
