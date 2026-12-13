import test from 'node:test'
import assert from 'node:assert/strict'
import {compare,flatten,unused} from './cli.ts'
import {spawnSync} from 'node:child_process'
test('Unicode, repeated tokens and malformed delimiters',()=>{
 const base=flatten({a:'{{ prénom }} {prénom}',b:'{count}',c:'{{user}}'})
 assert.deepEqual(compare(base,flatten({a:'{prénom}',b:'{{count}',c:'{user}}'})).mismatch,['b','c'])
 assert.deepEqual(compare(base,flatten({a:'{nombre}'})).mismatch,['a'])
})
test('reject ambiguous paths and invalid leaves',()=>{
 for(const input of [{'a.b':'x',a:{b:'y'}},{'':'x'},{a:[]},{a:null},{a:1}])
   assert.throws(()=>flatten(input))
})
test('ignore comments and dynamic prefixes while accepting options',()=>{
 const code="// t('a')\n translate ( 'b', {} ); t('c' + id); t(\x60d\x60)"
 assert.deepEqual(unused(flatten({a:'',b:'',c:'',d:''}),code),['a','c'])
 assert.deepEqual(unused(flatten({ok:''}),"t('prefix' + id); t('ok')"),[])
})
test('CI diagnoses each locale and validates failure categories',()=>{
 const run=(...args)=>spawnSync(process.execPath,['cli.ts','example/en.json','example/es.json',...args],{encoding:'utf8'})
 const out=run('example/en.json','--source','example','--fail-on','unused')
 assert.equal(out.status,1)
 const {reports,unused}=JSON.parse(out.stdout)
 assert.deepEqual(reports[0].placeholders,[{key:'account.hello',expected:['name'],actual:['user']}])
 assert.deepEqual(reports[1].missing,[])
 assert.deepEqual(unused,['account.save'])
 for(const flag of ['none,missing','unused','unknown'])assert.equal(run('--fail-on',flag).status,2)
 assert.equal(run('--fail-on','extra').status,0)
})
test('nested',()=>assert.deepEqual(compare(flatten({a:{b:'x'}}),flatten({z:'y'})),{missing:['a.b'],extra:['z'],mismatch:[]}))
test('placeholder order',()=>assert.deepEqual(compare(flatten({a:'{{x}} {y}'}),flatten({a:'{y} {x}'})).mismatch,[]))
test('usage',()=>assert.deepEqual(unused(flatten({a:'a',b:'b'}),"t('a')"),['b']))
test('CI',()=>{
 const args=['cli.ts','example/en.json','example/es.json']
 assert.equal(spawnSync(process.execPath,args).status,1)
 assert.equal(spawnSync(process.execPath,[...args,'--fail-on','none']).status,0)
})
