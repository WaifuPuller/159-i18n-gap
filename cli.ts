import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'

export function sources(root:string){
  const files=new Map<string,string>()
  function visit(dir:string){
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
      if(entry.name.startsWith('.')||['node_modules','coverage','build','dist','out','public'].includes(entry.name))continue
      const file=path.join(dir,entry.name)
      if(entry.isDirectory())visit(file)
      if(entry.isFile()&&/\.(tsx?|jsx?|mjs|mts|css|mdx)$/.test(file)&&!entry.name.endsWith('.d.ts'))
        files.set(path.relative(root,file).split(path.sep).join('/'),fs.readFileSync(file,'utf8'))
    }
  }
  visit(root)
  return files
}

import {parseArgs} from 'node:util'

export function flatten(obj:unknown,prefix='',result=new Map<string,string>()){
  if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('Use a nested dictionary of strings')
  for(const [key,value] of Object.entries(obj)){
    const name=prefix?prefix+'.'+key:key
    if(typeof value==='string'){
      if(result.has(name))throw Error('Ambiguous key '+name)
      result.set(name,value)
    }else flatten(value,name,result)
  }
  return result
}

function tokens(text:string){
  const names=Array.from(text.matchAll(/\{\{?\s*([\w.-]+)\s*\}?\}/g),m=>m[1])
  return [...new Set(names)].sort().join(',')
}

export function compare(base:Map<string,string>,other:Map<string,string>){
  const missing=[],extra=[],mismatch=[]
  for(const [name,text] of base){
    if(!other.has(name))missing.push(name)
    else if(tokens(text)!==tokens(other.get(name)!))mismatch.push(name)
  }
  for(const name of other.keys())if(!base.has(name))extra.push(name)
  return {missing,extra,mismatch}
}

export function unused(base:Map<string,string>,source:string){
  const used=new Set(Array.from(source.matchAll(/\b(?:t|translate)\(\s*['"]([^'"]+)['"]/g),m=>m[1]))
  return [...base.keys()].filter(k=>!used.has(k))
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    const {values,positionals}=parseArgs({allowPositionals:true,options:{source:{type:'string'},'fail-on':{type:'string',default:'missing,mismatch'}}})
    if(positionals.length<2)throw Error('Provide reference.json and one or more translations')
    const fail=new Set(values['fail-on']!.split(','))
    for(const key of fail)if(!['missing','extra','mismatch','unused','none'].includes(key))throw Error('Invalid --fail-on category')
    if(fail.has('unused')&&!values.source)throw Error('Unused checks need --source')
    const read=(p:string)=>flatten(JSON.parse(fs.readFileSync(p,'utf8')))
    const base=read(positionals[0])
    const reports=positionals.slice(1).map(file=>({file,...compare(base,read(file))}))
    const candidates=values.source?unused(base,[...sources(values.source).values()].join('\n')):null
    console.log(JSON.stringify({reports,unused:candidates},null,2))
    if((fail.has('unused')&&candidates?.length)||reports.some(r=>Object.entries(r).some(([key,v])=>fail.has(key)&&v.length)))process.exitCode=1
  }catch(e){console.error((e as Error).message);process.exitCode=2}
}
