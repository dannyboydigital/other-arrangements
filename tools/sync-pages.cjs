const fs=require('fs'),path=require('path');
const sharp=require('sharp');
const root=path.resolve(__dirname,'..'),dist=root+'/dist',out=root+'/output';
(async()=>{
 const data=JSON.parse(fs.readFileSync(dist+'/book-data.json')),proof=JSON.parse(fs.readFileSync(out+'/Other-Arrangements.pdf.proof.json'));
 for(const l of data.looks){
  if(!Number.isInteger(proof.pageMap[l.id]))throw Error('Missing PDF mapping '+l.id);
  l.pageImage='assets/pages/'+l.id+'.jpg';l.pdfPage=proof.pageMap[l.id]+1;
  const file=dist+'/'+l.pageImage,buffer=await sharp(file).resize(675,1050,{fit:'contain',background:'#000'}).jpeg({quality:84,mozjpeg:true}).toBuffer();fs.writeFileSync(file,buffer);
 }
 fs.mkdirSync(dist+'/downloads',{recursive:true});fs.copyFileSync(out+'/Other-Arrangements.pdf',dist+'/downloads/Other-Arrangements.pdf');
 fs.writeFileSync(dist+'/book-data.json',JSON.stringify(data,null,2));fs.writeFileSync(dist+'/looks.json',JSON.stringify(data.looks,null,2));
 fs.writeFileSync(dist+'/data.js','window.OA_DATA='+JSON.stringify(data).replaceAll('<','\\u003c')+';');
 console.log(JSON.stringify({pdfPages:proof.pages,lookPagePreviews:data.looks.length,pieces:data.pieces.length,underneath:data.looks.filter(l=>l.underneath).length}));
})().catch(e=>{console.error(e);process.exit(1)});
