// Load diagrams.js with a fake DOM, render every diagram to SVG files (for checking) and dump titles/text as JSON.
const fs=require('fs'),path=require('path');
global.window={}; global.document={readyState:'complete',querySelectorAll:()=>[]};
eval(fs.readFileSync(path.join(__dirname,'..','diagrams.js'),'utf8'));
const DG=window.DG, out={};
fs.mkdirSync(path.join(__dirname,'svg'),{recursive:true});
for(const [k,s] of Object.entries(DG)){
  const texts=[s.title||'',...(s.nodes||[]).map(n=>n.t||''),...(s.edges||[]).map(e=>e.l||'')];
  const extra=((s.pre||'')+(s.post||'')).replace(/<[^>]+>/g,' ');
  out[k]={title:s.title||k,text:(texts.join(' \n ')+' '+extra).replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>')};
}
for(const k of Object.keys(DG)) fs.writeFileSync(path.join(__dirname,"svg",k+".svg"),window.DGrender(DG[k]));
fs.writeFileSync(path.join(__dirname,"dg.json"),JSON.stringify(out,null,1));
console.log(Object.keys(out).length,'diagrams');
