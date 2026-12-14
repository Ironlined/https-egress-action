const {validate,read}=require('./check');
const assert=require('node:assert/strict');
const w={source:'10.20.0.0/24',hosts:['api.example.org'],mode:'observe'};
const test=(list,hosts=[])=>validate(JSON.stringify({workloads:list}),hosts);
assert.equal(test([w],w.hosts),1);
assert.equal(test([w,{...w,source:'192.168.0.0/24',mode:'enforce'}]),2);
for(const changes of [{source:'10.0.0.1/24'},{source:'8.0.0.0/8'},{hosts:['*.example.org']},{mode:'enforced'},{hosts:['1.1.1.1']},{hosts:['UPPER.com']},{extra:true}]) assert.throws(()=>test([{...w,...changes}]));
assert.throws(()=>test([w,w]));
assert.throws(()=>test([w],['cdn.example.org']));
assert.throws(()=>read(__dirname,'../policy.json'));
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const cwd = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'ironlined-policy-'));
const fixture = path.join(cwd, 'sample.json');
try {
  for (const [workloads, expected] of [[[w], '1 workload.'], [[w, {...w,source:'192.168.0.0/24'}], '2 workloads.']]) {
    fs.writeFileSync(fixture, JSON.stringify({workloads}));
    const result = spawnSync(process.execPath, [path.join(__dirname,'cli.js'), 'sample.json'], {cwd, encoding:'utf8'});
    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stdout.includes(expected));
  }
} finally {
  if (fs.existsSync(fixture)) fs.unlinkSync(fixture);
  fs.rmdirSync(cwd);
}
console.log('Policy checks passed');
