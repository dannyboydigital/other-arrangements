const fs=require('fs'),path=require('path'),assert=require('assert/strict'),vm=require('vm');
const root=path.resolve(__dirname,'../dist'),data=JSON.parse(fs.readFileSync(root+'/book-data.json')),flow=require(root+'/flow-model.js');
const defaults={view:'core',palette:'all',direction:'all',piece:'all'};
assert.equal(data.looks.length,107);assert.equal(new Set(data.looks.map(l=>l.id)).size,107);
assert.equal(flow.select(data,defaults,new Set()).length,data.looks.filter(l=>l.collection==='core').length);
assert.equal(flow.select(data,defaults,new Set())[0].id,'christmas-after-dark');
const selection=JSON.parse(fs.readFileSync(path.resolve(root,'../editorial-selection.json')));assert.equal(selection.selection.length,selection.recording_saved_count);for(const selected of selection.selection)assert.equal(data.looks.find(l=>l.id===selected.id)?.collection,'core');assert.equal(data.looks.filter(l=>l.collection==='core').length,47);assert.equal(data.looks.filter(l=>l.collection==='explore').length,60);
assert.equal(flow.select(data,{...defaults,view:'explore'},new Set()).length,data.looks.filter(l=>l.collection==='explore').length);
assert.equal(flow.select(data,{...defaults,view:'all'},new Set()).length,data.looks.length);
assert.equal(flow.select(data,{...defaults,view:'saved'},new Set(['tartan-softened'])).length,1);
assert.equal(flow.select(data,{...defaults,view:'saved'},new Set()).length,0);
for(const palette of data.palettes){
 const filtered=flow.select(data,{...defaults,palette:palette.id},new Set());
 assert.ok(filtered.every(l=>l.palette===palette.id||(palette.id!=='black'&&l.alsoPalettes?.includes(palette.id))));
}
for(const theme of data.themes){
 const filtered=flow.select(data,{...defaults,view:'explore',direction:theme.id},new Set());
 assert.ok(filtered.length>0);assert.ok(filtered.every(l=>l.theme===theme.id));
}
assert.equal(data.themes.length,8);
const pieces=new Map(data.pieces.map(p=>[p.id,p])),used=new Set();
assert.ok(data.pieces.length>=108);assert.equal(pieces.size,data.pieces.length);
for(const l of data.looks){
 assert.ok(l.items.every(id=>pieces.has(id)));l.items.forEach(id=>used.add(id));
 assert.ok(l.related.every(id=>data.looks.some(o=>o.id===id)));assert.ok(!l.items.includes('9725')&&!l.items.includes('9747'));
 if(l.alternative){assert.deepEqual([...l.alternative.items].sort(),[...l.items].sort());assert.ok(l.alternative.label&&l.alternative.caption&&fs.existsSync(root+'/'+l.alternative.image));}
 if(l.underneath){
  assert.deepEqual([...l.underneath.items].sort(),l.items.filter(id=>!l.underneath.removed.includes(id)).sort());
  assert.ok(!l.underneath.items.some(id=>pieces.get(id).category==='Bags'||['archive-coat','archive-leather','9698','archive-boy-bomber'].includes(id)));
 }
}
assert.equal(used.size,pieces.size);
assert.equal(pieces.get('9740').label,'Black drawstring trousers');
assert.equal(pieces.get('9707').label,'Baggy grey jeans');
assert.equal(pieces.get('9731').label,'Cream knit vest');
for(const id of ['archive-boy-jumper','archive-boy-bomber','archive-black-rib-scarf','archive-black-bandana']){
 assert.ok(pieces.has(id));assert.ok(data.looks.some(l=>l.items.includes(id)));
}
for(const id of ['9740','9707','9721','9701','archive-boy-jumper']){
 const filtered=flow.select(data,{...defaults,view:'all',piece:id},new Set());
 assert.equal(filtered.length,data.looks.filter(l=>l.items.includes(id)).length);
 assert.ok(filtered.every(l=>l.items.includes(id)));
}
assert.equal(flow.release(0,200,1,200,30),0);
assert.equal(flow.release(29,-200,-1,200,30),29);
assert.equal(flow.release(10,-200,0,200,30),11);
assert.equal(flow.release(10,200,0,200,30),9);
assert.equal(flow.release(10,-2000,-1.8,200,30),22);
assert.ok(flow.release(10,-80,-2.5,90,47)>flow.release(10,-80,0,90,47));
for(const origin of [0,1.4,23,45.8,46])for(const delta of [-1200,-90,0,90,1200])for(const velocity of [-3,0,3]){const target=flow.release(origin,delta,velocity,84,47);assert.ok(Number.isInteger(target)&&target>=0&&target<47);}
assert.ok(flow.step(200,true)<flow.step(200,false));assert.ok(flow.duration(100)<=680);
for(let i=-5;i<=5;i++){
 const p=flow.pose(i,350),q=flow.pose(-i,350);
 assert.equal(p.x,-q.x);assert.equal(p.angle,-q.angle);
 assert.ok(Number.isFinite(p.z)&&p.brightness>=.4&&p.brightness<=1);
}
for(const p of data.pieces)assert.ok(!p.image&&!p.thumbnail&&!p.detailImages);
assert.ok(!JSON.stringify(data).includes('/Users/')&&!JSON.stringify(data).includes('assets/pieces'));
const dailyFit=root+'/daily-fit';
if(fs.existsSync(dailyFit)){
 const garmentIndex=JSON.parse(fs.readFileSync(dailyFit+'/garment-index.json'));
 const edit=data.looks.filter(l=>l.collection==='core');
 const catalogue=JSON.parse(fs.readFileSync(dailyFit+'/looks.json'));
 assert.deepEqual(catalogue.map(l=>l.id),edit.map(l=>l.id));
 const ids=new Set(edit.flatMap(l=>l.items));
 assert.equal(garmentIndex.length,90);
 assert.ok(!ids.has('9764g'));
 assert.deepEqual(garmentIndex.map(p=>p.id),data.pieces.filter(p=>ids.has(p.id)||p.id==='9764g').map(p=>p.id));
 assert.deepEqual(garmentIndex.map(p=>p.id),JSON.parse(fs.readFileSync(dailyFit+'/pieces.json')).map(p=>p.id));
 assert.ok(!ids.has('9706') && !catalogue.some(l=>l.id==='cuff-argument'));
 for(const l of catalogue)assert.equal(l.manualOnly,l.items.some(id=>['9734','9736','9756'].includes(id)));
 for(const p of garmentIndex)assert.deepEqual(new Set(p.looks),new Set(edit.filter(l=>l.items.includes(p.id)).map(l=>l.id)));
 for(const piece of garmentIndex){
  if(piece.id==='9764g'){
   assert.match(piece.name,/lime green beanie/i);
   assert.equal(piece.representativeLook,null);
   assert.equal(piece.representativeImage,null);
   continue;
  }
  assert.ok(piece.looks.length>0);assert.ok(piece.representativeImage&&fs.existsSync(root+'/'+piece.representativeImage));
 }
 for (const page of ['index.html','lookbook.html','studio.html']){
   const html=fs.readFileSync(dailyFit+'/'+page,'utf8');
   for(const [,filename] of html.matchAll(/(?:href|src)="([^"?#]+)/g)){
     assert.ok(fs.existsSync(path.resolve(dailyFit,filename)),page+': missing '+filename);
   }
 }
 const builder=vm.createContext({state:{pieceMap:new Map(garmentIndex.map(p=>[p.id,p]))}});
 vm.runInContext(fs.readFileSync(dailyFit+'/builder.js','utf8'),builder);
 for(const look of catalogue){
   const slots=Array.from(builder.splitOutfit(look));
   assert.equal(slots.length,8);
   assert.deepEqual(slots.filter(Boolean).sort(),look.items.slice().sort(),look.id+' loses a piece in the editor');
 }
 for(const item of garmentIndex)assert.ok(builder.slotFor(item.id)>=0,item.name+' needs a slot');
 assert.equal(builder.slotFor('9764g'),builder.slotFor('9764b'));
 assert.ok(!fs.readFileSync(dailyFit+'/viewer.js','utf8').includes('camera.pitch=clamp'));
 for(const file of ['classic.js','cover.js','builder.js','app.js','viewer.js','studio.js','model.js','fabrics.js','lower.js','tailoring.js','accessories.js','software.js'])new vm.Script(fs.readFileSync(dailyFit+'/'+file,'utf8'));
}
for(const file of ['app.js','flow-model.js'])new vm.Script(fs.readFileSync(root+'/'+file,'utf8'));
if(process.argv.includes('--final')){
 assert.ok(data.pdf?.url&&data.pdf?.webUrl);
 for(const l of data.looks){assert.ok(l.pageImage&&Number.isInteger(l.pdfPage));assert.ok(fs.existsSync(root+'/'+l.pageImage));}
 assert.ok(fs.existsSync(root+'/'+data.pdf.url));assert.equal(data.looks.find(l=>l.id==='christmas-after-dark').pdfPage,2);assert.equal(new Set(data.looks.map(l=>l.pdfPage)).size,data.looks.length);
}
assert.ok(!data.looks.find(l=>l.id==='red-thread').items.includes('9764b'));
assert.ok(fs.existsSync(root+'/assets/fonts/NothingYouCouldDo.ttf'));
console.log('Passed: Cover Flow bounds, pinned Christmas lead, filters, saved selection, full garment coverage, alternate-view integrity and bag-free companions.');
