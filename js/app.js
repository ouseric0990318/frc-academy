/* =========================================================
   FRC 程式學院 — 主程式
   資料全部存在本機瀏覽器的 localStorage（同一台電腦、同一個瀏覽器共用）
   ========================================================= */
'use strict';

/* ======================== 工具 ======================== */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const shuffle = a => { a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
const dayStr = (d=new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const addDays = (s,n) => { const d=new Date(s+'T12:00:00'); d.setDate(d.getDate()+n); return dayStr(d); };
const today = () => dayStr();

const KW = new Set('public private protected class extends implements return new static final void if else for while true false this null import package boolean int double long float char var super interface try catch throw'.split(' '));
function highlight(src){
  const re = /(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*")|(@\w+)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)/g;
  let out='', last=0, m;
  while((m = re.exec(src))){
    out += esc(src.slice(last, m.index));
    const t = esc(m[0]);
    if(m[1]) out += `<span class="cm">${t}</span>`;
    else if(m[2]) out += `<span class="st">${t}</span>`;
    else if(m[3]) out += `<span class="an">${t}</span>`;
    else if(m[4]) out += `<span class="nu">${t}</span>`;
    else if(KW.has(m[0])) out += `<span class="kw">${t}</span>`;
    else if(/^[A-Z]/.test(m[0])) out += `<span class="ty">${t}</span>`;
    else out += t;
    last = re.lastIndex;
  }
  return out + esc(src.slice(last));
}
/* 線條圖示（和側欄同一種風格），顏色跟著文字走 */
const ICON = {
  check:'M5 12.5l4.500 4.500L19 7.500', lock:'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3', next:'M5 12h14M13 6l6 6-6 6', more:'M6 9l6 6 6-6',
  no:'M6 6l12 12M18 6L6 18', heart:'M12 20s-7.500-4.500-7.500-10A4 4 0 0112 7.500 4 4 0 0119.500 10c0 5.500-7.500 10-7.500 10z',
  play:'M7 5l12 7-12 7z',
  flame:'M12 3c1 4 5 5.500 5 10.500a5 5 0 01-10 0c0-2 1-3 2-4.500 1 1 1.500 1.500 1.500 2.500C12 9 11 6 12 3z', horn:'M4 10v4h3l8 4V6l-8 4zM18.500 9.500a4 4 0 010 5' };
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
const codeBlock = c => `<pre class="code">${highlight(c)}</pre>`;

let toastTimer;
function toast(msg, ms=2200){ const t=$('toast'); t.innerHTML=msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove('show'),ms); }

const imeKey = e => e.isComposing || e.keyCode===229;   // 輸入法正在選字：這時的 Enter 是選字，不是送出

/* 頁內對話框：取代 confirm / prompt（發布後的頁面不允許瀏覽器內建對話框） */
function ask(msg, {ok='確定', input=null, value=''}={}){
  return new Promise(res=>{
    const w = document.createElement('div'); w.className='dlg-wrap';
    w.innerHTML = `<div class="dlg card" role="dialog" aria-modal="true"><div class="dlg-msg"></div>${input?`<input class="dlg-in" type="${input}">`:''}<div class="dlg-act"><button class="btn ghost" data-v="0">取消</button><button class="btn" data-v="1"></button></div></div>`;
    w.querySelector('.dlg-msg').textContent = msg; w.querySelector('[data-v="1"]').textContent = ok;
    const inp = w.querySelector('.dlg-in'); if(inp) inp.value = value;
    const done = v => { w.remove(); document.removeEventListener('keydown', key); res(input ? (v ? inp.value : null) : v); };
    const key = e => { if(imeKey(e)) return; if(e.key==='Escape') done(false); if(e.key==='Enter') done(true); };
    w.addEventListener('click', e => { if(e.target===w) done(false); const b=e.target.closest('[data-v]'); if(b) done(b.dataset.v==='1'); });
    document.addEventListener('keydown', key);
    document.body.appendChild(w); (inp || w.querySelector('[data-v="1"]')).focus();
  });
}

function hue(name){ let h=0; for(const c of name) h=(h*31+c.codePointAt(0))%360; return h; }
function avatar(name, extra=''){ return `<div class="avatar" style="${extra}background:linear-gradient(135deg,hsl(${hue(name)} 65% 52%),hsl(${(hue(name)+40)%360} 65% 42%))">${esc([...name][0].toUpperCase())}</div>`; }

/* ======================== 儲存 ======================== */
const DB_KEY = 'frc-academy-db-v1';
let db = null;
try { db = JSON.parse(localStorage.getItem(DB_KEY)); } catch(e) {}
if(!db || !db.users) db = { users:{}, session:null, guest:null };
function saveDB(){ try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch(e) { toast('⚠️ 無法儲存進度（瀏覽器不允許 localStorage）'); } }

function newProfile(name){
  return { name, created:Date.now(), xp:0, stars:{}, learned:{}, code:{}, peek:{}, drafts:{}, debug:{}, exam:{}, mock:null, mockHist:[], awarded:{}, dbgSeen:{}, realName:'',
           daily:{ last:null, streak:0, best:0, days:{} }, xpLog:{}, ach:[] };
}
function fixProfile(p){ const d=newProfile(p.name); for(const k in d) if(p[k]===undefined) p[k]=d[k]; return p; }

let U = null;          // 目前使用者
let isGuest = false;
const GID = (window.GOOGLE_CLIENT_ID||'').trim();          // 有填就用 Google 登入
const ukey = u => u.sub ? 'g:'+u.sub : u.name.toLowerCase(); // 帳號在本機資料庫的鍵

/* ---- 密碼雜湊（加鹽 SHA-256；不支援時用備援雜湊） ---- */
async function hashPw(pw, salt, algo){
  const data = new TextEncoder().encode(salt + ':' + pw);
  if(algo === 'sha256'){
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
  }
  let h1=0xdeadbeef, h2=0x41c6ce57;
  for(let r=0;r<2000;r++) for(const ch of data){ h1=Math.imul(h1^ch,2654435761); h2=Math.imul(h2^ch,1597334677); }
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
  h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return (h2>>>0).toString(16)+(h1>>>0).toString(16);
}
const canSha = () => !!(window.crypto && crypto.subtle && crypto.subtle.digest);
const randSalt = () => Array.from(crypto.getRandomValues(new Uint8Array(12))).map(b=>b.toString(16).padStart(2,'0')).join('');

/* ======================== 等級 / XP / 成就 ======================== */
function levelInfo(xp){
  let lv=1, need=100, rest=xp;
  while(rest >= need){ rest-=need; lv++; need = 100 + (lv-1)*50; }
  return { lv, cur:rest, need };
}
function titleOf(lv){ return lv>=11?'首席工程師':lv>=8?'程式組長':lv>=5?'程式組員':lv>=3?'機構學徒':'新手 Rookie'; }

function addXP(n){
  if(!U || n<=0) return;
  const before = levelInfo(U.xp).lv;
  U.xp += n;
  U.xpLog[today()] = (U.xpLog[today()]||0) + n;
  persist();
  const after = levelInfo(U.xp).lv;
  if(after > before) setTimeout(()=>toast(`🎉 升級！Lv ${after}・${titleOf(after)}`, 3000), 600);
  checkAch();
  renderChip();
}
/* 所有 XP 都從這裡發：id 是活動代號，每個活動只記最高得分，只補差額 */
function awardXP(id, earned){
  if(!U || !(earned>0)) return 0;
  U.awarded = U.awarded || {};
  const prev = U.awarded[id] || 0, delta = Math.max(0, earned - prev);
  if(earned > prev) U.awarded[id] = earned;
  if(delta) addXP(delta); else persist();
  return delta;
}
/* 只算現在還在練習區的題目（搬去考試的題目不算，已拿到的 XP 不受影響） */
const doneCode = u => CODE_EX.filter(e=>u.code[e.id]).length, doneDebug = u => DEBUG.filter(b=>u.debug[b.id]).length;
function updateUI(){   // 狀態改變後重算畫面上所有計數器
  if(!U) return;
  const cnt = { debug:doneDebug(U), code:doneCode(U), xp:U.xp };
  document.querySelectorAll('[data-cnt]').forEach(el=>{ const v = cnt[el.dataset.cnt]; if(v!=null) el.textContent = v; });
  if($('xpchip')) renderChip(); else if($('me')) renderMe();
}
function persist(){
  if(isGuest) db.guest = U; else if(U) db.users[ukey(U)] = Object.assign(db.users[ukey(U)]||{}, U);
  saveDB(); teamSyncSoon(); updateUI();
}

/* ======================== 全隊排行榜（Google 試算表） ========================
   排行榜存在隊長的 Google 試算表，透過 Apps Script 網址讀寫（網址設定在 js/config.js）。
   每個網站帳號在自己電腦上產生一組隨機密鑰（boardToken），只有拿著密鑰才能改自己那一列。
   沒設定網址或連不上時，自動退回本機排行榜。 */
const TEAM = { url:(window.BOARD_URL||'').trim(), rows:[], state:'off', writeErr:false, last:{}, t:null, myKey:null, keyFor:null };
TEAM.state = TEAM.url ? 'connecting' : 'off';
async function teamInit(){
  if(!TEAM.url) return;
  await teamFetch();
  setInterval(()=>{ const p=location.hash.slice(1).split('/')[0]; if(document.visibilityState==='visible' && ['rank','home'].includes(p)) teamFetch(); }, 60000);
}
async function teamFetch(){
  const ctrl = new AbortController(), tm = setTimeout(()=>ctrl.abort(), 10000);
  try{
    const j = await (await fetch(TEAM.url, { signal:ctrl.signal })).json();
    if(!j || !j.ok || !Array.isArray(j.board)) throw new Error('bad board');
    TEAM.rows = j.board; TEAM.cfg = j.cfg || null; TEAM.state = 'on';
  }catch(e){ if(TEAM.state!=='on') TEAM.state = 'off'; }
  finally{ clearTimeout(tm); }
  await teamKey(); teamRerender(); teamSyncSoon();
}
function teamToken(u){
  if(!u.boardToken){ const a = new Uint8Array(24); crypto.getRandomValues(a); u.boardToken = [...a].map(b=>b.toString(16).padStart(2,'0')).join(''); saveDB(); }
  return u.boardToken;
}
async function teamKey(){
  if(isGuest || !U || !crypto.subtle){ TEAM.myKey = null; return; }
  if(TEAM.keyFor===ukey(U) && TEAM.myKey) return;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('frc-academy:'+(U.sub ? 'g:'+U.sub : teamToken(U))));
  TEAM.myKey = [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,10); TEAM.keyFor = ukey(U);
}
function teamRerender(){ const p = location.hash.slice(1).split('/')[0]; if(U && ['rank','home','profile'].includes(p)) route(); }
function teamEntry(u){
  const ws = weekStart();
  return { name:u.name, xp:u.xp, lv:levelInfo(u.xp).lv,
    week:Object.entries(u.xpLog).filter(([d])=>d>=ws).reduce((s,[,x])=>s+x,0), ws,
    streak:u.daily.streak, dlast:u.daily.last || '',
    courses:Math.max(allCourses().filter(c=>(u.stars[c.id]||0)>=1).length, u.boardCourses||0) };
}
function teamSyncSoon(){ clearTimeout(TEAM.t); TEAM.t = setTimeout(teamSync, 3000); }
async function teamSync(){
  if(TEAM.state!=='on' || isGuest || !U) return;
  await teamKey();
  // 換電腦或換網址時，這台瀏覽器的進度是 0：先沿用排行榜上自己那一列，避免把伺服器上的 XP 蓋成 0
  if(U.sub){ const mine = (TEAM.rows||[]).find(r=>r.key===TEAM.myKey);
    if(mine && (Number(mine.xp)||0) > U.xp){ U.xp = Number(mine.xp)||0; U.boardCourses = Math.max(U.boardCourses||0, Number(mine.courses)||0); db.users[ukey(U)] = U; saveDB(); updateUI(); } }
  const entry = teamEntry(U), sig = JSON.stringify(entry), name = ukey(U);
  if(TEAM.last[name]===sig) return;
  if(U.sub && !U.gToken){ if(!TEAM.writeErr){ TEAM.writeErr = true; teamRerender(); } return; }  // Google 帳號還沒拿到伺服器憑證
  try{
    const r = await fetch(TEAM.url, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({ action:'save', ...teamAuth(U), ...entry }) });
    const j = await r.json(); if(!j.ok){ if(j.error==='bad session' && U.sub) U.gToken = null; throw new Error(j.error||'save failed'); }
    TEAM.last[name] = sig; if(TEAM.writeErr){ TEAM.writeErr = false; teamRerender(); }
  }catch(e){ if(!TEAM.writeErr){ TEAM.writeErr = true; teamRerender(); } }
}
async function teamPost(body){
  const ctrl = new AbortController(), tm = setTimeout(()=>ctrl.abort(), 20000);
  try{ const r = await fetch(TEAM.url, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify(body), signal:ctrl.signal }); return await r.json(); }
  finally{ clearTimeout(tm); }
}
const teamAuth = u => u.sub ? { sub:u.sub, session:u.gToken } : { token:teamToken(u) };
function teamDeleteMine(u){
  if(!TEAM.url || (u.sub ? !u.gToken : !u.boardToken)) return;
  fetch(TEAM.url, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({ action:'delete', ...teamAuth(u) }) }).catch(()=>{});
}
/* 術科考試成績上傳到試算表「術科成績」工作表（只有 Google 帳號才上傳，才知道是誰考的） */
function teamExam(h, P){
  if(!TEAM.url || !U || !U.sub || !U.gToken) return;
  const det = P.items.map(it=>`${it.no} -${h.det[it.no]?.lost||0}${h.det[it.no]?.err?'（自動評分異常，請人工檢查）':''}`).join('、');
  const why = P.items.filter(it=>!it.ex).map(it=>`${it.no}：${(h.why?.[it.no]||'（沒填）').replace(/\s+/g,' ')}`).join('｜');
  const how = h.forced==='leave' ? `離開 ${h.leaves} 次自動交卷` : h.timeUp ? '時間到' : '自行交卷';
  const code = P.items.filter(it=>it.ex).map(it=>`// ===== ${it.no} =====\n${h.code?.[it.no] ?? '（未作答）'}`).join('\n\n');
  const picks = P.items.filter(it=>!it.ex).map(it=>{ const ex = mkEx(it), k = h.mc?.[it.no]; return `${it.no}：${k==null?'未作答':ex.opts[k].replace(/<[^>]+>/g,'')}${k===ex.a?'（對）':'（錯）'}`; }).join('｜');
  fetch(TEAM.url, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'},
    body:JSON.stringify({ action:'exam', ...teamAuth(U), pid:P.id, paper:P.name, realName:h.realName||'', score:h.score, conv:h.conv, full:mkFull(P), used:Math.round(h.used/60), leaves:P.lock?h.leaves:'', how, det, why:[picks, why].filter(Boolean).join('｜'), code }) })
    .then(r=>r.json()).then(j=>{ if(!j.ok) throw 0; toast('📤 考試成績已送到隊上的試算表'); })
    .catch(()=>toast('⚠️ 考試成績沒有送到試算表，請把成績單複製給檢核人員', 4000));
}

