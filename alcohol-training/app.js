/* Alcohol sales training: the page logic, shared by the staff page (Checklists alcohol-training/) and the Office test page.
   Needs window.BL_CFG {venueKey, venueName, endOfNight} and window.BLAuth.init. Source: builders/compliance/alcohol-app.js (4 Dec 2026) */
const COMPLIANCE_URL='https://script.google.com/macros/s/AKfycbzGitKoipTO-LeDPf3-cK9pkxfSlHqD_dTdcOQLMYlRmSmRmf6wNLBjfhIO_rC-wRPX/exec';
const STAFF_PART='Alcohol sales training: staff part (read and acknowledged)';
const FORMAL='Alcohol sales training (mandatory, 2 hours)';
const PASS=8;
function pub(){return /rose/i.test((window.BL_CFG&&BL_CFG.venueKey)||'')?'br':'bl';}
function venue(){return (window.BL_CFG&&BL_CFG.venueName)||(pub()==='br'?'The Black Rose':'The Banshee Labyrinth');}
const $=id=>document.getElementById(id);
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function night(){const d=new Date();if(d.getHours()<6)d.setDate(d.getDate()-1);return iso(d);}
function fmt(s){const d=new Date(String(s).slice(0,10)+'T12:00:00');return isNaN(d)?String(s):d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});}

