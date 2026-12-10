/* Tiny SVG diagram renderer. Each <figure class="dg" data-dg="key"> gets DG[key] drawn into it.
   Node: {id,x,y (centre),w,h,t:'line1\nline2',k:'rect|dia|ell|circ|actor|store|ext|note|bar',acc,dim,lab,ls}
   Edge: {a,b,l,d (dashed),both,na (no arrow),pts:[[x,y]..] (explicit polyline),s,e (sides l/r/t/b → orthogonal),lx,ly} */
(function(){
const C={ink:'#15161c',mut:'#5b6070',line:'#7c8194',acc:'#7c3aed',accS:'#f3effe',good:'#0f8a5f',goodS:'#e3f6ee',bad:'#d23f3f',badS:'#fdeceb',warnS:'#fff4e0',fill:'#ffffff',grey:'#f3f4f8'};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function tlines(x,y,t,o={}){
  const ls=String(t).split('\n'), fs=o.fs||13, lh=fs*1.28, y0=y-(ls.length-1)*lh/2+fs*0.35;
  return ls.map((l,i)=>{const b=i===0&&o.bold;return `<text x="${x}" y="${(y0+i*lh).toFixed(1)}" text-anchor="${o.anchor||'middle'}" font-size="${i===0?fs:(o.fs2||fs-1)}" font-weight="${b?650:400}" fill="${o.fill||(i===0?C.ink:C.mut)}">${esc(l)}</text>`}).join('');
}
function size(n){
  const ls=String(n.t||'').split('\n'); const longest=Math.max(...ls.map(s=>s.length));
  if(n.k==='circ'){n.w=n.h=n.r?2*n.r:36;return}
  if(n.k==='actor'){n.w=n.w||40;n.h=n.h||70;return}
  n.w=n.w||Math.max(90,longest*7.2+24); n.h=n.h||(ls.length*17+16);
}
function node(n){
  size(n); const {x,y,w,h}=n; const st=n.acc?C.acc:(n.bad?C.bad:(n.good?C.good:C.line));
  const fl=n.acc?C.accS:(n.bad?C.badS:(n.good?C.goodS:(n.dim?C.grey:(n.warn?C.warnS:C.fill)))); const sw=n.acc?2:1.3;
  let s='';
  const bold=n.k!=='note';
  switch(n.k){
    case 'dia': s+=`<polygon points="${x-w/2},${y} ${x},${y-h/2} ${x+w/2},${y} ${x},${y+h/2}" fill="${fl}" stroke="${st}" stroke-width="${sw}"/>`; break;
    case 'ell': s+=`<ellipse cx="${x}" cy="${y}" rx="${w/2}" ry="${h/2}" fill="${fl}" stroke="${st}" stroke-width="${sw}"/>`; break;
    case 'circ': s+=`<circle cx="${x}" cy="${y}" r="${w/2}" fill="${fl}" stroke="${st}" stroke-width="${sw}"/>`;
      s+=`<text x="${x}" y="${y+4.5}" text-anchor="middle" font-size="13" font-weight="650" fill="${C.ink}">${esc(n.n||'')}</text>`;
      if(n.t){const L=n.ls==='l'; s+=tlines(L?x-w/2-7:x+w/2+7,y+(n.ty||0),n.t,{anchor:L?'end':'start',fs:12.5,fill:C.ink});}
      return s;
    case 'actor': s+=`<circle cx="${x}" cy="${y-h/2+9}" r="9" fill="none" stroke="${C.ink}" stroke-width="1.4"/><path d="M${x} ${y-h/2+18}V${y+8} M${x-15} ${y-12}H${x+15} M${x} ${y+8}L${x-12} ${y+26} M${x} ${y+8}L${x+12} ${y+26}" stroke="${C.ink}" stroke-width="1.4" fill="none"/>`;
      return s+tlines(x,y+h/2+12,n.t,{bold:true});
    case 'store': s+=`<path d="M${x-w/2} ${y-h/2}H${x+w/2} M${x-w/2} ${y+h/2}H${x+w/2} M${x-w/2+26} ${y-h/2}V${y+h/2} M${x-w/2} ${y-h/2}V${y+h/2}" stroke="${st}" stroke-width="1.4" fill="none"/>`;
      s+=`<text x="${x-w/2+13}" y="${y+4.5}" text-anchor="middle" font-size="12" font-weight="650" fill="${C.ink}">${esc(n.n||'D')}</text>`;
      return s+tlines(x+13,y,n.t,{fs:12.5});
    case 'ext': s+=`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" fill="${C.grey}" stroke="${C.ink}" stroke-width="1.5"/>`; break;
    case 'note': return tlines(x,y,n.t,{anchor:n.anchor||'middle',fs:n.fs||12.5,fill:n.col||C.mut});
    default: s+=`<rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="8" fill="${fl}" stroke="${st}" stroke-width="${sw}"${n.d?' stroke-dasharray="5 4"':''}/>`;
  }
  return s+tlines(x,y,n.t,{bold});
}
function clip(n,px,py){ // boundary point of n toward (px,py)
  const dx=px-n.x, dy=py-n.y; if(!dx&&!dy) return [n.x,n.y];
  let t; const a=n.w/2, b=n.h/2;
  if(n.k==='ell'||n.k==='circ') t=1/Math.sqrt((dx/a)**2+(dy/b)**2);
  else if(n.k==='dia') t=1/(Math.abs(dx)/a+Math.abs(dy)/b);
  else t=Math.min(Math.abs(dx)>1e-9?a/Math.abs(dx):1e9, Math.abs(dy)>1e-9?b/Math.abs(dy):1e9);
  return [n.x+dx*t, n.y+dy*t];
}
function side(n,s){const{x,y,w,h}=n;return s==='l'?[x-w/2,y]:s==='r'?[x+w/2,y]:s==='t'?[x,y-h/2]:[x,y+h/2];}
function edge(e,N,uid){
  let p;
  if(e.pts){p=e.pts.map(q=>q.slice());
    if(e.a&&N[e.a]&&e.clipA!==false){p.unshift(clip(N[e.a],p[0][0],p[0][1]));}
    if(e.b&&N[e.b]&&e.clipB!==false){p.push(clip(N[e.b],p[p.length-1][0],p[p.length-1][1]));}
  } else {
    const A=N[e.a],B=N[e.b];
    if(e.s||e.e){
      const s=e.s||'r', t=e.e||'l', p0=side(A,s), p1=side(B,t), hv=x=>x==='l'||x==='r';
      if(hv(s)&&hv(t)){const mx=(p0[0]+p1[0])/2;p=[p0,[mx,p0[1]],[mx,p1[1]],p1];}
      else if(!hv(s)&&!hv(t)){const my=(p0[1]+p1[1])/2;p=[p0,[p0[0],my],[p1[0],my],p1];}
      else if(hv(s)) p=[p0,[p1[0],p0[1]],p1]; else p=[p0,[p0[0],p1[1]],p1];
    } else p=[clip(A,B.x,B.y),clip(B,A.x,A.y)];
  }
  const d='M'+p.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join(' L');
  const col=e.acc?C.acc:(e.bad?C.bad:C.line), mk=e.acc?'a':(e.bad?'b':'g');
  let s=`<path d="${d}" fill="none" stroke="${col}" stroke-width="${e.acc?1.8:1.3}"${e.d?' stroke-dasharray="5 4"':''}${e.na?'':` marker-end="url(#${uid}${mk})"`}${e.both?` marker-start="url(#${uid}${mk})"`:''}/>`;
  if(e.l){
    let lx,ly; if(e.lx!=null){lx=e.lx;ly=e.ly;} else {const i=Math.floor((p.length-1)/2), a=p[i], b=p[i+1]; lx=(a[0]+b[0])/2; ly=(a[1]+b[1])/2;
      const horiz=Math.abs(b[1]-a[1])<Math.abs(b[0]-a[0]); if(horiz) ly-=7; else lx+=6;}
    const anchor=e.la||(e.lx!=null?'middle':(Math.abs((p[Math.floor((p.length-1)/2)+1]||p[0])[1]-p[Math.floor((p.length-1)/2)][1])<Math.abs((p[Math.floor((p.length-1)/2)+1]||p[0])[0]-p[Math.floor((p.length-1)/2)][0])?'middle':'start'));
    s+=`<text x="${lx}" y="${ly}" text-anchor="${anchor}" font-size="11.5" fill="${e.acc?C.acc:C.mut}" paint-order="stroke" stroke="#fff" stroke-width="4">${esc(e.l)}</text>`;
  }
  return s;
}
let U=0;
function render(spec){
  const uid='m'+(U++)+'_'; const N={}; (spec.nodes||[]).forEach(n=>{size(n);N[n.id]=n;});
  const defs=`<defs>${[['g',C.line],['a',C.acc],['b',C.bad]].map(([k,c])=>`<marker id="${uid}${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join('')}</defs>`;
  const title=spec.title?`<text x="${spec.tx||16}" y="22" font-size="15" font-weight="700" fill="${C.ink}">${esc(spec.title)}</text>`:'';
  const dy=spec.dy||0; return `<svg viewBox="0 0 ${spec.w} ${spec.h+dy}" role="img" aria-label="${esc(spec.title||'diagram')}" xmlns="http://www.w3.org/2000/svg">${defs}${title}<g transform="translate(0,${dy})">${spec.pre||''}${(spec.edges||[]).map(e=>edge(e,N,uid)).join('')}${(spec.nodes||[]).map(node).join('')}${spec.post||''}</g></svg>`;
}
const T=(x,y,t,o)=>tlines(x,y,t,o||{});
const R=(x,y,w,h,f,st,extra)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${f||C.fill}" stroke="${st||C.line}" stroke-width="1.2" ${extra||''}/>`;

const DG={};

/* ================= UNIT 1 ================= */
DG.sdlc={w:760,h:330,title:'SDLC: six phases, each with entry/exit criteria and a deliverable',
 nodes:[
  {id:'r',x:380,y:62,t:'1. Requirements\nSRS, RTM',acc:1},
  {id:'d',x:600,y:125,t:'2. Design\narchitecture + detailed design'},
  {id:'i',x:600,y:225,t:'3. Implementation\ncode + unit tests'},
  {id:'te',x:380,y:290,t:'4. Testing\nintegration, system, acceptance'},
  {id:'de',x:160,y:225,t:'5. Deployment\nrelease, install'},
  {id:'m',x:160,y:125,t:'6. Maintenance\ncorrective, adaptive, perfective'},
  {id:'c',x:380,y:175,k:'note',t:'Run through every phase:\nproject management · SCM · QA / reviews\n(feasibility study comes before phase 1)'}],
 edges:[{a:'r',b:'d'},{a:'d',b:'i'},{a:'i',b:'te'},{a:'te',b:'de'},{a:'de',b:'m'},{a:'m',b:'r',d:1,l:'next version'}]};

DG.waterfall={w:760,h:340,dy:12,title:'Waterfall: sequential, each phase signed off and frozen',
 nodes:[
  {id:'a',x:95,y:60,w:150,t:'Requirements\nSRS signed off'},
  {id:'b',x:210,y:115,w:150,t:'System design\narchitecture doc'},
  {id:'c',x:325,y:170,w:150,t:'Implementation\nsource code'},
  {id:'d',x:440,y:225,w:150,t:'Integration + test\ntest report'},
  {id:'e',x:555,y:280,w:150,t:'Deployment\nrelease'},
  {id:'f',x:670,y:325,w:150,h:30,t:'Maintenance'},
  {id:'n',x:560,y:80,k:'note',t:'Use when: stable, well-known requirements,\nshort project, regulated domain.\nWeak when: requirements change; users see\nworking software only at the end.'}],
 edges:[{a:'a',b:'b',s:'r',e:'t'},{a:'b',b:'c',s:'r',e:'t'},{a:'c',b:'d',s:'r',e:'t'},{a:'d',b:'e',s:'r',e:'t'},{a:'e',b:'f',s:'r',e:'t'}]};
DG.waterfall.h=350;

DG.vmodel={w:760,h:330,title:'V-model: each left-side phase writes the test plan executed on the right',
 nodes:[
  {id:'ur',x:100,y:50,w:160,t:'User requirements'},
  {id:'sr',x:160,y:110,w:160,t:'System requirements'},
  {id:'ad',x:220,y:170,w:160,t:'Architecture / HLD'},
  {id:'dd',x:280,y:230,w:160,t:'Detailed design / LLD'},
  {id:'co',x:380,y:292,w:120,t:'Coding',acc:1},
  {id:'ut',x:480,y:230,w:160,t:'Unit testing'},
  {id:'it',x:540,y:170,w:160,t:'Integration testing'},
  {id:'st',x:600,y:110,w:160,t:'System testing'},
  {id:'at',x:660,y:50,w:160,t:'Acceptance testing'},
  {id:'v1',x:120,y:300,k:'note',t:'← Verification (static:\nreviews, inspections)'},
  {id:'v2',x:640,y:300,k:'note',t:'Validation (dynamic:\nexecute tests) →'}],
 edges:[{a:'ur',b:'sr',s:'b',e:'l',na:0},{a:'sr',b:'ad',s:'b',e:'l'},{a:'ad',b:'dd',s:'b',e:'l'},{a:'dd',b:'co',s:'b',e:'l'},
  {a:'co',b:'ut',s:'r',e:'b'},{a:'ut',b:'it',s:'r',e:'b'},{a:'it',b:'st',s:'r',e:'b'},{a:'st',b:'at',s:'r',e:'b'},
  {a:'ur',b:'at',d:1,l:'acceptance test plan'},{a:'sr',b:'st',d:1,l:'system test plan'},{a:'ad',b:'it',d:1,l:'integration test plan'},{a:'dd',b:'ut',d:1,l:'unit test plan',lx:380,ly:256}]};

DG.itinc={w:760,h:250,title:'Incremental adds new parts; iterative refines the whole',
 nodes:[
  {id:'l1',x:70,y:75,k:'note',t:'Incremental',fs:14,col:'#1d1d1f'},
  {id:'a1',x:230,y:75,w:150,t:'Release 1\nmodule A'},
  {id:'a2',x:430,y:75,w:150,t:'Release 2\nA + B'},
  {id:'a3',x:630,y:75,w:150,t:'Release 3\nA + B + C',acc:1},
  {id:'l2',x:70,y:175,k:'note',t:'Iterative',fs:14,col:'#1d1d1f'},
  {id:'b1',x:230,y:175,w:150,t:'Iteration 1\nrough whole system'},
  {id:'b2',x:430,y:175,w:150,t:'Iteration 2\nrefined whole'},
  {id:'b3',x:630,y:175,w:150,t:'Iteration 3\npolished whole',acc:1},
  {id:'n',x:430,y:232,k:'note',t:'Incremental: never rework delivered parts · Iterative: revisit and refine everything, leverages learning'}],
 edges:[{a:'a1',b:'a2'},{a:'a2',b:'a3'},{a:'b1',b:'b2'},{a:'b2',b:'b3'}]};

(function(){ // spiral
  let d='M380 185', x=380, r=14, dir=1; for(let i=0;i<9;i++){const nx=x+dir*2*r; d+=` A${r} ${r} 0 0 1 ${nx} 185`; x=nx; r+=14; dir=-dir;}
  DG.spiral={w:760,h:370,title:'Spiral (Boehm): every loop = one phase; risk analysis each time round',
   pre:`<path d="M380 50V330 M130 185H630" stroke="#c9c6bd" stroke-width="1.2"/><path d="${d}" fill="none" stroke="${C.acc}" stroke-width="1.8"/>`,
   post:T(150,70,'1. Determine objectives,\nalternatives, constraints',{bold:1})+T(620,70,'2. Evaluate alternatives;\nidentify + resolve RISKS (prototype)',{bold:1})+T(620,312,'3. Develop and test\nthe next-level product',{bold:1})+T(150,312,'4. Plan the next iteration\n(review with customer)',{bold:1})+T(680,200,'radius = cumulative\ncost; risk falls as\nthe spiral grows',{fs:12}),
   nodes:[]};
})();

DG.scrum={w:760,h:340,title:'Scrum: one sprint (1-4 weeks) from backlog to increment',
 nodes:[
  {id:'pb',x:75,y:70,w:120,t:'Product\nbacklog'},
  {id:'sp',x:222,y:70,w:130,t:'Sprint planning\n(what + how)'},
  {id:'sb',x:372,y:70,w:120,t:'Sprint\nbacklog'},
  {id:'s',x:525,y:70,w:140,k:'ell',h:60,t:'Sprint\n1-4 weeks',acc:1},
  {id:'inc',x:690,y:70,w:110,t:'Potentially\nshippable\nincrement'},
  {id:'ds',x:525,y:180,w:150,t:'Daily scrum, 15 min\ndone / next / blockers'},
  {id:'rv',x:690,y:180,w:110,t:'Sprint review\n(demo to PO)'},
  {id:'rt',x:372,y:262,w:170,t:'Sprint retrospective\nwell / improve'},
  {id:'ro',x:380,y:322,k:'note',t:'Roles: Product Owner (owns + orders backlog) · Scrum Master (servant leader, removes blockers) · Developers (self-organising)'}],
 edges:[{a:'pb',b:'sp'},{a:'sp',b:'sb'},{a:'sb',b:'s'},{a:'s',b:'inc'},{a:'s',b:'ds',pts:[[510,100],[510,160]],clipA:false},{a:'ds',b:'s',pts:[[540,160],[540,100]],clipB:false,l:'every day'},
  {a:'inc',b:'rv'},{a:'rv',b:'rt',s:'b',e:'r'},{a:'rt',b:'sp',s:'l',e:'b',l:'next sprint'}]};

DG.reprocess={w:760,h:230,title:'Requirements engineering: iterative, ends in an approved baseline',
 nodes:[
  {id:'f',x:80,y:70,w:125,t:'Feasibility\nGO / NO-GO'},
  {id:'e',x:228,y:70,w:150,t:'Elicitation\ninterviews, ethnography'},
  {id:'a',x:385,y:70,w:135,t:'Analysis\nmodel, prioritise\n(MoSCoW), resolve'},
  {id:'s',x:535,y:70,w:125,t:'Specification\nSRS (IEEE 830)'},
  {id:'v',x:685,y:70,w:140,t:'Validation\nreviews, prototypes',acc:1},
  {id:'m',x:385,y:185,w:600,t:'Requirements management: baseline + RTM + formal change control (CR → impact → CCB)'}],
 edges:[{a:'f',b:'e'},{a:'e',b:'a'},{a:'a',b:'s'},{a:'s',b:'v'},{a:'v',b:'m',s:'b',e:'r'},{a:'m',b:'e',s:'l',e:'b',d:1,l:'iterate'}]};
DG.reprocess.nodes[0].w=115;

DG.change={w:760,h:270,dy:26,title:'Formal change control for an approved (safety) requirement',
 nodes:[
  {id:'cr',x:70,y:110,w:115,t:'1. Change request\nrationale, hazard ref'},
  {id:'lg',x:205,y:110,w:110,t:'2. Log + ID\nin tracker'},
  {id:'ia',x:350,y:110,w:140,t:'3. Impact analysis\nvia RTM + safety\nre-assessment'},
  {id:'cc',x:505,y:110,w:120,h:76,k:'dia',t:'4. CCB\ndecision'},
  {id:'im',x:670,y:110,w:140,t:'5. Implement on\nbranch with CR ID'},
  {id:'rj',x:505,y:30,w:200,h:30,t:'Reject / defer → inform requester',dim:1},
  {id:'ve',x:670,y:215,w:140,t:'6. Verify\nrerun tests + regression'},
  {id:'ub',x:470,y:215,w:150,t:'7. Update baseline,\nRTM, documents'},
  {id:'rl',x:270,y:215,w:150,t:'8. Release notes +\ncommunicate; audit trail',acc:1}],
 edges:[{a:'cr',b:'lg'},{a:'lg',b:'ia'},{a:'ia',b:'cc'},{a:'cc',b:'im',l:'approve',lx:582,ly:100},{a:'cc',b:'rj'},{a:'im',b:'ve'},{a:'ve',b:'ub'},{a:'ub',b:'rl'}]};

DG.usecase={w:760,h:330,dy:22,title:'Use-case diagram: online exam portal',
 pre:`<rect x="190" y="18" width="470" height="296" rx="12" fill="none" stroke="#6b6f76" stroke-width="1.3"/>`+T(205,40,'Online Exam Portal',{anchor:'start',bold:1,fs:13}),
 nodes:[
  {id:'stu',x:80,y:160,k:'actor',t:'Student'},
  {id:'exa',x:710,y:160,k:'actor',t:'Examiner'},
  {id:'lg',x:440,y:62,w:130,h:38,k:'ell',t:'Log in'},
  {id:'te',x:300,y:125,w:140,h:40,k:'ell',t:'Take exam'},
  {id:'vr',x:300,y:205,w:140,h:40,k:'ell',t:'View result'},
  {id:'re',x:300,y:280,w:170,h:40,k:'ell',t:'Request re-evaluation'},
  {id:'ce',x:560,y:125,w:140,h:40,k:'ell',t:'Create exam'},
  {id:'ev',x:560,y:205,w:150,h:40,k:'ell',t:'Evaluate answers'}],
 edges:[{a:'stu',b:'te',na:1},{a:'stu',b:'vr',na:1},{a:'stu',b:'re',na:1},{a:'exa',b:'ce',na:1},{a:'exa',b:'ev',na:1},
  {a:'te',b:'lg',d:1,l:'«include»'},{a:'ce',b:'lg',d:1,l:'«include»'},{a:'re',b:'vr',d:1,l:'«extend»'}]};

DG.testtree={w:760,h:330,title:'Broad categories of testing (draw this tree)',
 nodes:[
  {id:'t',x:380,y:50,w:120,t:'Testing',acc:1},
  {id:'s',x:170,y:125,w:200,t:'Static = verification\n(no execution)'},
  {id:'d',x:560,y:125,w:200,t:'Dynamic = validation\n(execute code)'},
  {id:'s1',x:65,y:215,w:110,t:'Reviews,\nwalkthroughs'},
  {id:'s2',x:175,y:215,w:95,t:'Inspections'},
  {id:'s3',x:280,y:215,w:100,t:'Static\nanalysis, SAST'},
  {id:'d1',x:420,y:215,w:125,t:'Black box\nEP, BVA, decision\ntable, state trans.'},
  {id:'d2',x:560,y:215,w:125,t:'White box\nstatement, branch,\npath, CC'},
  {id:'d3',x:695,y:215,w:120,t:'Non-functional\nperformance, load,\nstress, security'},
  {id:'lv',x:470,y:300,w:560,t:'Levels: unit → integration → system → acceptance (alpha, beta, UAT)'}],
 edges:[{a:'t',b:'s',s:'b',e:'t'},{a:'t',b:'d',s:'b',e:'t'},{a:'s',b:'s1',s:'b',e:'t'},{a:'s',b:'s2',s:'b',e:'t'},{a:'s',b:'s3',s:'b',e:'t'},
  {a:'d',b:'d1',s:'b',e:'t'},{a:'d',b:'d2',s:'b',e:'t'},{a:'d',b:'d3',s:'b',e:'t'}]};

DG.secdlc={w:760,h:220,title:'Security Development Life Cycle: security in every phase',
 nodes:[
  {id:'a',x:85,y:70,w:140,t:'0. Training\nthreat modelling,\nsecure coding'},
  {id:'b',x:265,y:70,w:160,t:'1. Requirements\nthreat model + SRA\n→ security reqs'},
  {id:'c',x:450,y:70,w:160,t:'2. Design\nattack-surface reduction,\ndefence in depth'},
  {id:'d',x:640,y:70,w:170,t:'3. Implementation\nban unsafe APIs,\nstatic analysis'},
  {id:'e',x:640,y:175,w:170,t:'4. Verification\ndynamic analysis, fuzzing'},
  {id:'f',x:450,y:175,w:160,t:'5. Release\nFinal Security Review,\nincident response plan',acc:1},
  {id:'g',x:265,y:175,w:160,t:'6. Response\nservice + patch'}],
 edges:[{a:'a',b:'b'},{a:'b',b:'c'},{a:'c',b:'d'},{a:'d',b:'e'},{a:'e',b:'f'},{a:'f',b:'g'}]};

/* ================= UNIT 2 ================= */
DG.triangle={w:760,h:300,title:'Triple constraint: change one side and the others must give',
 pre:`<polygon points="380,48 150,262 610,262" fill="${C.accS}" stroke="${C.acc}" stroke-width="2"/>`,
 post:T(380,38,'SCOPE (features)',{bold:1})+T(130,282,'TIME (schedule)',{bold:1})+T(630,282,'COST (budget)',{bold:1})+T(380,190,'QUALITY\n(the hidden 4th side)',{bold:1,fill:C.acc})+
  T(24,80,'PM owns the balance.\nFixed deadline → cut scope\nor add cost (contractors).\nSqueeze all three → quality\nslips: defects, rework.',{anchor:'start',fs:12.5}),
 nodes:[]};

DG.pmlc={w:760,h:230,title:'Project management life cycle',
 nodes:[
  {id:'i',x:90,y:70,w:150,t:'1. Initiation\ncharter, feasibility,\nstakeholders'},
  {id:'p',x:280,y:70,w:180,t:'2. Planning\nWBS, estimates, schedule,\nrisk plan, RACI'},
  {id:'e',x:470,y:70,w:150,t:'3. Execution\nbuild, team, comms'},
  {id:'c',x:660,y:70,w:150,t:'5. Closure\nhandover, lessons,\nrelease resources',acc:1},
  {id:'m',x:375,y:180,w:340,t:'4. Monitoring + control (runs alongside)\ntrack vs baseline, critical path, change control'}],
 edges:[{a:'i',b:'p'},{a:'p',b:'e'},{a:'e',b:'c'},{a:'m',b:'p',d:1,both:1,pts:[[280,155]],clipA:true},{a:'m',b:'e',d:1,both:1,pts:[[470,155]]}]};

DG.risk={w:760,h:220,title:'Risk management process (continuous loop)',
 nodes:[
  {id:'i',x:110,y:70,w:180,t:'1. Identify\nproject / product / business\nrisks → risk register'},
  {id:'a',x:380,y:70,w:180,t:'2. Analyse\nlikelihood (H/M/L) ×\nimpact (H/M/L)'},
  {id:'p',x:650,y:70,w:180,t:'3. Plan\navoid / minimise /\ncontingency'},
  {id:'m',x:380,y:180,w:300,t:'4. Monitor\nwatch indicators, reassess every sprint',acc:1}],
 edges:[{a:'i',b:'a'},{a:'a',b:'p'},{a:'p',b:'m',s:'b',e:'r'},{a:'m',b:'i',s:'l',e:'b'}]};

(function(){ // Gantt
  const tasks=[['Requirements',0,2,1],['Design',2,4,1],['Backend',4,8,1],['Frontend',4,7,0],['Testing',8,10,1],['Deployment',10,11,1]];
  const x0=170,sc=48,y0=55; let s='';
  for(let w=0;w<=11;w++){s+=`<line x1="${x0+w*sc}" y1="${y0-12}" x2="${x0+w*sc}" y2="${y0+tasks.length*34}" stroke="#ebe9e2"/>`+`<text x="${x0+w*sc}" y="${y0-18}" text-anchor="middle" font-size="11" fill="${C.mut}">${w}</text>`;}
  tasks.forEach(([n,a,b,c],i)=>{const y=y0+i*34; s+=`<text x="${x0-12}" y="${y+14}" text-anchor="end" font-size="13" fill="${C.ink}">${n}</text><rect x="${x0+a*sc}" y="${y+3}" width="${(b-a)*sc}" height="16" rx="4" fill="${c?C.acc:'#b9bcc2'}"/>`;
    if(!c) s+=`<rect x="${x0+b*sc}" y="${y+3}" width="${sc}" height="16" rx="4" fill="none" stroke="#b9bcc2" stroke-dasharray="4 3"/><text x="${x0+(b+0.5)*sc}" y="${y+15}" text-anchor="middle" font-size="10.5" fill="${C.mut}">slack</text>`;});
  s+=`<text x="${x0+5.5*sc}" y="${y0+tasks.length*34+22}" text-anchor="middle" font-size="12.5" fill="${C.mut}">weeks → · blue = critical path (zero slack): Req → Design → Backend → Testing → Deploy = 11 weeks</text>`;
  DG.gantt={w:760,h:300,title:'Gantt chart with critical path',post:s,nodes:[]};
})();

DG.mvc={w:760,h:300,title:'MVC: Model = data + rules, View = UI, Controller = handles input',
 nodes:[
  {id:'u',x:70,y:200,k:'actor',t:'User'},
  {id:'v',x:250,y:200,w:170,t:'View\nrenders UI (login page)'},
  {id:'c',x:560,y:200,w:190,t:'Controller\nvalidates input, calls model'},
  {id:'m',x:405,y:70,w:220,t:'Model\ndata + business logic (User,\nauthenticate()), talks to DB',acc:1}],
 edges:[{a:'u',b:'v',both:1},{a:'v',b:'c',pts:[[335,192],[465,192]],l:'user action (submit)'},{a:'c',b:'v',pts:[[465,214],[335,214]],l:'select view',ly:232,lx:400},
  {a:'c',b:'m',l:'update / query'},{a:'m',b:'v',d:1,l:'notify / data'}]};
DG.mvc.edges[2].clipA=false;DG.mvc.edges[2].clipB=false;DG.mvc.edges[1].clipA=false;DG.mvc.edges[1].clipB=false;

DG.view41={w:760,h:310,dy:16,title:'Kruchten 4+1 view model',
 nodes:[
  {id:'sc',x:380,y:160,w:200,h:76,k:'ell',t:'+1 Scenarios\n(use cases tie\nthe views together)',acc:1},
  {id:'l',x:150,y:60,w:230,t:'Logical view\nfunctionality for end users\nclass / object diagrams'},
  {id:'d',x:610,y:60,w:230,t:'Development view\nmodules for programmers\ncomponent / package diagrams'},
  {id:'p',x:150,y:260,w:230,t:'Process view\nconcurrency, performance\nfor integrators: activity, sequence'},
  {id:'ph',x:610,y:260,w:230,t:'Physical view\nhardware mapping for sys eng.\ndeployment diagram'}],
 edges:[{a:'sc',b:'l',na:1},{a:'sc',b:'d',na:1},{a:'sc',b:'p',na:1},{a:'sc',b:'ph',na:1}]};

DG.layered={w:760,h:260,title:'Layered style: each layer only calls the one below',
 nodes:[
  {id:'a',x:280,y:60,w:380,t:'Presentation (UI)'},
  {id:'b',x:280,y:115,w:380,t:'Business / application logic'},
  {id:'c',x:280,y:170,w:380,t:'Persistence / data access'},
  {id:'d',x:280,y:225,w:380,t:'Database',acc:1},
  {id:'n',x:590,y:140,k:'note',anchor:'start',t:'+ separation of concerns,\n  swap a layer, testable\n− overhead per layer\nExamples: OSI / TCP-IP stack,\nbanking (audit + security\nboundaries per layer)'}],
 edges:[{a:'a',b:'b'},{a:'b',b:'c'},{a:'c',b:'d'}]};
DG.layered.nodes[4].x=500;

DG.styles={w:760,h:300,title:'Three more styles to sketch in 30 seconds',
 nodes:[
  {id:'n1',x:20,y:48,k:'note',anchor:'start',t:'Pipes and filters (compiler, weather data)',col:'#1d1d1f'},
  {id:'p0',x:70,y:85,w:90,t:'source'},{id:'p1',x:210,y:85,w:110,t:'lexer'},{id:'p2',x:360,y:85,w:110,t:'parser'},{id:'p3',x:510,y:85,w:110,t:'code gen'},{id:'p4',x:660,y:85,w:90,t:'output'},
  {id:'n2',x:20,y:145,k:'note',anchor:'start',t:'Client-server (email, online banking)',col:'#1d1d1f'},
  {id:'c1',x:70,y:180,w:90,t:'client'},{id:'c2',x:70,y:230,w:90,t:'client'},{id:'sv',x:260,y:205,w:110,t:'server',acc:1},{id:'db',x:420,y:205,w:90,t:'DB'},
  {id:'n3',x:500,y:145,k:'note',anchor:'start',t:'Event-driven (Node.js)',col:'#1d1d1f'},
  {id:'pr',x:540,y:205,w:80,t:'producer'},{id:'bus',x:650,y:205,w:80,h:90,t:'event\nbus',acc:1},{id:'s1',x:540,y:265,w:80,t:'consumer'}],
 edges:[{a:'p0',b:'p1',l:'pipe'},{a:'p1',b:'p2'},{a:'p2',b:'p3'},{a:'p3',b:'p4'},{a:'c1',b:'sv'},{a:'c2',b:'sv'},{a:'sv',b:'db'},{a:'pr',b:'bus',l:'publish'},{a:'bus',b:'s1',l:'subscribe'}]};
DG.styles.nodes.find(n=>n.id==='pr').y=180; DG.styles.nodes.find(n=>n.id==='s1').y=250; DG.styles.nodes.find(n=>n.id==='bus').y=215; DG.styles.nodes.find(n=>n.id==='bus').x=690;

DG.strangler={w:760,h:270,title:'Strangler pattern: migrate a monolith one feature at a time',
 nodes:[
  {id:'cl',x:75,y:130,w:110,t:'Clients'},
  {id:'f',x:255,y:130,w:160,t:'Facade / API gateway\nroutes each request',acc:1},
  {id:'mo',x:490,y:60,w:200,t:'Legacy monolith\n(shrinks over time)',dim:1},
  {id:'ns',x:490,y:200,w:200,t:'New microservices\neach owns its data'},
  {id:'acl',x:680,y:130,w:130,t:'Anti-corruption\nlayer (translate)',d:1},
  {id:'n',x:380,y:258,k:'note',t:'Incremental + reversible: the system keeps running; flip routes back if a new service misbehaves'}],
 edges:[{a:'cl',b:'f'},{a:'f',b:'mo',l:'old features',lx:340,ly:78},{a:'f',b:'ns',l:'migrated features',lx:330,ly:196},{a:'ns',b:'acl',d:1},{a:'acl',b:'mo',d:1}]};

DG.component={w:760,h:220,title:'UML component diagram: provided (ball) and required (socket) interfaces',
 pre:`<line x1="70" y1="100" x2="40" y2="100" stroke="${C.ink}" stroke-width="1.4"/><circle cx="32" cy="100" r="8" fill="#fff" stroke="${C.ink}" stroke-width="1.4"/>`+
  `<line x1="250" y1="100" x2="333" y2="100" stroke="${C.ink}" stroke-width="1.4"/><path d="M345 87 A13 13 0 0 0 345 113" fill="none" stroke="${C.ink}" stroke-width="1.6"/>`+
  `<line x1="460" y1="100" x2="356" y2="100" stroke="${C.ink}" stroke-width="1.4"/><circle cx="348" cy="100" r="8" fill="#fff" stroke="${C.ink}" stroke-width="1.4"/>`+
  `<rect x="70" y="60" width="180" height="80" rx="4" fill="#fff" stroke="${C.ink}" stroke-width="1.4"/><rect x="460" y="60" width="180" height="80" rx="4" fill="#fff" stroke="${C.ink}" stroke-width="1.4"/>`+
  `<rect x="222" y="68" width="18" height="14" fill="#fff" stroke="${C.ink}"/><rect x="216" y="71" width="8" height="3" fill="#fff" stroke="${C.ink}"/><rect x="216" y="77" width="8" height="3" fill="#fff" stroke="${C.ink}"/>`+
  `<rect x="612" y="68" width="18" height="14" fill="#fff" stroke="${C.ink}"/><rect x="606" y="71" width="8" height="3" fill="#fff" stroke="${C.ink}"/><rect x="606" y="77" width="8" height="3" fill="#fff" stroke="${C.ink}"/>`,
 post:T(160,92,'«component»\nOrderService',{bold:0})+T(550,92,'«component»\nPaymentService')+T(32,124,'IOrder\n(provided)',{fs:11.5})+T(300,80,'requires IPayment',{fs:11.5})+T(400,80,'provides IPayment',{fs:11.5})+
  T(348,165,'Ball inside socket = assembly connector. Dashed «use» arrow = usage dependency. Port = small square on the boundary.',{fs:12.5}),
 nodes:[]};

(function(){ // cohesion + coupling scales
  const coh=['Coincidental','Logical','Temporal','Procedural','Communicational','Sequential','Functional'];
  const cou=['Content','Common','External','Control','Stamp','Data'];
  let s=T(20,52,'Cohesion (within a module): weakest → strongest',{anchor:'start',bold:1});
  coh.forEach((c,i)=>{const x=20+i*104; s+=`<rect x="${x}" y="64" width="100" height="34" rx="5" fill="${C.acc}" fill-opacity="${0.08+i*0.12}" stroke="${C.acc}" stroke-opacity=".5"/>`+T(x+50,81,c,{fs:12,fill:i>4?'#fff':C.ink});});
  s+=T(20,138,'Coupling (between modules): tightest (bad) → loosest (good)',{anchor:'start',bold:1});
  cou.forEach((c,i)=>{const x=20+i*121; s+=`<rect x="${x}" y="150" width="117" height="34" rx="5" fill="${C.good}" fill-opacity="${0.08+i*0.15}" stroke="${C.good}" stroke-opacity=".5"/>`+T(x+58,167,c,{fs:12.5,fill:i>3?'#fff':C.ink});});
  s+=T(380,215,'Mnemonic (weak → strong): "Coincidentally Lazy Tigers Prefer Comfy Sofas, Fine" = C L T P C S F · Goal: HIGH cohesion, LOW coupling',{fs:12});
  DG.cohcoup={w:760,h:232,title:'Cohesion and coupling scales',post:s,nodes:[]};
})();

DG.pump={w:760,h:290,dy:18,title:'Refactor a low-cohesion, tightly-coupled class (PumpManager PYQ)',
 nodes:[
  {id:'b',x:115,y:150,w:190,h:150,t:'PumpManager\n(before)\n• readVoltage()\n• calcFlowRate()\n• toCSV()\n• sendOverWiFi()',bad:1},
  {id:'c',x:380,y:150,w:170,t:'PumpMonitor\nthin coordinator',acc:1},
  {id:'s',x:635,y:45,w:200,t:'SensorReader\nbehind IMotorSensor'},
  {id:'f',x:635,y:115,w:200,t:'FlowCalculator\npure function, easy test'},
  {id:'l',x:635,y:185,w:200,t:'LogFormatter (CSV)'},
  {id:'t',x:635,y:250,w:200,t:'LogTransport\nbehind ILogSender (Wi-Fi)'}],
 edges:[{a:'b',b:'c',l:'split',d:1},{a:'c',b:'s'},{a:'c',b:'f'},{a:'c',b:'l'},{a:'c',b:'t'}]};

DG.dfd0={w:760,h:230,title:'DFD level 0 (context): hotel reservation system',
 nodes:[
  {id:'g',x:90,y:120,w:110,h:56,k:'ext',t:'Guest'},
  {id:'a',x:670,y:120,w:110,h:56,k:'ext',t:'Admin'},
  {id:'p',x:380,y:120,w:200,h:120,k:'ell',t:'0\nHotel Reservation\nSystem',acc:1}],
 edges:[{a:'g',b:'p',pts:[[145,100],[285,100]],clipA:false,clipB:false,l:'search, booking, payment'},{a:'p',b:'g',pts:[[285,142],[145,142]],clipA:false,clipB:false,l:'availability, confirmation, invoice',ly:162,lx:190},
  {a:'a',b:'p',pts:[[615,100],[475,100]],clipA:false,clipB:false,l:'rooms, rates, login'},{a:'p',b:'a',pts:[[475,142],[615,142]],clipA:false,clipB:false,l:'booking + occupancy reports',ly:160,lx:545}]};

DG.dfd1={w:760,h:390,title:'DFD level 1: hotel reservation system',
 nodes:[
  {id:'g',x:60,y:190,w:90,h:50,k:'ext',t:'Guest'},
  {id:'ad',x:710,y:170,w:80,h:50,k:'ext',t:'Admin'},
  {id:'p1',x:220,y:55,w:150,h:50,k:'ell',t:'1.0 Register /\nlog in'},
  {id:'p2',x:220,y:190,w:150,h:50,k:'ell',t:'2.0 Search\nrooms'},
  {id:'p3',x:430,y:200,w:140,h:50,k:'ell',t:'3.0 Book\nroom'},
  {id:'p4',x:430,y:330,w:140,h:50,k:'ell',t:'4.0 Process\npayment'},
  {id:'p5',x:600,y:55,w:150,h:50,k:'ell',t:'5.0 Manage\nrooms + rates'},
  {id:'p6',x:610,y:330,w:140,h:50,k:'ell',t:'6.0 Generate\nreports'},
  {id:'d1',x:420,y:40,w:130,h:28,k:'store',n:'D1',t:'Guests'},
  {id:'d2',x:420,y:115,w:130,h:28,k:'store',n:'D2',t:'Rooms'},
  {id:'d3',x:610,y:250,w:130,h:28,k:'store',n:'D3',t:'Bookings'}],
 edges:[{a:'g',b:'p1',l:'details'},{a:'p1',b:'d1'},{a:'g',b:'p2',l:'criteria'},{a:'d2',b:'p2',l:'availability'},{a:'p2',b:'p3',l:'room chosen'},
  {a:'p3',b:'d2',l:'mark booked'},{a:'p3',b:'d3'},{a:'p3',b:'p4',l:'amount'},{a:'g',b:'p4',both:1,l:'payment / receipt'},
  {a:'ad',b:'p5',l:'room data'},{a:'p5',b:'d2'},{a:'d3',b:'p6'},{a:'p6',b:'ad',l:'reports'}]};

DG.aiguard={w:760,h:290,title:'AI in a safety-critical device: the model only suggests',
 nodes:[
  {id:'se',x:75,y:80,w:110,t:'Sensors\nflow, pressure'},
  {id:'dc',x:295,y:80,w:190,t:'Deterministic controller\npre-set profiles,\nthreshold alarms (baseline)'},
  {id:'sf',x:520,y:80,w:170,t:'Safety envelope\nhard limits, rate-of-change\nclamp (doer-checker)',acc:1},
  {id:'ac',x:695,y:80,w:100,t:'Actuator\n(pump motor)'},
  {id:'ai',x:150,y:215,w:180,t:'AI predictor\non-device or hybrid;\nshadow mode first'},
  {id:'cl',x:480,y:215,w:190,t:'Clinician confirms\n(human in the loop),\nsmall + reversible steps'},
  {id:'n',x:540,y:272,k:'note',t:'Watchdog: if AI fails → controller continues alone'}],
 edges:[{a:'se',b:'dc'},{a:'dc',b:'sf'},{a:'sf',b:'ac'},{a:'se',b:'ai',s:'b',e:'l'},{a:'ai',b:'cl',l:'suggests'},{a:'cl',b:'dc',l:'approved change'}]};

DG.mlsys={w:760,h:250,title:'The ML model is a small box inside a large system (hidden technical debt)',
 pre:`<rect x="20" y="40" width="720" height="195" rx="12" fill="${C.grey}" stroke="#c9c6bd"/>`,
 nodes:[
  {id:'a',x:110,y:85,w:150,t:'Data collection'},{id:'b',x:290,y:85,w:150,t:'Data verification'},{id:'c',x:470,y:85,w:150,t:'Feature extraction'},{id:'d',x:650,y:85,w:150,t:'Configuration'},
  {id:'m',x:380,y:145,w:110,t:'ML model',acc:1},
  {id:'e',x:110,y:200,w:150,t:'Serving infra'},{id:'f',x:290,y:200,w:150,t:'Monitoring (drift)'},{id:'g',x:470,y:200,w:150,t:'Resource mgmt'},{id:'h',x:650,y:200,w:150,t:'Analysis tools'}],
 edges:[]};

/* ================= UNIT 3 ================= */
DG.cicd={w:760,h:250,dy:30,title:'CI/CD pipeline: every commit is built, tested and packaged',
 nodes:[
  {id:'c',x:65,y:70,w:100,t:'Commit / PR'},
  {id:'b',x:190,y:70,w:115,t:'Build\ncompile, lint'},
  {id:'u',x:325,y:70,w:125,t:'Unit tests\n+ SAST, secrets'},
  {id:'i',x:465,y:70,w:125,t:'Integration +\nregression tests'},
  {id:'ar',x:620,y:70,w:140,t:'Versioned artifact\n+ SBOM'},
  {id:'st',x:620,y:180,w:140,t:'Staging\nsystem + DAST'},
  {id:'g',x:445,y:180,w:130,h:70,k:'dia',t:'Release\ngate?'},
  {id:'p',x:270,y:180,w:130,t:'Production\ncanary rollout',acc:1},
  {id:'m',x:90,y:180,w:140,t:'Monitor\nrollback on alerts'}],
 edges:[{a:'c',b:'b'},{a:'b',b:'u'},{a:'u',b:'i'},{a:'i',b:'ar'},{a:'ar',b:'st'},{a:'st',b:'g'},{a:'g',b:'p',l:'approve'},{a:'p',b:'m'},{a:'m',b:'c',d:1,l:'feedback'},
  {a:'u',b:'c',d:1,bad:1,pts:[[325,25],[65,25]],clipB:true,l:'fail → fix (never break main)'}]};

DG.sbomflow={w:760,h:250,dy:30,title:'SBOM in practice: generated every build, queried when a CVE lands',
 nodes:[
  {id:'b',x:75,y:70,w:120,t:'CI build\nrelease v1.4'},
  {id:'g',x:235,y:70,w:140,t:'Generate SBOM\nSyft / Trivy'},
  {id:'s',x:405,y:70,w:150,t:'Store with baseline\nSPDX / CycloneDX'},
  {id:'f',x:600,y:70,w:150,t:'Deployed fleet\nv1.2, v1.3, v1.4'},
  {id:'c',x:600,y:185,w:150,k:'dia',h:70,t:'CVE published\nlog4j 2.14.1'},
  {id:'q',x:410,y:185,w:170,t:'Query SBOMs (minutes)\nincl. transitive'},
  {id:'a',x:235,y:185,w:140,t:'Affected builds\nand customers'},
  {id:'p',x:75,y:185,w:120,t:'Patch, retest,\nstaged release',acc:1}],
 edges:[{a:'b',b:'g'},{a:'g',b:'s'},{a:'s',b:'f'},{a:'f',b:'c',d:1,l:'months later'},{a:'c',b:'q'},{a:'q',b:'a'},{a:'a',b:'p'},{a:'p',b:'b',d:1,l:'new SBOM'}]};

(function(){ // DevOps infinity
  const L=[['PLAN',140,92],['CODE',92,150],['BUILD',140,212],['TEST',300,212],['RELEASE',460,92],['DEPLOY',620,92],['OPERATE',668,150],['MONITOR',620,212]];
  let s=`<path d="M380 150 C 300 60, 120 60, 110 150 C 120 240, 300 240, 380 150 C 460 60, 640 60, 650 150 C 640 240, 460 240, 380 150 Z" fill="none" stroke="${C.acc}" stroke-width="10" stroke-opacity=".18"/>`;
  s+=`<path d="M380 150 C 300 60, 120 60, 110 150 C 120 240, 300 240, 380 150 C 460 60, 640 60, 650 150 C 640 240, 460 240, 380 150" fill="none" stroke="${C.acc}" stroke-width="1.6"/>`;
  L.forEach(([t,x,y])=>{s+=`<text x="${x}" y="${y}" text-anchor="middle" font-size="12.5" font-weight="700" fill="${C.ink}" paint-order="stroke" stroke="#fbfaf7" stroke-width="5">${t}</text>`;});
  s+=T(230,155,'DEV',{bold:1,fill:C.acc})+T(530,155,'OPS',{bold:1,fill:C.acc})+T(380,268,'Pillars: collaboration · affinity · tools · scaling. DevSecOps = security checks at every stage (shift left).',{fs:12.5});
  DG.devops={w:760,h:285,title:'DevOps lifecycle: one continuous loop',post:s,nodes:[]};
})();

(function(){ // GitFlow
  const y={main:55,hot:95,rel:135,dev:175,feat:215}, X0=110;
  let s=''; Object.entries({main:'main',hot:'hotfix/*',rel:'release/*',dev:'develop',feat:'feature/*'}).forEach(([k,n])=>{s+=T(X0-14,y[k],n,{anchor:'end',bold:1,fs:12.5});});
  const ln=(x1,y1,x2,y2,c,d)=>`<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${c}" stroke-width="2"${d?' stroke-dasharray="4 3"':''} fill="none"/>`;
  s+=ln(X0,y.main,740,y.main,'#1d1d1f')+ln(X0,y.dev,740,y.dev,C.acc);
  s+=ln(170,y.dev,200,y.feat,'#8a5cf6')+ln(200,y.feat,300,y.feat,'#8a5cf6')+ln(300,y.feat,340,y.dev,'#8a5cf6');
  s+=ln(370,y.dev,400,y.rel,C.good)+ln(400,y.rel,440,y.rel,C.good)+ln(440,y.rel,470,y.main,C.good)+ln(440,y.rel,480,y.dev,C.good);
  s+=ln(520,y.main,550,y.hot,C.bad)+ln(550,y.hot,590,y.hot,C.bad)+ln(590,y.hot,620,y.main,C.bad)+ln(590,y.hot,640,y.dev,C.bad);
  const dot=(x,yy,c)=>`<circle cx="${x}" cy="${yy}" r="6" fill="#fff" stroke="${c}" stroke-width="2.2"/>`;
  [[140,y.main,'#1d1d1f'],[470,y.main,'#1d1d1f'],[620,y.main,'#1d1d1f'],[150,y.dev,C.acc],[250,y.dev,C.acc],[340,y.dev,C.acc],[480,y.dev,C.acc],[640,y.dev,C.acc],[710,y.dev,C.acc],[230,y.feat,'#8a5cf6'],[280,y.feat,'#8a5cf6'],[420,y.rel,C.good],[570,y.hot,C.bad]].forEach(([a,b,c])=>s+=dot(a,b,c));
  s+=T(140,36,'v1.0.0',{fs:11.5})+T(470,36,'v1.1.0',{fs:11.5})+T(620,36,'v1.1.1',{fs:11.5});
  s+=T(400,258,'Release branches isolate versions; hotfixes patch main and merge back to develop; protect main (PR + review + green CI).',{fs:12});
  DG.gitflow={w:760,h:275,title:'GitFlow branching (multi-version product with patches)',post:s,nodes:[]};
})();

DG.scm={w:760,h:270,dy:16,title:'SCM: four core activities around a controlled baseline',
 nodes:[
  {id:'c',x:380,y:145,w:200,t:'SCM plan + CCB\nbaselines in a repository',acc:1},
  {id:'i',x:130,y:60,w:220,t:'Identification\nwhich items are CIs, naming,\nversions, baselines'},
  {id:'k',x:630,y:60,w:220,t:'Version + change control\nwho may change what;\nCR → impact → CCB'},
  {id:'s',x:130,y:230,w:220,t:'Status accounting\nrecord + report the state\nof every CI and change'},
  {id:'a',x:630,y:230,w:220,t:'Configuration audit\ndoes the build match what\nwas approved? (FCA / PCA)'}],
 edges:[{a:'c',b:'i',na:1},{a:'c',b:'k',na:1},{a:'c',b:'s',na:1},{a:'c',b:'a',na:1}]};

DG.defect={w:760,h:245,title:'Defect / bug lifecycle (slide version)',
 nodes:[
  {id:'a',x:70,y:70,w:100,t:'Discover'},{id:'b',x:195,y:70,w:100,t:'Report'},{id:'c',x:320,y:70,w:100,t:'Validate'},
  {id:'d',x:470,y:70,w:150,t:'Analyse\nseverity + priority'},{id:'e',x:640,y:70,w:100,t:'Assign'},
  {id:'f',x:640,y:180,w:100,t:'Fix'},{id:'g',x:490,y:180,w:100,t:'Verify'},{id:'h',x:345,y:180,w:100,t:'Close'},{id:'i',x:200,y:180,w:100,t:'Release',acc:1},
  {id:'r',x:320,y:130,k:'note',t:''}],
 edges:[{a:'a',b:'b'},{a:'b',b:'c'},{a:'c',b:'d'},{a:'d',b:'e'},{a:'e',b:'f'},{a:'f',b:'g'},{a:'g',b:'h',l:'passes'},{a:'h',b:'i'},
  {a:'g',b:'f',pts:[[490,215],[490,222],[640,222],[640,203]],clipA:false,clipB:false,d:1,bad:1,l:'fails → reopen',lx:565,ly:216},{a:'c',b:'c',pts:[[320,95],[320,130]],clipA:false,clipB:false,d:1,l:'invalid / duplicate → reject'}]};

DG.integration={w:760,h:250,title:'Integration strategies: top-down needs stubs, bottom-up needs drivers',
 nodes:[
  {id:'m1',x:380,y:45,w:120,t:'M1 (UI / main)',acc:1},
  {id:'m2',x:250,y:120,w:110,t:'M2'},{id:'m3',x:510,y:120,w:110,t:'M3'},
  {id:'m4',x:180,y:200,w:100,t:'M4 (DB)'},{id:'m5',x:320,y:200,w:100,t:'M5'},{id:'m6',x:510,y:200,w:110,t:'M6 (sensor)'},
  {id:'l',x:20,y:110,k:'note',anchor:'start',t:'TOP-DOWN ↓\nstart at M1;\nSTUBS stand in\nfor M2, M3 …\nUI flaws found early',col:'#1d1d1f'},
  {id:'r',x:610,y:100,k:'note',anchor:'start',t:'BOTTOM-UP ↑\nstart at M4-M6;\nDRIVERS call them\nreal hardware/data\nchecked early',col:'#1d1d1f'}],
 edges:[{a:'m1',b:'m2',s:'b',e:'t'},{a:'m1',b:'m3',s:'b',e:'t'},{a:'m2',b:'m4',s:'b',e:'t'},{a:'m2',b:'m5',s:'b',e:'t'},{a:'m3',b:'m6',s:'b',e:'t'}]};

DG.inspection={w:760,h:215,title:'Code inspection procedure (formal, moderator-led)',
 nodes:[
  {id:'a',x:80,y:65,w:130,t:'1. Plan, pick\nwork product'},{id:'b',x:230,y:65,w:140,t:'2. Assign roles\nmoderator, author,\nreader, inspectors'},{id:'c',x:385,y:65,w:140,t:'3. Distribute code\n+ checklist'},{id:'d',x:535,y:65,w:130,t:'4. Overview /\nkick-off'},{id:'e',x:680,y:65,w:130,t:'5. Individual\npreparation'},
  {id:'f',x:680,y:170,w:130,t:'6. Inspection\nmeeting'},{id:'g',x:535,y:170,w:130,t:'7. Log + classify\ndefects (no fixing)'},{id:'h',x:385,y:170,w:130,t:'8. Author\nreworks'},{id:'i',x:235,y:170,w:130,t:'9. Follow-up\nverify fixes'},{id:'j',x:80,y:170,w:130,t:'10. Close, record\nmetrics',acc:1}],
 edges:[{a:'a',b:'b'},{a:'b',b:'c'},{a:'c',b:'d'},{a:'d',b:'e'},{a:'e',b:'f'},{a:'f',b:'g'},{a:'g',b:'h'},{a:'h',b:'i'},{a:'i',b:'j'}]};

/* ================= UNIT 4 ================= */
DG.pentest={w:760,h:150,title:'Penetration testing process',
 nodes:[{id:'a',x:80,y:75,w:130,t:'Reconnaissance\npublic info'},{id:'b',x:230,y:75,w:130,t:'Scanning\nNmap, ports'},{id:'c',x:385,y:75,w:140,t:'Vulnerability\nassessment'},{id:'d',x:540,y:75,w:130,t:'Exploitation\nMetasploit'},{id:'e',x:685,y:75,w:120,t:'Report\n+ fixes',acc:1}],
 edges:[{a:'a',b:'b'},{a:'b',b:'c'},{a:'c',b:'d'},{a:'d',b:'e'}]};

DG.fuzz={w:760,h:230,title:'Coverage-guided fuzzing loop (AFL++, libFuzzer)',
 nodes:[
  {id:'s',x:90,y:75,w:130,t:'Seed corpus\nvalid inputs'},
  {id:'m',x:270,y:75,w:150,t:'Mutate / generate\nmalformed inputs'},
  {id:'r',x:460,y:75,w:160,t:'Run target under\nsanitiser (ASan)'},
  {id:'c',x:640,y:75,w:120,h:70,k:'dia',t:'Crash /\nhang?'},
  {id:'b',x:640,y:190,w:200,t:'Save input → bug report',bad:1},
  {id:'n',x:380,y:190,w:230,t:'New code covered?\nkeep input in corpus',acc:1}],
 edges:[{a:'s',b:'m'},{a:'m',b:'r'},{a:'r',b:'c'},{a:'c',b:'b',l:'yes'},{a:'c',b:'n',pts:[[640,150]],clipA:true,l:'no'},{a:'n',b:'s',s:'l',e:'b',l:'feedback'}]};
DG.fuzz.edges[4]={a:'r',b:'n',l:'coverage info'};

DG.maint={w:760,h:220,title:'Software maintenance life cycle',
 nodes:[
  {id:'a',x:85,y:65,w:140,t:'1. Request /\nincident logged'},{id:'b',x:265,y:65,w:150,t:'2. Classify + prioritise\ncorrective / adaptive /\nperfective / preventive'},{id:'c',x:450,y:65,w:140,t:'3. Impact analysis\n(SCM, RTM)'},{id:'d',x:630,y:65,w:150,t:'4. Approve + plan\n(CCB)'},
  {id:'e',x:630,y:170,w:150,t:'5. Modify design\n+ code'},{id:'f',x:450,y:170,w:140,t:'6. Regression +\nacceptance test'},{id:'g',x:265,y:170,w:150,t:'7. Release +\nupdate docs/config',acc:1},{id:'h',x:85,y:170,w:140,t:'8. Monitor,\nclose request'}],
 edges:[{a:'a',b:'b'},{a:'b',b:'c'},{a:'c',b:'d'},{a:'d',b:'e'},{a:'e',b:'f'},{a:'f',b:'g'},{a:'g',b:'h'},{a:'h',b:'a',d:1}]};

DG.reeng={w:760,h:300,dy:22,title:'Software re-engineering: six-activity cyclic model',
 nodes:[
  {id:'a',x:380,y:55,w:170,t:'1. Inventory analysis\ncatalogue apps, pick\ncandidates'},
  {id:'b',x:610,y:110,w:170,t:'2. Document\nrestructuring'},
  {id:'c',x:610,y:220,w:170,t:'3. Reverse engineering\nrecover design from code'},
  {id:'d',x:380,y:270,w:170,t:'4. Code refactoring'},
  {id:'e',x:150,y:220,w:170,t:'5. Data refactoring'},
  {id:'f',x:150,y:110,w:170,t:'6. Forward engineering\nrebuild in better form',acc:1}],
 edges:[{a:'a',b:'b'},{a:'b',b:'c'},{a:'c',b:'d'},{a:'d',b:'e'},{a:'e',b:'f'},{a:'f',b:'a'}]};

DG.itil={w:760,h:260,title:'ITIL v3 service lifecycle (old syllabus)',
 nodes:[
  {id:'s',x:380,y:130,w:170,t:'Service strategy\nwhat + for whom',acc:1},
  {id:'d',x:150,y:60,w:200,t:'Service design\nSLAs, capacity, availability'},
  {id:'t',x:610,y:60,w:200,t:'Service transition\nchange, release, deploy'},
  {id:'o',x:610,y:200,w:200,t:'Service operation\nincident, problem, request'},
  {id:'c',x:150,y:200,w:200,t:'Continual service\nimprovement (CSI)'}],
 edges:[{a:'s',b:'d'},{a:'d',b:'t'},{a:'t',b:'o'},{a:'o',b:'c'},{a:'c',b:'d',d:1}]};

DG.cmm={w:760,h:250,dy:0,title:'CMM: five maturity levels (old syllabus)',
 nodes:[
  {id:'1',x:120,y:215,w:180,t:'1 Initial\nad hoc, heroics'},
  {id:'2',x:250,y:170,w:180,t:'2 Repeatable\nbasic PM, tracking'},
  {id:'3',x:380,y:125,w:180,t:'3 Defined\nstandard org process'},
  {id:'4',x:510,y:80,w:180,t:'4 Managed\nquantitative control'},
  {id:'5',x:640,y:35,w:180,t:'5 Optimising\ncontinuous improvement',acc:1}],
 edges:[{a:'1',b:'2',s:'r',e:'b'},{a:'2',b:'3',s:'r',e:'b'},{a:'3',b:'4',s:'r',e:'b'},{a:'4',b:'5',s:'r',e:'b'}]};
DG.cmm.h=250; DG.cmm.nodes.forEach(n=>n.y+=8);

/* ================= CFGs for the numericals ================= */
DG.cfgA={w:620,h:370,title:'CFG: IF A = 25 … (May 2025 PYQ) → M = 7 − 6 + 2 = 3',
 nodes:[
  {id:'1',x:300,y:55,k:'circ',n:'1',t:'A = 25 ?',ls:'l'},
  {id:'2',x:220,y:125,k:'circ',n:'2',t:'B > C ?',ls:'l'},
  {id:'3',x:150,y:200,k:'circ',n:'3',t:'A = B',ls:'l'},
  {id:'4',x:290,y:200,k:'circ',n:'4',t:'A = C'},
  {id:'5',x:220,y:270,k:'circ',n:'5',t:'end inner IF',ls:'l'},
  {id:'6',x:300,y:335,k:'circ',n:'6',t:'Print A, B, C → end',ls:'l'}],
 edges:[{a:'1',b:'2',l:'T'},{a:'2',b:'3',l:'T'},{a:'2',b:'4',l:'F'},{a:'3',b:'5'},{a:'4',b:'5'},{a:'5',b:'6'},
  {a:'1',b:'6',pts:[[420,55],[420,335]],l:'F'}]};
DG.cfgA.edges[6]={a:'1',b:'6',pts:[[318,55],[420,55],[420,335],[318,335]],clipA:false,clipB:false,l:'F',lx:430,ly:200,la:'start'};

DG.cfgB={w:700,h:470,title:'CFG: run_calibration (Dec 2025 Set 1) → M = 13 − 10 + 2 = 5',
 nodes:[
  {id:'1',x:300,y:45,k:'circ',n:'1',t:'attempts = 0; i = 0'},
  {id:'2',x:300,y:105,k:'circ',n:'2',t:'for: i < max_cycles ?',ty:-15},
  {id:'3',x:300,y:165,k:'circ',n:'3',t:'attempts++; attempts > 5 ?'},
  {id:'4',x:300,y:225,k:'circ',n:'4',t:'while: speed < 100 ?',ls:'l'},
  {id:'5',x:450,y:225,k:'circ',n:'5',t:'increase_power()'},
  {id:'6',x:300,y:295,k:'circ',n:'6',t:'check_error() < acceptable ?'},
  {id:'7',x:240,y:365,k:'circ',n:'7',t:'return 1',ls:'l'},
  {id:'8',x:420,y:365,k:'circ',n:'8',t:'i++'},
  {id:'9',x:110,y:365,k:'circ',n:'9',t:'return 0',ls:'l'},
  {id:'10',x:240,y:435,k:'circ',n:'10',t:'exit'}],
 edges:[{a:'1',b:'2'},{a:'2',b:'3',l:'T'},{a:'3',b:'4',l:'F'},{a:'4',b:'5',pts:[[318,219],[432,219]],clipA:false,clipB:false,l:'T'},{a:'5',b:'4',pts:[[432,232],[318,232]],clipA:false,clipB:false},
  {a:'4',b:'6',l:'F'},{a:'6',b:'7',l:'T'},{a:'6',b:'8',l:'F'},{a:'7',b:'10'},
  {a:'2',b:'9',pts:[[282,105],[110,105],[110,347]],clipA:false,clipB:false,l:'F',lx:190,ly:98},
  {a:'3',b:'9',pts:[[282,165],[125,165],[125,349]],clipA:false,clipB:false,l:'break',lx:200,ly:158},
  {a:'8',b:'2',pts:[[420,383],[420,400],[620,400],[620,105],[318,105]],clipA:false,clipB:false,l:'next iteration',lx:628,ly:240,la:'start'},
  {a:'9',b:'10',pts:[[110,383],[110,435],[222,435]],clipA:false,clipB:false}]};

DG.cfgC={w:760,h:495,title:'CFG: process_fault_logs (Dec 2025 Set 2) → M = 16 − 12 + 2 = 6',
 nodes:[
  {id:'1',x:400,y:45,k:'circ',n:'1',t:'log_ptr = 0'},
  {id:'2',x:400,y:100,k:'circ',n:'2',t:'while: log_ptr < max ?',ty:-15},
  {id:'3',x:400,y:160,k:'circ',n:'3',t:'critical = 0; i = 0'},
  {id:'4',x:400,y:220,k:'circ',n:'4',t:'for: i < 10 ?',ty:-15},
  {id:'5',x:400,y:280,k:'circ',n:'5',t:'log_ptr++; ptr >= max ?'},
  {id:'6',x:400,y:340,k:'circ',n:'6',t:'priority(i) == 3 ?'},
  {id:'7',x:530,y:390,k:'circ',n:'7',t:'critical++'},
  {id:'8',x:400,y:440,k:'circ',n:'8',t:'i++',ls:'l'},
  {id:'9',x:230,y:340,k:'circ',n:'9',t:'critical > 0 ?',ls:'l'},
  {id:'10',x:230,y:440,k:'circ',n:'10',t:'shutdown()',ls:'l'},
  {id:'11',x:590,y:100,k:'circ',n:'11',t:'reset_log_counters()'},
  {id:'12',x:590,y:165,k:'circ',n:'12',t:'exit'}],
 edges:[{a:'1',b:'2'},{a:'2',b:'3',l:'T'},{a:'2',b:'11',l:'F'},{a:'3',b:'4'},{a:'4',b:'5',l:'T'},{a:'4',b:'9',l:'F'},{a:'5',b:'9',l:'T (break)'},{a:'5',b:'6',l:'F'},
  {a:'6',b:'7',l:'T'},{a:'6',b:'8',l:'F'},{a:'7',b:'8'},{a:'8',b:'4',pts:[[418,440],[660,440],[660,220],[418,220]],clipA:false,clipB:false},
  {a:'9',b:'10',l:'T'},{a:'9',b:'2',pts:[[230,322],[230,108],[383,105]],clipA:false,clipB:false,l:'F',lx:238,ly:200,la:'start'},
  {a:'10',b:'2',pts:[[230,458],[230,474],[40,474],[40,92],[383,95]],clipA:false,clipB:false},{a:'11',b:'12'}]};

window.DG=DG; window.DGrender=render;
function draw(){document.querySelectorAll('figure.dg[data-dg]').forEach(f=>{const k=f.dataset.dg, sp=DG[k]; if(!sp){f.insertAdjacentHTML('afterbegin','<p>missing diagram '+k+'</p>');return;} const cap=f.querySelector('figcaption'); f.innerHTML=render(sp)+(cap?cap.outerHTML:'');});}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',draw); else draw();
})();