const countStars = (u, kind) => allCourses().filter(c=>c.kind===kind && (u.stars[c.id]||0)>=1).length;
const effStreak = u => (u.daily.last===today() || u.daily.last===addDays(today(),-1)) ? u.daily.streak : 0;
const ACH = [
  {id:'first',  icon:'📖', name:'第一步',     desc:'讀完第一門課',               test:u=>Object.keys(u.learned).length>=1},
  {id:'java',   icon:'☕', name:'Java 畢業',   desc:'通過主線 Java 全部 4 關',      test:u=>['j1','j2','j3','j4'].every(i=>(u.stars[i]||0)>=1)},
  {id:'v3',     icon:'⚙️', name:'Commands v3', desc:'通過主線 v3 全部 4 關',        test:u=>['v1','v2','v3','v4'].every(i=>(u.stars[i]||0)>=1)},
  {id:'perfect',icon:'🏆', name:'完美主義',    desc:'任一測驗拿到三星',             test:u=>Object.values(u.stars).some(s=>s>=3)},
  {id:'explore',icon:'🧭', name:'延伸探索者',  desc:'通過 3 門延伸課程',            test:u=>countStars(u,'elective')>=3},
  {id:'coder',  icon:'💻', name:'程式工匠',    desc:'完成 5 題程式實作',            test:u=>Object.keys(u.code).length>=5},
  {id:'coder2', icon:'🛠️', name:'實作大師',    desc:'完成全部程式實作',             test:u=>CODE_EX.every(e=>u.code[e.id])},
  {id:'expert', icon:'🧠', name:'專家認證',    desc:'完成 1 題專家級程式實作',      test:u=>CODE_EX.some(e=>e.diff==='expert'&&u.code[e.id])},
  {id:'bug',    icon:'🐞', name:'除錯獵人',    desc:'解出 10 題除錯挑戰',           test:u=>Object.keys(u.debug).length>=10},
  {id:'d3',     icon:'🔥', name:'三天不間斷',  desc:'每日挑戰連續 3 天',            test:u=>u.daily.best>=3},
  {id:'d7',     icon:'📅', name:'一週全勤',    desc:'每日挑戰連續 7 天',            test:u=>u.daily.best>=7},
  {id:'lv5',    icon:'⭐', name:'程式組員',    desc:'達到 Lv 5',                    test:u=>levelInfo(u.xp).lv>=5},
  {id:'scholar',icon:'🎓', name:'博覽群書',    desc:'讀完所有課程的課文',           test:u=>allCourses().every(c=>u.learned[c.id])},
];
function checkAch(){
  if(!U) return;
  ACH.forEach(a=>{
    if(!U.ach.includes(a.id) && a.test(U)){
      U.ach.push(a.id); persist();
      setTimeout(()=>toast(`${a.icon} 獲得成就：<b>${a.name}</b>`, 3000), 1200);
    }
  });
}

/* ======================== 課程登錄 ======================== */
let _courses = null;
function allCourses(){
  if(_courses) return _courses;
  _courses = [
    ...CHAPTERS.map((c,i)=>({ id:c.id, kind:'main', idx:i, track:c.track, icon:c.track==='java'?'☕':'⚙️', title:c.title, desc:c.desc, lessons:LESSONS[c.id]||[], qs:c.qs })),
    ...ELECTIVES.map(e=>({ ...e, kind:'elective', track:'elective' })),
  ];
  return _courses;
}
const course = id => allCourses().find(c=>c.id===id);
function unlocked(c){
  if(c.kind!=='main' || c.idx===0) return true;
  return (U.stars[CHAPTERS[c.idx-1].id]||0) >= 1;
}
const starsHTML = n => `<span class="stars" role="img" aria-label="${n} 顆星，滿分 3 顆">${'★'.repeat(n)}${'☆'.repeat(3-n)}</span>`;

/* ======================== 登入 ======================== */
let authMode = 'login', carryGuest = false;
function showAuth(mode='login'){
  authMode = mode;
  $('app').classList.add('hidden'); $('auth').classList.remove('hidden');
  renderAuth();
}
function renderAuth(){
  if(GID && authMode!=='local') return renderGoogle();
  const lg = authMode!=='register';
  const users = Object.values(db.users).filter(u=>!u.sub).sort((a,b)=>(b.lastLogin||0)-(a.lastLogin||0)).slice(0,6);
  $('authCard').innerHTML = `
    ${GID ? `<button type="button" class="linkbtn" style="width:auto;margin:0 0 16px" onclick="showAuth('login')">← 回到 Google 登入</button>` : `<div class="tabs" style="margin-bottom:22px">
      <button class="${authMode==='login'?'on':''}" onclick="showAuth('login')">登入</button>
      <button class="${authMode==='register'?'on':''}" onclick="showAuth('register')">建立帳號</button>
    </div>`}
    <h2>${lg?(GID?'舊的本機帳號':'歡迎回來 👋'):'建立你的帳號 🚀'}</h2>
    <div class="muted" style="font-size:14px">${lg?(GID?'登入後可以到「個人檔案」把進度搬到 Google 帳號':'輸入帳號密碼繼續學習'):'自訂帳號名稱與密碼，馬上開始'}${carryGuest?'<br><b style="color:#ffc35c">訪客進度會一起保留到新帳號</b>':''}</div>
    ${lg && users.length ? `<label>快速選擇帳號</label><div class="quick">${users.map(u=>`<button type="button" onclick="pickUser('${esc(u.name)}')">${avatar(u.name)}${esc(u.name)}</button>`).join('')}</div>`:''}
    <form onsubmit="event.preventDefault();doAuth()">
      <label>帳號名稱</label>
      <input class="field" id="aName" maxlength="16" autocomplete="username" placeholder="2–16 字，中英文、數字、底線">
      <label>密碼</label>
      <input class="field" id="aPw" type="password" autocomplete="${lg?'current-password':'new-password'}" placeholder="至少 4 個字元">
      ${authMode==='register'?`<label>再輸入一次密碼</label><input class="field" id="aPw2" type="password" autocomplete="new-password">`:''}
      <label style="display:flex;align-items:center;gap:8px;margin-top:14px;cursor:pointer"><input type="checkbox" id="aRemember" checked> 在這台電腦上記住我</label>
      <div class="auth-err" id="aErr"></div>
      <button class="btn" style="width:100%;margin-top:6px;padding:12px">${lg?'登入':'建立帳號並開始'}</button>
    </form>
    <button class="btn ghost" style="width:100%;margin-top:10px" onclick="enterGuest()">以訪客身分試玩（不列入排行榜）</button>
    <div class="auth-note">🔒 帳號與進度只儲存在<b>這台電腦的瀏覽器</b>中，密碼經過加鹽雜湊後才儲存。這是練習用的帳號，請<b>不要</b>使用你在其他網站的真實密碼。</div>`;
  setTimeout(()=>$('aName') && $('aName').focus(), 50);
}
function pickUser(n){ $('aName').value=n; $('aPw').focus(); }
async function doAuth(){
  const name = $('aName').value.trim(), pw = $('aPw').value, err = $('aErr');
  err.textContent = '';
  if(!/^[\w一-鿿]{2,16}$/.test(name)) return err.textContent = '帳號需為 2–16 字的中英文、數字或底線';
  if(pw.length < 4) return err.textContent = '密碼至少 4 個字元';
  const key = name.toLowerCase();
  if(authMode === 'register'){
    if(pw !== $('aPw2').value) return err.textContent = '兩次輸入的密碼不一樣';
    if(db.users[key]) return err.textContent = '這個帳號名稱已經有人用了';
    const algo = canSha() ? 'sha256' : 'fb', salt = randSalt();
    const base = (carryGuest && db.guest) ? Object.assign(JSON.parse(JSON.stringify(db.guest)), {name, created:Date.now()}) : newProfile(name);
    db.users[key] = Object.assign(base, { salt, algo, hash: await hashPw(pw, salt, algo) });
    if(carryGuest) db.guest = null;
    carryGuest = false;
    login(key, $('aRemember').checked, true);
  } else {
    const u = db.users[key];
    if(!u) return err.textContent = '找不到這個帳號，要不要先建立一個？';
    if(u.algo==='sha256' && !canSha()) return err.textContent = '這個瀏覽器環境無法驗證密碼，請改用 Chrome 或 Edge 開啟';
    if(await hashPw(pw, u.salt, u.algo) !== u.hash){ $('authCard').classList.remove('shake'); void $('authCard').offsetWidth; $('authCard').classList.add('shake'); return err.textContent = '密碼錯誤'; }
    login(key, $('aRemember').checked);
  }
}

