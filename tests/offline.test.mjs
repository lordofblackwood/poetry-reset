import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const worker=await readFile(new URL('../sw.js',import.meta.url),'utf8');

function harness(){
  const callbacks={},stores=new Map(),root='https://example.test/poetry-reset/';
  let offline=false,failPath='',networkCalls=0,skipped=false,claimed=false;
  const key=value=>typeof value==='string'?value:value.url;
  const caches={async keys(){return [...stores.keys()]},async delete(name){return stores.delete(name)},async open(name){
    if(!stores.has(name))stores.set(name,new Map());const store=stores.get(name);
    return {async match(url){return store.get(key(url))?.clone()},async put(url,response){store.set(key(url),response.clone())},async addAll(requests){
      const responses=await Promise.all(requests.map(fetcher));
      responses.forEach((response,i)=>store.set(key(requests[i]),response));
    }};
  }};
  async function fetcher(request){networkCalls++;if(offline || (failPath && key(request).endsWith(failPath)))throw new Error('Offline');const response=new Response(key(request).endsWith('index.html')?'APP SHELL':key(request));Object.defineProperty(response,'type',{value:'basic'});return response;}
  const self={registration:{scope:root},clients:{async claim(){claimed=true}},addEventListener(name,fn){callbacks[name]=fn},skipWaiting(){skipped=true}};
  vm.runInNewContext(worker,{self,caches,URL,Request,fetch:fetcher,Set});
  async function lifecycle(name){let promise;callbacks[name]({waitUntil(p){promise=p}});await promise;}
  async function fetch(path,mode='navigate'){let promise;callbacks.fetch({request:{method:'GET',url:new URL(path,root).href,mode},respondWith(p){promise=p}});return await promise;}
  return {root,caches,stores,callbacks,lifecycle,fetch,get networkCalls(){return networkCalls},get skipped(){return skipped},get claimed(){return claimed},set offline(value){offline=value},set failPath(value){failPath=value}};
}

test('installed shell serves a cold offline navigation and modules at a project subpath',async()=>{
  const h=harness();await h.lifecycle('install');await h.lifecycle('activate');
  const initialCalls=h.networkCalls;h.offline=true;
  assert.equal(await (await h.fetch('./?launch=home')).text(),'APP SHELL');
  assert.ok(await h.fetch('assets/js/prompts.js?version=latest','cors'));
  for (const file of ['workshop.js', 'verse.js', 'verse-catalog.js', 'collections.js']) assert.ok(await h.fetch('assets/js/' + file, 'cors'));
  assert.equal(h.networkCalls,initialCalls);assert.ok(h.claimed);assert.equal(h.skipped,false);
  h.callbacks.message({data:{type:'SKIP_WAITING'}});assert.equal(h.skipped,true);
});

test('failed shell installation leaves the previous cached app and model files intact',async()=>{
  const h=harness();const previous=await h.caches.open('poetry-reset-standalone-v4');await previous.put(h.root+'index.html',new Response('OLD APP'));
  const model=await h.caches.open('webllm/model');await model.put('weights',new Response('MODEL'));
  h.failPath='assets/js/prompts.js';await assert.rejects(h.lifecycle('install'),/Offline/);
  assert.equal(await (await previous.match(h.root+'index.html')).text(),'OLD APP');
  assert.equal(await (await model.match('weights')).text(),'MODEL');assert.equal(h.skipped,false);
});

test('shell upgrades keep an already downloaded runtime and leave model caches untouched',async()=>{
  const h=harness();const previous=await h.caches.open('poetry-reset-standalone-v4');const runtime=h.root+'assets/vendor/webllm-0.2.85.js';await previous.put(runtime,new Response('CACHED RUNTIME'));
  const model=await h.caches.open('webllm/wasm');await model.put('binary',new Response('WASM'));
  await h.lifecycle('install');await h.lifecycle('activate');h.offline=true;
  assert.equal(await (await h.fetch('assets/vendor/webllm-0.2.85.js','cors')).text(),'CACHED RUNTIME');
  assert.equal(await (await model.match('binary')).text(),'WASM');
  assert.ok(!(await h.caches.keys()).includes('poetry-reset-standalone-v4'));
});
