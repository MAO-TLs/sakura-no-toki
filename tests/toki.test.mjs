import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {stateFromURL,readerURL,matchingRows} from '../public/script/reader.mjs';
const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
const index=JSON.parse(read('data/index.json'));
test('release information and filenames match both guides',()=>{
 const meta=JSON.parse(read('patch-release.json'));
 const page=read('index.html');
 assert.ok(page.includes(meta.filename) && page.includes(meta.sha256) && page.includes(meta.patchSha256));
 for(const file of ['index.html','patch-installation.txt']){
  assert.ok(read(file).includes('sakuranotoki.pfs.502'));
  assert.doesNotMatch(read(file),/sakuranouta10th|\.503\b/);
 }
 assert.deepEqual([meta.lines,meta.choiceBlocks,meta.scripts,meta.images],[48658,13,256,246]);
});
test('all reader rows, search keys and text agree with the generated index',()=>{
 const search=JSON.parse(read('data/search.json'));
 const byKey=new Map(search.map(row=>[row.script+'/'+row.key,row]));
 assert.equal(byKey.size,48671);
 assert.equal(index.scriptsIndex.length,256);
 let choices=0,options=0,ruby=0,sizes=0;
 for(const item of index.scriptsIndex){
  const raw=read('data/scripts/'+item.id+'.json');
  assert.equal(createHash('sha256').update(raw).digest('hex'),item.sha256);
  const {rows,id}=JSON.parse(raw);
  assert.equal(id,item.id);
  assert.equal(rows.length,item.count);
  for(const row of rows){
   const key=id+'/'+row.key;
   const entry=byKey.get(key);
   for(const lang of ['ja','en']){
    assert.equal(entry[lang],row[lang].text);
    assert.doesNotMatch(row[lang].html,/<(?:script|iframe|style|img|a)\b/i);
   }
   byKey.delete(key);
   assert.doesNotMatch(row.en.html,/<(?:ruby|rt)>/);
   ruby+=row.ja.html.split('<ruby>').length-1;
   sizes+=row.en.html.split('source-font-').length-1;
   if(row.en.html.includes('reader-choices')){
    choices++;
    const n=row.en.html.split('<li>').length-1;
    assert.equal(n,row.ja.html.split('<li>').length-1);
    options+=n;
   }
  }
 }
 assert.deepEqual([byKey.size,choices,options,ruby,sizes],[0,13,26,509,29]);
});
test('search and links preserve line zero and script selection',()=>{
 const script=index.scriptsIndex[0].id;
 const url=readerURL('https://example.org/script/',{script,line:'0'});
 const state=stateFromURL(url,index.scriptsIndex);
 assert.equal(state.script,script);
 assert.equal(state.line,'0');
 const sample=[{en:'Light',ja:'光'},{en:'Moonlight',ja:'月'}];
 assert.equal(matchingRows(sample,'light').length,1);
 assert.equal(matchingRows(sample,'光').length,1);
});

test('the credits show the three MAO translation roles in order',()=>{
 const block=read('index.html').match(/<dl class="credits">([\s\S]*?)<\/dl>/)[1];
 assert.deepEqual([...block.matchAll(/<dt>([^<]+)<\/dt><dd>([^<]+)<\/dd>/g)].map(m=>m.slice(1)),
   [['Project Lead','MAO'],['Translator','GPT-6.3 Astra'],['Special Thanks','The People']]);
});
