// Lichtung – Die Insel: eine kleine, gemütliche Welt zum Herumlaufen
const Insel=(()=>{
const TS=40,MW=48,MH=36;
let cv,x,W,H,dpr,raf=0,last=0,ground=null,running=false;
const ST=Object.assign({coins:5,inv:{},album:{},seeds:{karotte:3},beds:[],deco:[],cat:false,hearts:0,quest:null,questDay:"",px:24,py:22},JSON.parse(localStorage.getItem("insel")||"{}"));
const save=()=>{ST.px=P.x;ST.py=P.y;localStorage.setItem("insel",JSON.stringify(ST))};

// ---------- Items ----------
const IT={
 beere:{n:"Beeren",e:"🫐",p:2},mohn:{n:"Mohnblume",e:"🌺",p:3},kornblume:{n:"Kornblume",e:"🪻",p:3},gaensebluemchen:{n:"Gänseblümchen",e:"🌼",p:2},sonnenblume:{n:"Sonnenblume",e:"🌻",p:5},
 muschel:{n:"Muschel",e:"🐚",p:3},seestern:{n:"Seestern",e:"⭐",p:6},schnecke:{n:"Schneckenhaus",e:"🌀",p:4},perle:{n:"Perle",e:"🫧",p:25},
 rotfeder:{n:"Rotfeder",e:"🐟",p:6},barsch:{n:"Barsch",e:"🐠",p:8},forelle:{n:"Forelle",e:"🐟",p:10},goldfisch:{n:"Goldfisch",e:"🐡",p:30},stiefel:{n:"Alter Stiefel",e:"🥾",p:1},mondfisch:{n:"Mondfisch",e:"🌙",p:40},
 karotte:{n:"Karotte",e:"🥕",p:8},erdbeere:{n:"Erdbeere",e:"🍓",p:14},kuerbis:{n:"Kürbis",e:"🎃",p:30}
};
const SEEDS={karotte:{n:"Karottensamen",cost:2,min:2},erdbeere:{n:"Erdbeersamen",cost:4,min:5},kuerbis:{n:"Kürbissamen",cost:8,min:12}};
const DECO=[
 {id:"blumenkasten",n:"Blumenkasten",cost:15,dx:-1,dy:1},{id:"laterne",n:"Laterne",cost:25,dx:2,dy:1,light:1},{id:"bank",n:"Holzbank",cost:35,dx:-2,dy:2},
 {id:"wimpel",n:"Wimpelkette",cost:45,dx:0,dy:-1},{id:"briefkasten",n:"Briefkasten",cost:20,dx:3,dy:2},{id:"vogelhaus",n:"Vogelhäuschen",cost:50,dx:-3,dy:0},
 {id:"teich",n:"Mini-Seerosen",cost:70,dx:4,dy:-1},{id:"windspiel",n:"Windrad",cost:90,dx:-4,dy:2}
];

// ---------- Map ----------
let T=[],OBJ=[];
function rnd(s){return()=>{s=(s*16807)%2147483647;return(s-1)/2147483646}}
function gen(){
  const r=rnd(298);T=[];
  for(let y=0;y<MH;y++){T[y]=[];for(let xx=0;xx<MW;xx++){
    const dx=(xx-MW/2)/(MW*.42),dy=(y-MH/2)/(MH*.4),n=Math.sin(xx*.5)*.06+Math.cos(y*.45+xx*.2)*.06;const d=Math.sqrt(dx*dx+dy*dy)+n;
    T[y][xx]=d>1?0:d>.86?1:2}}
  // pond
  for(let y=6;y<11;y++)for(let xx=30;xx<36;xx++)if(((xx-33)/3)**2+((y-8.5)/2.4)**2<1)T[y][xx]=0;
  // paths
  for(let xx=12;xx<40;xx++)T[22][xx]=T[22][xx]===2?3:T[22][xx];
  for(let y=11;y<22;y++)T[y][24]=3;
  for(let y=22;y<29;y++)T[y][18]=T[y][18]===2?3:T[y][18];
  // pier east
  let px=MW-1;while(T[22][px]===0)px--;for(let k=0;k<5;k++)T[22][px+1+k]=5;
  OBJ=[];
  const add=(o)=>OBJ.push(o);
  add({t:"hut",x:24,y:19,w:3,h:2});
  add({t:"stall",x:28,y:21});add({t:"fox",x:29,y:21.2});
  add({t:"fire",x:13,y:18});
  add({t:"sign",x:25.5,y:23});
  // garden beds
  for(let i=0;i<6;i++)add({t:"bed",x:19+(i%3),y:25+Math.floor(i/3)*1.2,i});
  // trees: forest north + scattered
  for(let k=0;k<140;k++){const xx=Math.floor(r()*MW),y=Math.floor(r()*MH);if(T[y][xx]!==2)continue;
    const north=y<14&&!(xx>28&&xx<38&&y>4);if(!north&&r()<.75)continue;if(near(xx,y,3))continue;add({t:"tree",x:xx+.5,y:y+.5,k:r()})}
  for(let k=0;k<12;k++){const p=free(r);if(p)add({t:"bush",x:p[0],y:p[1],ready:0})}
  for(let k=0;k<26;k++){const p=free(r);if(p)add({t:"flower",x:p[0],y:p[1],f:["mohn","kornblume","gaensebluemchen","gaensebluemchen","sonnenblume"][Math.floor(r()*5)],ready:0})}
  for(let k=0;k<8;k++){const p=free(r);if(p)add({t:"rock",x:p[0],y:p[1]})}
  add({t:"cat",x:22,y:20,vx:0,vy:0,tm:0});
  for(let k=0;k<3;k++)add({t:"chicken",x:21+k,y:28,vx:0,vy:0,tm:0});
  for(let k=0;k<2;k++)add({t:"bunny",x:10+k*4,y:12,vx:0,vy:0,tm:0});
  ST.beds=ST.beds.length?ST.beds:[...Array(6)].map(()=>null);
}
function near(xx,y,d){return Math.abs(xx-24)<d+2&&Math.abs(y-20)<d||Math.abs(xx-20)<3&&Math.abs(y-26)<2||Math.abs(xx-13)<2&&Math.abs(y-18)<2||Math.abs(y-22)<1.2}
function free(r){for(let i=0;i<40;i++){const xx=Math.floor(r()*MW),y=Math.floor(r()*MH);if(T[y][xx]===2&&!near(xx,y,4)&&!OBJ.some(o=>Math.abs(o.x-xx-.5)<1.2&&Math.abs(o.y-y-.5)<1.2))return[xx+.5,y+.5]}}
const tile=(xx,y)=>(T[Math.floor(y)]||[])[Math.floor(xx)];
function walk(xx,y){const t=tile(xx,y);if(!(t===1||t===2||t===3||t===5))return false;
  for(const o of OBJ){if(o.t==="tree"&&Math.hypot(o.x-xx,o.y-y)<.45)return false;if(o.t==="rock"&&Math.hypot(o.x-xx,o.y-y)<.5)return false;
    if(o.t==="hut"&&xx>o.x-1.5&&xx<o.x+1.5&&y>o.y-1.2&&y<o.y+.6)return false;if(o.t==="stall"&&Math.abs(o.x-xx)<.9&&Math.abs(o.y-y)<.5)return false;if(o.t==="fire"&&Math.hypot(o.x-xx,o.y-y)<.5)return false}return true}

// ---------- Ground pre-render ----------
function renderGround(){
  ground=document.createElement("canvas");ground.width=MW*TS;ground.height=MH*TS;const g=ground.getContext("2d");const r=rnd(7);
  for(let y=0;y<MH;y++)for(let xx=0;xx<MW;xx++){const t=T[y][xx],X=xx*TS,Y=y*TS;
    g.fillStyle=t===0?"#7fb7c2":t===1?"#efdfb4":t===3?"#d9c59a":t===5?"#7fb7c2":((xx+y)%2?"#9cc98a":"#97c486");g.fillRect(X,Y,TS,TS);
    if(t===2&&r()<.35){g.strokeStyle="#7fae6e";g.lineWidth=1.5;const a=X+r()*TS,b=Y+r()*TS;g.beginPath();g.moveTo(a,b);g.lineTo(a-2,b-6);g.moveTo(a+3,b);g.lineTo(a+4,b-5);g.stroke()}
    if(t===1&&r()<.2){g.fillStyle="#e2cf9e";g.beginPath();g.arc(X+r()*TS,Y+r()*TS,1.5,0,7);g.fill()}
    if(t===5){g.fillStyle="#a07a52";g.fillRect(X,Y+6,TS,TS-12);g.strokeStyle="#7d5c3c";for(let k=8;k<TS;k+=10){g.beginPath();g.moveTo(X+k,Y+6);g.lineTo(X+k,Y+TS-6);g.stroke()}}
  }
  // soft shore
  for(let y=0;y<MH;y++)for(let xx=0;xx<MW;xx++)if(T[y][xx]===0){for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=(T[y+b]||[])[xx+a];if(n===1||n===2){g.fillStyle="rgba(255,255,255,.35)";g.fillRect(xx*TS+(a>0?TS-4:0),y*TS+(b>0?TS-4:0),a?4:TS,b?4:TS)}}}
}

// ---------- Player ----------
const P={x:24,y:22,tx:null,ty:null,dir:1,walk:0,sit:false};
let fishing=null,msg=null,panel=null,parts=[];
function say(t,s=2.6){msg={t,l:s}}
function give(id,n=1){ST.inv[id]=(ST.inv[id]||0)+n;const neu=!ST.album[id];ST.album[id]=(ST.album[id]||0)+n;save();
  pop(P.x,P.y-1,IT[id].e);say((neu?"Neu im Album: ":"+"+n+" ")+IT[id].n+" "+IT[id].e)}
function pop(xx,y,e){parts.push({x:xx,y,e,l:1.4})}

// ---------- Interactions ----------
function nearest(){let best=null,bd=1.9;
  for(const o of OBJ){let d=Math.hypot(o.x-P.x,o.y-P.y);if(o.t==="hut")d=Math.hypot(o.x-P.x,o.y+.8-P.y)-.4;if(d<bd&&action(o)){bd=d;best=o}}
  if(!best&&waterAhead())return{t:"water"};return best}
function waterAhead(){for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(tile(P.x+a*.9,P.y+b*.9)===0)return true;return false}
function action(o){const now=Date.now();
  switch(o.t){
   case"bush":return o.ready<now?"Beeren pflücken":null;
   case"flower":return o.ready<now?"Pflücken":null;
   case"shell":return"Aufheben";
   case"fox":return"Mit Frieda reden";
   case"hut":return"Hütte";
   case"fire":return P.sit?"Aufstehen":"Hinsetzen";
   case"cat":return ST.cat?"Streicheln":"Katze streicheln";
   case"chicken":case"bunny":return"Streicheln";
   case"bed":{const b=ST.beds[o.i];if(!b)return"Pflanzen";return grown(b)>=1?"Ernten":null}
   case"sign":return"Schild lesen";
   case"water":return"Angeln";
  }return null}
function grown(b){return Math.min(1,(Date.now()-b.at)/(SEEDS[b.s].min*60000))}
function doAction(o){const now=Date.now();
  if(fishing){reel();return}
  switch(o.t){
   case"bush":o.ready=now+180000;give("beere",1+Math.floor(Math.random()*3));snd(700,.08);break;
   case"flower":o.ready=now+240000;give(o.f);snd(900,.1);break;
   case"shell":OBJ.splice(OBJ.indexOf(o),1);give(o.s);snd(1100,.08);break;
   case"cat":if(!ST.cat){ST.cat=true;save();say("Die Katze schnurrt – sie folgt dir jetzt 🐈")}else say("Prrrr … 💛");heart(o);break;
   case"chicken":say(["Gack!","Das Huhn plustert sich zufrieden auf.","Pick, pick."][Math.floor(Math.random()*3)]);heart(o);break;
   case"bunny":say("Das Häschen wackelt mit der Nase.");heart(o);break;
   case"fire":P.sit=!P.sit;if(P.sit)say("Du setzt dich ans Feuer. Es knistert leise. 🔥",4);break;
   case"sign":say("„Willkommen auf der Insel. Hier musst du nichts. Du darfst.“",4.5);break;
   case"fox":openFox();break;
   case"hut":openHut();break;
   case"bed":{const b=ST.beds[o.i];if(!b)openSeeds(o.i);else{give(b.s,b.s==="erdbeere"?3:1);ST.beds[o.i]=null;save()}break}
   case"water":startFish();break;
  }}
function heart(o){ST.hearts++;save();pop(o.x,o.y-.8,"💛")}

// ---------- Fishing ----------
function startFish(){let a=1,b=0;for(const[q,w]of[[1,0],[-1,0],[0,1],[0,-1]])if(tile(P.x+q*.9,P.y+w*.9)===0){a=q;b=w;break}
  fishing={bx:P.x+a*1.8,by:P.y+b*1.8,t:0,bite:2+Math.random()*4,state:"wait"};P.dir=a||P.dir;say("Warte, bis es zuckt …",2)}
function reel(){const f=fishing;fishing=null;
  if(f.state==="bite"){const night=isNight(),r=Math.random();const pond=f.by<12;
    let id=r<.08?"stiefel":r<.4?"rotfeder":r<.7?"barsch":r<.92?"forelle":"goldfisch";if(night&&Math.random()<.2)id="mondfisch";if(pond&&id==="forelle")id="goldfisch";
    give(id);snd(500,.2,"triangle")}else say(f.state==="wait"?"Zu früh – der Fisch ist noch nicht da.":"Entwischt! Macht nichts. 🌊")}

// ---------- Panels ----------
function openPanel(html){panel=true;const p=document.getElementById("ipanel");p.innerHTML=`<div class="ip-in">${html}<button class="btn" onclick="Insel.close()">Schließen</button></div>`;p.classList.add("on")}
function closePanel(){panel=null;document.getElementById("ipanel").classList.remove("on")}
function newQuest(){const pool=["beere","mohn","kornblume","gaensebluemchen","muschel","rotfeder","barsch","karotte","erdbeere","sonnenblume","seestern"];
  const id=pool[Math.floor(Math.random()*pool.length)];ST.quest={id,n:2+Math.floor(Math.random()*3),done:false};ST.questDay=new Date().toDateString();save()}
function openFox(){
  if(!ST.quest||ST.questDay!==new Date().toDateString())newQuest();
  const q=ST.quest,have=ST.inv[q.id]||0;
  const sell=Object.entries(ST.inv).filter(([k,v])=>v>0);const val=sell.reduce((s,[k,v])=>s+IT[k].p*v,0);
  openPanel(`<div class="ip-face">🦊</div><h3>Frieda vom Marktstand</h3>
  <p class="ip-q">${q.done?"„Danke nochmal für vorhin! Komm morgen wieder, dann hab ich einen neuen Wunsch.“":`„Ich hätte so gern <b>${q.n}× ${IT[q.id].n} ${IT[q.id].e}</b>. Hast du welche?“ <small>(du hast ${have})</small>`}</p>
  ${!q.done&&have>=q.n?`<button class="btn pri" onclick="Insel.quest()">${q.n}× ${IT[q.id].e} schenken (+${q.n*IT[q.id].p*2} 🪙)</button>`:""}
  <h4>Verkaufen</h4><div class="ip-grid">${sell.length?sell.map(([k,v])=>`<button class="ip-item" onclick="Insel.sell('${k}')">${IT[k].e}<b>${v}</b><small>${IT[k].p} 🪙</small></button>`).join(""):"<p class='sub'>Dein Korb ist leer.</p>"}</div>
  ${sell.length?`<button class="btn" onclick="Insel.sellAll()">Alles verkaufen (${val} 🪙)</button>`:""}
  <h4>Samen kaufen</h4><div class="ip-grid">${Object.entries(SEEDS).map(([k,s])=>`<button class="ip-item" onclick="Insel.buy('${k}')">${IT[k].e}<b>${ST.seeds[k]||0}</b><small>${s.cost} 🪙</small></button>`).join("")}</div>`)}
function openSeeds(i){const opts=Object.entries(SEEDS).filter(([k])=>ST.seeds[k]>0);
  if(!opts.length){say("Keine Samen – Frieda am Marktstand hat welche.");return}
  openPanel(`<h3>Was möchtest du pflanzen?</h3><div class="ip-grid">${opts.map(([k,s])=>`<button class="ip-item" onclick="Insel.plant(${i},'${k}')">${IT[k].e}<b>${ST.seeds[k]}</b><small>${s.min} Min.</small></button>`).join("")}</div>`)}
function openHut(){openPanel(`<div class="ip-face">🏡</div><h3>Deine Hütte</h3><p class="sub">Du hast ${ST.coins} 🪙 · ${ST.hearts} 💛 verschenkt</p>
  <h4>Verschönern</h4><div class="ip-list">${DECO.map(d=>{const has=ST.deco.includes(d.id);return `<button class="ip-row" ${has?"disabled":""} onclick="Insel.deco('${d.id}')"><span>${d.n}</span><b>${has?"✓":d.cost+" 🪙"}</b></button>`}).join("")}</div>
  <h4>Sammelalbum</h4><div class="ip-grid">${Object.entries(IT).map(([k,v])=>`<div class="ip-item ${ST.album[k]?"":"lock"}">${ST.album[k]?v.e:"?"}<small>${ST.album[k]?v.n:"???"}</small></div>`).join("")}</div>
  <p class="sub">${Object.keys(ST.album).length} / ${Object.keys(IT).length} entdeckt</p>`)}

// ---------- spawn shells ----------
function spawnShells(){const have=OBJ.filter(o=>o.t==="shell").length;if(have>=6)return;
  for(let i=0;i<20;i++){const xx=Math.floor(Math.random()*MW),y=Math.floor(Math.random()*MH);if(T[y][xx]===1&&tile(xx+.5,y+.5)===1&&Math.hypot(xx-P.x,y-P.y)>4){const r=Math.random();
    OBJ.push({t:"shell",x:xx+.5,y:y+.5,s:r<.04?"perle":r<.2?"seestern":r<.5?"schnecke":"muschel"});return}}}

// ---------- time ----------
function hour(){const d=new Date();return d.getHours()+d.getMinutes()/60}
function isNight(){const h=hour();return h<6.5||h>20}
function darkness(){const h=hour();if(h>=8&&h<=18)return 0;if(h>18&&h<=21)return (h-18)/3*.55;if(h>21||h<5)return .55;return (8-h)/3*.55}

// ---------- draw ----------
function sh(xx,y,r){x.fillStyle="rgba(40,60,40,.18)";x.beginPath();x.ellipse(xx,y,r,r*.4,0,0,7);x.fill()}
function drawObj(o,t,X,Y){const now=Date.now();
  switch(o.t){
  case"tree":sh(X,Y+8,16);x.fillStyle="#8a6a48";x.fillRect(X-3,Y-6,6,14);const c=["#5f9a63","#6ea56b","#58905b"][Math.floor(o.k*3)];x.fillStyle=c;x.beginPath();x.arc(X,Y-18+Math.sin(t+o.x)*.6,17,0,7);x.fill();x.fillStyle="rgba(255,255,255,.12)";x.beginPath();x.arc(X-5,Y-23,7,0,7);x.fill();break;
  case"rock":sh(X,Y+6,13);x.fillStyle="#b3ada2";x.beginPath();x.ellipse(X,Y,13,10,0,0,7);x.fill();x.fillStyle="#cdc8bd";x.beginPath();x.ellipse(X-3,Y-3,6,4,0,0,7);x.fill();break;
  case"bush":sh(X,Y+8,14);x.fillStyle="#4f8a56";x.beginPath();x.arc(X-6,Y,10,0,7);x.arc(X+6,Y,10,0,7);x.arc(X,Y-6,10,0,7);x.fill();if(o.ready<now){x.fillStyle="#5a5fc4";for(const[a,b]of[[-6,-2],[5,-6],[2,3],[-1,-9],[8,2]]){x.beginPath();x.arc(X+a,Y+b,2.6,0,7);x.fill()}}break;
  case"flower":if(o.ready>now){x.fillStyle="#6c9e5e";x.fillRect(X-1,Y-2,2,6);break}{const col={mohn:"#e0584f",kornblume:"#6a7fe0",gaensebluemchen:"#fff",sonnenblume:"#f2c230"}[o.f];const s=o.f==="sonnenblume"?1.5:1;
    x.strokeStyle="#5f8f4f";x.lineWidth=2;x.beginPath();x.moveTo(X,Y+6);x.lineTo(X+Math.sin(t*1.5+o.x),Y-6*s);x.stroke();x.fillStyle=col;for(let i=0;i<5;i++){const a=i/5*6.28+t*.2;x.beginPath();x.arc(X+Math.cos(a)*3.5*s,Y-7*s+Math.sin(a)*3.5*s,2.6*s,0,7);x.fill()}x.fillStyle=o.f==="sonnenblume"?"#7a4e24":"#f6cf4a";x.beginPath();x.arc(X,Y-7*s,2*s,0,7);x.fill()}break;
  case"shell":{const b=Math.sin(t*3+o.x)*1.5;x.font="16px serif";x.textAlign="center";x.fillText(IT[o.s].e,X,Y+5+b);x.fillStyle="rgba(255,255,255,.6)";x.beginPath();x.arc(X+8,Y-8+b,1.5+Math.sin(t*4)*1,0,7);x.fill();break}
  case"hut":{const L=X-60,Tp=Y-50;sh(X,Y+22,64);x.fillStyle="#e8d2b0";x.fillRect(L+6,Tp+30,108,52);x.fillStyle="#c86e5a";x.beginPath();x.moveTo(L-4,Tp+34);x.lineTo(X,Tp-6);x.lineTo(L+124,Tp+34);x.closePath();x.fill();
    x.fillStyle="#a4553f";x.fillRect(L-4,Tp+30,128,6);x.fillStyle="#8a6040";x.fillRect(X-10,Tp+52,20,30);x.fillStyle="#f3d47c";x.beginPath();x.arc(X+6,Tp+68,2,0,7);x.fill();
    const lit=darkness()>.2;x.fillStyle=lit?"#ffd98a":"#a9cfe0";x.fillRect(L+20,Tp+46,18,16);x.fillRect(L+82,Tp+46,18,16);x.strokeStyle="#fff";x.lineWidth=2;x.strokeRect(L+20,Tp+46,18,16);x.strokeRect(L+82,Tp+46,18,16);
    x.fillStyle="#9a8c7c";x.fillRect(L+88,Tp,10,20);if(Math.floor(t*2)%1===0){x.fillStyle="rgba(220,220,220,.5)";for(let i=0;i<3;i++){const k=(t*.6+i/3)%1;x.beginPath();x.arc(L+93+Math.sin(k*6)*4,Tp-6-k*30,4+k*6,0,7);x.fill()}}
    for(const id of ST.deco)drawDeco(id,X,Y,t);break}
  case"stall":sh(X,Y+14,28);x.fillStyle="#b88a5c";x.fillRect(X-26,Y-4,52,18);x.fillStyle="#f4ecd8";x.fillRect(X-30,Y-30,60,10);for(let i=0;i<6;i++){x.fillStyle=i%2?"#e07b6a":"#f4ecd8";x.beginPath();x.moveTo(X-30+i*10,Y-20);x.lineTo(X-20+i*10,Y-20);x.lineTo(X-25+i*10,Y-13);x.fill()}x.fillStyle="#8a6a48";x.fillRect(X-28,Y-20,3,24);x.fillRect(X+25,Y-20,3,24);x.font="12px serif";x.textAlign="center";x.fillText("🍎🥕🐟",X,Y+6);break;
  case"fox":{const b=Math.sin(t*2)*1.5;x.font="26px serif";x.textAlign="center";x.fillText("🦊",X,Y-12+b);if(!ST.quest||!ST.quest.done||ST.questDay!==new Date().toDateString()){x.fillStyle="#fff";x.beginPath();x.arc(X+14,Y-38+b,8,0,7);x.fill();x.fillStyle="#c86e5a";x.font="bold 11px sans-serif";x.fillText("!",X+14,Y-34+b)}break}
  case"fire":{sh(X,Y+6,16);x.fillStyle="#7d5c3c";x.save();x.translate(X,Y+4);x.rotate(.4);x.fillRect(-12,-3,24,6);x.rotate(-.8);x.fillRect(-12,-3,24,6);x.restore();
    for(let i=0;i<3;i++){const f=Math.sin(t*8+i*2)*2;x.fillStyle=["#f2a03d","#f6c94e","#fff1b0"][i];x.beginPath();x.moveTo(X-8+i*3,Y+2);x.quadraticCurveTo(X+f,Y-22+i*6,X+8-i*3,Y+2);x.fill()}
    for(let i=0;i<4;i++){const k=(t*.8+i/4)%1;x.fillStyle=`rgba(255,200,120,${1-k})`;x.fillRect(X+Math.sin(k*9+i)*6,Y-14-k*34,2,2)}
    for(const[a,b]of[[-24,0],[24,0],[0,-22]]){x.fillStyle="#9a7650";x.fillRect(X+a-8,Y+b-3,16,7)}break}
  case"sign":x.fillStyle="#8a6a48";x.fillRect(X-2,Y-6,4,16);x.fillStyle="#c9a372";x.fillRect(X-14,Y-18,28,14);x.fillStyle="#6d5234";x.fillRect(X-9,Y-13,18,2);x.fillRect(X-9,Y-9,12,2);break;
  case"bed":{const b=ST.beds[o.i];x.fillStyle="#8a6446";x.fillRect(X-17,Y-12,34,24);x.fillStyle="#6e4d34";for(let k=0;k<3;k++)x.fillRect(X-14,Y-8+k*7,28,2);
    if(b){const g=grown(b);if(g<.34){x.fillStyle="#7cb35e";x.fillRect(X-1,Y-4,2,5)}else if(g<1){x.fillStyle="#6fa955";x.beginPath();x.ellipse(X-4,Y-4,5,3,.5,0,7);x.ellipse(X+4,Y-4,5,3,-.5,0,7);x.fill()}
      else{x.font="18px serif";x.textAlign="center";x.fillText(IT[b.s].e,X,Y+4+Math.sin(t*3)*1.5);x.fillStyle=`rgba(255,255,200,${.5+Math.sin(t*4)*.4})`;x.beginPath();x.arc(X+12,Y-12,2,0,7);x.fill()}}break}
  case"cat":case"chicken":case"bunny":{const e={cat:"🐈",chicken:"🐔",bunny:"🐇"}[o.t];const mv=Math.hypot(o.vx,o.vy)>.05;sh(X,Y+6,9);x.save();x.translate(X,Y-4+(mv?Math.abs(Math.sin(t*10))*-3:0));if(o.vx>0)x.scale(-1,1);x.font="22px serif";x.textAlign="center";x.fillText(e,0,6);x.restore();break}
  }}
function drawDeco(id,X,Y,t){const d=DECO.find(q=>q.id===id);const dx=X+d.dx*TS,dy=Y+d.dy*TS;x.textAlign="center";
  switch(id){
  case"blumenkasten":x.fillStyle="#8a6446";x.fillRect(dx-18,dy-30,36,9);x.font="11px serif";x.fillText("🌷🌸🌷",dx,dy-30);break;
  case"laterne":x.fillStyle="#555";x.fillRect(dx-1.5,dy-34,3,34);x.fillStyle=darkness()>.1?"#ffd98a":"#eee3c4";x.fillRect(dx-6,dy-44,12,12);break;
  case"bank":x.fillStyle="#9a6e46";x.fillRect(dx-18,dy-8,36,6);x.fillRect(dx-18,dy-16,36,4);x.fillRect(dx-16,dy-2,3,8);x.fillRect(dx+13,dy-2,3,8);break;
  case"wimpel":for(let i=0;i<8;i++){x.fillStyle=["#e07b6a","#f2c14e","#7fb7c2","#9cc98a"][i%4];const px=dx-56+i*15,py=dy-8+Math.sin(i/7*3.14)*6+Math.sin(t*2+i)*1;x.beginPath();x.moveTo(px,py);x.lineTo(px+12,py);x.lineTo(px+6,py+10);x.fill()}break;
  case"briefkasten":x.fillStyle="#8a6a48";x.fillRect(dx-2,dy-14,4,16);x.fillStyle="#d8604f";x.fillRect(dx-8,dy-24,16,11);break;
  case"vogelhaus":x.fillStyle="#8a6a48";x.fillRect(dx-2,dy-20,4,24);x.fillStyle="#e8d2b0";x.fillRect(dx-9,dy-34,18,14);x.fillStyle="#c86e5a";x.beginPath();x.moveTo(dx-12,dy-33);x.lineTo(dx,dy-44);x.lineTo(dx+12,dy-33);x.fill();x.font="10px serif";x.fillText("🐦",dx+Math.sin(t)*3,dy-46);break;
  case"teich":x.fillStyle="#7fb7c2";x.beginPath();x.ellipse(dx,dy,22,12,0,0,7);x.fill();x.font="11px serif";x.fillText("🪷",dx-6,dy+4);x.fillText("🪷",dx+8,dy);break;
  case"windspiel":x.fillStyle="#8a6a48";x.fillRect(dx-1.5,dy-30,3,32);x.save();x.translate(dx,dy-30);x.rotate(t*2);for(let i=0;i<4;i++){x.rotate(1.57);x.fillStyle=["#e07b6a","#f2c14e","#7fb7c2","#9cc98a"][i];x.beginPath();x.moveTo(0,0);x.lineTo(12,-4);x.lineTo(12,4);x.fill()}x.restore();break;
  }}
function drawPlayer(X,Y,t){sh(X,Y+8,11);const bob=P.sit?4:Math.abs(Math.sin(P.walk*10))*-3;x.save();x.translate(X,Y+bob);x.scale(P.dir,1);
  x.fillStyle="#6f8f7a";x.beginPath();x.ellipse(0,-1,10,10,0,0,7);x.fill();
  if(!P.sit){x.fillStyle="#4a5a52";const l=Math.sin(P.walk*10)*3;x.fillRect(-6,6+l*.3,5,5);x.fillRect(1,6-l*.3,5,5)}
  x.fillStyle="#f3d2b5";x.beginPath();x.arc(0,-17,9,0,7);x.fill();x.fillStyle="#2e2b26";x.fillRect(2,-18,2,2.5);x.fillStyle="#f2a8a0";x.beginPath();x.arc(4,-13,1.8,0,7);x.fill();
  x.fillStyle="#e9c98a";x.beginPath();x.ellipse(0,-24,14,4,0,0,7);x.fill();x.beginPath();x.arc(0,-25,8,3.14,0);x.fill();x.fillStyle="#c86e5a";x.fillRect(-8,-27,16,2.5);
  if(fishing){x.strokeStyle="#7d5c3c";x.lineWidth=2;x.beginPath();x.moveTo(6,-6);x.lineTo(22,-30);x.stroke()}
  x.restore()}

let cam={x:0,y:0},flies=[...Array(30)].map(()=>({x:Math.random()*MW,y:Math.random()*MH,p:Math.random()*6}));
function frame(now){if(!running)return;const dt=Math.min(.05,(now-last)/1000);last=now;const t=now/1000;
  // move
  if(P.tx!==null&&!panel){const dx=P.tx-P.x,dy=P.ty-P.y,d=Math.hypot(dx,dy);if(d>.1){P.sit=false;const s=Math.min(d,4.2*dt);const mx=dx/d*s,my=dy/d*s;
    if(walk(P.x+mx,P.y))P.x+=mx;if(walk(P.x,P.y+my))P.y+=my;P.walk+=dt;if(Math.abs(dx)>.05)P.dir=dx>0?1:-1;if(fishing){fishing=null}}}
  // animals
  for(const o of OBJ){if(!("vx"in o))continue;o.tm-=dt;
    if(o.t==="cat"&&ST.cat){const dx=P.x-.8*P.dir-o.x,dy=P.y+.3-o.y,d=Math.hypot(dx,dy);o.vx=d>.6?dx/d*Math.min(4.5,d*2):0;o.vy=d>.6?dy/d*Math.min(4.5,d*2):0}
    else{if(o.tm<0){o.tm=1+Math.random()*3;const a=Math.random()*6.28,s=Math.random()<.4?0:(o.t==="bunny"?1.4:.7);o.vx=Math.cos(a)*s;o.vy=Math.sin(a)*s}
      if(o.t==="bunny"&&Math.hypot(P.x-o.x,P.y-o.y)<1.6&&!P.sit){}}
    const nx=o.x+o.vx*dt,ny=o.y+o.vy*dt;if(walk(nx,ny)||(o.t==="cat"&&ST.cat)){o.x=nx;o.y=ny}else{o.vx*=-1;o.vy*=-1}}
  // fishing
  if(fishing){fishing.t+=dt;if(fishing.state==="wait"&&fishing.t>fishing.bite){fishing.state="bite";fishing.bt=fishing.t;snd(1200,.06);navigator.vibrate&&navigator.vibrate(30)}
    if(fishing.state==="bite"&&fishing.t-fishing.bt>1.1){fishing.state="gone"}if(fishing.state==="gone"&&fishing.t-fishing.bt>1.8){fishing=null;say("Entwischt! Macht nichts. 🌊")}}
  if(Math.random()<dt/8)spawnShells();
  // camera
  cam.x+=(P.x*TS-W/2-cam.x)*Math.min(1,dt*5);cam.y+=(P.y*TS-H/2-cam.y)*Math.min(1,dt*5);
  cam.x=Math.max(0,Math.min(MW*TS-W,cam.x));cam.y=Math.max(0,Math.min(MH*TS-H,cam.y));
  x.setTransform(dpr,0,0,dpr,0,0);x.fillStyle="#7fb7c2";x.fillRect(0,0,W,H);
  x.save();x.translate(-Math.round(cam.x),-Math.round(cam.y));x.drawImage(ground,0,0);
  // water shimmer
  x.strokeStyle="rgba(255,255,255,.35)";x.lineWidth=1.5;const sx=Math.floor(cam.x/TS),sy=Math.floor(cam.y/TS);
  for(let yy=sy;yy<sy+H/TS+1;yy++)for(let xx=sx;xx<sx+W/TS+1;xx++)if(tile(xx,yy)===0&&(xx*7+yy*13)%5===0){const o=Math.sin(t+xx+yy)*6;x.beginPath();x.moveTo(xx*TS+8+o,yy*TS+20);x.lineTo(xx*TS+18+o,yy*TS+20);x.stroke()}
  // fishing bobber
  if(fishing){const bx=fishing.bx*TS,by=fishing.by*TS+(fishing.state==="bite"?Math.sin(t*30)*3+4:Math.sin(t*2)*1.5);x.strokeStyle="rgba(60,50,40,.5)";x.lineWidth=1;x.beginPath();x.moveTo(P.x*TS+22*P.dir,P.y*TS-30);x.quadraticCurveTo(bx,by-30,bx,by);x.stroke();
    x.fillStyle="#e0584f";x.beginPath();x.arc(bx,by,5,0,7);x.fill();x.fillStyle="#fff";x.fillRect(bx-5,by-1,10,2);
    if(fishing.state==="bite"){x.fillStyle="#fff";x.font="bold 22px sans-serif";x.textAlign="center";x.fillText("!",bx,by-14);x.strokeStyle="rgba(255,255,255,.7)";x.beginPath();x.arc(bx,by,10+((t*40)%14),0,7);x.stroke()}}
  // objects sorted by y
  const vis=OBJ.filter(o=>o.x*TS>cam.x-140&&o.x*TS<cam.x+W+140&&o.y*TS>cam.y-140&&o.y*TS<cam.y+H+140);
  vis.push({t:"player",y:P.y});vis.sort((a,b)=>a.y-b.y);
  for(const o of vis){if(o.t==="player")drawPlayer(P.x*TS,P.y*TS,t);else drawObj(o,t,o.x*TS,o.y*TS)}
  // particles
  for(const p of parts){p.l-=dt;p.y-=dt*.8;x.globalAlpha=Math.max(0,Math.min(1,p.l));x.font="20px serif";x.textAlign="center";x.fillText(p.e,p.x*TS,p.y*TS);x.globalAlpha=1}
  parts=parts.filter(p=>p.l>0);
  x.restore();
  // night
  const dk=darkness();if(dk>0){x.fillStyle=`rgba(20,30,70,${dk})`;x.fillRect(0,0,W,H);x.globalCompositeOperation="lighter";
    const glow=(gx,gy,r,a)=>{const g=x.createRadialGradient(gx,gy,0,gx,gy,r);g.addColorStop(0,`rgba(255,190,100,${a})`);g.addColorStop(1,"rgba(255,190,100,0)");x.fillStyle=g;x.beginPath();x.arc(gx,gy,r,0,7);x.fill()};
    const f=OBJ.find(o=>o.t==="fire");glow(f.x*TS-cam.x,f.y*TS-cam.y,110+Math.sin(t*9)*6,dk*.7);
    const h=OBJ.find(o=>o.t==="hut");glow(h.x*TS-cam.x-40,h.y*TS-cam.y-20,40,dk*.6);glow(h.x*TS-cam.x+40,h.y*TS-cam.y-20,40,dk*.6);
    if(ST.deco.includes("laterne"))glow((h.x+2)*TS-cam.x,(h.y+1)*TS-cam.y-38,70,dk*.8);
    for(const fl of flies){fl.p+=dt;fl.x+=Math.sin(fl.p*.7)*.3*dt;fl.y+=Math.cos(fl.p*.5)*.3*dt;const a=(Math.sin(fl.p*2)+1)/2;glow(fl.x*TS-cam.x,fl.y*TS-cam.y,8,a*dk)}
    x.globalCompositeOperation="source-over"}
  // HUD
  const near=panel?null:nearest();const ab=document.getElementById("iact");
  const label=fishing?(fishing.state==="bite"?"Ziehen!":"Warten …"):near?action(near):null;
  if(label){ab.style.display="block";ab.textContent=label;ab.classList.toggle("hot",!!fishing&&fishing.state==="bite");ab._o=near}else ab.style.display="none";
  document.getElementById("icoins").textContent=ST.coins+" 🪙";
  const m=document.getElementById("imsg");if(msg){msg.l-=dt;m.textContent=msg.t;m.classList.toggle("on",msg.l>0);if(msg.l<=0)msg=null}
  raf=requestAnimationFrame(frame)}

// ---------- input ----------
function bind(){let held=false;
  const to=e=>{const r=cv.getBoundingClientRect();P.tx=(e.clientX-r.left+cam.x)/TS;P.ty=(e.clientY-r.top+cam.y)/TS};
  cv.onpointerdown=e=>{if(panel)return;held=true;
    // tap on near object = interact
    const wx=(e.clientX+cam.x)/TS,wy=(e.clientY+cam.y)/TS;const o=nearest();if(o&&o.t!=="water"&&Math.hypot(o.x-wx,o.y-wy)<1&&Math.hypot(o.x-P.x,o.y-P.y)<1.5){doAction(o);return}
    to(e)};
  cv.onpointermove=e=>{if(held)to(e)};cv.onpointerup=cv.onpointercancel=()=>{held=false};
  document.getElementById("iact").onclick=e=>{e.stopPropagation();const o=e.target._o;if(fishing)reel();else if(o)doAction(o)};
}

// ---------- public ----------
return{
 open(){const el=document.getElementById("insel");el.classList.add("on");cv=document.getElementById("icv");dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;x=cv.getContext("2d");
  if(!ground){gen();renderGround();bind();P.x=ST.px;P.y=ST.py;if(!walk(P.x,P.y)){P.x=24;P.y=22}cam.x=P.x*TS-W/2;cam.y=P.y*TS-H/2;for(let i=0;i<4;i++)spawnShells()}
  P.tx=null;running=true;last=performance.now();raf=requestAnimationFrame(frame);
  if(!ST.welcomed){ST.welcomed=1;save();say("Willkommen auf der Insel! Halte den Finger, um zu laufen. 🌿",5)}},
 exit(){running=false;cancelAnimationFrame(raf);save();closePanel();document.getElementById("insel").classList.remove("on")},
 close:closePanel,
 sell(k){ST.coins+=IT[k].p;ST.inv[k]--;if(!ST.inv[k])delete ST.inv[k];save();snd(1300,.05);openFox()},
 sellAll(){for(const[k,v]of Object.entries(ST.inv))ST.coins+=IT[k].p*v;ST.inv={};save();snd(1300,.15);openFox()},
 buy(k){if(ST.coins<SEEDS[k].cost){say("Dafür fehlen noch ein paar Münzen.");return}ST.coins-=SEEDS[k].cost;ST.seeds[k]=(ST.seeds[k]||0)+1;save();openFox()},
 quest(){const q=ST.quest;ST.inv[q.id]-=q.n;if(!ST.inv[q.id])delete ST.inv[q.id];ST.coins+=q.n*IT[q.id].p*2;q.done=true;ST.hearts++;save();closePanel();say("Frieda strahlt: „Oh, wie wunderbar! Danke!“ 🦊💛",4);snd(880,.3,"triangle")},
 plant(i,k){ST.seeds[k]--;ST.beds[i]={s:k,at:Date.now()};save();closePanel();say(`Gepflanzt! In ${SEEDS[k].min} Minuten ist es reif. 🌱`)},
 deco(id){const d=DECO.find(q=>q.id===id);if(ST.coins<d.cost){say("Noch nicht genug Münzen – angeln und sammeln hilft!");closePanel();return}ST.coins-=d.cost;ST.deco.push(id);save();closePanel();say(d.n+" steht jetzt an deiner Hütte ✨",3)}
};
})();