/* ── who is using the iPad (the same "bl_who" the other staff pages use, forgotten after 20 minutes idle) ── */
const WHO_IDLE=20*60000;
function whoGet(){try{const w=JSON.parse(localStorage.getItem('bl_who')||'null');return w&&w.n&&Date.now()-w.t<WHO_IDLE?w.n:'';}catch(e){return '';}}
function whoSet(n){try{if(n)localStorage.setItem('bl_who',JSON.stringify({n:n,t:Date.now()}));}catch(e){}}
let WHO='',NAMES=[],RECS=[],LOADED=false;
function fixName(n){n=String(n||'').trim();if(pub()==='bl'){const rn={Alix:'Lex',David:'Dave',Richard:'Dick'};n=rn[n]||n;if(['maja','john'].includes(n.toLowerCase()))n='';}return n;}   // Banshee: renames, and leavers left out
async function loadNames(){const out=[];const add=n=>{n=fixName(n);if(n&&!out.some(x=>x.toLowerCase()===n.toLowerCase()))out.push(n);};
  try{const r=await fetch((window.ALC_ROTA||'../rotas/shifts.json')+'?t='+Date.now(),{cache:'no-store'});if(r.ok){const days=(await r.json()).days||{},k=days[night()]?night():Object.keys(days).filter(x=>x.slice(5)===night().slice(5)).pop();((k&&days[k])||[]).filter(x=>!window.HPStaff||HPStaff.onNow(x)).forEach(x=>add(x.name));}}catch(e){}
  const L=window.HPStaff?await HPStaff.load(pub()):null;   // the one staff list for this pub (Office > Staff list)
  if(L)L.forEach(n=>{n=String(n).trim();if(n&&!out.some(x=>x.toLowerCase()===n.toLowerCase()))out.push(n);});
  else try{const r=await fetch('https://docs.google.com/spreadsheets/d/'+BL_CFG.endOfNight+'/gviz/tq?tqx=out:csv&sheet=Staff&t='+Date.now(),{cache:'no-store'});
    if(r.ok)(await r.text()).split('\n').slice(1).map(l=>l.split(',')[0].replace(/"/g,'').trim()).filter(n=>n&&!/set onshift/i.test(n)).forEach(add);}catch(e){}
  NAMES=out;WHO=whoGet();if(WHO&&!NAMES.some(x=>x.toLowerCase()===WHO.toLowerCase()))NAMES.unshift(WHO);drawHome();}
let PROGS={};   // everyone's saved progress, from the Compliance sheet's Settings (key alc_prog_<name>)
function progKey(n){return 'alc_prog_'+String(n||'').trim().toLowerCase().replace(/[^a-z]+/g,'_').replace(/^_+|_+$/g,'').slice(0,30);}   // the Compliance script only takes setting keys of a-z and _
async function loadRecs(){try{const r=await fetch(COMPLIANCE_URL+'?action=compliance&pub='+pub()+'&t='+Date.now(),{cache:'no-store'});const d=await r.json();RECS=(d&&d.Training)||[];
    PROGS={};EXTRA=[];((d&&d.Settings)||[]).forEach(x=>{if(x.Key==='alc_extra'){try{const v=JSON.parse(x.Value||'[]');if(Array.isArray(v))EXTRA=v;}catch(e){}return;}if(String(x.Key).indexOf('alc_prog_')===0){try{const v=JSON.parse(x.Value||'{}');if(v&&Array.isArray(v.ack))PROGS[String(x.Key)]=v;}catch(e){}}});}catch(e){}
  LOADED=true;drawHome();if(typeof onRecs==='function')onRecs();}
function pick(n){WHO=n;whoSet(n);drawHome();}
function other(){let n=(prompt('Your name:')||'').replace(/\s+/g,' ').trim().slice(0,30);if(!n)return;n=n.charAt(0).toUpperCase()+n.slice(1);if(!NAMES.includes(n))NAMES.push(n);pick(n);}

/* ── progress on this iPad, per person ── */
/* Progress is saved to the Compliance sheet (one Settings row per person: alc_prog_<name>), so it carries on from any iPad or phone.
   A copy is kept on this device too, in case the Wi-Fi drops; the two are merged (topics done are never lost). */
function nkey(){return WHO.trim().toLowerCase();}
function pkey(){return 'alc_prog_'+pub()+'_'+nkey();}
function blank(){return {ack:[],t:0,pos:[0,0]};}
function prog(){let l=null;try{l=JSON.parse(localStorage.getItem(pkey())||'null');}catch(e){}const r=PROGS[progKey(WHO)];if(!l&&!r)return blank();if(!l)return JSON.parse(JSON.stringify(r));if(!r)return l;
  const ack=[...new Set((l.ack||[]).concat(r.ack||[]))];const newer=(l.u||'')>=(r.u||'')?l:r;return {ack,t:Math.max(l.t||0,r.t||0),pos:newer.pos||[0,0],u:newer.u||''};}
let saveTimer=null,saveBody=null;
function saveProg(p,now){p.u=new Date().toISOString();try{localStorage.setItem(pkey(),JSON.stringify(p));}catch(e){}PROGS[progKey(WHO)]=JSON.parse(JSON.stringify(p));
  saveBody={action:'setting',pub:pub(),key:progKey(WHO),value:JSON.stringify({name:WHO,ack:p.ack,t:p.t,pos:p.pos,u:p.u}),by:WHO};
  clearTimeout(saveTimer);saveTimer=setTimeout(flushProg,now?0:6000);}
async function flushProg(){const b=saveBody;saveBody=null;clearTimeout(saveTimer);if(!b)return;try{await fetch(COMPLIANCE_URL,{method:'POST',body:JSON.stringify(b)});}catch(e){saveBody=saveBody||b;}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushProg();});
function myRec(course){const k=WHO.toLowerCase();return RECS.filter(t=>String(t.Staff||'').trim().toLowerCase()===k&&t.Course===course).sort((a,b)=>String(b.Date).localeCompare(String(a.Date)))[0];}

function drawHome(){
  $('names').innerHTML=NAMES.map(n=>`<button type="button" class="nm${n===WHO?' on':''}" data-n="${esc(n)}" onclick="pick(this.dataset.n)">${esc(n)}</button>`).join('')+`<button type="button" class="nm" onclick="other()">＋ Someone else</button>`;
  const p=WHO?prog():{ack:[]},done=new Set(p.ack);
  $('topics').innerHTML=ALL().map((x,i)=>`<li class="${done.has(x.key)?'done':''}" onclick="openTopic(${i})"><span class="n">${done.has(x.key)?'✓':i+1}</span><span>${esc(x.t)}${x.own?' <small style="color:var(--accent)">· our pub</small>':''}</span></li>`).join('');drawMgr();
  let h='';
  if(!WHO)h=`<div class="box">Tap your name to start or carry on.</div>`;
  else{const sp=myRec(STAFF_PART),fm=myRec(FORMAL);
    if(fm)h=`<div class="box ok"><b>✓ Your alcohol sales training is signed off</b><div class="sub" style="margin:4px 0 0">Signed off on ${fmt(fm.Date)} by ${esc(fm.Trainer||'')}. You can read through it again any time.</div><button class="big" type="button" onclick="start()">Read through again</button></div>`;
    else if(sp)h=`<div class="box warn"><b>Part 1 done on ${fmt(sp.Date)}</b><div class="sub" style="margin:4px 0 0">Next: ask the duty manager, or another personal licence holder, to go through it with you and sign it off. They do that on Compliance → Training → Staff training record.</div><button class="big" type="button" onclick="start()">Read through again</button></div>`;
    else{const n=doneCount(p),N=ALL().length;h=`<div class="box"><b>${n?n+' of '+N+' topics done':'Ready when you are, '+esc(WHO)}</b><div class="sub" style="margin:4px 0 0">${n?'Carry on where you left off. Your progress is saved, so you can carry on from any iPad.':'Swipe or tap through each topic and tap “I understand” at the end of it.'}</div><button class="big" type="button" onclick="start()">${n===N?'Go to the questions':n?'Carry on':'Start part 1'}</button></div>`;}
    if(!LOADED)h+='<p class="sub">Checking your training record…</p>';}
  $('status').innerHTML=h;}


/* ── the pub's own sections (4 Dec 2026): managers add them after the 16 legal topics; saved in Settings as alc_extra.
   Each topic has a fixed key (0-15 for the legal ones, the section's id for the pub's own) so saved progress stays right. ── */
let EXTRA=[];
function cardHtml(txt){let h='',ul=false;String(txt||'').split('\n').forEach((l,i)=>{l=l.trim();
  if(i===0&&l){h+='<h2>'+esc(l)+'</h2>';return;}
  if(/^[-•]\s+/.test(l)){if(!ul){h+='<ul>';ul=true;}h+='<li>'+esc(l.replace(/^[-•]\s+/,''))+'</li>';return;}
  if(ul){h+='</ul>';ul=false;}if(l)h+='<p>'+esc(l)+'</p>';});if(ul)h+='</ul>';return h;}
function ALL(){return TOPICS.map((x,i)=>Object.assign({key:i},x)).concat(EXTRA.map(e=>({key:e.id,own:true,t:e.t||'Our pub',law:'Added by '+venue(),
  cards:(e.cards||[]).filter(c=>String(c).trim()).map(cardHtml)})).filter(e=>e.cards.length));}
function doneCount(p){const s=new Set(p.ack);return ALL().filter(x=>s.has(x.key)).length;}
function isMgr(){return !!(window.ALC_MGR_ALWAYS||(window.BLAuth&&BLAuth.isManager&&BLAuth.isManager()));}
function drawMgr(){const el=$('mgrtools');if(!el)return;if(!isMgr()){el.innerHTML='';return;}
  el.innerHTML=`<div class="step">Managers</div><div class="two"><button class="btn" style="padding:16px" type="button" onclick="showAll()">📖 View the whole course<br><small style="font-weight:500;color:var(--muted)">Every topic and question with answers, to show or print for an inspector</small></button>`+
    `<button class="btn" style="padding:16px" type="button" onclick="openEditor()">✏️ Add or edit our own sections<br><small style="font-weight:500;color:var(--muted)">${EXTRA.length?EXTRA.length+' section'+(EXTRA.length>1?'s':'')+' added':'e.g. our licensed hours, children policy, door policy'}</small></button></div>`;}
function showAll(){MODE='all';$('home').classList.add('off');$('viewer').classList.add('on');const A=ALL();
  $('vtitle').textContent='The whole course';$('vbar').style.width='100%';
  let h=`<h2>${esc(venue())}: alcohol sales training</h2><p>Staff part of the training required by the Licensing (Scotland) Act 2005 (schedule 3, paragraph 6), covering the 16 matters in the Schedule to the Licensing (Training of Staff) (Scotland) Regulations 2007${EXTRA.length?', plus the pub\u2019s own sections':''}. Staff read each topic and confirm they understand it, answer ${QS.length} check questions (pass mark ${PASS}), and sign a declaration. A personal licence holder then gives the rest of the training (at least 2 hours in total) and signs it off.</p><p class="small">Printed ${fmt(iso(new Date()))}</p>`;
  A.forEach((x,i)=>{h+=`<div class="allt"><h3>${i+1}. ${esc(x.t)}</h3><div class="law" style="border:0;margin:0 0 6px;padding:0">${esc(x.law)}</div>`+x.cards.map(c=>`<div class="allc">${c}</div>`).join('')+'</div>';});
  h+=`<div class="allt"><h3>Check questions (pass mark ${PASS} of ${QS.length})</h3>`+QS.map((q,i)=>`<div class="allc"><b>${i+1}. ${esc(q.q)}</b><ol type="a">${q.a.map((a,j)=>`<li${j?'':' style="font-weight:700"'}>${esc(a)}${j?'':' ✓'}</li>`).join('')}</ol><p class="small">${esc(q.why)}</p></div>`).join('')+'</div>';
  h+=`<div class="allt"><h3>Staff declaration</h3><div class="allc"><p>“I have read and understood all ${A.length} topics of the alcohol sales training, and I will follow them. I understand a personal licence holder must also go through the training with me and sign my training record.”</p></div>`+
     `<h3>Personal licence holder declaration</h3><div class="allc"><p>“I hold a personal licence. I confirm that [name] has received at least 2 hours' training from me covering each of the 16 matters in the Schedule to the Licensing (Training of Staff) (Scotland) Regulations 2007.” Recorded with the trainer's personal licence number and issuing Licensing Board.</p></div></div>`;
  $('card').innerHTML=h;$('card').classList.add('allview');
  $('vnav').innerHTML=`<button class="btn back noprint" type="button" onclick="closeViewer()">◀ Back</button><button class="go noprint" type="button" onclick="window.print()">🖨 Print</button>`;$('vhint').textContent='';scrollTo(0,0);}
let ED=[];
function openEditor(){MODE='edit';ED=JSON.parse(JSON.stringify(EXTRA));$('home').classList.add('off');$('viewer').classList.add('on');drawEditor();scrollTo(0,0);}
function drawEditor(){$('vtitle').textContent='Our own sections';$('vbar').style.width='0';$('card').classList.remove('allview');
  $('card').innerHTML=`<h2>Our own sections</h2><p class="small">These come after the 16 legal topics, for things only this pub does: our licensed hours, whether children are allowed and where, door policy, how we log refusals. Staff who haven't passed yet will need to read them too.</p>
    <p class="small"><b>How to write a card:</b> the first line is its heading, then the text. Start a line with “- ” for a bullet point. Put <b>---</b> on a line of its own to start the next card.</p>`+
    (ED.length?ED.map((e,i)=>`<div class="box" style="margin:12px 0"><label class="small">Section title<input class="edt" data-i="${i}" value="${esc(e.t||'')}" maxlength="80" style="display:block;width:100%;font:600 17px system-ui,sans-serif;padding:10px;border-radius:10px;border:1px solid var(--border);background:var(--surface2);color:var(--text);margin:4px 0 10px"></label>`+
      `<label class="small">Cards<textarea class="edc" data-i="${i}" rows="9" style="display:block;width:100%;font:16px/1.45 system-ui,sans-serif;padding:10px;border-radius:10px;border:1px solid var(--border);background:var(--surface2);color:var(--text);margin-top:4px">${esc((e.cards||[]).join('\n---\n'))}</textarea></label>`+
      `<button class="btn" type="button" style="margin-top:8px;border-color:var(--red);color:var(--red)" onclick="edRead();ED.splice(${i},1);drawEditor()">✕ Remove this section</button></div>`).join(''):'<p>No sections added yet.</p>')+
    `<button class="btn" type="button" onclick="edRead();ED.push({id:'x'+Date.now().toString(36),t:'',cards:['Heading\\nText']});drawEditor()">＋ Add a section</button><div class="msg" id="edmsg"></div>`;
  $('vnav').innerHTML=`<button class="btn back" type="button" onclick="closeViewer()">Cancel</button><button class="go ack" type="button" id="edsave" onclick="edSave()">Save sections</button>`;$('vhint').textContent='';}
function edRead(){document.querySelectorAll('.edt').forEach(el=>{ED[+el.dataset.i].t=el.value.trim();});
  document.querySelectorAll('.edc').forEach(el=>{ED[+el.dataset.i].cards=el.value.split(/\n\s*---\s*\n/).map(c=>c.trim()).filter(Boolean);});}
async function edSave(){edRead();const v=ED.filter(e=>e.t&&e.cards&&e.cards.length).map(e=>({id:e.id,t:e.t.slice(0,80),cards:e.cards.map(c=>c.slice(0,3000)).slice(0,12)}));
  const m=$('edmsg'),b=$('edsave');b.disabled=true;m.className='msg';m.textContent='Saving…';
  let ok=false;try{const r=await fetch(COMPLIANCE_URL,{method:'POST',body:JSON.stringify({action:'setting',pub:pub(),key:'alc_extra',value:JSON.stringify(v),by:WHO||'Manager'})});ok=!!((await r.json().catch(()=>({}))).ok);}catch(e){}
  b.disabled=false;if(!ok){m.className='msg bad';m.textContent='Couldn\u2019t save. Check the connection and try again.';return;}
  EXTRA=v;closeViewer();}

/* ── the card viewer ── */
let MODE='',TI=0,CI=0,QI=0,QSET=[],QSCORE=0,QANS=false,T0=0;
function need(){if(WHO)return true;$('names').scrollIntoView({behavior:'smooth',block:'center'});$('status').innerHTML='<div class="box warn">Tap your name first.</div>';return false;}
function start(){if(!need())return;const p=prog(),done=new Set(p.ack);if(myRec(STAFF_PART)||myRec(FORMAL)){openTopic(0);return;}
  const A=ALL();if(A.every(x=>done.has(x.key))){startQuiz();return;}let i=A.findIndex(x=>!done.has(x.key));openTopic(i<0?0:i,p.pos&&p.pos[0]===i?p.pos[1]:0);}
function openTopic(i,c){if(!need())return;MODE='read';TI=i;CI=c||0;T0=Date.now();$('home').classList.add('off');$('viewer').classList.add('on');drawCard();scrollTo(0,0);}
function closeViewer(){tick();flushProg();MODE='';$('viewer').classList.remove('on');$('home').classList.remove('off');drawHome();scrollTo(0,0);}
function tick(){if(!T0||!WHO)return;const p=prog();p.t=(p.t||0)+Math.min(Date.now()-T0,10*60000);T0=Date.now();saveProg(p);}   // time on the course (an idle card counts 10 minutes at most)
function drawCard(){const A=ALL(),tp=A[TI],n=tp.cards.length,last=CI===n-1,p=prog(),acked=p.ack.includes(tp.key);$('card').classList.remove('allview');
  $('vtitle').textContent='Topic '+(TI+1)+' of '+A.length+' · '+tp.t;
  $('vbar').style.width=Math.round(100*doneCount(p)/A.length)+'%';
  $('card').innerHTML=tp.cards[CI]+`<div class="law">${n>1?'Card '+(CI+1)+' of '+n+' · ':''}${esc(tp.law)}</div>`;
  $('vnav').innerHTML=`<button class="btn back" type="button" onclick="prev()" ${TI===0&&CI===0?'style="visibility:hidden"':''}>◀ Back</button>`+
    (last?`<button class="go ack" type="button" id="gobtn" onclick="ack()">${acked?'✓ Understood · next ▶':'I understand this topic ▶'}</button>`:`<button class="go" type="button" onclick="next()">Next ▶</button>`);
  $('vhint').textContent=last?(acked?'':'Tap the green button to confirm you understand this topic.'):'Swipe left or tap Next';
  p.pos=[TI,CI];saveProg(p);}
function next(){const n=ALL()[TI].cards.length;if(CI<n-1){CI++;anim(1);drawCard();}else{const b=$('gobtn');if(b){b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');}}}
function prev(){if(CI>0){CI--;}else if(TI>0){TI--;CI=ALL()[TI].cards.length-1;}anim(-1);drawCard();}
function ack(){tick();const A=ALL(),p=prog(),key=A[TI].key;if(!p.ack.includes(key))p.ack.push(key);saveProg(p,true);
  const review=!!(myRec(STAFF_PART)||myRec(FORMAL)),done=new Set(p.ack);   // review = already passed, just reading again
  if(!review&&A.every(x=>done.has(x.key))){startQuiz();return;}
  let i=review?TI+1:A.findIndex((x,k)=>k>TI&&!done.has(x.key));
  if(!review&&i<0)i=A.findIndex(x=>!done.has(x.key));
  if(i>=0&&i<A.length){TI=i;CI=0;anim(1);drawCard();scrollTo(0,0);return;}
  closeViewer();}
function anim(d){const c=$('card');c.style.transition='none';c.style.transform='translateX('+(d*30)+'px)';c.style.opacity='.3';requestAnimationFrame(()=>{c.style.transition='';c.style.transform='';c.style.opacity='';});}
/* swipe: left = next card, right = back */
(function(){let x0=null,y0=null;const c=()=>$('card');
  document.addEventListener('touchstart',e=>{if(MODE!=='read'||!e.target.closest('#card'))return;x0=e.touches[0].clientX;y0=e.touches[0].clientY;},{passive:true});
  document.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;
    if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5){if(dx<0)next();else prev();}},{passive:true});})();

/* ── check questions ── */
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function startQuiz(){MODE='quiz';QI=0;QSCORE=0;QSET=shuffle(QS).map(q=>({...q,o:shuffle(q.a.map((t,i)=>({t,ok:i===0})))}));T0=Date.now();
  $('home').classList.add('off');$('viewer').classList.add('on');drawQ();scrollTo(0,0);}
function drawQ(){const q=QSET[QI];QANS=false;$('vtitle').textContent='Check questions · '+(QI+1)+' of '+QSET.length;$('vbar').style.width=Math.round(100*QI/QSET.length)+'%';
  $('card').innerHTML=`<h2>${esc(q.q)}</h2>`+q.o.map((o,i)=>`<button type="button" class="opt" data-i="${i}" onclick="answer(${i})">${esc(o.t)}</button>`).join('')+'<div id="qwhy"></div>';
  $('vnav').innerHTML='';$('vhint').textContent='Pass mark '+PASS+' out of '+QSET.length+'.';}
function answer(i){if(QANS)return;QANS=true;const q=QSET[QI];if(q.o[i].ok)QSCORE++;
  document.querySelectorAll('.opt').forEach((b,k)=>{if(q.o[k].ok)b.classList.add('right');else if(k===i)b.classList.add('wrong');});
  $('qwhy').innerHTML=`<p class="why">${q.o[i].ok?'✓ Right. ':'✗ Not quite. '}${esc(q.why)}</p>`;
  $('vnav').innerHTML=`<button class="go" type="button" onclick="${QI<QSET.length-1?'QI++;drawQ();scrollTo(0,0)':'quizEnd()'}">${QI<QSET.length-1?'Next question ▶':'See my result ▶'}</button>`;}
function quizEnd(){tick();const ok=QSCORE>=PASS;$('vbar').style.width='100%';$('vtitle').textContent='Your result';
  if(!ok){$('card').innerHTML=`<h2>${QSCORE} out of ${QSET.length}</h2><p>You need ${PASS} to pass. Have another look at the topics, then try the questions again.</p>`;
    $('vnav').innerHTML=`<button class="btn back" type="button" onclick="closeViewer()">Back to the topics</button><button class="go" type="button" onclick="startQuiz()">Try the questions again</button>`;$('vhint').textContent='';return;}
  $('card').innerHTML=`<h2>Passed: ${QSCORE} out of ${QSET.length}</h2><p>Last step: confirm you've read and understood it.</p>
    <label class="decl"><input type="checkbox" id="decl"><span>I, <b>${esc(WHO)}</b>, have read and understood all ${ALL().length} topics of the alcohol sales training, and I will follow them. I understand a personal licence holder must also go through the training with me and sign my training record.</span></label><div class="msg" id="smsg"></div>`;
  $('vnav').innerHTML=`<button class="go ack" type="button" id="savebtn" onclick="saveDone()">Save to my training record ▶</button>`;$('vhint').textContent='';}
async function saveDone(){if(!$('decl').checked){$('smsg').className='msg bad';$('smsg').textContent='Tick the box to confirm first.';return;}
  const b=$('savebtn');b.disabled=true;$('smsg').className='msg';$('smsg').textContent='Saving…';
  const p=prog(),mins=Math.max(1,Math.round((p.t||0)/60000)),d=iso(new Date());
  const row={action:'training',pub:pub(),staff:WHO,course:STAFF_PART,date:d,expires:'',trainer:'Alcohol sales training course (staff part)',
    topics:'All 16 matters in the Schedule to the Licensing (Training of Staff) (Scotland) Regulations 2007, each read and acknowledged',
    notes:'Check questions '+QSCORE+'/'+QSET.length+'; about '+mins+' minutes on the course; declaration signed',by:WHO};
  let ok=false;try{const r=await fetch(COMPLIANCE_URL,{method:'POST',body:JSON.stringify(row)});ok=!!((await r.json().catch(()=>({}))).ok);}catch(e){}
  if(!ok){b.disabled=false;$('smsg').className='msg bad';$('smsg').textContent='Couldn’t save. Check the Wi-Fi and tap again.';return;}
  RECS.push({Staff:WHO,Course:STAFF_PART,Date:d,Trainer:row.trainer});
  $('card').innerHTML=`<h2>✓ Part 1 saved</h2><p>Well done, ${esc(WHO)}. It's on your training record.</p><div class="here"><b>Next:</b> ask the duty manager, or another personal licence holder, to go through the training with you. They sign it off on Compliance → Training → Staff training record. Until then, don't sell or serve alcohol on your own.</div>`;
  $('vnav').innerHTML=`<button class="btn back" type="button" onclick="closeViewer()">Close</button><button class="go" type="button" onclick="location.href=window.ALC_BACK||'../training/'">Back to Training ▶</button>`;}

function boot(){drawHome();loadNames();loadRecs();if(/[?&]start/.test(location.search))setTimeout(start,800);}
(async function(){if(window.BLConfig&&BLConfig.refresh){try{await BLConfig.refresh();}catch(e){}}
  BLAuth.init({appName:'Alcohol sales training',require:'staff',onReady:boot});})();