/* ---- Google 登入（Google Identity Services） ---- */
function renderGoogle(){
  const legacy = Object.values(db.users).some(u=>!u.sub);
  $('authCard').innerHTML = `
    <h2>歡迎來到 FRC 程式學院 👋</h2>
    <div class="muted" style="font-size:14px">用你的 Google 帳號登入就能開始，不用另外記密碼。${carryGuest?'<br><b style="color:#ffc35c">訪客進度會一起保留到你的帳號</b>':''}</div>
    <div id="gBtn" class="gbtn"></div>
    <div class="auth-err" id="aErr" style="text-align:center"></div>
    <button class="btn ghost" style="width:100%;margin-top:6px" onclick="enterGuest()">以訪客身分試玩（不列入排行榜）</button>
    ${legacy?`<button type="button" class="linkbtn" onclick="showAuth('local')">使用舊的本機帳號登入</button>`:''}
    <div class="auth-note">🔒 網站只會拿到你的 Google 名稱、email 和大頭貼，<b>拿不到你的密碼</b>。排行榜只顯示名稱；考試成績會連同 email 送到隊上的試算表給檢核人員看。學習進度存在這台電腦的瀏覽器裡。<br>共用電腦用完記得到「個人檔案」登出。<a href="privacy.html" target="_blank" style="color:var(--accent);margin-left:6px">隱私權政策</a><br>以前在舊網址（github.io）學過？<a href="${MIGRATE_URL}" style="color:var(--accent)">把進度搬過來</a></div>`;
  gMount();
}
let gReady = null;
function gLoad(){
  if(!gReady) gReady = new Promise((res, rej)=>{
    if(window.google?.accounts?.id) return res();
    const sc = document.createElement('script'); sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true;
    sc.onload = ()=>res(); sc.onerror = ()=>{ gReady = null; rej(new Error('gsi')); };
    document.head.appendChild(sc);
  }).then(()=>google.accounts.id.initialize({ client_id:GID, callback:gCallback, ux_mode:'popup', auto_select:false }));
  return gReady;
}
function gMount(){
  const el = $('gBtn'); if(!el) return;
  el.innerHTML = '<span class="muted">正在載入 Google 登入…</span>';
  gLoad().then(()=>{ const b = $('gBtn'); if(!b) return; b.innerHTML = '';
      google.accounts.id.renderButton(b, { theme:'filled_blue', size:'large', shape:'pill', text:'signin_with', locale:'zh-TW', width:280 }); },
    ()=>{ const b = $('gBtn'); if(b) b.innerHTML = '<span style="color:#ff8a8a;font-size:13.5px">載入不了 Google 登入。請確認網路正常、關掉阻擋廣告的外掛，再重新整理。</span>'; });
}
function jwtBody(t){
  const b = t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), c=>c.charCodeAt(0))));
}
function gCallback(resp){
  let p; try { p = jwtBody(resp.credential); } catch(e) { p = null; }
  if(!p || !p.sub){ if($('aErr')) $('aErr').textContent = 'Google 登入失敗，請再試一次'; return; }
  const key = 'g:'+p.sub, isNew = !db.users[key];
  const name = String(p.name || (p.email||'').split('@')[0] || 'Google 使用者').replace(/[<>&"'\u0000-\u001f]/g,'').trim().slice(0,16) || 'Google 使用者';
  if(isNew){
    db.users[key] = (carryGuest && db.guest) ? Object.assign(JSON.parse(JSON.stringify(db.guest)), {created:Date.now()}) : newProfile(name);
    if(carryGuest) db.guest = null;
  }
  carryGuest = false;
  Object.assign(db.users[key], { name, sub:p.sub, email:p.email||'', pic:p.picture||'' });
  login(key, true, isNew);
  gServer(resp.credential);
  if(isNew && Object.values(db.users).some(u=>!u.sub)) setTimeout(()=>toast('💡 這台電腦有舊的本機帳號，可以到「個人檔案」把進度搬過來', 4500), 2600);
}
/* 把 Google 憑證交給 Apps Script 驗證，換回排行榜與考試成績用的伺服器憑證 */
async function gServer(cred){
  if(!TEAM.url) return;
  try{
    const r = await fetch(TEAM.url, { method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body:JSON.stringify({ action:'glogin', idToken:cred }) });
    const j = await r.json(); if(!j.ok) throw new Error(j.error||'glogin');
    const u = db.users['g:'+j.sub]; if(!u) return;
    u.gToken = j.session; u.isAdmin = !!j.isAdmin; u.isOwner = !!j.isOwner;
    if(U && U.sub===j.sub){ U.gToken = j.session; U.isAdmin = u.isAdmin; U.isOwner = u.isOwner; TEAM.writeErr = false; persist(); renderNav(); } else saveDB();
  }catch(e){ console.warn('Google 登入沒有通過排行榜伺服器驗證：', e.message); }
}
function mergeInto(a, b){   // 把舊本機帳號 b 的進度合併到 a
  a.xp = (a.xp||0) + (b.xp||0);
  for(const k in (b.xpLog||{})) a.xpLog[k] = (a.xpLog[k]||0) + b.xpLog[k];
  for(const k in (b.stars||{})) a.stars[k] = Math.max(a.stars[k]||0, b.stars[k]);
  ['learned','code','peek','drafts','debug','exam'].forEach(f=>a[f] = Object.assign({}, b[f]||{}, a[f]||{}));
  const da = a.daily, d2 = b.daily||{};
  if((d2.last||'') > (da.last||'')){ da.last = d2.last; da.streak = d2.streak||0; } else if(d2.last && d2.last===da.last) da.streak = Math.max(da.streak||0, d2.streak||0);
  da.best = Math.max(da.best||0, d2.best||0); da.days = Object.assign({}, d2.days||{}, da.days||{});
  a.ach = [...new Set([...(a.ach||[]), ...(b.ach||[])])];
  a.mockHist = [...(a.mockHist||[]), ...(b.mockHist||[])].sort((x,y)=>y.at-x.at).slice(0,20);
  a.created = Math.min(a.created||Date.now(), b.created||Date.now());
}
async function importLegacy(){
  const k = $('impSel').value, o = db.users[k], m = $('impMsg');
  if(!o || o.sub) return;
  if(o.algo==='sha256' && !canSha()) return m.textContent = '❌ 這個瀏覽器無法驗證密碼，請改用 Chrome 或 Edge';
  if(await hashPw($('impPw').value, o.salt, o.algo) !== o.hash) return m.textContent = '❌ 舊帳號的密碼不正確';
  if(!await ask(`把舊帳號「${o.name}」的進度合併到現在的 Google 帳號嗎？\n合併後舊帳號會刪除，排行榜上的舊名稱也會一起移除。`, {ok:'合併'})) return;
  mergeInto(U, o); teamDeleteMine(o);
  delete db.users[k]; if(db.session===k) db.session = null;
  persist(); checkAch(); vProfile(); toast('✅ 已把舊帳號的進度搬過來');
}
function login(key, remember, isNew){
  U = fixProfile(db.users[key]); isGuest = false;
  U.lastLogin = Date.now();
  db.session = remember ? key : null;
  try { sessionStorage.setItem('frc-academy-session', key); } catch(e){}
  persist();
  enterApp();
  if(isNew) toast(`🎉 歡迎加入，${esc(U.name)}！`);
}
function enterGuest(){
  U = fixProfile(db.guest || newProfile('訪客')); isGuest = true; db.guest = U; saveDB();
  try { sessionStorage.setItem('frc-academy-session', '__guest__'); } catch(e){}   // 重新整理後仍是訪客
  enterApp();
}
async function logout(){
  if(U && U.mock) return toast('⏱ 考試進行中不能登出，請先交卷');
  if(!await ask('確定要登出嗎？', {ok:'登出'})) return;
  if(GID && window.google?.accounts?.id) google.accounts.id.disableAutoSelect();
  db.session = null; saveDB();
  try { sessionStorage.removeItem('frc-academy-session'); } catch(e){}
  U = null; isGuest = false;
  location.hash = '';
  showAuth('login');
}
function enterApp(){
  $('auth').classList.add('hidden'); $('app').classList.remove('hidden');
  renderMe(); renderChip(); renderNav(); checkAch();
  if(TEAM.url) teamKey().then(teamRerender, ()=>{});
  if(!location.hash || location.hash==='#') location.hash = '#home'; else route();
}

/* ======================== 側欄 / 頂部 ======================== */
function renderNav(){ const a = $('navAdmin'); if(a) a.classList.toggle('hidden', !(U && !isGuest && U.isAdmin)); }
function renderMe(){
  const li = levelInfo(U.xp);
  $('me').innerHTML = `${avatar(U.name)}<div style="min-width:0"><div class="nm">${esc(U.name)}${isGuest?'（訪客）':''}</div><div class="lv">${titleOf(li.lv)}</div></div>`;
}
function renderChip(){
  if(!U) return;
  const li = levelInfo(U.xp);
  const el = $('xpchip'); if(!el) return;
  el.innerHTML = `<span class="lvb">Lv ${li.lv}</span><div class="bar"><i style="width:${li.cur/li.need*100}%"></i></div><span>${U.xp} XP</span><span class="streak" title="每日挑戰連續天數">${ic('flame')}<span class="sr">連續</span>${effStreak(U)} 天</span>`;
  renderMe();
}
function header(title, sub=''){
  title = title.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '');
  return `<div class="top fade"><div class="grow"><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div><div class="xpchip" id="xpchip"></div></div>`;
}
function setView(html){ $('view').innerHTML = html; renderChip(); window.scrollTo(0,0); }

/* ======================== 路由 ======================== */
let READER = null, Q = null;
function route(){
  if(!U) return;
  READER = null; Q = null;
  const [page, a, b] = location.hash.slice(1).split('/');
  if(U.mock && page!=='exam'){ toast('⏱ 術科考試進行中，交卷後才能離開'); location.hash = '#exam'; return; }
  quizKeyFits(page, a);
  let active = page || 'home';
  if(page==='lesson' || page==='quiz') active = course(a)?.kind==='elective' ? 'electives' : 'path';
  if(page==='read') active = 'learn';
  document.querySelectorAll('.nav a').forEach(x=>x.classList.toggle('on', x.dataset.r===active));
  const views = { home:vHome, path:vPath, electives:vElectives, learn:vLearn, practice:vPractice, debug:vDebug, daily:vDaily, rank:vRank, profile:vProfile, exam:vExam, admin:(typeof vAdmin==='function'?vAdmin:vHome), lesson:vLesson, read:vLesson, quiz:vQuiz };
  (views[page] || vHome)(a, b, page);
}
window.addEventListener('hashchange', route);

/* 手機版側欄：點選單鈕打開；點連結、背景、關閉鈕或按 Esc 收起 */
function menu(open){
  const app = $('app'); if(open === app.classList.contains('menu')) return;
  app.classList.toggle('menu', open);
  document.documentElement.classList.toggle('noscroll', open);
  $('menuBtn').setAttribute('aria-expanded', open);
  document.querySelector('.main').inert = $('mbar').inert = open;   // 打開時，後面的頁面不能點也不能用 Tab 移過去
  (open ? $('menuClose') : $('menuBtn')).focus({ preventScroll:true });
}
$('menuBtn').onclick = () => menu(true);
$('menuClose').onclick = $('scrim').onclick = () => menu(false);
$('side').addEventListener('click', e=>{ if(e.target.closest('.nav a,.me')) menu(false); });
window.addEventListener('hashchange', ()=>menu(false));
matchMedia('(max-width:820px)').addEventListener('change', e=>{ if(!e.matches) menu(false); });
document.addEventListener('keydown', e=>{ if(!$('app').classList.contains('menu')) return;
  if(e.key==='Escape') menu(false);
  if(/^(Escape|ArrowLeft|ArrowRight)$/.test(e.key)) e.stopImmediatePropagation();   // 不要同時翻課文頁
});
const go = h => { if(location.hash===h) route(); else location.hash = h; };

/* ======================== 首頁 ======================== */
function nextMain(){
  for(const c of allCourses().filter(c=>c.kind==='main')){
    if(!U.learned[c.id]) return {c, act:'lesson', label:`開始第 ${c.idx+1} 關課程`};
    if(!(U.stars[c.id]>=1)) return {c, act:'quiz', label:`開始第 ${c.idx+1} 關測驗`};
  }
  return null;
}
/* 主線 8 格進度：實心＝已完成、粗框＝目前、淡色＝還沒到 */
function segHTML(n){
  const list = allCourses().filter(c=>c.kind==='main'), done = list.filter(c=>U.stars[c.id]>=1).length;
  return `<div class="segs" role="img" aria-label="主線共 ${list.length} 關，已完成 ${done} 關${n?`，目前在第 ${n.c.idx+1} 關`:''}">${list.map(c=>`<i class="${n && n.c===c ? 'now' : U.stars[c.id]>=1 ? 'done' : ''}"></i>`).join('')}</div>`;
}
/* 目前這一關的兩個步驟：上課、測驗 */
function phaseHTML(n){
  const read = n.act==='quiz';
  return `<ol class="phase"><li class="${read?'ok':'on'}">${ic(read?'check':'next')}上課<small>${read?'已完成':`${n.c.lessons.length} 頁`}</small></li>
    <li class="${read?'on':''}">${read?ic('next'):''}測驗<small>${QUIZ_N} 題答對 ${Math.ceil(QUIZ_N*0.6)} 題過關</small></li></ol>`;
}
function vHome(){
  const h = new Date().getHours();
  const greet = h<6?'夜深了':h<12?'早安':h<18?'午安':'晚安';
  const n = nextMain();
  const mainDone = allCourses().filter(c=>c.kind==='main' && U.stars[c.id]>=1).length;
  const elDone = countStars(U,'elective');
  const doneDaily = !!U.daily.days[today()];
  const top = rankList('xp').slice(0,5);
  const notice = (TEAM.cfg && TEAM.cfg.notice || '').trim();
  setView(header(`${greet}，${esc(U.name)}`) + `
  ${notice?`<div class="notice bulletin fade">${ic('horn')}<div>${esc(notice).replace(/\n/g,'<br>')}</div></div>`:''}
  <section class="hero"><div class="hero-next">
    <div class="muted">主線進度 ${mainDone} / 8</div>
    <h2>${n ? `第 ${n.c.idx+1} 關：${n.c.title}` : '主線課程全部完成'}</h2>
    <p>${n ? n.c.desc : '接著去延伸課程學 Intake、Shooter 和自動路徑，或到程式實作動手寫。'}</p>
    ${segHTML(n)}
    ${n ? phaseHTML(n) : ''}
    <div class="cta">${n ? `<button class="btn" onclick="go('#${n.act}/${n.c.id}')">${n.label}</button>` : `<button class="btn" onclick="go('#electives')">前往延伸課程</button>`}
      <button class="btn ghost" onclick="go('#path')">查看全部 8 關</button></div>
  </div>
  <div class="hero-robo">${robotHTML()}<p class="robo-cap">點機器人的部位，看它的程式怎麼寫</p></div></section>
  <div class="stats fade">
    ${[['通過課程',`${mainDone+elDone} / ${allCourses().length}`],['程式實作',`<span data-cnt="code">${doneCode(U)}</span> / ${CODE_EX.length}`],['除錯題',`<span data-cnt="debug">${doneDebug(U)}</span> / ${DEBUG.length}`]]
      .map(([l,v])=>`<div><b>${v}</b><small>${l}</small></div>`).join('')}
  </div>
  <div class="grid g2" style="margin-top:14px">
    <div class="card">
      <div style="display:flex;align-items:center;gap:10px"><b style="font-size:16px;flex:1">每日挑戰</b>${doneDaily?'<span class="tag easy">今日已完成</span>':'<span class="tag medium">尚未挑戰</span>'}</div>
      ${calHTML()}
      <button class="btn ghost" style="margin-top:12px;width:100%" onclick="go('#daily')">${doneDaily?'查看今日結果':'開始今日挑戰'}</button>
    </div>
    <div class="card">
      <b style="font-size:16px">排行榜 Top 5</b>
      <div class="mini-rank" style="margin-top:8px">${top.length?top.map((r,i)=>`<div><span class="muted" style="width:18px">${i+1}</span>${avatar(r.name)}<span style="flex:1">${esc(r.name)}</span><b style="color:var(--amber)">${r.v}</b></div>`).join(''):'<p class="muted">還沒有人上榜</p>'}</div>
      <button class="btn ghost sm" style="margin-top:8px;width:100%" onclick="go('#rank')">完整排行榜</button>
    </div>
  </div>`);
}
function calHTML(){
  const wd = ['日','一','二','三','四','五','六'];
  let h = '<div class="cal">';
  for(let i=6;i>=0;i--){ const d = addDays(today(),-i); const dt=new Date(d+'T12:00:00');
    const done = U.daily.days[d]!==undefined;
    h += `<span class="${done?'done':''} ${i===0?'today':''}">${wd[dt.getDay()]}<br>${dt.getDate()}<br>${done?`${ic('check')}<span class="sr">已完成</span>`:'–'}</span>`; }
  return h + '</div>';
}

/* ======================== 主線課程 ======================== */
function courseActs(c){   // 延伸課程卡片的按鈕（主線的按鈕在 vPath）
  const learned = !!U.learned[c.id];
  return `<button class="btn ${learned?'ghost':'amber'} sm" onclick="go('#lesson/${c.id}')">📖 ${learned?'複習':'上課'}（${c.lessons.length} 頁）</button>
    <button class="btn sm ${learned?'':'ghost'}" ${learned?'':'disabled'} title="${learned?'':'先讀完課文才能測驗'}" onclick="go('#quiz/${c.id}')">🎯 測驗</button>`;
}
/* 每一關只有一種樣子：now 目前、done 已完成、lock 未解鎖（open 是已解鎖但還沒輪到，舊進度合併時才會出現） */
const mainState = (c, n) => n && n.c===c ? 'now' : (U.stars[c.id]||0)>=1 ? 'done' : unlocked(c) ? 'open' : 'lock';
function stepHTML(c, n){
  const st = mainState(c, n), no = c.idx+1, title = `第 ${no} 關・${c.title}`;
  const node = `<div class="node" aria-hidden="true">${st==='done'?ic('check'):st==='lock'?ic('lock'):no}</div>`;
  const review = `<button class="btn ghost" onclick="go('#lesson/${c.id}')">${U.learned[c.id]?'複習課文':'閱讀課文'}（${c.lessons.length} 頁）</button>`;
  let body;
  if(st==='now') body = `<div class="card"><div class="now-tag">目前關卡</div><h3>${title}</h3><p>${c.desc}</p>${phaseHTML(n)}
      <div class="cta"><button class="btn" onclick="go('#${n.act}/${c.id}')">${n.label}</button>${n.act==='quiz'?review:''}</div></div>`;
  else if(st==='lock') body = `<div class="card"><h3>${title}</h3><p class="desc">${c.desc}</p><p>未解鎖・通過第 ${no-1} 關後開放</p></div>`;
  else body = `<details class="card fold"><summary><h3>${title}</h3><span class="meta">${st==='done'?`已完成 ${starsHTML(U.stars[c.id])}`:'可以上課'}</span>${ic('more')}</summary>
      <p>${c.desc}</p><div class="cta">${review}${U.learned[c.id]?`<button class="btn ghost" onclick="go('#quiz/${c.id}')">重考測驗</button>`:''}</div></details>`;
  return `<li class="step ${st}"${st==='now'?' aria-current="step"':''}>${node}${body}</li>`;
}
function vPath(){
  const list = allCourses().filter(c=>c.kind==='main'), n = nextMain(), done = list.filter(c=>U.stars[c.id]>=1).length;
  const sec = (track, label) => `<h2 class="sec-title">${label}</h2><ol class="path">${list.filter(c=>c.track===track).map(c=>stepHTML(c, n)).join('')}</ol>`;
  setView(header('主線課程', '每關先上課再測驗，過關就解鎖下一關') +
    `<div class="path-prog"><span>已完成 <b>${done}</b> / ${list.length} 關</span>${segHTML(n)}</div>` +
    (n ? '' : `<div class="card path-end"><h2>主線 8 關全部完成</h2><p>接著去延伸課程，學 Intake、Shooter 和自動路徑。</p><div class="cta"><button class="btn" onclick="go('#electives')">前往延伸課程</button></div></div>`) +
    sec('java','第一部：Java 基礎語法') + sec('v3','第二部：FRC Commands v3') +
    `<p class="muted" style="font-size:14px;line-height:1.6;margin-top:24px">※ Commands v3 為 WPILib 2027 推出的新指令框架，API 仍可能隨版本調整，請以你使用的 WPILib 版本文件為準。</p>`);
  const btn = document.querySelector('.step.now .btn');   // 目前關卡在畫面下方時，直接捲到它
  if(btn && btn.getBoundingClientRect().bottom > window.innerHeight) btn.closest('.step').scrollIntoView({ block:'center' });
}

/* ======================== 延伸課程 ======================== */
function vElectives(){
  setView(header('🧩 延伸課程', '自由選修，不需解鎖。挑你們隊上正在做的機構開始吧！') +
   `<div class="grid auto">${ELECTIVES.map(e=>{ const st=U.stars[e.id]||0, learned=!!U.learned[e.id];
     return `<div class="card ecard fade"><div style="display:flex;gap:12px;align-items:center"><div class="eic">${e.icon}</div>
       <div class="meta"><span class="tag ${{'入門':'easy','進階':'medium','高階':'hard'}[e.level]}">${e.level}</span><span class="tag">每題 ${XP_LV[e.level]} XP</span><span class="tag">⏱ ${e.mins} 分</span><span class="tag">${e.lessons.length} 頁・${e.qs.length} 題</span></div></div>
       <h3>${e.title}</h3><p>${e.desc}</p>
       <div style="display:flex;align-items:center;gap:8px">${starsHTML(st)}${learned?'<span class="tag easy">已上課</span>':''}</div>
       <div class="acts">${courseActs(e)}</div></div>`; }).join('')}</div>
   <div class="card" style="margin-top:18px;display:flex;gap:14px;align-items:center"><span style="font-size:28px">💡</span>
     <div class="muted" style="font-size:14px;line-height:1.7">建議先完成主線的 <b>Coroutine 協程</b>（第 6 關）再來上延伸課程，會輕鬆很多。延伸課程中的馬達控制器 API（例如 <code>setVelocity</code>）是簡化寫法，實際名稱依廠商（REV、CTRE）而不同。</div></div>`);
}

/* ======================== 課文閱讀器 ======================== */
function vLesson(id, pg, mode){
  const c = course(id); if(!c) return go('#home');
  if(mode==='lesson' && !unlocked(c)) { toast('🔒 先通過前一關才能上這一課'); return go('#path'); }
  READER = { c, page: Math.min(+pg||0, c.lessons.length-1), seen:new Set(), mode };
  renderReader();
}
function renderReader(){
  const {c, page, mode} = READER, p = c.lessons[page], n = c.lessons.length;
  READER.seen.add(page);
  try{ history.replaceState(null, '', `#${mode==='read'?'read':'lesson'}/${c.id}/${page}`); }catch(e){}
  const last = page === n-1;
  setView(`<div class="reader fade">
    <div class="bar-top"><button class="btn ghost sm" onclick="history.length>1?history.back():go('#home')">返回</button>
      <div class="grow"><b>${c.kind==='main'?`第 ${c.idx+1} 關・`:''}${c.title}</b><div class="muted">第 ${page+1} 頁，共 ${n} 頁</div></div>
      ${mode==='read'?'<span class="tag">學習專區</span>':''}<div class="xpchip" id="xpchip"></div></div>
    <div class="topprog"><i style="width:${(page+1)/n*100}%"></i></div>
    <div class="card lesson" style="padding:28px 32px">
      <h2 tabindex="-1">${p.title}</h2>${p.body}${p.code?codeBlock(p.code):''}${p.code&&/static void main/.test(p.code)?`<button class="btn ghost" onclick="lessonRun()">${ic('play')}執行看看</button><div id="lessonOut" role="status"></div>`:''}
      ${p.think?`<div class="think"><b>🤔 想一想：</b>${p.think.q}<div><button class="btn ghost sm" style="margin-top:10px" onclick="this.parentNode.nextElementSibling.classList.remove('hidden');this.remove()">看答案</button></div><div class="ans hidden">💡 ${p.think.a}</div></div>`:''}
      ${p.tip?`<div class="tip">📌 ${p.tip}</div>`:''}
    </div>
    <div class="pager">
      <button class="btn ghost ${page?'':'nil'}" onclick="readerGo(-1)">上一頁</button>
      <div class="dots">${c.lessons.map((l,k)=>`<button class="${k===page?'on':READER.seen.has(k)?'seen':''}" title="${esc(l.title)}" aria-label="第 ${k+1} 頁：${esc(l.title)}"${k===page?' aria-current="page"':''} onclick="readerJump(${k})"></button>`).join('')}</div>
      <button class="btn" onclick="readerGo(1)">${last?(mode==='read'?'完成閱讀':'完成課程，開始測驗'):'下一頁'}</button>
    </div>
    <p class="muted keys" style="text-align:center;font-size:14px;margin-top:12px">鍵盤 ← → 也可以翻頁</p></div>`);
}
// 翻頁後把焦點放到新一頁的標題，鍵盤和報讀器才會從頭開始
const readerFocus = () => { const h = document.querySelector('.lesson h2'); if(h) h.focus({ preventScroll:true }); };
function lessonRun(){ $('lessonOut').innerHTML = execHTML(READER.c.lessons[READER.page].code); }
function readerJump(k){ READER.page=k; renderReader(); readerFocus(); }
function readerGo(d){
  const {c, page, mode} = READER;
  if(d>0 && page===c.lessons.length-1){
    if(!U.learned[c.id]){ U.learned[c.id]=true; const g = awardXP('read:'+c.id, 20); persist(); toast(g?'📖 課程完成！+20 XP':'📖 課程完成！'); }
    if(mode==='read'){ setView(header('📚 閱讀完成') + `<div class="card result fade"><div style="font-size:56px">🎓</div><h2>${c.title}</h2><p class="muted">課文已讀完，要不要測驗一下學得如何？</p>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:16px"><button class="btn ghost" onclick="go('#learn')">回學習專區</button>${unlocked(c)?`<button class="btn" onclick="go('#quiz/${c.id}')">去測驗</button>`:''}</div></div>`); READER=null; return; }
    return go('#quiz/'+c.id);
  }
  READER.page = Math.max(0, Math.min(c.lessons.length-1, page+d));
  renderReader(); readerFocus();
}

/* ======================== 測驗引擎 ========================
   XP 一律經過 awardXP 記帳：同一題只領一次，答得更好只補差額，重打不會刷分。
   進行中的測驗存在 sessionStorage：重新整理會接著做，愛心不會補滿。 */
let combo = 0;
const TYPE_LABEL = {mc:'選擇題', predict:'預測輸出', fill:'填空題', order:'程式排序'};
const QUIZ_KEY = 'frc-academy-quiz', QUIZ_N = 5;   // 每次測驗從該關題庫抽 5 題
function quizSave(){ try{ if(Q && U) sessionStorage.setItem(QUIZ_KEY, JSON.stringify({ key:Q.key, uid:ukey(U), order:Q.order, n:Q.n, correct:Q.correct, wrong:Q.wrongIdx, hearts:Q.hearts, combo, answered:Q.answered })); }catch(e){} }
function quizLoad(key){ try{ const s = JSON.parse(sessionStorage.getItem(QUIZ_KEY)); return s && s.key===key && U && s.uid===ukey(U) ? s : null; }catch(e){ return null; } }
function quizClear(){ try{ sessionStorage.removeItem(QUIZ_KEY); }catch(e){} }
function quizKeyFits(page, a){   // 目前頁面是不是這場測驗
  let s = null; try{ s = JSON.parse(sessionStorage.getItem(QUIZ_KEY)); }catch(e){}
  if(!s) return;
  if(!((page==='quiz' && s.key==='c:'+a) || (page==='daily' && s.key==='d:'+today()+':'+a))) quizClear();
}
function vQuiz(id){
  const c = course(id); if(!c) return go('#home');
  if(!unlocked(c)) { toast('🔒 先通過前一關才能測驗'); return go('#path'); }
  if(!U.learned[c.id]) { toast('📖 先讀完課文再測驗喔'); return go('#lesson/'+id); }
  startQuiz({ key:'c:'+c.id, src:c.qs, pick:QUIZ_N, xp:XP_LV[c.level]||15, idPrefix:`q:${c.id}:`, mode:'scored', hearts:3,
    title:`${c.kind==='main'?`第 ${c.idx+1} 關・`:''}${c.title}`, onFinish:q=>finishCourse(c,q) });
}
function startQuiz(o){
  const saved = quizLoad(o.key);
  combo = 0;
  if(saved && saved.order.every(i=>i>=0 && i<o.src.length)){
    Q = { ...o, order:saved.order, n:saved.n, correct:saved.correct, wrongIdx:saved.wrong||[], hearts:saved.hearts, answered:false };
    combo = saved.combo||0;
  } else {
    const order = shuffle(o.src.map((_,i)=>i)).slice(0, o.pick || o.src.length);
    Q = { ...o, order, n:0, correct:0, wrongIdx:[], answered:false };
    saved && quizClear();
  }
  Q.qs = Q.order.map(i=>o.src[i]); Q.wrong = Q.wrongIdx.map(i=>o.src[i]);
  if(saved){
    if(saved.answered){ if(quizEnded()){ quizClear(); return Q.onFinish(Q); } Q.n++; }
    toast('↩ 接著剛才的測驗繼續');
  } else if(o.mode==='practice') toast('📝 練習模式，不計 XP');
  else if(Q.order.every(i=>(U.awarded||{})[o.idPrefix+i])) toast('📝 這幾題都領過 XP 了，這次當作練習');
  quizSave(); renderQ();
}
const quizEnded = () => Q.n===Q.qs.length-1 || (Q.hearts!=null && Q.hearts<=0);
function quizLeave(){ ask('確定離開？這次測驗的進度不會保存。',{ok:'離開'}).then(ok=>{ if(!ok) return; quizClear(); Q=null; history.length>1 ? history.back() : go('#home'); }); }
/* 答題結果：圖示＋文字，不只靠紅綠色（測驗、每日挑戰、除錯共用） */
const mark = (ok, text) => `<span class="mark">${ic(ok?'check':'no')}${text}</span>`;
function markOpts(box, right, chosen){
  box.querySelectorAll('.opt').forEach(o=>{ const i = +o.dataset.i; o.disabled = true;
    if(i===right){ o.classList.add('correct'); o.insertAdjacentHTML('beforeend', mark(true, i===chosen?'你選的，正確':'正確答案')); }
    else if(i===chosen){ o.classList.add('wrong'); o.insertAdjacentHTML('beforeend', mark(false, '你選的，不正確')); } });
}
const heartsHTML = n => { n = Math.max(n,0); return `<span class="hearts" id="hearts" role="img" aria-label="剩下 ${n} 顆愛心，共 3 顆">${[0,1,2].map(i=>`<span class="${i<n?'':'off'}">${ic('heart')}</span>`).join('')}</span>`; };
function renderQ(){
  const q = Q.qs[Q.n]; Q.answered=false; Q.lockUntil = Date.now()+400;   // 剛出題 0.4 秒內不接受點擊，避免雙擊誤答
  let h = `<div class="reader quiz fade"><div class="bar-top"><button class="btn ghost sm" onclick="quizLeave()">離開</button>
    <div class="grow"><b>${Q.title}</b><div class="muted">第 ${Q.n+1} 題，共 ${Q.qs.length} 題</div></div>
    ${Q.mode==='practice'?'<span class="tag">練習・不計 XP</span>':''}
    ${Q.hearts!=null?heartsHTML(Q.hearts):''}<div class="xpchip" id="xpchip"></div></div>
    <div class="topprog"><i style="width:${Q.n/Q.qs.length*100}%"></i></div>
    <div class="card"><div class="qtype">${TYPE_LABEL[q.t]||'選擇題'}</div><div class="qtext">${q.q}</div>${q.code?codeBlock(q.code):''}`;
  if(q.t==='fill') h += `<div class="fillrow"><input class="field" id="fillIn" placeholder="輸入答案後按 Enter" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="你的答案"><button class="btn" id="fillBtn" onclick="ansFill()">確認</button></div>`;
  else if(q.t==='order'){ Q.pool = shuffle(q.lines.map((l,i)=>({l,i}))); Q.picked=[];
    h += `<div class="muted qhint">你的程式（點一下移回）</div><div class="order-area" id="orderArea"></div>
      <div id="poolBox"><div class="muted qhint">程式碼片段（點一下加入）</div><div id="pool"></div></div>
      <div class="actions"><button class="btn" id="orderBtn" onclick="ansOrder()">檢查順序</button></div>`; }
  else { const ord = shuffle(q.opts.map((o,i)=>i));
    h += `<div class="opts">${ord.map((oi,k)=>`<button class="opt" data-i="${oi}" onclick="ansMC(this)"><span class="k">${'ABCD'[k]}</span><span>${q.t==='predict'?'<code>'+esc(q.opts[oi])+'</code>':q.opts[oi]}</span></button>`).join('')}</div>`; }
  h += `<div id="feedback" role="status"></div><div id="qAct"></div></div></div>`;
  setView(h);
  if(q.t==='fill'){ const i=$('fillIn'); i.focus(); i.onkeydown=e=>{ if(e.key==='Enter' && !imeKey(e)) ansFill(); }; }
  if(q.t==='order') renderOrder();
}
const quizLocked = () => !Q || Q.answered || Date.now() < (Q.lockUntil||0);
// 縮排改用左邊距顯示，窄螢幕換行時才不會多出空行
const lineHTML = l => { const n = l.search(/\S|$/); return `<span class="lc" style="padding-left:${n}ch">${highlight(l.slice(n))}</span>`; };
function renderOrder(){
  const area=$('orderArea'), pool=$('pool');
  area.innerHTML = Q.picked.length ? '' : '<div class="ph">從下方點選程式碼，依序組成正確的程式</div>';
  Q.picked.forEach((p,k)=>{ const b=document.createElement('button'); b.className='line'; b.innerHTML=`<span class="idx">${k+1}</span>${lineHTML(p.l)}`;
    b.onclick=()=>{ if(Q.answered) return; Q.picked.splice(k,1); Q.pool.push(p); renderOrder(); }; area.appendChild(b); });
  pool.innerHTML='';
  Q.pool.forEach((p,k)=>{ const b=document.createElement('button'); b.className='line'; b.innerHTML=`${lineHTML(p.l)}`;
    b.onclick=()=>{ if(quizLocked()) return; Q.pool.splice(k,1); Q.picked.push(p); renderOrder(); }; pool.appendChild(b); });
}
function ansMC(btn){
  if(quizLocked()) return; const q=Q.qs[Q.n], ok = +btn.dataset.i===q.a;
  markOpts($('view'), q.a, +btn.dataset.i);
  qDone(ok);
}
function ansFill(){
  if(quizLocked()) return; const q=Q.qs[Q.n], v=JavaVM.fold($('fillIn').value).trim();
  if(!v) return toast('先輸入答案喔！');
  const ok = q.ans.includes(v); $('fillIn').disabled=true; $('fillBtn').classList.add('hidden');
  $('fillIn').parentElement.classList.add(ok?'ok':'no'); $('fillIn').insertAdjacentHTML('afterend', mark(ok, ok?'正確':'不正確'));
  qDone(ok, ok?'':`正確答案：<code>${esc(q.ans[0])}</code>`);
}
function ansOrder(){
  if(quizLocked()) return; const q=Q.qs[Q.n];
  if(Q.pool.length) return toast('還有程式碼片段沒放進去！');
  const ok = Q.picked.every((p,k)=>p.l===q.lines[k]); $('orderBtn').classList.add('hidden'); $('poolBox').classList.add('hidden');
  document.querySelectorAll('#orderArea .line').forEach((b,k)=>{ const hit = Q.picked[k].l===q.lines[k]; b.disabled=true; b.classList.add(hit?'hit':'miss'); b.insertAdjacentHTML('beforeend', mark(hit, hit?'':'位置不對')); });
  qDone(ok, ok?'':`正確順序：${codeBlock(q.lines.join('\n'))}`);
}
function qDone(ok, extra=''){
  Q.answered = true; const q = Q.qs[Q.n], si = Q.order[Q.n];
  if(ok){
    Q.correct++; combo++;
    let head = `${ic('check')}答對了！`;
    if(Q.mode!=='practice'){ const d = awardXP(Q.idPrefix+si, Q.xp||15); /* 每題 XP 依課程等級，只領一次 */ head += d ? ` +${d} XP` : '（這題已領過 XP）'; }
    if(combo>=2) head += `　連對 ${combo} 題`;
    $('feedback').innerHTML = `<div class="explain ok"><b>${head}</b><br>${q.ex}</div>`;
    $('xpchip')?.classList.add('pop');
  } else {
    combo=0; if(Q.hearts!=null) Q.hearts--; Q.wrongIdx.push(si); Q.wrong.push(q);
    $('feedback').innerHTML = `<div class="explain no"><b>${ic('no')}答錯了，看看原因</b>${extra?'<br>'+extra:''}<br>${q.ex}</div>`;
    document.querySelector('.card')?.classList.add('shake');
    if($('hearts')) $('hearts').outerHTML = heartsHTML(Q.hearts);
  }
  quizSave();
  $('qAct').innerHTML = `<div class="actions"><button class="btn" id="nextBtn" onclick="qNext()">${quizEnded()?'看結果':'下一題'}</button></div>`;
  $('nextBtn').focus();
}
function qNext(){
  if(!Q || !Q.answered) return;
  if(quizEnded()){ quizClear(); return Q.onFinish(Q); }
  Q.n++; quizSave(); renderQ();
}
function finishCourse(c, q){
  const total=q.qs.length, failed = q.hearts<=0, r=q.correct/total;
  const stars = failed?0 : r===1?3 : r>=0.8?2 : r>=0.6?1 : 0;
  const prev = U.stars[c.id]||0;
  if(stars>prev) U.stars[c.id]=stars;
  const bonus = stars===3 ? awardXP('star3:'+c.id, 30) : 0;
  persist(); checkAch();
  const msg = failed?'愛心用完了！看看錯題，再挑戰一次吧。' : stars===3?'完美！滿分通關'+(bonus?`（首次三星 +${bonus} XP）`:'') : stars?'通關成功！' : `差一點！答對 ${Math.ceil(total*0.6)} 題以上才算通過。`;
  const all = allCourses().filter(x=>x.kind===c.kind), i = all.indexOf(c), nx = all[i+1];
  const nextBtn = nx && unlocked(nx) ? `<button class="btn${stars?'':' ghost'}" onclick="go('#lesson/${nx.id}')">下一課：${nx.title}</button>` : '';
  setView(header('測驗結果') + `<div class="card result fade"><div style="font-size:60px">${failed?'🪫':stars===3?'🏆':stars?'🤖':'🔧'}</div>
    <h2>${q.title}</h2><div class="big" role="img" aria-label="${stars} 顆星，滿分 3 顆">${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</div>
    <p class="muted">答對 ${q.correct} / ${failed?q.n+1:total} 題・${msg}</p>
    <div class="cta">${stars?nextBtn:''}<button class="btn${stars?' ghost':''}" onclick="Q=null;route()">再挑戰一次（重新抽題）</button>${stars?'':nextBtn}
      <button class="btn ghost" onclick="go('#lesson/${c.id}')">複習課文</button>
      <button class="btn${stars&&!nextBtn?'':' ghost'}" onclick="go('#${c.kind==='main'?'path':'electives'}')">回課程列表</button></div>
    ${q.wrong.length?`<div class="review"><h3>錯題複習</h3>${q.wrong.map(w=>`<div>${w.q}<br><span class="muted">${w.ex}</span></div>`).join('')}</div>`:''}</div>`);
}

/* ======================== 每日挑戰 ======================== */
function seeded(str){ let h=1779033703; for(const c of str) h=Math.imul(h^c.charCodeAt(0),3432918353); return ()=>{ h=Math.imul(h^(h>>>16),2246822507); h=Math.imul(h^(h>>>13),3266489909); return ((h^=h>>>16)>>>0)/4294967296; }; }
function dailyPool(){   // 只從已解鎖的範圍出題
  const v3open = unlocked(course('v1'));
  const cs = allCourses().filter(c=>c.kind==='main' ? unlocked(c) : v3open);
  return [...cs.flatMap(c=>c.qs), ...DEBUG.filter(b=>b.topic==='Java' || v3open).map(b=>({t:'mc', q:b.q, code:b.code, opts:b.opts, a:b.a, ex:b.ex}))];
}
function dailyQs(d){
  const pool = dailyPool(), rnd = seeded('frc-daily-'+d+'-'+pool.length), picked = new Set();
  while(picked.size<Math.min(5,pool.length)) picked.add(Math.floor(rnd()*pool.length));
  return [...picked].map(i=>pool[i]);
}
function vDaily(a){
  const d = today(), done = U.daily.days[d];
  if(a==='scored' || a==='practice'){
    if(a==='scored' && done!==undefined){ location.replace('#daily'); return; }
    return startQuiz({ key:`d:${d}:${a}`, src:dailyQs(d), idPrefix:`daily:${d}:`, mode:a, hearts:null,
      title:`每日挑戰 ${d}${a==='practice'?'（練習）':''}`, onFinish:q=>dailyFinish(d, a, q) });
  }
  setView(header('📅 每日挑戰', '每天 5 題，從你已解鎖的課程與除錯題中隨機出題') + `
   <div class="grid g2"><div class="card fade">
     <div style="display:flex;gap:14px;align-items:center"><div style="font-size:40px">${done!==undefined?'✅':'🎯'}</div><div>
       <h2 style="margin:0">${d}</h2><div class="muted">${done!==undefined?`今日成績：${done} / 5，明天再來！`:'今天的挑戰還沒開始'}</div></div></div>
     ${calHTML()}
     <div style="margin-top:16px">${done!==undefined?`<button class="btn ghost" onclick="this.disabled=true;go('#daily/practice')">再練習一次（不計 XP）</button>`:`<button class="btn amber" style="width:100%;padding:13px" onclick="this.disabled=true;go('#daily/scored')">開始挑戰 →</button>`}</div>
   </div>
   <div class="card fade"><b style="font-size:16px">規則</b><ul class="muted" style="line-height:1.9;padding-left:20px;margin:8px 0 0">
     <li>沒有愛心限制，5 題全部作答</li><li>每答對一題得 XP，完成再加 <b style="color:var(--amber)">+40 XP</b></li>
     <li>連續每天完成可以累積 🔥 天數（目前 <b>${effStreak(U)}</b> 天，最高 ${U.daily.best} 天）</li><li>每天只有第一次挑戰會計分，之後是練習模式</li></ul></div></div>`);
}
function dailyFinish(d, mode, q){
  if(mode==='scored' && U.daily.days[d]===undefined){
    U.daily.days[d] = q.correct;
    U.daily.streak = U.daily.last===addDays(d,-1) ? U.daily.streak+1 : 1;
    U.daily.last = d; U.daily.best = Math.max(U.daily.best, U.daily.streak);
    const g = awardXP(`daily:${d}:done`, 40); persist(); checkAch();
    toast(`🔥 每日挑戰完成！連續 ${U.daily.streak} 天${g?`　+${g} XP`:''}`);
  } else toast(`練習完成：答對 ${q.correct} / ${q.qs.length}`);
  location.replace('#daily');
}

/* ======================== 難度與 XP ========================
   每升一級 XP 加倍（等比）。以前用舊分數解過的題目，重新通過可以補差額。 */
const DIFF = {easy:'簡單', medium:'中等', hard:'困難', expert:'專家'};
const XP_CODE = {easy:25, medium:50, hard:100, expert:200};   // 程式實作
const XP_BUG  = {easy:15, medium:30, hard:60, expert:120};    // 除錯挑戰
const XP_LV   = {'入門':15, '進階':30, '高階':60};            // 延伸課程測驗，每題

/* ======================== 程式實作 ========================
   學生的 Java 由 java-vm.js 編譯、java-lib.js 執行，用測試案例評分，不比對寫法。 */
let EX = null;
function vPractice(id){
  const ex = CODE_EX.find(e=>e.id===id) || CODE_EX.find(e=>!U.code[e.id]) || CODE_EX[0];
  examStop();
  EX = ex;
  const cats = [...new Set(CODE_EX.map(e=>e.cat))];
  const hasMain = /static\s+void\s+main/.test(ex.starter);
  setView(header('💻 程式實作', `已完成 <span data-cnt="code">${doneCode(U)}</span> / ${CODE_EX.length}。寫好按「執行測試」，網站會實際執行你的程式`) + `
   <div class="ide fade"><div class="expick"><button class="ex-btn" id="exBtn" aria-expanded="false" aria-controls="exList" onclick="exPick()"><span><small>選擇題目・第 ${CODE_EX.indexOf(ex)+1} 題，共 ${CODE_EX.length} 題</small><b>${ex.title}</b></span>${ic('more')}</button>
    <div class="card exlist" id="exList">${cats.map(cat=>`<div class="grp">${cat}</div>`+CODE_EX.filter(e=>e.cat===cat).map(e=>
      `<button class="${e.id===ex.id?'on':''}"${e.id===ex.id?' aria-current="true"':''} onclick="go('#practice/${e.id}')"><span class="ck ${U.code[e.id]?'ok':''}">${U.code[e.id]?'✓':''}</span><span style="flex:1">${e.title}</span><span class="tag ${e.diff}">${DIFF[e.diff]}</span></button>`).join('')).join('')}</div></div>
    <div class="card" style="min-width:0">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span class="tag">${ex.cat}</span><span class="tag ${ex.diff}">${DIFF[ex.diff]}</span>${ex.time?`<span class="tag">⏱ 可限時挑戰 ${ex.time} 分鐘</span>`:''}${U.code[ex.id]?'<span class="tag easy">✓ 已完成</span>':''}<span class="muted" id="xpNote" style="margin-left:auto;font-size:13px">${xpNote(ex)}</span></div>
      <h2 style="margin:10px 0 6px">${ex.title}</h2><div style="line-height:1.75;color:#d3d9e6">${ex.task}</div>${givenHTML(ex)}
      ${ex.time?`<div class="exam-bar" id="examBar">${examIdleHTML(ex)}</div>`:''}
      <div class="editor"><div class="gut" id="gut">1</div><div class="wrap"><pre id="hl"></pre><textarea id="ed" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="程式碼編輯器"></textarea></div></div>
      <div class="toolbar"><button class="btn" id="btnRun" onclick="runChecks();showOut()">${ic('play')}執行測試</button>${hasMain?'<button class="btn ghost" onclick="runMain();showOut()">執行程式</button>':''}<button class="btn ghost" id="btnHint" onclick="exHint();showOut()">提示</button>
        <button class="btn ghost" id="btnAns" onclick="exAnswer()">看答案</button><div class="grow"></div><button class="btn ghost" onclick="exReset()">重設</button></div>
      <div class="muted ed-note"><span class="keys">Ctrl + Enter 執行測試・Tab 縮排・Esc 跳出編輯器。</span>會自動儲存草稿。全形標點會自動換成半形（字串和註解裡不變）。程式在你的瀏覽器裡編譯執行，馬達和感測器是模擬的；能通過測試，上真的機器人前還是要照安全流程檢查。</div>
      <div id="exOut" role="status" style="margin-top:12px"></div>
      ${(()=>{ const i=CODE_EX.indexOf(ex), nx=CODE_EX[i+1]; return nx?`<div class="actions"><button class="btn ghost" id="btnNext" onclick="go('#practice/${nx.id}')">下一題：${nx.title}</button></div>`:''; })()}
    </div></div>`);
  const ed=$('ed');
  ed.value = JavaVM.half(U.drafts[dkey(ex)] ?? ex.starter);
  edSync();
  edBind(ed, ()=>{ edSync(); U.drafts[dkey(ex)]=ed.value; clearTimeout(ed._t); ed._t=setTimeout(persist,600); });
  ed.addEventListener('scroll', ()=>{ $('hl').scrollTop=ed.scrollTop; $('hl').scrollLeft=ed.scrollLeft; $('gut').scrollTop=ed.scrollTop; });
  ed.addEventListener('keydown', edKey);
  exSeek();
}
/* 題目清單：窄螢幕收成一顆按鈕，展開或換題時捲到目前這一題 */
function exSeek(){ const box = $('exList'), on = box.querySelector('.on'); if(on && box.clientHeight) box.scrollTop += on.getBoundingClientRect().top - box.getBoundingClientRect().top - (box.clientHeight-on.offsetHeight)/2; }
function exPick(){ const open = $('exList').classList.toggle('open'); $('exBtn').setAttribute('aria-expanded', open); exSeek(); }
function showOut(){ const o = $('exOut'), top = o.getBoundingClientRect().top; if(o.innerHTML && top > window.innerHeight-160) window.scrollBy(0, top-window.innerHeight/3); }   // 手機上結果常在畫面外
const dkey = ex => ex.id+(ex.ver?':v'+ex.ver:'');   // 初始程式改版過的題目，不沿用舊草稿
const xpFor = ex => U.peek[ex.id] ? Math.floor(XP_CODE[ex.diff]/2) : XP_CODE[ex.diff];
function xpNote(ex){
  const full = xpFor(ex), got = (U.awarded||{})['code:'+ex.id] || 0, half = U.peek[ex.id] ? '（看過答案，減半）' : '';
  if(!U.code[ex.id]) return `完成可得 ${full} XP${half}`;
  return got<full ? `XP 已調高，重新通過可補 +${full-got} XP` : `已拿到 ${got} XP`;
}
/* 題庫裡把提供的程式壓成一行，顯示時排成一般的 Java 格式 */
function prettyJava(src){
  if(!src.split('\n').some(l=>l.length>80)) return src;
  const out = [], st = []; let cur = '', str = '';
  const nl = () => { if(cur.trim()) out.push('  '.repeat(Math.max(0, lv))+cur.trim()); cur = ''; lv = st.filter(c=>c==='{').length; };
  let lv = 0;
  for(let i=0;i<src.length;i++){
    const c = src[i];
    if(str){ cur += c; if(c==='\\') cur += src[++i]; else if(c===str) str = ''; continue; }
    if(c==='/' && src[i+1]==='/'){ const e = src.indexOf('\n', i), j = e<0 ? src.length : e; cur += src.slice(i, j); nl(); i = j; continue; }
    if(c==='"' || c==="'"){ str = c; cur += c; continue; }
    if(c==='\n'){ if(st[st.length-1]!=='(') nl(); else cur += ' '; continue; }
    cur += c;
    if(c==='(') st.push('(');
    else if(c===')') st.pop();
    else if(c==='{'){ st.push('{'); nl(); }
    else if(c===';' && st[st.length-1]!=='(') nl();
    else if(c==='}'){ cur = cur.slice(0,-1); nl(); st.pop(); lv = st.filter(x=>x==='{').length; cur = '}'; if(!/^\s*([);,]|else|while)/.test(src.slice(i+1))) nl(); }
  }
  nl(); return out.join('\n').replace(/\n(?=(class|enum|interface|record) )/g, '\n\n');
}
/* 題目已經寫好、學生看得到但不用自己寫的程式 */
function givenHTML(ex){
  const w = ex.wrap ? ex.wrap.replace('/*CODE*/','  // ↓ 你寫的程式會放在這裡\n') : '', t = [w, ex.ctx].filter(Boolean).join('\n\n');
  return t ? `<details class="given"><summary>📎 題目提供的程式（點開看可以用哪些東西）</summary>${codeBlock(prettyJava(t))}</details>` : '';
}
function edSync(){
  const ed=$('ed'); $('hl').innerHTML = highlight(ed.value)+'\n';
  $('gut').textContent = ed.value.split('\n').map((_,i)=>i+1).join('\n');
  $('hl').scrollTop=ed.scrollTop; $('gut').scrollTop=ed.scrollTop;
}
/* 輸入法：選字途中不動內容；字打進來之後，只把「剛打進來的那一段」的全形標點換成半形。
   用 execCommand 換字才能保留 Ctrl+Z；復原時不再轉換，不然會一直退不回去。 */
