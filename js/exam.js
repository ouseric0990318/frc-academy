/* =========================================================
   術科考試：整份「程式實作」試卷（對應題庫〈程式實作〉規範）
   100 分為基礎逐項扣分，最低 0 分；換算術科程式分數 ×0.35
   d: [扣分, 規範上的扣分項目]，順序對應該題 checks
   forbidIdx：出現禁止寫法（Thread.sleep）時，視為該項沒做到
   ========================================================= */
const MOCK = {
  min: 90, rate: 0.35, maxLeave: 3,
  parts: { A:'Java 基礎', B:'Commands v3 實作', C:'除錯判讀' },
  items: [
    {no:'A1', ex:'t-var', d:[[3,'變數型別、名稱或數值錯誤'],[3,'未印出，或句子不是用兩個變數組成']]},
    {no:'A2', ex:'t-battery', d:[[4,'判斷條件錯誤（含 12.0 V 時判成「請更換」）'],[2,'未回傳 "可用"'],[2,'未回傳 "請更換"']]},
    {no:'A3', ex:'t-sum', d:[[3,'迴圈範圍錯誤，沒有剛好加到 1～100'],[3,'迴圈內累加寫法錯誤'],[2,'未印出 sum']]},
    {no:'A4', ex:'t-scores', d:[[3,'未使用迴圈走訪 scores'],[2,'total 加總錯誤'],[3,'average 用整數除法導致沒有小數，或結果錯誤']]},
    {no:'A5', ex:'t-max', d:[[2,'方法名稱、參數或回傳型別不符要求'],[4,'回傳值錯誤'],[2,'main 未呼叫 maxOf']]},
    {no:'B1', ex:'t-stick', d:[[3,'SmartDashboard 名稱不是 "Left Y"，或顯示的不是左搖桿 Y 軸'],[5,'未寫在 robotPeriodic()，數值不會即時更新']]},
    {no:'B2', ex:'t-kraken', forbidIdx:1, d:[[2,'spin() 未使用 run(coroutine -> ...) 寫成指令'],[4,'馬達未以 0.3 轉動，或迴圈內缺少 yield'],[1,'指令未命名為 "Roller Spin"'],[2,'預設指令未設為 idle()，放開 A 後馬達不停'],[3,'A 鍵未用 whileTrue 綁定']]},
    {no:'B3', ex:'t-arcade', d:[[4,'arcadeDrive 未正確傳入 forward 與 turn 的值'],[3,'未將預設指令設為 drive.arcade(...)'],[3,'前進值缺負號（往前推會後退）'],[2,'轉向使用錯誤的搖桿軸，或方向相反']]},
    {no:'B4', ex:'t-intake', forbidIdx:2, d:[[2,'Intake 未繼承 Mechanism'],[2,'intakeIn() 未使用 run(coroutine -> ...) 寫成指令'],[3,'滾輪未以 0.6 轉動，或迴圈內缺少 yield'],[1,'指令未命名為 "Intake In"'],[2,'預設指令未設為 idle()'],[2,'右肩鍵未用 whileTrue 綁定 intakeIn()']]},
    {no:'B5', ex:'t-auto2s', forbidIdx:2, d:[[1,'左馬達未設為 0.3'],[1,'右馬達未設為 0.3'],[3,'未用 coroutine.wait 等待 2 秒，或改用 Thread.sleep'],[3,'2 秒後未將左右馬達設為 0']]},
    {no:'C1', bug:'dt1', d:6},
    {no:'C2', bug:'dt2', d:4},
  ],
};
const mkItem = no => MOCK.items.find(i=>i.no===no);
const mkEx = it => it.ex ? CODE_EX.find(e=>e.id===it.ex) : DEBUG.find(b=>b.id===it.bug);
const mkMax = it => it.ex ? it.d.reduce((s,x)=>s+x[0],0) : it.d;
const mkTitle = it => it.ex ? mkEx(it).title : (it.no==='C1' ? '原地打轉' : '按鍵沒反應');
let MKT = null;

