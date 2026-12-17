import test from 'node:test';
import assert from 'node:assert/strict';
import { updateOnLaunch } from '../src/net/updateClient.js';
import { decodeCloud, pickSource, readBeforeDeadline } from '../src/logic/cloud.js';
import { defaultSave, keepSyncBackup, listBackups, loadSave, restoreBackup, writeSave } from '../src/logic/meta.js';

function site() {
  const calls=[],ver='a123456789';
  const deps={
    current:'0123456789',built:'2026-01-02',now:()=>93,timeoutMs:100,
    location:{href:'https://play.example/chimera-defense/?seed=3#top',replace(url){calls.push(url);}},
    sessionStorage:{setItem(){}},
    fetch:async (url,opts)=>{
      assert.equal(opts.cache,'no-store');
      if (url.startsWith('./version.json')) return {ok:true,json:async()=>({ver,at:'2026-01-03'})};
      return {ok:true,text:async()=>`<meta name="chimera-version" content="${ver}">`};
    }
  };
  return {calls,deps,ver};
}

test('a published update reloads once without touching saves, even without CacheStorage',async()=>{
  const {deps,ver,calls}=site();
  assert.equal(await updateOnLaunch(deps),true);
  assert.deepEqual(calls,['https://play.example/chimera-defense/?seed=3&v='+ver+'#top']);
  deps.location.href=calls[0];
  assert.equal(await updateOnLaunch(deps),false);
  assert.equal(calls.length,1);
});

test('current, older, offline, partially deployed and timed out versions cannot interrupt play',async()=>{
  const {deps,ver,calls}=site();
  for (const change of [
    {current:ver}, {built:'2026-01-04'},
    {fetch:async()=>{throw new Error('offline');}},
    {fetch:async()=>({ok:false})},
    {fetch:async()=>({ok:true,json:async()=>({ver}),text:async()=>'<html>old</html>'})},
  ]) assert.equal(await updateOnLaunch({...deps,...change}),false);
  let release;
  const delayed=new Promise(resolve=>{release=resolve;});
  assert.equal(await updateOnLaunch({...deps,timeoutMs:5,fetch:async (...args)=>{await delayed;return deps.fetch(...args);}}),false);
  release();
  await new Promise(resolve=>setTimeout(resolve,10));
  assert.deepEqual(calls,[]);
});

test('same stars and essence can hide different decks, discoveries and checkpoints',()=>{
  const base=defaultSave();
  const older={...base,savedAt:2,deck:['dog','fox','rabbit']};
  const recent={...base,savedAt:5,codex:{...base.codex,bonds:['hogahowi']}};
  assert.equal(pickSource(older,recent,true),'download');
  assert.equal(pickSource(recent,older,true),'upload');
  assert.equal(pickSource(older,recent,false),'ask');
  assert.equal(pickSource({...older,savedAt:5},recent,true),'ask');
  assert.equal(pickSource({...older,savedAt:undefined},recent,true),'ask');
  assert.equal(pickSource({...base,savedAt:10},recent,true),'download');
  assert.equal(pickSource(older,{...base,runSave:{at:8}},true),'download');
  assert.equal(pickSource(recent,structuredClone(recent),true),'same');
});

test('bad, unavailable or slow account reads do not look like empty accounts',async()=>{
  for (const value of ['{','{}','null','[]',JSON.stringify({...defaultSave(),codex:{bonds:'bad'}})]) {
    assert.throws(()=>decodeCloud(value));
  }
  assert.deepEqual(await readBeforeDeadline(async()=>{throw new Error('offline');}),{offline:true});
  assert.deepEqual(await readBeforeDeadline(()=>new Promise(()=>{}),5),{offline:true});
  const save=defaultSave();
  assert.deepEqual(decodeCloud(JSON.stringify(save)),save);
});

test('a pre-clear checkpoint can be restored independently of the automatic choice',()=>{
  const mem=new Map(), storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)};
  const local={...defaultSave(),savedAt:10,runSave:{at:9,enc:6,snap:'snapshot'}};
  assert.ok(keepSyncBackup(storage,local));
  writeSave(storage,{...defaultSave(),essence:3});
  assert.ok(listBackups(storage).some(row=>row.key==='sync'));
  assert.ok(restoreBackup(storage,'sync'));
  assert.deepEqual(loadSave(storage).runSave,local.runSave);
});
