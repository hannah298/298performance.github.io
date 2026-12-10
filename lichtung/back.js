// Rückseite, Animationen und Lesesaal
CARDS.forEach(c=>{if(BACK[c.id])Object.assign(c,BACK[c.id])});
const ANIM={
kosmos:c=>`<circle cx="100" cy="60" r="14" fill="#f1c96b" class="a-pulse"/><circle cx="100" cy="60" r="40" fill="none" stroke="${c}" stroke-opacity=".35" stroke-dasharray="3 4"/><g class="a-orbit"><circle cx="140" cy="60" r="7" fill="${c}"/></g>${[[30,20],[170,18],[45,100],[160,104],[100,12]].map(([x,y],i)=>`<text x="${x}" y="${y}" font-size="10" fill="${c}" class="a-twinkle" style="animation-delay:${i*.4}s">✦</text>`).join("")}`,
natur:c=>`<circle cx="160" cy="26" r="12" fill="#f1c96b" class="a-pulse"/><path d="M40 108 Q100 96 160 108" stroke="#a8916f" stroke-width="4" fill="none" stroke-linecap="round"/><g class="a-grow"><path d="M100 106 V58" stroke="${c}" stroke-width="4" stroke-linecap="round"/><g class="a-sway"><path d="M100 76 q-26 -6 -30 -24 q22 2 30 24z" fill="${c}"/><path d="M100 64 q24 -8 30 -26 q-24 4 -30 26z" fill="${c}" opacity=".8"/></g></g>`,
geist:c=>`<circle cx="90" cy="70" r="32" fill="${c}" opacity=".25"/><circle cx="90" cy="70" r="32" fill="none" stroke="${c}" stroke-width="3"/>${[[80,62],[98,58],[92,78],[76,80],[104,72]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="3" fill="${c}" class="a-twinkle" style="animation-delay:${i*.3}s"/>`).join("")}${[0,1,2].map(i=>`<circle cx="${130+i*14}" cy="${40-i*10}" r="${4+i*3}" fill="none" stroke="${c}" stroke-width="2" class="a-float" style="animation-delay:${i*.5}s"/>`).join("")}`,
philo:c=>[[50,"?",28],[100,"?",40],[150,"?",24]].map(([x,t,s],i)=>`<text x="${x}" y="80" text-anchor="middle" font-family="Georgia" font-size="${s}" fill="${c}" class="a-float" style="animation-delay:${i*.7}s">${t}</text>`).join("")+`<circle cx="100" cy="104" r="5" fill="${c}" class="a-pulse"/>`,
geschichte:c=>`<g class="a-flip"><path d="M80 24 H120 L100 60 L120 96 H80 L100 60Z" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"/><path d="M88 32 H112 L100 54Z" fill="#e6c88f" class="a-drain"/><path d="M86 92 H114 L100 74Z" fill="#e6c88f"/></g><line x1="74" y1="22" x2="126" y2="22" stroke="${c}" stroke-width="4" stroke-linecap="round"/><line x1="74" y1="98" x2="126" y2="98" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`,
sprache:c=>`<g class="a-pop"><rect x="36" y="26" width="70" height="38" rx="14" fill="${c}" opacity=".85"/><path d="M50 62 l-6 12 l16 -10z" fill="${c}" opacity=".85"/><text x="71" y="51" text-anchor="middle" fill="#fff" font-size="16">Hallo</text></g><g class="a-pop" style="animation-delay:1.2s"><rect x="96" y="58" width="70" height="38" rx="14" fill="none" stroke="${c}" stroke-width="3"/><path d="M150 94 l8 12 l-16 -10z" fill="${c}"/><text x="131" y="83" text-anchor="middle" fill="${c}" font-size="16">Hola</text></g>`,
kunst:c=>`<path d="M20 90 Q60 60 100 90 T180 90" fill="none" stroke="${c}" stroke-width="3" class="a-draw"/>${["♪","♫","♩"].map((n,i)=>`<text x="${60+i*40}" y="70" font-size="22" fill="${c}" class="a-float" style="animation-delay:${i*.6}s">${n}</text>`).join("")}`,
koerper:c=>`<path d="M100 92 C60 66 66 34 86 34 C94 34 100 42 100 46 C100 42 106 34 114 34 C134 34 140 66 100 92Z" fill="${c}" class="a-beat"/><path d="M10 104 H70 l8 -14 l8 24 l8 -18 l6 8 H190" fill="none" stroke="${c}" stroke-width="2.5" class="a-draw"/>`,
mathe:c=>`<path d="M100 60 m0 0 a4 4 0 0 1 8 0 a8 8 0 0 1 -16 0 a14 14 0 0 1 28 0 a22 22 0 0 1 -44 0 a32 32 0 0 1 64 0 a44 44 0 0 1 -88 0" fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" class="a-draw"/><text x="160" y="30" fill="${c}" font-size="16" class="a-twinkle">π</text><text x="30" y="30" fill="${c}" font-size="16" class="a-twinkle" style="animation-delay:.8s">∞</text>`,
technik:c=>`<g class="a-spin" style="transform-origin:80px 62px"><circle cx="80" cy="62" r="26" fill="none" stroke="${c}" stroke-width="10" stroke-dasharray="7 6"/><circle cx="80" cy="62" r="18" fill="${c}"/><circle cx="80" cy="62" r="6" fill="#fbf8f2"/></g><g class="a-spin-r" style="transform-origin:124px 44px"><circle cx="124" cy="44" r="16" fill="none" stroke="${c}" stroke-width="8" stroke-dasharray="5 5" opacity=".7"/><circle cx="124" cy="44" r="10" fill="${c}" opacity=".7"/></g>`,
oeko:c=>`<line x1="100" y1="30" x2="100" y2="104" stroke="${c}" stroke-width="4"/><path d="M80 104 H120" stroke="${c}" stroke-width="5" stroke-linecap="round"/><g class="a-tilt" style="transform-origin:100px 34px"><line x1="50" y1="34" x2="150" y2="34" stroke="${c}" stroke-width="4" stroke-linecap="round"/><path d="M38 60 Q50 72 62 60Z M50 34 L38 60 M50 34 L62 60" fill="${c}" stroke="${c}" stroke-width="1.5"/><path d="M138 60 Q150 72 162 60Z M150 34 L138 60 M150 34 L162 60" fill="${c}" stroke="${c}" stroke-width="1.5"/></g>`
};
function animSVG(top){const T=TOPICS[top];return `<svg class="anim" viewBox="0 0 200 120" aria-hidden="true">${ANIM[top](T.c)}</svg>`}
function backHTML(c){
  const T=TOPICS[c.top];
  return `<div class="face back"><div class="meta"><span class="tag"><b style="background:${T.c}">${T.e}</b>Einfach erklärt</span><button class="lvl" onclick="flip(this)">↺ zurück</button></div>
  ${animSVG(c.top)}<p class="simple">${c.e||c.x||""}</p>${c.m&&c.t!=="quiz"?`<div class="more" style="display:block"><b>Wusstest du?</b> ${c.m}</div>`:""}
  <div class="acts"><button class="btn" onclick="flip(this)">↺ Vorderseite</button>${c.w?`<button class="btn pri" onclick="openReader('${c.id}')">Tiefer einsteigen →</button>`:""}</div></div>`;
}
function flip(el){const card=el.closest(".card");card.classList.add("turning");setTimeout(()=>{card.classList.toggle("flipped");card.scrollTop=0;card.classList.remove("turning")},230)}