function mkAnswered(it){
  const m = U.mock; if(!m) return false;
  if(it.ex){ const c = m.code[it.no]; return c!=null && c.trim()!==mkEx(it).starter.trim(); }
  return m.mc[it.no]!=null;
}
function mkClock(){
  const el = $('mkClock');
  if(!el || !U || !U.mock){ clearInterval(MKT); MKT=null; return; }
  const left = Math.max(0, U.mock.end-Date.now()), s = Math.ceil(left/1000);
  el.textContent = `⏱ ${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
  el.classList.toggle('warn', s<=300);
  if(left<=0) mkSubmit(true);
}

function vExam(a){
  examStop();
  if(U.mock && Date.now()>=U.mock.end){ mkSubmit(true); return; }
  if(U.mock) return mkRender(a);
  if(a && /^r\d+$/.test(a)) return mkResult(+a.slice(1));
  mkLanding();
}

/* ---- 考前說明與歷次成績 ---- */
function mkLanding(){
  const hist = U.mockHist||[];
  const best = hist.length ? Math.max(...hist.map(h=>h.score)) : null;
  setView(header('🎯 術科考試', `程式實作整份試卷：${MOCK.items.length} 題、${MOCK.min} 分鐘、100 分制（換算術科程式 ${Math.round(MOCK.rate*100)} 分）`) + `
   <div class="card fade">
     <h2 style="margin:0 0 10px">考試規則</h2>
     <ul class="mk-rules">
       <li>共三部分：<b>A ${MOCK.parts.A}</b> 5 題、<b>B ${MOCK.parts.B}</b> 5 題、<b>C ${MOCK.parts.C}</b> 2 題，可以自由切換題目、隨時修改。</li>
       <li>倒數 <b>${MOCK.min} 分鐘</b>，時間到自動交卷。中途離開或重新整理網頁，計時仍會繼續。</li>
       <li>考試中不能看提示、答案或檢查結果，也不能切換到網站其他頁面。</li>
       <li>開始後會進入<b>全螢幕</b>。離開全螢幕、切換分頁或切到其他程式，都算「離開考試畫面」；<b>第 ${MOCK.maxLeave} 次會自動交卷</b>。重新整理網頁也算一次。</li>
       <li>以 <b>100 分</b>為基礎依評分標準逐項扣分，最低 0 分；最後 × ${MOCK.rate} 換算為術科程式分數。</li>
       <li>網站只能檢查程式結構，交卷後的分數是<b>自動初評</b>。實機測試、安全規範等共通扣分，以及 C 部分說明的原因，由檢核人員依題庫〈程式實作〉規範另外評定。</li>
     </ul>
     <div class="mk-parts">${MOCK.items.map(it=>`<div><b>${it.no}</b> ${esc(mkTitle(it))}<span class="muted">${it.ex?`・建議 ${mkEx(it).time} 分`:''}・扣分上限 ${mkMax(it)}</span></div>`).join('')}</div>
     <div class="actions"><button class="btn" onclick="mkStart()">⏱ 開始考試</button></div>
   </div>
   <div class="card fade" style="margin-top:16px">
     <h2 style="margin:0 0 10px">歷次成績${best!=null?`<span class="muted" style="font-size:14px;font-weight:400">　最佳 ${best} 分</span>`:''}</h2>
     ${hist.length ? `<table class="tbl mk-tbl"><tr><th>時間</th><th>自動初評</th><th>換算（/35）</th><th>用時</th><th>離開</th><th></th></tr>${hist.map((h,i)=>`<tr><td>${mkDate(h.at)}</td><td><b>${h.score}</b> / 100</td><td>${h.conv}</td><td>${mkDur(h.used)}</td><td>${h.leaves||0} 次${h.forced==='leave'?'・自動交卷':''}</td><td><button class="btn ghost sm" onclick="go('#exam/r${i}')">看詳細</button></td></tr>`).join('')}</table>` : '<div class="muted">還沒有考過。</div>'}
   </div>`);
}
const mkDate = t => { const d=new Date(t); return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
const mkDur = s => `${Math.floor(s/60)} 分 ${s%60} 秒`;

async function mkStart(){
  if(U.mock) return go('#exam');
  if(!await ask(`開始 ${MOCK.min} 分鐘的術科考試？\n開始後會進入全螢幕。離開全螢幕、切換分頁或切到其他程式達 ${MOCK.maxLeave} 次會自動交卷。`, {ok:'開始考試'})) return;
  const now = Date.now();
  U.mock = { start:now, end:now+MOCK.min*60000, code:{}, mc:{}, why:{}, cur:'A1', leaves:[], away:false };
  persist(); mkFullscreen(); go('#exam');
}

/* ---- 作答畫面 ---- */
function mkRender(no){
  const m = U.mock, it = mkItem(no) || mkItem(m.cur) || MOCK.items[0];
  m.cur = it.no;
  const ex = mkEx(it), i = MOCK.items.indexOf(it), prev = MOCK.items[i-1], next = MOCK.items[i+1];
  const done = MOCK.items.filter(mkAnswered).length;
  const list = Object.keys(MOCK.parts).map(p=>`<div class="grp">${p}　${MOCK.parts[p]}</div>` + MOCK.items.filter(x=>x.no[0]===p).map(x=>
    `<button class="${x===it?'on':''}" onclick="mkGo('${x.no}')"><span class="ck ${mkAnswered(x)?'ok':''}">${mkAnswered(x)?'✓':''}</span><span style="flex:1"><b>${x.no}</b> ${esc(mkTitle(x))}</span><span class="muted" style="font-size:12px">${mkMax(x)}</span></button>`).join('')).join('');
  let body;
  if(it.ex){
    body = `<h2 style="margin:10px 0 6px">${it.no}　${ex.title}</h2><div style="line-height:1.75;color:#d3d9e6">${ex.task}</div>
      <div class="editor" style="margin-top:12px"><div class="gut" id="gut">1</div><div class="wrap"><pre id="hl"></pre><textarea id="ed" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></div></div>
      <div class="muted" style="font-size:12.5px;margin-top:8px">Tab 縮排・會自動儲存。考試中不顯示檢查結果。</div>`;
  } else {
    const pick = m.mc[it.no];
    body = `<h2 style="margin:10px 0 6px">${it.no}　${ex.q}</h2>${codeBlock(ex.code)}
      <div class="opts">${ex.opts.map((o,k)=>`<button class="opt ${pick===k?'pick':''}" onclick="mkPick('${it.no}',${k})"><span class="k">${'ABCD'[k]}</span><span>${o}</span></button>`).join('')}</div>
      <div style="margin-top:14px"><b style="font-size:14px">說明原因</b><span class="muted" style="font-size:13px">（給檢核人員評分用：為什麼會這樣？要怎麼改？）</span>
      <textarea id="why" class="mk-why" placeholder="例如：因為……所以要改成……"></textarea></div>`;
  }
  setView(header('🎯 術科考試', `作答中・已作答 ${done} / ${MOCK.items.length} 題`) + `
   <div class="exam-bar fade" style="margin:0 0 14px"><div class="exam-clock" id="mkClock"></div><div class="exam-info">時間到會自動交卷；交卷前可以隨時回去修改任何一題。</div><button class="btn good sm" onclick="mkSubmit(false)">✋ 交卷</button></div>
   <div class="ide fade"><div class="card exlist">${list}</div>
    <div class="card" style="min-width:0">
      <div style="display:flex;gap:8px;flex-wrap:wrap"><span class="tag">${it.no[0]}　${MOCK.parts[it.no[0]]}</span><span class="tag exam">扣分上限 ${mkMax(it)} 分${it.ex?`・建議 ${ex.time} 分鐘`:''}</span></div>
      ${body}
      <div class="actions" style="justify-content:space-between">${prev?`<button class="btn ghost sm" onclick="mkGo('${prev.no}')">← ${prev.no}</button>`:'<span></span>'}${next?`<button class="btn ghost sm" onclick="mkGo('${next.no}')">${next.no} →</button>`:`<button class="btn good sm" onclick="mkSubmit(false)">✋ 交卷</button>`}</div>
    </div></div>`);
  if(it.ex){
    const ed = $('ed');
    ed.value = m.code[it.no] ?? ex.starter;
    edSync();
    ed.addEventListener('input', ()=>{ edSync(); if(!U.mock) return; U.mock.code[it.no]=ed.value; clearTimeout(ed._t); ed._t=setTimeout(persist,600); mkMark(it); });
    ed.addEventListener('scroll', ()=>{ $('hl').scrollTop=ed.scrollTop; $('hl').scrollLeft=ed.scrollLeft; $('gut').scrollTop=ed.scrollTop; });
    ed.addEventListener('keydown', e=>{ if(e.key==='Enter' && (e.ctrlKey||e.metaKey)){ e.preventDefault(); return; } edKey(e); });
  } else {
    const w = $('why'); w.value = m.why[it.no] || '';
    w.addEventListener('input', ()=>{ if(!U.mock) return; U.mock.why[it.no]=w.value; clearTimeout(w._t); w._t=setTimeout(persist,600); });
  }
  clearInterval(MKT); mkClock(); MKT = setInterval(mkClock, 250);
  mkOverlay();
}
function mkMark(it){
  const b = [...document.querySelectorAll('.exlist button')][MOCK.items.indexOf(it)]?.querySelector('.ck'); if(!b) return;
  const ok = mkAnswered(it); b.classList.toggle('ok', ok); b.textContent = ok?'✓':'';
}
function mkGo(no){ if(!U.mock) return; persist(); go('#exam/'+no); }
function mkPick(no, k){
  if(!U.mock) return; U.mock.mc[no]=k; persist();
  document.querySelectorAll('.opt').forEach((o,i)=>o.classList.toggle('pick', i===k)); mkMark(mkItem(no));
}

/* ---- 交卷與計分 ---- */
function mkGrade(m){
  const det = {}; let total = 0;
  for(const it of MOCK.items){
    const ex = mkEx(it), miss = [];
    if(it.ex){
      const code = stripComments(m.code[it.no] ?? ex.starter);
      const forbid = (ex.forbid||[]).some(f=>f.re.test(code));
      ex.checks.forEach((c,k)=>{ if(!c.re.test(code) || (forbid && k===it.forbidIdx)) miss.push(it.d[k]); });
    } else if(m.mc[it.no]!==ex.a) miss.push([it.d, m.mc[it.no]==null ? '未作答' : '答錯原因']);
    const lost = Math.min(mkMax(it), miss.reduce((s,x)=>s+x[0],0));
    det[it.no] = { lost, miss:miss.map(x=>x[1]) };
    total += lost;
  }
  const score = Math.max(0, 100-total);
  return { det, total, score, conv: Math.round(score*MOCK.rate*10)/10 };
}
async function mkSubmit(timeUp, why){
  const m = U.mock; if(!m) return;
  if(!timeUp){
    const left = MOCK.items.length - MOCK.items.filter(mkAnswered).length;
    if(!await ask(`確定要交卷嗎？${left?`\n還有 ${left} 題沒有作答。`:''}\n交卷後就不能再修改。`, {ok:'交卷'})) return;
    if(!U.mock) return;
  }
  clearInterval(MKT); MKT = null;
  const g = mkGrade(m), used = Math.round((Math.min(Date.now(), m.end)-m.start)/1000);
  const leaves = (m.leaves||[]).length;
  U.mockHist = [{ at:Date.now(), used, timeUp, forced:why||null, leaves, ...g, code:m.code, mc:m.mc, why:m.why }, ...(U.mockHist||[])].slice(0,10);
  U.mock = null; persist(); mkOverlay();
  if(document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(()=>{});
  if(why==='leave') toast(`🚫 離開考試畫面 ${leaves} 次，已自動交卷`); else if(timeUp) toast('⏰ 時間到，已自動交卷');
  go('#exam/r0');
}

/* ---- 成績單 ---- */
function mkResult(i){
  const h = (U.mockHist||[])[i]; if(!h) return mkLanding();
  const rows = p => MOCK.items.filter(it=>it.no[0]===p).map(it=>{
    const d = h.det[it.no] || {lost:0, miss:[]};
    return `<tr><td><b>${it.no}</b> ${esc(mkTitle(it))}</td><td class="${d.lost?'mk-lost':'mk-ok'}">${d.lost?`-${d.lost}`:'0'}</td><td>${d.miss.length?d.miss.map(esc).join('<br>'):'<span class="muted">全部符合</span>'}</td></tr>`;
  }).join('');
  const partLost = p => MOCK.items.filter(it=>it.no[0]===p).reduce((s,it)=>s+(h.det[it.no]?.lost||0),0);
  const answers = MOCK.items.map(it=>{
    const ex = mkEx(it);
    if(it.ex) return `<details class="mk-ans"><summary><b>${it.no}</b> ${esc(ex.title)}</summary><div class="muted" style="font-size:13px;margin-top:8px">你的作答</div>${codeBlock(h.code[it.no] ?? ex.starter)}<div class="muted" style="font-size:13px">參考答案</div>${codeBlock(ex.answer)}</details>`;
    const pk = h.mc[it.no];
    return `<details class="mk-ans"><summary><b>${it.no}</b> ${esc(mkTitle(it))}</summary><div style="margin-top:8px;font-size:14.5px;line-height:1.7">你的選擇：${pk==null?'未作答':`${'ABCD'[pk]}. ${ex.opts[pk]}`}<br>正確答案：${'ABCD'[ex.a]}. ${ex.opts[ex.a]}<br>你寫的原因：${h.why?.[it.no] ? esc(h.why[it.no]) : '<span class="muted">（沒有填）</span>'}</div><div class="tip">${ex.ex}</div></details>`;
  }).join('');
  setView(header('🎯 術科考試成績單', `${mkDate(h.at)}・用時 ${mkDur(h.used)}${h.forced==='leave'?`（離開考試畫面 ${h.leaves} 次，自動交卷）`:h.timeUp?'（時間到自動交卷）':''}`) + `
   <div class="mk-score fade">
     <div class="card"><div class="muted">自動初評</div><div class="big">${h.score}<small> / 100</small></div></div>
     <div class="card"><div class="muted">換算術科程式分數</div><div class="big">${h.conv}<small> / 35</small></div></div>
     <div class="card"><div class="muted">扣分總計</div><div class="big">-${h.total}</div></div>
   </div>
   <div class="tip" style="${h.leaves?'border-color:rgba(255,107,107,.5);background:rgba(255,107,107,.08)':''}">🖥 離開考試畫面：<b>${h.leaves||0} 次</b>${h.forced==='leave'?'（已達上限，自動交卷）':''}</div>
   <div class="tip">這是網站依程式結構的<b>自動初評</b>。實機測試、安全規範等共通扣分，以及 C 部分說明的原因，由檢核人員依題庫〈程式實作〉規範另外評定。</div>
   <div class="card fade" style="margin-top:16px">
     ${Object.keys(MOCK.parts).map(p=>`<h3 style="margin:6px 0 8px">${p}　${MOCK.parts[p]}<span class="muted" style="font-weight:400;font-size:14px">　扣 ${partLost(p)} 分</span></h3>
       <table class="tbl mk-tbl"><tr><th style="width:30%">題目</th><th style="width:70px">扣分</th><th>沒做到的項目</th></tr>${rows(p)}</table>`).join('')}
   </div>
   <div class="card fade" style="margin-top:16px"><h3 style="margin:0 0 8px">作答內容與參考答案</h3>${answers}</div>
   <div class="actions"><button class="btn ghost" onclick="go('#exam')">← 回考試首頁</button><button class="btn ghost" onclick="mkCopy(${i})">📋 複製成績單</button><button class="btn" onclick="mkStart()">↻ 再考一次</button></div>`);
}
function mkCopy(i){
  const h = U.mockHist[i]; if(!h) return;
  const lines = [`FRC8585 程式實作術科（網站自動初評）`, `應檢人員：${U.name}`, `時間：${mkDate(h.at)}　用時：${mkDur(h.used)}`, `離開考試畫面：${h.leaves||0} 次${h.forced==='leave'?'（已達上限，自動交卷）':''}`, ''];
  for(const it of MOCK.items){ const d = h.det[it.no]; lines.push(`${it.no} ${mkTitle(it)}：${d.lost?`-${d.lost}（${d.miss.join('；')}）`:'0'}`); }
  lines.push('', `扣分總計：-${h.total}`, `最終成績（100 分制）：${h.score}`, `換算術科程式分數（×${MOCK.rate}）：${h.conv}`, '※ 實機與共通扣分未計入，請檢核人員另外評定');
  const txt = lines.join('\n');
  const fallback = () => { ask('複製下面的文字：\n\n'+txt, {ok:'好'}); };
  if(navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(()=>toast('📋 已複製成績單'), fallback); else fallback();
}

/* ---- 全螢幕與離開偵測：第 maxLeave 次自動交卷 ---- */
let MKFS = false;   // 這次是否真的進入過全螢幕
function mkFullscreen(){
  const el = document.documentElement;
  if(!el.requestFullscreen || document.fullscreenElement) return;
  el.requestFullscreen().then(()=>{ MKFS = true; }, ()=>{});
}
function mkLeave(){
  const m = U && U.mock;
  if(!m || m.away || Date.now() >= m.end) return;
  m.leaves = m.leaves || []; m.leaves.push(Date.now()); m.away = true;
  if(m.leaves.length >= MOCK.maxLeave){ mkSubmit(true, 'leave'); return; }
  saveDB(); mkOverlay();
}
function mkBack(){
  if(!U || !U.mock) return mkOverlay();
  U.mock.away = false; persist(); mkOverlay(); mkFullscreen();
}
function mkOverlay(){
  let o = $('mkAway');
  const m = U && U.mock, show = !!(m && m.away && location.hash.startsWith('#exam'));
  if(!show){ if(o) o.remove(); return; }
  if(!o){ o = document.createElement('div'); o.id = 'mkAway'; o.className = 'dlg-wrap mk-away'; document.body.appendChild(o); }
  const n = (m.leaves||[]).length, left = MOCK.maxLeave - n;
  o.innerHTML = `<div class="dlg card"><div style="font-size:40px">⚠️</div><h2 style="margin:6px 0">你離開了考試畫面</h2>
    <div class="dlg-msg">這是第 <b>${n}</b> 次（上限 ${MOCK.maxLeave} 次）。再離開 <b>${left}</b> 次就會自動交卷。\n離開的次數會記在成績單上。計時沒有暫停。</div>
    <div class="dlg-act"><button class="btn" onclick="mkBack()">回到考試（全螢幕）</button></div></div>`;
}
document.addEventListener('fullscreenchange', ()=>{
  if(document.fullscreenElement) { MKFS = true; return; }
  if(MKFS){ MKFS = false; mkLeave(); }
});
document.addEventListener('visibilitychange', ()=>{ if(document.hidden) mkLeave(); });
window.addEventListener('blur', ()=>{ setTimeout(()=>{ if(!document.hasFocus()) mkLeave(); }, 150); });
window.addEventListener('pagehide', ()=>mkLeave());
window.addEventListener('hashchange', mkOverlay);
