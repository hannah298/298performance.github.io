// Lichtung – Welt zum Abschalten
let G=null,raf=0,ac=null;
const cv=()=>document.getElementById("gc");
function snd(f=600,d=.08,type="sine",v=.12){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,ac.currentTime);o.frequency.exponentialRampToValueAtTime(f*.5,ac.currentTime+d);g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}catch(e){}}
const PENTA=[261.6,293.7,329.6,392,440,523.3,587.3,659.3];

function openGame(name){
  const el=document.getElementById("game");el.classList.add("on");el.classList.toggle("light",name==="blasen"||name==="sand");
  const c=cv(),dpr=Math.min(devicePixelRatio||1,2);c.width=innerWidth*dpr;c.height=innerHeight*dpr;
  const x=c.getContext("2d");x.setTransform(dpr,0,0,dpr,0,0);
  document.getElementById("gtools").innerHTML="";
  G=GAMES[name](x,innerWidth,innerHeight);
  document.getElementById("glabel").textContent=G.label||"";
  const pt=e=>{const t=e.touches?e.touches[0]:e;return[t.clientX,t.clientY]};
  let down=false;
  c.onpointerdown=e=>{down=true;G&&G.down&&G.down(...pt(e))};
  c.onpointermove=e=>{G&&G.move&&G.move(...pt(e),down)};
  c.onpointerup=c.onpointerleave=()=>{down=false;G&&G.up&&G.up()};
  let last=performance.now();
  const loop=t=>{const dt=Math.min(.05,(t-last)/1000);last=t;G.frame&&G.frame(dt,t/1000);raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop);
}
function closeGame(){cancelAnimationFrame(raf);document.getElementById("game").classList.remove("on");G=null}
function tool(label,fn){const b=document.createElement("button");b.textContent=label;b.onclick=fn;document.getElementById("gtools").appendChild(b);return b}

