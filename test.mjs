import test from 'node:test'
import assert from 'node:assert/strict'
import {compare,flatten,unused} from './cli.ts'
import {spawnSync} from 'node:child_process'
test('nested',()=>assert.deepEqual(compare(flatten({a:{b:'x'}}),flatten({z:'y'})),{missing:['a.b'],extra:['z'],mismatch:[]}))
test('placeholder order',()=>assert.deepEqual(compare(flatten({a:'{{x}} {y}'}),flatten({a:'{y} {x}'})).mismatch,[]))
test('usage',()=>assert.deepEqual(unused(flatten({a:'a',b:'b'}),"t('a')"),['b']))
test('CI',()=>{
 const args=['cli.ts','example/en.json','example/es.json']
 assert.equal(spawnSync(process.execPath,args).status,1)
 assert.equal(spawnSync(process.execPath,[...args,'--fail-on','none']).status,0)
})