function edBind(ed, onInput){
  ed._prev = ed.value; ed._ime = false;
  const run = e => { edFix(ed, e); onInput(); };
  ed.addEventListener('input', run);
  ed.addEventListener('compositionstart', ()=>{ ed._ime = true; });
  ed.addEventListener('compositionend', ()=>{ ed._ime = false; setTimeout(()=>{ if(ed.isConnected) run(); }, 0); });
}
function edSwap(ed, a, b, text){
  const want = ed.value.slice(0,a)+text+ed.value.slice(b);
  ed.setSelectionRange(a, b);
  try{ if(document.activeElement===ed) document.execCommand(text?'insertText':'delete', false, text); }catch(e){}
  if(ed.value!==want) ed.value = want;
}
function edFix(ed, e){
  if(ed._fix || ed._ime || (e && e.isComposing)) return;
  const v = ed.value, p = ed._prev; ed._prev = v;
  if(v===p || ed.readOnly || /^history/.test(e && e.inputType || '')) return;
  let a = 0, z = 0; const m = Math.min(v.length, p.length);
  while(a<m && v[a]===p[a]) a++;
  while(z<m-a && v[v.length-1-z]===p[p.length-1-z]) z++;
  const b = v.length-z, h = JavaVM.half(v).slice(a, b);
  if(h===v.slice(a, b)) return;
  let s = ed.selectionStart, en = ed.selectionEnd; const top = ed.scrollTop, left = ed.scrollLeft;
  ed._fix = true;
  try{
    edSwap(ed, a, b, h);
    const ls = v.lastIndexOf('\n', a-1)+1;
    if(h==='}' && /^\s{4,}$/.test(v.slice(ls, a))){ edSwap(ed, ls, ls+4, ''); s -= 4; en -= 4; }   // 和直接打 } 一樣自動退縮排
    ed.setSelectionRange(s, en); ed.scrollTop = top; ed.scrollLeft = left;
  } finally { ed._fix = false; ed._prev = ed.value; }
}
function edInsert(ed, text, selStart, selEnd){
  ed.setRangeText(text, selStart, selEnd, 'end'); ed.dispatchEvent(new Event('input'));
}
function edKey(e){
  if(imeKey(e)) return;
  const ed=e.target, s=ed.selectionStart, en=ed.selectionEnd, v=ed.value;
  if(e.key==='Escape'){ e.preventDefault(); ed.blur(); (document.querySelector('.toolbar .btn') || document.querySelector('.actions .btn'))?.focus(); return; }
  if(e.key==='Enter' && (e.ctrlKey||e.metaKey)){ e.preventDefault(); return runChecks(); }
  if(ed.readOnly) return;
  if(e.key==='Tab'){ e.preventDefault(); edInsert(ed, '    ', s, en); }
  else if(e.key==='Enter'){
    e.preventDefault();
    const lineStart = v.lastIndexOf('\n', s-1)+1, line = v.slice(lineStart, s);
    let ind = line.match(/^\s*/)[0]; if(/[{(]\s*$/.test(line)) ind += '    ';
    edInsert(ed, '\n'+ind, s, en);
  } else if(e.key==='}'){
    const lineStart = v.lastIndexOf('\n', s-1)+1, line = v.slice(lineStart, s);
    if(/^\s{4,}$/.test(line)){ e.preventDefault(); edInsert(ed, line.slice(4)+'}', lineStart, en); }
  }
}
/* ---- 編譯與測試結果 ---- */
function judge(ex, code, opt){   // 虛擬機本身出問題時回報 crash，不能讓頁面壞掉
  try{ return JavaVM.check(ex, JavaVM.half(code), opt); }
  catch(e){ console.error(e); return { errors:[], warnings:[], tests:[], ok:false, crash:true }; }
}
const errHTML = errs => `<div class="checks">${errs.map(e=>`<div class="no">🧱 <span><b>第 ${e.line} 行</b>${e.far?'附近':''}　${esc(e.msg)}</span></div>`).join('')}</div>`;
const warnHTML = ws => ws && ws.length ? `<div class="tip">${ws.map(w=>`⚠️ 第 ${w.line} 行：${esc(w.msg)}`).join('<br>')}</div>` : '';
function testsHTML(r){
  let h = 0;
  return `<div class="checks">${r.tests.map(t=>{
    const name = t.hide && !t.ok ? `隱藏測試 ${++h}：${t.name}` : t.name;
    const tr = !t.ok && t.trace && t.trace.length ? `<div class="trace">模擬紀錄　${t.trace.map(esc).join('<br>　　　　　')}</div>` : '';
    return `<div class="${t.ok?'ok':'no'}">${t.ok?'✅':'❌'} <span><b>${esc(name)}</b>${t.ok?'':`<div class="why">${esc(t.msg||'沒有通過')}</div>${tr}`}</span></div>`; }).join('')}</div>`;
}
function resultHTML(r){
  if(r.crash) return '<div class="explain no"><b>🛠 虛擬機遇到沒處理過的寫法</b><br>這不一定是你的錯。換個寫法試試，並把程式碼傳給程式組長回報。</div>';
  if(r.errors.length) return `<div class="explain no"><b>🧱 編譯失敗，${r.errors.length} 個錯誤</b><br>先修第一個，後面的錯誤常常是它引起的。</div>${errHTML(r.errors)}`;
  const n = r.tests.filter(t=>t.ok).length;
  return `<div class="explain ${r.ok?'ok':'no'}"><b>${r.ok?'🎉 全部通過！':`通過 ${n} / ${r.tests.length} 個測試`}</b></div>${warnHTML(r.warnings)}${testsHTML(r)}`;
}
function runMain(){
  if(EXAM){ $('exOut').innerHTML = '<div class="tip">⏱ 限時挑戰中不能執行，按「交卷」或時間到才會計分。</div>'; return; }
  $('exOut').innerHTML = execHTML($('ed').value, EX);
}
function execHTML(code, ex){
  let r; try{ r = JavaVM.exec(JavaVM.half(code), ex||{}); }catch(e){ console.error(e); return resultHTML({crash:true}); }
  if(r.errors.length) return resultHTML({ errors:r.errors });
  if(r.noMain) return '<div class="tip">找不到 <code>public static void main(String[] args)</code>，沒有可以執行的起點。</div>';
  return `${warnHTML(r.warnings)}<div class="muted" style="font-size:13px;margin-top:10px">執行結果</div><pre class="code runout">${r.out?esc(r.out):'<span class="muted">（沒有印出任何東西）</span>'}${r.err?`\n<span class="rerr">💥 ${esc(r.err)}</span>`:''}</pre>`;
}
function runChecks(fromExam){
  if(EXAM && !fromExam){ $('exOut').innerHTML = '<div class="tip">⏱ 限時挑戰中不顯示測試結果，按「交卷」或時間到才會計分。</div>'; return; }
  const ex=EX, code = $('ed').value, r = judge(ex, code);
  if(r.ok){
    U.code[ex.id]=true;
    const gx = awardXP('code:'+ex.id, xpFor(ex)); persist();
    toast(`✅ 全部通過！${gx?` +${gx} XP`:''}`);
    const ck = document.querySelector('.exlist .on .ck'); if(ck){ ck.classList.add('ok'); ck.textContent='✓'; }
    const nt = $('xpNote'); if(nt) nt.textContent = xpNote(ex);
  }
  $('exOut').innerHTML = resultHTML(r);
  if(r.ok && $('btnNext')){ $('btnNext').classList.remove('ghost'); $('btnRun').classList.add('ghost'); }   // 過關後主要按鈕換成「下一題」
  return r;
}

/* ---- 限時挑戰：倒數計時，依通過的測試數計分 ---- */
let EXAM = null;
const fmtPts = n => Number.isInteger(n) ? n : n.toFixed(1);
const examScore = (ex, r) => r.tests.length ? Math.round(10*ex.pts*r.tests.filter(t=>t.ok).length/r.tests.length)/10 : 0;
function examIdleHTML(ex){
  const best = U.exam?.[ex.id];
  return `<div class="exam-info">⏱ <b>限時挑戰</b>：從初始程式碼重新作答，倒數 ${ex.time} 分鐘；作答中不能看提示、答案或測試結果，時間到自動交卷。${best!=null?`<br><span class="muted">最佳成績 ${fmtPts(best)} / ${ex.pts} 分</span>`:''}</div><button class="btn ghost sm" onclick="examStart()">開始計時</button>`;
}
async function examStart(){
  const ex = EX; if(!ex?.time) return;
  if(!await ask(`開始計時 ${ex.time} 分鐘？\n編輯器會重設成初始程式碼，離開這一題計時會取消。`, {ok:'開始計時'})) return;
  if(EX!==ex) return;
  const ed = $('ed'); ed.readOnly = false; ed.value = ex.starter; ed.dispatchEvent(new Event('input'));
  $('exOut').innerHTML = '';
  EXAM = { id:ex.id, start:Date.now(), end:Date.now()+ex.time*60000, iv:null };
  $('btnHint').disabled = true; $('btnAns').disabled = true;
  $('examBar').innerHTML = `<div class="exam-clock" id="examClock"></div><div class="grow"></div><button class="btn good sm" onclick="examFinish(false)">✋ 交卷</button>`;
  examTick(); EXAM.iv = setInterval(examTick, 250); ed.focus();
}
function examTick(){
  if(!EXAM) return;
  const el = $('examClock');
  if(!el || EX?.id!==EXAM.id){ examStop(); return; }
  const left = Math.max(0, EXAM.end-Date.now()), s = Math.ceil(left/1000);
  el.textContent = `⏱ ${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  el.classList.toggle('warn', s<=60);
  if(left<=0) examFinish(true);
}
function examStop(){ if(EXAM){ clearInterval(EXAM.iv); EXAM = null; } }
function examFinish(timeUp){
  if(!EXAM) return;
  const ex = EX, used = Math.min(ex.time*60, Math.round((Date.now()-EXAM.start)/1000));
  examStop();
  const ed = $('ed'); ed.readOnly = true;
  $('btnHint').disabled = false; $('btnAns').disabled = false;
  const sc = examScore(ex, runChecks(true)), prev = U.exam[ex.id];
  const better = prev==null || sc>prev;
  if(better){ U.exam[ex.id] = sc; persist(); }
  $('exOut').insertAdjacentHTML('afterbegin', `<div class="explain ${sc===ex.pts?'ok':'no'}"><b>${timeUp?'⏰ 時間到！':'✋ 已交卷'}　得分 ${fmtPts(sc)} / ${ex.pts} 分</b><br>用時 ${Math.floor(used/60)} 分 ${used%60} 秒${better&&prev!=null?'・🏅 新的最佳成績！':''}</div>`);
  $('examBar').innerHTML = `<div class="exam-info">時間結束，編輯器已鎖定。可以看下面哪幾個測試沒過，或按「看答案」對照。</div><button class="btn ghost sm" onclick="examStart()">再挑戰一次</button>`;
}
function exHint(){ $('exOut').innerHTML = `<div class="tip">💡 ${EX.hint}</div>`; }
async function exAnswer(){
  if(TEAM.cfg && TEAM.cfg.practiceAnswers===false) return $('exOut').innerHTML = '<div class="tip">🔒 管理員目前關閉了「看答案」，先用提示想想看，或去學習專區查語法。</div>';
  if(!U.code[EX.id] && !U.peek[EX.id]){ if(!await ask('看答案後，這題完成時的 XP 會減半。確定要看嗎？', {ok:'看答案'})) return; U.peek[EX.id]=true; persist(); }
  $('exOut').innerHTML = `<div class="tip"><b>參考答案</b>（可以點「套用」放進編輯器）${codeBlock(EX.answer)}<button class="btn ghost sm" onclick="$('ed').value=EX.answer;$('ed').dispatchEvent(new Event('input'))">套用到編輯器</button></div>`;
}
async function exReset(){ if(!await ask('把程式碼恢復成一開始的樣子？', {ok:'重設'})) return; $('ed').value=EX.starter; $('ed').dispatchEvent(new Event('input')); $('exOut').innerHTML=''; }

/* ======================== 除錯挑戰 ========================
   選項每次顯示都重新洗牌；答錯會公布解答，之後再答對就不計 XP、也不算「解出」。 */
let dbgFilter = {diff:'all', topic:'all'};
/* 除錯題：一次只展開一題，預設展開第一個還沒做的 */
const bugStatus = b => U.debug[b.id] ? `<span class="ok">${ic('check')}已解出</span>` : U.dbgSeen?.[b.id] ? '<span>看過解答</span>' : '<span>未作答</span>';
function vDebug(keepTop){
  const list = DEBUG.filter(b=>(dbgFilter.diff==='all'||b.diff===dbgFilter.diff)&&(dbgFilter.topic==='all'||b.topic===dbgFilter.topic));
  const diffName = {all:'全部', ...DIFF};
  const first = list.find(b=>!U.debug[b.id] && !U.dbgSeen?.[b.id]);
  const tab = (k, v, label) => `<button class="${dbgFilter[k]===v?'on':''}" aria-pressed="${dbgFilter[k]===v}" onclick="dbgFilter.${k}='${v}';vDebug(true)">${label}</button>`;
  setView(header('除錯挑戰', `已解出 <span data-cnt="debug">${doneDebug(U)}</span> / ${DEBUG.length}。第一次就答對，依難度得 15／30／60／120 XP`) + `
   <div class="filters"><div class="tabs" role="group" aria-label="難度">${Object.keys(diffName).map(k=>tab('diff', k, diffName[k])).join('')}</div>
     <div class="tabs" role="group" aria-label="主題">${['all','Java','v3','延伸'].map(k=>tab('topic', k, k==='all'?'全部主題':k)).join('')}</div></div>
   ${list.map(b=>`<details class="card fold bug" id="bug-${b.id}"${b===first?' open':''}><summary onclick="event.preventDefault();openBug('${b.id}')"><h2>#${DEBUG.indexOf(b)+1}　${b.q}</h2>
      <span class="meta"><span>${diffName[b.diff]}</span><span>${b.topic}</span><span class="bug-st">${bugStatus(b)}</span></span>${ic('more')}</summary>
      ${codeBlock(b.code)}<div class="opts">${bugOpts(b)}</div><div class="fb" role="status"></div><div class="fb-act"></div></details>`).join('') || '<div class="empty">這個篩選條件下沒有題目</div>'}`);
  const el = document.querySelector('.bug[open]');   // 進頁面時，還沒做的題目在畫面下方就捲到它
  if(el && keepTop!==true && el.getBoundingClientRect().top > window.innerHeight*0.6) el.scrollIntoView();
}
function openBug(id){   // 收合其他題，點到的那一題留在原來的位置
  const el = $('bug-'+id), y = el.getBoundingClientRect().top, was = el.open;
  document.querySelectorAll('.bug[open]').forEach(o=>{ o.open = false; }); el.open = !was;
  window.scrollBy(0, el.getBoundingClientRect().top - y);
}
function nextBug(id){   // 目前篩選範圍內，下一個還沒解出的題目
  const all = [...document.querySelectorAll('.bug')], i = all.indexOf($('bug-'+id));
  return all.slice(i+1).concat(all.slice(0,i)).find(x=>!U.debug[x.id.slice(4)]);
}
function goNextBug(id){ const el = nextBug(id); if(!el) return; if(!el.open) openBug(el.id.slice(4)); el.scrollIntoView(); el.querySelector('summary').focus({ preventScroll:true }); }
const bugOpts = b => shuffle(b.opts.map((_,k)=>k)).map((oi,pos)=>`<button class="opt" data-i="${oi}" onclick="ansBug('${b.id}',${oi})"><span class="k">${'ABCD'[pos]}</span><span>${b.opts[oi]}</span></button>`).join('');
function ansBug(id, k){
  const b = DEBUG.find(x=>x.id===id), el = $('bug-'+id); if(el.dataset.done) return; el.dataset.done=1;
  const ok = k===b.a;
  markOpts(el, b.a, k);
  U.dbgSeen = U.dbgSeen || {};
  let head;
  if(ok){
    if(U.debug[id]){ const k='debug:'+id; U.awarded = U.awarded||{}; if(!U.awarded[k]) U.awarded[k]=15; const g = awardXP(k, XP_BUG[b.diff]); head = `抓到了！（之前已解出${g?`，XP 調高補 +${g}`:''}）`; }
    else if(U.dbgSeen[id]) head = '抓到了！不過已看過解答，本題不計 XP';
    else { U.debug[id]=true; const g = awardXP('debug:'+id, XP_BUG[b.diff]); head = `抓到了！${g?` +${g} XP`:''}`; }
  } else { if(!U.debug[id]) U.dbgSeen[id] = true; head = '不是這個（已公布解答，之後再答對不計 XP）'; }
  persist(); checkAch();
  el.querySelector('.fb').innerHTML = `<div class="explain ${ok?'ok':'no'}"><b>${ic(ok?'check':'no')}${head}</b><br>${b.ex}</div>`;
  el.querySelector('.bug-st').innerHTML = bugStatus(b);
  el.querySelector('.fb-act').innerHTML = `<div class="actions">${ok?'':`<button class="btn ghost" onclick="retryBug('${id}')">再試一次</button>`}${nextBug(id)?`<button class="btn" onclick="goNextBug('${id}')">下一題</button>`:''}</div>`;
}
function retryBug(id){ const el=$('bug-'+id), b=DEBUG.find(x=>x.id===id); delete el.dataset.done; el.querySelector('.opts').innerHTML = bugOpts(b); el.querySelector('.fb').innerHTML=''; el.querySelector('.fb-act').innerHTML=''; el.querySelector('.opt').focus(); }

/* ======================== 學習專區 ======================== */
let learnTab = 'lib', refQuery = '', refCat = '全部';
function vLearn(){
  const tabs = `<div class="tabs" style="margin-bottom:18px"><button class="${learnTab==='lib'?'on':''}" onclick="learnTab='lib';vLearn()">📚 課文圖書館</button><button class="${learnTab==='ref'?'on':''}" onclick="learnTab='ref';vLearn()">🔎 參考手冊</button></div>`;
  let body = '';
  if(learnTab==='lib'){
    const groups = [['☕ 主線・Java 基礎', c=>c.kind==='main'&&c.track==='java'], ['⚙️ 主線・Commands v3', c=>c.kind==='main'&&c.track==='v3'], ['🧩 延伸課程', c=>c.kind==='elective']];
    body = groups.map(([label, f])=>`<div class="sec-title">${label}</div><div class="grid g2">${allCourses().filter(f).map(c=>`
      <div class="card fade"><div style="display:flex;align-items:center;gap:10px;margin-bottom:8px"><span style="font-size:24px">${c.icon}</span><b style="flex:1;font-size:16px">${c.title}</b>${U.learned[c.id]?'<span class="tag easy">已讀</span>':''}</div>
       ${c.lessons.map((l,k)=>`<button type="button" class="libitem" onclick="go('#read/${c.id}/${k}')"><span class="n">${k+1}</span><span style="flex:1;font-size:14px">${l.title}</span><span class="muted">›</span></button>`).join('')}</div>`).join('')}</div>`).join('');
  } else {
    const cats = ['全部', ...new Set(REFERENCE.map(r=>r.cat))];
    body = `<div class="filters"><input class="field" id="refQ" placeholder="🔎 搜尋語法、方法名稱或概念，例如 yield、lambda、PID…" style="max-width:420px" value="${esc(refQuery)}">
      <div class="tabs">${cats.map(c=>`<button class="${refCat===c?'on':''}" onclick="refCat='${c}';vLearn()">${c}</button>`).join('')}</div></div><div id="refList"></div>`;
  }
  setView(header('📚 學習專區', '不用考試、不用解鎖：想讀哪一篇就讀哪一篇，忘記語法時來這裡查') + tabs + body);
  if(learnTab==='ref'){ const i=$('refQ'); const f=e=>{ if(e.isComposing) return; refQuery=i.value; renderRef(); }; i.addEventListener('input', f); i.addEventListener('compositionend', f); renderRef(); }
}
function renderRef(){
  const q = JavaVM.fold(refQuery).trim().toLowerCase();
  const list = REFERENCE.filter(r=>(refCat==='全部'||r.cat===refCat) && (!q || (r.term+r.desc+r.code+r.cat).toLowerCase().includes(q)));
  $('refList').innerHTML = list.length ? `<div class="grid g2">${list.map(r=>`<div class="card ref"><h4>${esc(r.term)} <span class="tag ${r.cat==='Commands v3'?'v3':r.cat==='Java 語法'?'java':''}">${r.cat}</span></h4><p>${esc(r.desc)}</p>${r.code?codeBlock(r.code):''}</div>`).join('')}</div>`
    : `<div class="card empty">找不到相關內容${q?`：「${esc(refQuery.trim())}」`:''}。換個關鍵字試試，例如 yield、lambda、PID。</div>`;
}

/* ======================== 排行榜 ======================== */
let rankTab = 'xp';
function weekStart(){ const d=new Date(); const off=(d.getDay()+6)%7; d.setDate(d.getDate()-off); return dayStr(d); }
function rankList(kind){
  const ws = weekStart(), num = x => Math.max(0, Math.floor(Number(x)) || 0);
  let rows;
  if(TEAM.state==='on'){
    rows = TEAM.rows.filter(e=>e && typeof e==='object').map(e=>{
      const name = String(e.name||'').trim().slice(0,16) || '隊員';
      const streak = (e.dlast===today() || e.dlast===addDays(today(),-1)) ? num(e.streak) : 0;
      const v = kind==='xp' ? num(e.xp) : kind==='week' ? (e.ws===ws ? num(e.week) : 0) : kind==='streak' ? streak : num(e.courses);
      return { name, v, lv:num(e.lv)||1, me: !isGuest && !!U && !!TEAM.myKey && e.key===TEAM.myKey };
    });
    // 自己那一列用本機最新的數字（還沒上傳的也先算進去）
    if(!isGuest && U){
      const e = teamEntry(U), mine = { name:U.name, v: kind==='xp'?e.xp:kind==='week'?e.week:kind==='streak'?effStreak(U):e.courses, lv:e.lv, me:true };
      const i = rows.findIndex(r=>r.me); if(i>=0) rows[i] = mine; else rows.push(mine);
    }
  } else {
    rows = Object.values(db.users).map(u=>{ fixProfile(u); const e = teamEntry(u);
      return { name:u.name, v: kind==='xp'?e.xp:kind==='week'?e.week:kind==='streak'?effStreak(u):e.courses, lv:e.lv, me: !isGuest && !!U && ukey(u)===ukey(U) };
    });
  }
  return rows.filter(r=>kind==='xp'||r.v>0).sort((a,b)=>b.v-a.v || a.name.localeCompare(b.name));
}
function vRank(){
  const tabs = {xp:'總 XP', week:'本週 XP', streak:'每日連續', course:'通過課程'};
  const unit = {xp:'XP', week:'XP', streak:'天', course:'門'}[rankTab];
  const list = rankList(rankTab), meIdx = isGuest?-1:list.findIndex(r=>r.me);
  const pod = [list[1], list[0], list[2]];
  const sub = TEAM.state==='on' ? '全隊排行榜：每位隊員的成績會自動同步' : TEAM.state==='connecting' ? '正在連線全隊排行榜…（先顯示這台電腦的資料）' : '本機排行榜：同一台電腦上註冊的所有帳號一起比較';
  setView(header('🏆 排行榜', sub) +
   (TEAM.writeErr && TEAM.state==='on' ? `<div class="card" style="margin-bottom:16px;border-color:rgba(245,165,36,.5)">⚠️ 成績暫時沒有上傳成功，可能是網路問題。之後有新進度時會自動再試一次。</div>` : '') +
   `<div class="tabs" role="group" aria-label="排行方式" style="margin-bottom:16px">${Object.entries(tabs).map(([k,l])=>`<button class="${rankTab===k?'on':''}" aria-pressed="${rankTab===k}" onclick="rankTab='${k}';vRank()">${l}</button>`).join('')}</div>
   ${isGuest?`<div class="card guest-note"><div>訪客不會出現在排行榜上。建立帳號後，目前的訪客進度會一起保留。</div><button class="btn" onclick="carryGuest=true;showAuth('register')">建立帳號</button></div>`:''}
   ${list.length?`<div class="podium fade">${pod.map((r,i)=>r?`<div class="pod ${i===1?'p1':''}"><div class="medal">${['🥈','🥇','🥉'][i]}</div>${avatar(r.name)}<b>${esc(r.name)}</b><small class="muted">Lv ${r.lv}</small><div class="v">${r.v} ${unit}</div></div>`:'<div></div>').join('')}</div>
   <div class="card" style="padding:8px">${list.map((r,i)=>`<div class="rank-row ${i===meIdx?'me-row':''}"><span class="n">${i+1}</span>${avatar(r.name)}<span class="who"><b>${esc(r.name)}</b>${i===meIdx?' <span class="tag java">你</span>':''}</span><span class="muted lv">Lv ${r.lv}・${titleOf(r.lv)}</span><span class="v">${r.v} ${unit}</span></div>`).join('')}</div>`
   :'<div class="card empty">這個排行還沒有資料，快去拿第一名！</div>'}
   <p class="muted" style="font-size:14px;line-height:1.6;margin-top:16px">${TEAM.state==='on'
     ? '※ 排行榜只上傳帳號名稱、XP、等級、連續天數和通過課程數；作答內容和密碼都只留在你的電腦上。名稱可能重複，請用好認的名字。每分鐘自動更新。'
     : (TEAM.url ? '※ 暫時連不上全隊排行榜，目前顯示的是這台電腦上的帳號。' : '※ 目前顯示的是這台電腦上的帳號。')}</p>`);
}

/* ======================== 個人檔案 ======================== */
function vProfile(){
  const li = levelInfo(U.xp);
  const passed = allCourses().filter(c=>(U.stars[c.id]||0)>=1).length;
  const myRank = isGuest ? '—' : (rankList('xp').findIndex(r=>r.me)+1 || '—');
  setView(header('👤 個人檔案') + `
   <section class="card me-card fade">${avatar(U.name)}
     <div class="me-main"><h2>${esc(U.name)}${isGuest?'（訪客）':''}${U.isAdmin&&!isGuest?' <span class="tag exam">管理員</span>':''}</h2>
       <p>Lv ${li.lv}・${titleOf(li.lv)}</p>
       ${isGuest?'':`<p>${[U.sub?esc(U.email):'', U.realName?'真實姓名 '+esc(U.realName):'', '加入於 '+new Date(U.created).toLocaleDateString('zh-TW')].filter(Boolean).map(t=>`<span>${t}</span>`).join('')}</p>`}
       <div class="prog"><i style="width:${li.cur/li.need*100}%"></i></div><p>${li.cur} / ${li.need} XP 到下一級</p></div>
     <div class="me-act">${isGuest?`<button class="btn" onclick="carryGuest=true;showAuth('register')">建立帳號保留進度</button>`:''}<button class="btn ghost" onclick="logout()">登出</button></div></section>
   <div class="stats four">${[['排名',myRank],['總 XP',U.xp],['通過課程',`${passed} / ${allCourses().length}`],['除錯題',`${doneDebug(U)} / ${DEBUG.length}`]]
     .map(([l,v])=>`<div><b>${v}</b><small>${l}</small></div>`).join('')}</div>
   <h2 class="sec-title">成就（${U.ach.length} / ${ACH.length}）</h2>
   <div class="grid g3">${ACH.map(a=>{ const got = U.ach.includes(a.id); return `<div class="ach ${got?'':'off'}"><div class="ai" aria-hidden="true">${a.icon}</div><div><b>${a.name}</b><small>${a.desc}</small></div><span class="got">${ic(got?'check':'lock')}<span class="sr">${got?'已達成':'未達成'}</span></span></div>`; }).join('')}</div>
   ${isGuest?'':`<h2 class="sec-title">帳號設定</h2><div class="grid g2">
     ${U.sub ? googleCard() : `<div class="card"><b>修改密碼</b><input class="field" id="pOld" type="password" placeholder="目前密碼" aria-label="目前密碼" style="margin-top:10px"><input class="field" id="pNew" type="password" placeholder="新密碼（至少 4 字元）" aria-label="新密碼，至少 4 字元" style="margin-top:8px">
       <button class="btn sm" style="margin-top:10px" onclick="changePw()">更新密碼</button><span id="pMsg" class="muted" style="margin-left:10px;font-size:13px"></span></div>`}
     <div class="card"><b>危險區域</b><p class="muted" style="font-size:13.5px">刪除帳號會永久移除這個帳號的所有進度，也會從排行榜消失，無法復原。</p><button class="btn danger" onclick="deleteAccount()">刪除帳號</button></div></div>`}`);
}
function googleCard(){
  const legacy = Object.entries(db.users).filter(([,u])=>!u.sub);
  const sync = !TEAM.url ? '' : U.gToken ? '<span class="mk-ok">✔ 已連上排行榜</span>' : '<span class="mk-lost">尚未通過排行榜驗證，請登出後重新登入一次</span>';
  return `<div class="card"><b>Google 帳號</b><p class="muted" style="font-size:13.5px;margin:8px 0">以 ${esc(U.email||U.name)} 登入。${sync}</p>
    ${legacy.length ? `<b style="display:block;margin-top:12px">匯入舊的本機帳號進度</b>
      <select class="field" id="impSel" style="margin-top:8px">${legacy.map(([k,u])=>`<option value="${esc(k)}">${esc(u.name)}（${u.xp||0} XP）</option>`).join('')}</select>
      <input class="field" id="impPw" type="password" placeholder="舊帳號的密碼" aria-label="舊帳號的密碼" style="margin-top:8px">
      <button class="btn sm" style="margin-top:10px" onclick="importLegacy()">合併到 Google 帳號</button><span id="impMsg" class="muted" style="margin-left:10px;font-size:13px"></span>`
      : '<p class="muted" style="font-size:13px">這台電腦沒有舊的本機帳號需要搬移。</p>'}
    <p class="muted" style="font-size:13px;margin-top:12px">以前在舊網址（github.io）學過？<a href="${MIGRATE_URL}" style="color:var(--accent)">把舊網址的進度搬過來</a></p></div>`;
}
async function changePw(){
  const u = db.users[U.name.toLowerCase()], o=$('pOld').value, n=$('pNew').value, m=$('pMsg');
  if(await hashPw(o,u.salt,u.algo)!==u.hash) return m.textContent='❌ 目前密碼不正確';
  if(n.length<4) return m.textContent='❌ 新密碼至少 4 字元';
  u.algo = canSha()?'sha256':'fb'; u.salt=randSalt(); u.hash=await hashPw(n,u.salt,u.algo); U=u; saveDB();
  m.textContent='✅ 密碼已更新'; $('pOld').value=$('pNew').value='';
}
async function deleteAccount(){
  const k = ukey(U);
  if(U.sub){
    const t = await ask(`確定要刪除「${U.name}」在這個網站的進度嗎？所有進度都會消失，也會從排行榜移除，無法復原。（你的 Google 帳號本身不受影響）\n\n請輸入「刪除」確認：`, {ok:'永久刪除', input:'text'});
    if(t===null) return;
    if(t.trim()!=='刪除') return toast('沒有輸入「刪除」，已取消');
  } else {
    const pw = await ask(`確定要永久刪除帳號「${U.name}」嗎？所有進度都會消失，無法復原。\n\n請輸入密碼確認：`, {ok:'永久刪除', input:'password'});
    if(pw===null) return;
    const u = db.users[k];
    if(await hashPw(pw,u.salt,u.algo)!==u.hash) return toast('❌ 密碼錯誤，沒有刪除');
  }
  teamDeleteMine(U);
  delete db.users[k]; if(db.session===k) db.session=null; saveDB();
  U=null; location.hash=''; showAuth('login'); toast('帳號已刪除');
}

/* ======================== 鍵盤 ======================== */
document.addEventListener('keydown', e=>{
  if(!U) return;
  const tag = document.activeElement?.tagName;
  if(READER && tag!=='INPUT' && tag!=='TEXTAREA'){
    if(e.key==='ArrowRight') readerGo(1);
    if(e.key==='ArrowLeft' && READER.page>0) readerGo(-1);
    return;
  }
  if(Q && !Q.answered && tag!=='INPUT' && /^[1-4a-dA-D]$/.test(e.key)){
    const q=Q.qs[Q.n]; if(q.t==='fill'||q.t==='order') return;
    const k = /\d/.test(e.key) ? +e.key-1 : 'abcd'.indexOf(e.key.toLowerCase());
    document.querySelectorAll('.opt')[k]?.click();
  }
});

/* ======================== 啟動 ======================== */
function boot(){
  let s = db.session; try { s = s || sessionStorage.getItem('frc-academy-session'); } catch(e){}
  if(s && db.users[s]){ U = fixProfile(db.users[s]); isGuest=false; U.lastLogin=Date.now(); persist(); enterApp(); }
  else if(s==='__guest__') enterGuest();
  else showAuth(Object.keys(db.users).length ? 'login' : 'register');
  teamInit();
}
/* ======================== 從舊網址搬移進度 ========================
   舊網址 ouseric0990318.github.io 的進度存在那個網域的瀏覽器裡，新網址讀不到。
   搬家頁（MIGRATE_URL）和舊網站同網域，讀出進度後用 #migrate=… 帶過來（# 後面不會送到任何伺服器）。 */
const MIGRATE_URL = 'https://ouseric0990318.github.io/frc-migrate/';
function b64urlBytes(s){ s = s.replace(/-/g,'+').replace(/_/g,'/'); while(s.length%4) s+='='; const b=atob(s), u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return u; }
async function unpackMigrate(t){
  const kind = t.slice(0,2), bytes = b64urlBytes(t.slice(2));
  let text;
  if(kind==='z.'){ if(!window.DecompressionStream) throw new Error('這個瀏覽器太舊，請改用 Chrome 或 Edge');
    text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
  else if(kind==='j.') text = new TextDecoder().decode(bytes);
  else throw new Error('格式不對');
  if(text.length > 5e6) throw new Error('資料太大');
  return JSON.parse(text);
}
function cleanProfile(p){
  if(!p || typeof p!=='object' || typeof p.name!=='string') return null;
  p = JSON.parse(JSON.stringify(p));
  delete p.gToken; delete p.isAdmin; delete p.isOwner; p.mock = null;   // 權限和登入憑證不搬，要重新登入
  return fixProfile(p);
}
function mergeMax(a, b){   // 同一個帳號在兩邊都有進度：每一項取較多的，重複搬也不會加倍
  a = fixProfile(a); b = fixProfile(b);
  a.xp = Math.max(a.xp||0, b.xp||0);
  for(const f of ['xpLog','stars','awarded']) for(const k in (b[f]||{})) a[f][k] = Math.max(a[f][k]||0, b[f][k]||0);
  for(const f of ['learned','code','peek','drafts','debug','exam','dbgSeen']) a[f] = Object.assign({}, b[f]||{}, a[f]||{});
  const da = a.daily, d2 = b.daily||{};
  if((d2.last||'') > (da.last||'')){ da.last = d2.last; da.streak = d2.streak||0; } else if(d2.last && d2.last===da.last) da.streak = Math.max(da.streak||0, d2.streak||0);
  da.best = Math.max(da.best||0, d2.best||0); da.days = Object.assign({}, d2.days||{}, da.days||{});
  a.ach = [...new Set([...(a.ach||[]), ...(b.ach||[])])];
  const seen = new Set(); a.mockHist = [...(a.mockHist||[]), ...(b.mockHist||[])].filter(h=>h && !seen.has(h.at) && seen.add(h.at)).sort((x,y)=>y.at-x.at).slice(0,20);
  a.created = Math.min(a.created||Date.now(), b.created||Date.now());
  a.realName = a.realName || b.realName || '';
  return a;
}
async function importMigrate(){
  const t = location.hash.slice('#migrate='.length);
  history.replaceState(null, '', location.pathname + location.search);   // 先把一長串資料從網址拿掉
  let data;
  try { data = await unpackMigrate(t); } catch(e){ console.warn('migrate', e); toast('❌ 搬移失敗：資料不完整，請回到搬家頁再試一次（網址要完整複製）', 6000); return; }
  const list = Object.entries(data.users||{}).map(([k,p])=>[k, cleanProfile(p)]).filter(([,p])=>p);
  const guest = data.guest ? cleanProfile(data.guest) : null;
  if(!list.length && !guest) return toast('舊網址沒有可以搬的進度');
  const names = list.map(([,p])=>p.name).concat(guest ? ['訪客'] : []);
  if(!await ask(`要把舊網址的學習進度搬到這裡嗎？\n${names.join('、')}\n\n同一個帳號兩邊都有進度時，每一項取較多的。`, {ok:'搬過來'})) return;
  for(const [k,p] of list) db.users[k] = db.users[k] ? mergeMax(db.users[k], p) : p;
  if(guest) db.guest = db.guest ? mergeMax(db.guest, guest) : guest;
  saveDB();
  if(U){ const k = isGuest ? null : ukey(U); U = fixProfile(isGuest ? db.guest : db.users[k]); persist(); route(); }
  toast(`✅ 已搬好 ${names.length} 筆進度${U ? '' : '，用原本的帳號登入就看得到'}`, 4000);
}
// 等 exam.js、admin.js 都載入後才啟動，否則重新整理時直接開到考試等頁面會出錯
function start(){ boot(); if(location.hash.startsWith('#migrate=')) importMigrate(); }
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