// ---------- Lesesaal (Wikipedia im Lesemodus) ----------
async function openReader(id){
  const c=CARDS.find(x=>x.id===id),T=TOPICS[c.top],r=document.getElementById("reader");
  r.classList.add("on");document.body.style.overflow="hidden";
  const related=CARDS.filter(x=>x.top===c.top&&x.id!==id).sort(()=>Math.random()-.5).slice(0,3);
  r.querySelector(".rbody").innerHTML=`<div class="rhead" style="--tc:${T.c}">${animSVG(c.top)}<span class="tag"><b style="background:${T.c}">${T.e}</b>${T.n} · Lesesaal</span><h2>${esc(c.w)}</h2></div>
   <div class="rsum"><b>Kurz gesagt:</b> ${c.e||""}</div><div id="rtext"><p class="hint">Artikel wird geladen …</p></div>
   <h3>Verwandte Karten</h3>${related.map(x=>`<details class="rel"><summary>${x.h}</summary><p>${x.e||x.b||x.x}</p>${x.w?`<button class="btn" onclick="openReader('${x.id}')">Hier weiterlesen →</button>`:""}</details>`).join("")}
   <p style="margin-top:22px"><a class="btn" target="_blank" rel="noopener" href="https://de.wikipedia.org/wiki/${encodeURIComponent(c.w.replace(/ /g,"_"))}">Auf Wikipedia öffnen ↗</a></p>`;
  r.querySelector(".rscroll").scrollTop=0;
  S.read=S.read||{};S.read[id]=1;save();
  try{
    const ck="art-"+c.w;let txt=sessionStorage.getItem(ck);
    if(!txt){const res=await fetch(`https://de.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&redirects=1&format=json&origin=*&titles=${encodeURIComponent(c.w)}`);const j=await res.json();const p=Object.values(j.query.pages)[0];txt=p.extract||"";try{sessionStorage.setItem(ck,txt)}catch(e){}}
    if(!txt)throw 0;renderArticle(txt);
  }catch(e){document.getElementById("rtext").innerHTML=`<p class="hint">Der Artikel konnte gerade nicht geladen werden (offline?). Über den Link unten kannst du ihn später öffnen.</p>`}
}
function renderArticle(txt){
  const stop=/^(Literatur|Weblinks|Einzelnachweise|Anmerkungen|Siehe auch|Quellen|Filme|Rezeption in der Populärkultur)$/;
  const secs=[];let cur={h:null,p:[]};
  for(const line of txt.split("\n")){const m=line.match(/^(=+)\s*(.+?)\s*=+$/);if(m){if(stop.test(m[2]))break;secs.push(cur);cur={h:m[2],lv:m[1].length,p:[]}}else if(line.trim())cur.p.push(line.trim())}
  secs.push(cur);const good=secs.filter(s=>s.p.length);
  const html=good.map((s,i)=>`<section class="rsec${i>2?" hid":""}">${s.h?`<h4 class="${s.lv>2?"sub":""}">${esc(s.h)}</h4>`:""}${s.p.map(p=>`<p>${esc(p)}</p>`).join("")}</section>`).join("");
  const mins=Math.max(1,Math.round(txt.split(/\s+/).length/200));
  document.getElementById("rtext").innerHTML=`<p class="hint" style="text-align:left">≈ ${mins} Min. Lesezeit · Text: Wikipedia (CC BY-SA)</p>${html}${good.length>3?`<button class="btn" id="rmore" onclick="moreArticle()">Weiterlesen ↓</button>`:""}`;
}
function moreArticle(){const h=[...document.querySelectorAll(".rsec.hid")];h.slice(0,3).forEach(s=>s.classList.remove("hid"));if(h.length<=3)document.getElementById("rmore").remove()}
function closeReader(){document.getElementById("reader").classList.remove("on")}