const GAMES={
// ---------- Teich bei Nacht ----------
teich(x,W,H){
  const koi=[...Array(6)].map((_,i)=>({x:Math.random()*W,y:Math.random()*H,a:Math.random()*6,v:30+Math.random()*20,c:["#f08a4b","#f4f1ea","#e05a3a","#f2c14e","#f4f1ea","#e98b6a"][i],s:.8+Math.random()*.5}));
  const rip=[],food=[],lily=[],fly=[...Array(26)].map(()=>({x:Math.random()*W,y:Math.random()*H,p:Math.random()*6}));
  for(let i=0;i<4;i++)lily.push({x:Math.random()*W,y:Math.random()*H,r:22+Math.random()*16,a:Math.random()*6,f:Math.random()<.5,g:1});
  let mode="futter";const bt=tool("🍙 Füttern",()=>{mode="futter";bt.style.opacity=1;bl.style.opacity=.5});const bl=tool("🪷 Seerose",()=>{mode="rose";bl.style.opacity=1;bt.style.opacity=.5});bl.style.opacity=.5;
  return{label:"Tippe ins Wasser",
  down(px,py){rip.push({x:px,y:py,r:0});snd(PENTA[Math.floor(Math.random()*8)]*.5,.9,"sine",.06);
    if(mode==="futter")for(let i=0;i<5;i++)food.push({x:px+(Math.random()-.5)*30,y:py+(Math.random()-.5)*30,l:8});
    else lily.push({x:px,y:py,r:18+Math.random()*18,a:Math.random()*6,f:true,g:0})},
  frame(dt,t){
    const g=x.createRadialGradient(W/2,H*.4,50,W/2,H/2,Math.max(W,H));g.addColorStop(0,"#1f3a3d");g.addColorStop(1,"#0c1a1d");x.fillStyle=g;x.fillRect(0,0,W,H);
    // moon reflection
    x.fillStyle="rgba(240,235,210,.06)";for(let i=0;i<6;i++){x.beginPath();x.ellipse(W*.7+Math.sin(t+i)*6,H*.18+i*14,40-i*5,3,0,0,7);x.fill()}
    for(const f of food){f.l-=dt;x.fillStyle="rgba(230,200,140,.8)";x.beginPath();x.arc(f.x,f.y,2.2,0,7);x.fill()}
    for(let i=food.length-1;i>=0;i--)if(food[i].l<0)food.splice(i,1);
    for(const k of koi){
      let tx=null,best=1e9;for(const f of food){const d=(f.x-k.x)**2+(f.y-k.y)**2;if(d<best){best=d;tx=f}}
      let want=k.a+Math.sin(t*.5+k.s*9)*.02;
      if(tx){want=Math.atan2(tx.y-k.y,tx.x-k.x);if(best<100){food.splice(food.indexOf(tx),1);snd(900,.05,"sine",.03)}}
      let da=((want-k.a+Math.PI*3)%(Math.PI*2))-Math.PI;k.a+=da*Math.min(1,dt*(tx?3:.6));
      const sp=k.v*(tx?2:1);k.x+=Math.cos(k.a)*sp*dt;k.y+=Math.sin(k.a)*sp*dt;
      if(k.x<-40)k.x=W+40;if(k.x>W+40)k.x=-40;if(k.y<-40)k.y=H+40;if(k.y>H+40)k.y=-40;
      x.save();x.translate(k.x,k.y);x.rotate(k.a);x.scale(k.s,k.s);const w=Math.sin(t*6+k.s*10)*.35;
      x.fillStyle="rgba(0,0,0,.25)";x.beginPath();x.ellipse(4,6,18,7,0,0,7);x.fill();
      x.fillStyle=k.c;x.beginPath();x.ellipse(0,0,18,7,0,0,7);x.fill();
      x.beginPath();x.moveTo(-14,0);x.quadraticCurveTo(-24,w*10,-30,-8+w*8);x.lineTo(-30,8+w*8);x.closePath();x.fill();
      if(k.c!=="#f4f1ea"){x.fillStyle="#f4f1ea";x.beginPath();x.ellipse(4,-1,5,3,0,0,7);x.fill()}else{x.fillStyle="#e05a3a";x.beginPath();x.ellipse(6,0,4,3,0,0,7);x.fill()}
      x.restore();
    }
    for(const r of rip){r.r+=40*dt;x.strokeStyle=`rgba(200,230,225,${Math.max(0,.5-r.r/200)})`;x.lineWidth=1.5;x.beginPath();x.arc(r.x,r.y,r.r,0,7);x.stroke()}
    while(rip.length&&rip[0].r>100)rip.shift();
    for(const l of lily){l.g=Math.min(1,l.g+dt*.8);x.save();x.translate(l.x,l.y);x.rotate(l.a+Math.sin(t*.3+l.x)*.05);x.scale(l.g,l.g);
      x.fillStyle="#3f7a55";x.beginPath();x.moveTo(0,0);x.arc(0,0,l.r,.3,Math.PI*2-.05);x.closePath();x.fill();
      if(l.f){for(let i=0;i<8;i++){x.rotate(Math.PI/4);x.fillStyle=i%2?"#f6d6e0":"#f0b6c8";x.beginPath();x.ellipse(l.r*.25,0,l.r*.32,l.r*.12,0,0,7);x.fill()}x.fillStyle="#f3d36b";x.beginPath();x.arc(0,0,l.r*.1,0,7);x.fill()}
      x.restore()}
    for(const f of fly){f.p+=dt;f.x+=Math.sin(f.p*.7)*12*dt;f.y+=Math.cos(f.p*.5)*10*dt;const a=(Math.sin(f.p*2)+1)/2;
      x.fillStyle=`rgba(240,240,150,${a*.25})`;x.beginPath();x.arc(f.x,f.y,8,0,7);x.fill();x.fillStyle=`rgba(255,255,200,${a})`;x.beginPath();x.arc(f.x,f.y,1.8,0,7);x.fill()}
  }}
},
// ---------- Luftpolster ----------
blasen(x,W,H){
  const s=Math.max(44,Math.min(64,W/7)),cols=Math.floor(W/s),rows=Math.floor((H-150)/s),ox=(W-cols*s)/2,oy=90;
  let b=[];const fill=()=>{b=[];for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)b.push({x:ox+c*s+s/2+(r%2?s/4:-s/4)*.0,y:oy+r*s+s/2,p:0,h:(r*cols+c)*7%360})};fill();
  let n=0;tool("↻ Neue Folie",()=>{fill();snd(300,.3,"triangle",.05)});
  const pop=(px,py)=>{for(const q of b)if(!q.p&&(q.x-px)**2+(q.y-py)**2<(s*.42)**2){q.p=1;n++;snd(180+Math.random()*120,.07,"square",.07);navigator.vibrate&&navigator.vibrate(8)}};
  return{label:"Geplatzt: 0",down:pop,move:(px,py,d)=>d&&pop(px,py),
  frame(dt,t){x.fillStyle="#dfe7e3";x.fillRect(0,0,W,H);document.getElementById("glabel").textContent="Geplatzt: "+n;document.getElementById("glabel").style.color="#4f6d5a";
    for(const q of b){x.save();x.translate(q.x,q.y);
      if(!q.p){const g=x.createRadialGradient(-s*.12,-s*.14,2,0,0,s*.42);g.addColorStop(0,"rgba(255,255,255,.95)");g.addColorStop(.6,`hsla(${q.h},40%,85%,.7)`);g.addColorStop(1,`hsla(${q.h},30%,70%,.6)`);x.fillStyle=g;x.beginPath();x.arc(0,0,s*.4,0,7);x.fill();x.strokeStyle="rgba(255,255,255,.7)";x.stroke()}
      else{x.strokeStyle="rgba(120,140,130,.35)";x.beginPath();x.arc(0,0,s*.36,0,7);x.stroke();x.beginPath();x.moveTo(-s*.15,-s*.05);x.lineTo(s*.12,s*.08);x.stroke()}
      x.restore()}}}
},
// ---------- Mandala ----------
mandala(x,W,H){
  const off=document.createElement("canvas"),dpr=Math.min(devicePixelRatio||1,2);off.width=W*dpr;off.height=H*dpr;const o=off.getContext("2d");o.setTransform(dpr,0,0,dpr,0,0);o.fillStyle="#1c1a24";o.fillRect(0,0,W,H);o.lineCap="round";
  let N=8,hue=Math.random()*360,lp=null;const cx=W/2,cy=H/2;
  const bn=tool("✳ 8",()=>{N=N===8?12:N===12?6:8;bn.textContent="✳ "+N});
  tool("Leeren",()=>{o.fillStyle="#1c1a24";o.fillRect(0,0,W,H)});
  tool("Sichern",()=>{const a=document.createElement("a");a.download="mandala.png";a.href=off.toDataURL();a.click()});
  return{label:"Zeichne mit dem Finger",
  down(px,py){lp=[px,py]},up(){lp=null},
  move(px,py,d){if(!d||!lp)return;hue=(hue+.8)%360;o.strokeStyle=`hsla(${hue},65%,70%,.85)`;o.lineWidth=2.4;
    for(let i=0;i<N;i++){const a=i*Math.PI*2/N;for(const m of[1,-1]){o.save();o.translate(cx,cy);o.rotate(a);o.scale(1,m);o.beginPath();o.moveTo(lp[0]-cx,lp[1]-cy);o.lineTo(px-cx,py-cy);o.stroke();o.restore()}}
    lp=[px,py]},
  frame(){x.drawImage(off,0,0,W,H)}}
},
// ---------- Farbsand ----------
sand(x,W,H){
  const c=4,cols=Math.floor(W/c),rows=Math.floor(H/c),g=new Int16Array(cols*rows).fill(-1);
  let hue=Math.random()*360,pos=null;tool("Leeren",()=>g.fill(-1));
  const img=x.createImageData(cols,rows),tmp=document.createElement("canvas");tmp.width=cols;tmp.height=rows;const tx=tmp.getContext("2d");
  const hsl=(h,l)=>{const a=.55*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1))};return[f(0)*255,f(8)*255,f(4)*255]};
  return{label:"Halte den Finger gedrückt",down(px,py){pos=[px,py]},move(px,py,d){if(d)pos=[px,py]},up(){pos=null},
  frame(dt,t){
    if(pos){hue=(hue+.4)%360;for(let i=0;i<6;i++){const gx=Math.floor(pos[0]/c+(Math.random()-.5)*5),gy=Math.floor(pos[1]/c);if(gx>=0&&gx<cols&&gy>=0&&gy<rows&&g[gy*cols+gx]<0)g[gy*cols+gx]=Math.floor(hue)}}
    for(let y=rows-2;y>=0;y--){const dir=Math.random()<.5?1:-1;for(let xx=0;xx<cols;xx++){const i=y*cols+xx;if(g[i]<0)continue;const b=i+cols;
      if(g[b]<0){g[b]=g[i];g[i]=-1}else{const s1=xx+dir,s2=xx-dir;if(s1>=0&&s1<cols&&g[b+dir]<0){g[b+dir]=g[i];g[i]=-1}else if(s2>=0&&s2<cols&&g[b-dir]<0){g[b-dir]=g[i];g[i]=-1}}}}
    for(let i=0;i<g.length;i++){const p=i*4;if(g[i]<0){img.data[p]=246;img.data[p+1]=241;img.data[p+2]=232}else{const[r,gg,bb]=hsl(g[i],.68+((i*37)%7)/100);img.data[p]=r;img.data[p+1]=gg;img.data[p+2]=bb}img.data[p+3]=255}
    tx.putImageData(img,0,0);x.imageSmoothingEnabled=false;x.drawImage(tmp,0,0,cols*c,rows*c);document.getElementById("glabel").style.color="#8a8378"}}
},
// ---------- Atmen ----------
atem(x,W,H){
  const ph=[["Einatmen",4],["Halten",4],["Ausatmen",6]],cyc=14;let start=null;
  return{label:"",frame(dt,t){if(start===null)start=t;const e=(t-start)%cyc;let k=0,acc=0;while(e>acc+ph[k][1]){acc+=ph[k][1];k++}
    const p=(e-acc)/ph[k][1];const r=k===0?.35+.65*p:k===1?1:1-.65*p;const R=Math.min(W,H)*.32*(.4+.6*r);
    const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#2f4a44");g.addColorStop(1,"#1b2b2a");x.fillStyle=g;x.fillRect(0,0,W,H);
    for(let i=3;i>0;i--){x.fillStyle=`rgba(170,210,190,${.06*i})`;x.beginPath();x.arc(W/2,H/2,R*(1+i*.12),0,7);x.fill()}
    x.fillStyle="rgba(200,230,215,.35)";x.beginPath();x.arc(W/2,H/2,R,0,7);x.fill();
    x.fillStyle="#eef5f0";x.font="300 26px Georgia";x.textAlign="center";x.fillText(ph[k][0],W/2,H/2+8);
    x.font="14px sans-serif";x.fillStyle="rgba(238,245,240,.6)";x.fillText(Math.ceil(ph[k][1]-(e-acc))+"",W/2,H/2+36);
    const done=Math.floor((t-start)/cyc);x.fillText(done>=4?"Eine Minute geschafft. Schön. ✿":"Runde "+(done+1)+" von 4",W/2,H-110)}}
}
};
