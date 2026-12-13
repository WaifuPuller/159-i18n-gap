import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'

export function sources(root:string){
  const files=new Map<string,string>()
  function visit(dir:string){
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
      if(entry.name.startsWith('.')||['node_modules','coverage','build','dist','out','public'].includes(entry.name))continue
      const file=path.join(dir,entry.name)
      if(entry.isDirectory())visit(file)
      if(entry.isFile()&&/\.(tsx?|jsx?|[mc][jt]s|mdx)$/.test(file)&&!/\.d\.[mc]?ts$/.test(file))
        files.set(path.relative(root,file).split(path.sep).join('/'),fs.readFileSync(file,'utf8'))
    }
  }
  visit(root)
  return files
}

export function flatten(obj:unknown,prefix='',result=new Map<string,string>()){
  if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('Use a nested dictionary of strings')
  for(const [key,value] of Object.entries(obj)){
    if(!key.trim())throw Error('Empty translation key')
    const name=prefix?prefix+'.'+key:key
    if(typeof value==='string'){
      if(result.has(name))throw Error('Ambiguous key '+name)
      result.set(name,value)
    }else flatten(value,name,result)
  }
  return result
}

function tokens(text:string){
  const names=Array.from(text.matchAll(/(?<!\{)(?:\{\{\s*([\p{L}\p{M}\p{N}_.-]+)\s*\}\}|\{\s*([\p{L}\p{M}\p{N}_.-]+)\s*\})(?!\})/gu),m=>m[1]??m[2])
  return [...new Set(names)].sort()
}

export function compare(base:Map<string,string>,other:Map<string,string>){
  const missing=[],extra=[],mismatch=[]
  for(const [name,text] of base){
    if(!other.has(name))missing.push(name)
    else if(tokens(text).join(',')!==tokens(other.get(name)!).join(','))mismatch.push(name)
  }
  for(const name of other.keys())if(!base.has(name))extra.push(name)
  return {missing,extra,mismatch}
}

export function unused(base:Map<string,string>,source:string){
  const clean=source.replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
    s=>s.startsWith('/')?' ':s)
  const calls=/\b(?:t|translate)\s*\(\s*(['"\x60])((?:(?!\1)[^\n])*)\1\s*(?=[,)])/g
  const used=new Set(Array.from(clean.matchAll(calls),m=>m[2]))
  return [...base.keys()].filter(k=>!used.has(k))
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    const {values,positionals}=parseArgs({allowPositionals:true,options:{source:{type:'string'},'fail-on':{type:'string',default:'missing,mismatch'}}})
    if(positionals.length<2)throw Error('Provide reference.json and one or more translations')
    const fail=new Set(values['fail-on']!.split(',').map(key=>key.trim()))
    if(fail.has('none')&&fail.size>1)throw Error('Use --fail-on none by itself')
    for(const key of fail)if(!['missing','extra','mismatch','unused','none'].includes(key))throw Error('Invalid --fail-on category')
    if(fail.has('unused')&&!values.source)throw Error('Unused checks need --source')
    const read=(p:string)=>{
      try{return flatten(JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')))}
      catch(error){throw Error(p+': '+(error instanceof SyntaxError?'Invalid JSON':(error as Error).message))}
    }
    const base=read(positionals[0])
    const reports=positionals.slice(1).map(file=>{
      const other=read(file)
      const result=compare(base,other)
      const placeholders=result.mismatch.map(key=>({
        key,expected:tokens(base.get(key)!),actual:tokens(other.get(key)!)
      }))
      return {file,...result,placeholders}
    })
    const candidates=values.source?unused(base,[...sources(values.source).values()].join('\n')):null
    console.log(JSON.stringify({reports,unused:candidates},null,2))
    if((fail.has('unused')&&candidates?.length)||reports.some(r=>Object.entries(r).some(([key,v])=>fail.has(key)&&v.length)))process.exitCode=1
  }catch(e){console.error((e as Error).message);process.exitCode=2}
}
