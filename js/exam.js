/* =========================================================
   術科考試：「程式實作」分兩階段（對應題庫〈程式實作〉規範）
   每階段 100 分為基礎逐項扣分，最低 0 分；各換算 25 分，合計 50 分
   第一階段：Java 基礎＋除錯判讀，全螢幕、不可用 AI，離開 3 次自動交卷
   第二階段：Commands v3 實作，可使用 AI 工具，不鎖畫面
   題目在 data-exam.js（考試專用，練習區看不到）。d: [扣分, 扣分項目]，順序對應該題測試的 g：
   同一組測試只要有一個沒過，就扣那一項的分數。程式由虛擬機編譯並實際執行。
   ========================================================= */
const PROG_TOTAL = 50;
const PAPERS = {
  s1: { id:'s1', name:'第一階段', sub:'Java 基礎・除錯判讀', min:35, rate:0.25, lock:true, maxLeave:3,
    parts: { A:'Java 基礎', C:'除錯判讀' },
    items: [
      {no:'A1', ex:'t-var', d:[[6,'變數型別、名稱或數值錯誤'],[6,'未印出，或句子不是用兩個變數組成']]},
      {no:'A2', ex:'t-battery', d:[[8,'判斷條件錯誤（含 12.0 V 時判成「請更換」）'],[4,'電壓足夠時未回傳 "可用"'],[4,'電壓不足時未回傳 "請更換"']]},
      {no:'A3', ex:'t-sum', d:[[6,'結果不是 5050，迴圈沒有剛好加到 1～100'],[6,'沒有用 for 迴圈累加，或累加寫法錯誤'],[4,'未在最後印出 sum']]},
      {no:'A4', ex:'t-scores', d:[[6,'未使用迴圈走訪 scores'],[4,'total 加總錯誤，或沒有印出'],[6,'average 用整數除法導致沒有小數，或結果錯誤']]},
      {no:'A5', ex:'t-max', d:[[4,'方法名稱、參數或回傳型別不符要求'],[8,'回傳值錯誤'],[4,'main 未呼叫 maxOf']]},
      {no:'C1', bug:'dt1', d:14, title:'原地打轉'},
      {no:'C2', bug:'dt2', d:10, title:'按鍵沒反應'},
    ] },
  s2: { id:'s2', name:'第二階段', sub:'Commands v3 實作（可使用 AI）', min:60, rate:0.25, lock:false,
    parts: { B:'Commands v3 實作' },
    items: [
      {no:'B1', ex:'t-stick', d:[[6,'SmartDashboard 名稱不是 "Left Y"，或顯示的不是左搖桿 Y 軸'],[10,'未寫在 robotPeriodic()，數值不會即時更新']]},
      {no:'B2', ex:'t-kraken', d:[[4,'spin() 未使用 run(coroutine -> ...) 寫成指令'],[8,'馬達未以 0.3 持續轉動，或迴圈內缺少 yield'],[2,'指令未命名為 "Roller Spin"'],[4,'預設指令未設為 idle()，放開 A 後馬達不停'],[6,'A 鍵未用 whileTrue 綁定']]},
      {no:'B3', ex:'t-arcade', d:[[8,'arcadeDrive 未正確傳入 forward 與 turn 的值'],[6,'未將預設指令設為 drive.arcade(...)'],[6,'前進值缺負號（往前推會後退）'],[4,'轉向使用錯誤的搖桿軸，或方向相反']]},
      {no:'B4', ex:'t-intake', d:[[4,'Intake 未繼承 Mechanism'],[4,'intakeIn() 未使用 run(coroutine -> ...) 寫成指令'],[6,'滾輪未以 0.6 持續轉動，或迴圈內缺少 yield'],[2,'指令未命名為 "Intake In"'],[3,'預設指令未設為 idle()'],[3,'右肩鍵未用 whileTrue 綁定 intakeIn()']]},
      {no:'B5', ex:'t-auto2s', d:[[2,'左馬達未設為 0.3'],[2,'右馬達未設為 0.3'],[5,'未用 coroutine.wait 等待 2 秒，或改用 Thread.sleep'],[5,'2 秒後未將左右馬達設為 0']]},
    ] },
};
const mkPaper = () => U.mock && PAPERS[U.mock.paper];
const mkItem = (P, no) => P.items.find(i=>i.no===no);
const mkEx = it => it.ex ? (EXAM_EX.find(e=>e.id===it.ex) || CODE_EX.find(e=>e.id===it.ex)) : (EXAM_BUG.find(b=>b.id===it.bug) || DEBUG.find(b=>b.id===it.bug));
/* 2026-12 曾經換過一次考題（v2，現在是練習題），那時的成績單要用當時的題目顯示 */
const MK_VER = 3;
const PAPERS_V2 = {
  s1: [['A1','x-clock'],['A2','x-rank'],['A3','x-streak'],['A4','x-valid'],['A5','x-hopper'],['C1',0,'xb-id','動錯馬達'],['C2',0,'xb-or','範圍擋不住']],
  s2: [['B1','x-ramp'],['B2','x-climb'],['B3','x-tank'],['B4','x-unjam'],['B5','x-auto']],
};
const mkPaperOf = h => h.v!==2 ? PAPERS[h.paper] : { ...PAPERS[h.paper], items:PAPERS_V2[h.paper].map(([no,ex,bug,title])=>ex?{no,ex}:{no,bug,title}) };
const mkMax = it => it.ex ? it.d.reduce((s,x)=>s+x[0],0) : it.d;
const mkTitle = it => it.ex ? mkEx(it).title : it.title;
const mkFull = P => Math.round(100*P.rate);
const mkHist = () => (U.mockHist||[]).map((h,i)=>({h,i})).filter(x=>PAPERS[x.h.paper]);
let MKT = null;
/* 考試是否開放、時間、離開上限由管理後台設定（有 Google 登入與排行榜伺服器時）；沒有後台時照預設值開放 */
function mkCfg(pid){
  const P = PAPERS[pid], c = TEAM.cfg && TEAM.cfg.exam && TEAM.cfg.exam[pid];
  const managed = !!(TEAM.url && GID);
  const base = { min:P.min, maxLeave:P.maxLeave||0, needCode:false, managed };
  if(!managed) return { ...base, open:true };
  if(!c) return { ...base, open:false, unknown:true };
  return { ...base, open:!!c.open, min:c.min||P.min, maxLeave:c.maxLeave||P.maxLeave||0, needCode:!!c.needCode };
}
const mkMaxLeave = P => (U && U.mock && U.mock.maxLeave) || P.maxLeave;

const mkAnswered = it => mkAnswered_(it, U.mock);
function mkAnswered_(it, m){
  if(!m) return false;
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
  if(U.mock && (!mkPaper() || U.mock.v!==MK_VER)){ U.mock = null; persist(); toast('考題已更新，請重新開始考試', 3500); }
  if(U.mock && Date.now()>=U.mock.end){ mkSubmit(true); return; }
  if(U.mock) return mkRender(a);
  if(a && /^r\d+$/.test(a)) return mkResult(+a.slice(1));
  mkLanding();
}

/* ---- 考前說明與歷次成績 ---- */
function mkRules(P){
  const C = mkCfg(P.id);
  if(P.lock) return `<li>${Object.entries(P.parts).map(([k,v])=>`<b>${k} ${v}</b> ${P.items.filter(i=>i.no[0]===k).length} 題`).join('、')}，<b>${C.min} 分鐘</b>。</li>
    <li><b>不可使用 AI 工具</b>、搜尋引擎問答或即時通訊；只能查 WPILib 官方文件。</li>
    <li>A 部分可以按「編譯並跑公開範例」確認程式能不能編譯；交卷後還會用<b>隱藏測試</b>計分，過了範例不代表滿分。<b>編譯不過的題目拿不到分</b>。</li>
    <li>開始後進入<b>全螢幕</b>。離開全螢幕、切換分頁、切到其他程式或重新整理網頁，都算「離開考試畫面」；<b>第 ${C.maxLeave} 次自動交卷</b>。</li>
    <li>C 部分選出答案後，還要寫出原因，由檢核人員評分。</li>`;
  return `<li><b>B ${P.parts.B}</b> ${P.items.length} 題，<b>${C.min} 分鐘</b>。</li>
    <li><b>可以使用 AI 工具</b>與網路查資料，不會全螢幕，也不偵測切換視窗。</li>
    <li>可以按「編譯並跑公開範例」，程式會在模擬的機器人上執行；交卷後還會用<b>隱藏測試</b>計分。<b>編譯不過的題目拿不到分</b>。</li>
    <li>不可和其他人討論或使用他人程式碼。交卷後檢核人員會抽問程式，說不出作用會扣分。</li>
    <li>B2～B5 須部署到測試台或架高的底盤驗收，實機與安全規範由檢核人員評定。</li>`;
}
function mkLanding(){
  const hist = mkHist();
  const last = id => hist.find(x=>x.h.paper===id)?.h;
  const l1 = last('s1'), l2 = last('s2');
  const sum = l1 && l2 ? Math.round((l1.conv+l2.conv)*10)/10 : null;
  setView(header('🎯 術科考試', `程式實作分兩階段，各 100 分制、各換算 ${mkFull(PAPERS.s1)} 分，合計 ${PROG_TOTAL} 分`) + `
   <div class="mk-papers fade">${Object.values(PAPERS).map(P=>{ const C = mkCfg(P.id); return `<div class="card">
     <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><h2 style="margin:0">${P.name}</h2><span class="tag ${P.lock?'exam':'easy'}">${P.lock?'🔒 不可用 AI・全螢幕':'🤖 可使用 AI'}</span>
       ${C.managed?`<span class="tag ${C.open?'easy':''}" style="margin-left:auto">${C.open?'● 開放中':C.unknown?'無法確認是否開放':'尚未開放'}</span>`:''}</div>
     <div class="muted" style="margin:4px 0 10px">${P.sub}・${C.min} 分鐘・換算 ${mkFull(P)} 分${C.needCode?'・需要考場代碼':''}</div>
     <ul class="mk-rules">${mkRules(P)}</ul>
     <div class="mk-parts">${P.items.map(it=>`<div><b>${it.no}</b> ${esc(mkTitle(it))}<span class="muted">・扣分上限 ${mkMax(it)}</span></div>`).join('')}</div>
     <div class="actions"><button class="btn" ${C.open?'':'disabled'} onclick="mkStart('${P.id}')">⏱ 開始${P.name}</button></div></div>`; }).join('')}</div>
   <div class="tip">交卷後網站會編譯並實際執行你的程式，用測試案例<b>自動初評，待檢核人員複核</b>；作答程式碼會一起送給檢核人員人工檢查。實機測試、安全規範、抽問等共通扣分，以及 C 部分寫的原因，由檢核人員依題庫〈程式實作〉規範另外評定。</div>
   <div class="card fade" style="margin-top:16px">
     <h2 style="margin:0 0 10px">歷次成績${sum!=null?`<span class="muted" style="font-size:14px;font-weight:400">　最近一次兩階段合計 <b style="color:var(--text)">${sum}</b> / ${PROG_TOTAL}</span>`:''}</h2>
     ${hist.length ? `<div style="overflow-x:auto"><table class="tbl mk-tbl"><tr><th>時間</th><th>階段</th><th>自動初評</th><th>換算</th><th>用時</th><th>離開</th><th></th></tr>${hist.map(({h,i})=>{ const P=PAPERS[h.paper]; return `<tr><td>${mkDate(h.at)}</td><td>${P.name}</td><td><b>${h.score}</b> / 100</td><td>${h.conv} / ${mkFull(P)}</td><td>${mkDur(h.used)}</td><td>${P.lock?`${h.leaves||0} 次${h.forced==='leave'?'・自動交卷':''}`:'—'}</td><td><button class="btn ghost sm" onclick="go('#exam/r${i}')">看詳細</button></td></tr>`; }).join('')}</table></div>` : '<div class="muted">還沒有考過。</div>'}
   </div>`);
}
const mkDate = t => { const d=new Date(t); return `${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; };
const mkDur = s => `${Math.floor(s/60)} 分 ${s%60} 秒`;

async function mkStart(pid){
  if(U.mock) return go('#exam');
  const P = PAPERS[pid]; if(!P) return;
  const C = mkCfg(pid);
  if(C.managed){
    if(isGuest || !U.sub) return toast('請先用 Google 帳號登入才能參加術科考試', 3500);
    if(!U.gToken) return toast('你的登入還沒通過伺服器驗證，請登出後重新用 Google 登入', 4000);
    if(!C.open) return toast(C.unknown ? '連不上伺服器，無法確認考試是否開放' : `${P.name}目前沒有開放考試`, 3500);
  }
  const nm = await ask('請輸入你的真實姓名\n成績會用這個名字登記給檢核人員，請勿使用暱稱。', {ok:'下一步', input:'text', value:U.realName||''});
  if(nm===null) return;
  const rn = JavaVM.fold(nm).trim().replace(/\s+/g,' ');
  if(!/^[一-鿿A-Za-z][一-鿿A-Za-z·.\s]{1,19}$/.test(rn)) return toast('請輸入 2～20 字的真實姓名（中文或英文）', 3000);
  U.realName = rn; persist();
  let code = '';
  if(C.needCode){ const v = await ask('請輸入檢核人員公布的考場代碼', {ok:'確認', input:'text'}); if(v===null) return; code = JavaVM.fold(v).trim(); }
  const msg = P.lock
    ? `${rn}，確定開始${P.name}（${C.min} 分鐘）？\n不可使用 AI 工具。開始後會進入全螢幕，離開全螢幕、切換分頁或切到其他程式達 ${C.maxLeave} 次會自動交卷。`
    : `${rn}，確定開始${P.name}（${C.min} 分鐘）？\n這一階段可以使用 AI 工具，但不可和其他人討論。時間到會自動交卷。`;
  if(!await ask(msg, {ok:'開始考試'})) return;
  let min = C.min, maxLeave = C.maxLeave;
  if(C.managed){
    try{
      const j = await teamPost({ action:'exam_start', ...teamAuth(U), paper:pid, code, realName:rn });
      if(!j.ok){
        if(j.error==='bad session') U.gToken = null;
        return toast({ closed:`${P.name}目前沒有開放考試`, 'bad code':'考場代碼不正確', 'bad session':'登入已失效，請登出後重新用 Google 登入' }[j.error] || '無法開始考試：'+j.error, 3500);
      }
      min = j.min || min; maxLeave = j.maxLeave || maxLeave;
    }catch(e){ return toast('連不上伺服器，無法開始考試', 3000); }
  }
  const now = Date.now(), ord = {};
  P.items.filter(it=>!it.ex).forEach(it=>{ ord[it.no] = shuffle(mkEx(it).opts.map((_,k)=>k)); });
  U.mock = { v:MK_VER, paper:pid, start:now, end:now+min*60000, min, maxLeave, realName:rn, ord, code:{}, mc:{}, why:{}, cur:P.items[0].no, leaves:[], away:false };
  persist(); if(P.lock) mkFullscreen(); go('#exam');
}

/* ---- 作答畫面 ---- */
function mkRender(no){
  const m = U.mock, P = mkPaper(), it = mkItem(P, no) || mkItem(P, m.cur) || P.items[0];
  m.cur = it.no;
  const ex = mkEx(it), i = P.items.indexOf(it), prev = P.items[i-1], next = P.items[i+1];
  const done = P.items.filter(mkAnswered).length;
  const list = Object.keys(P.parts).map(p=>`<div class="grp">${p}　${P.parts[p]}</div>` + P.items.filter(x=>x.no[0]===p).map(x=>
    `<button class="${x===it?'on':''}" onclick="mkGo('${x.no}')"><span class="ck ${mkAnswered(x)?'ok':''}">${mkAnswered(x)?'✓':''}</span><span style="flex:1"><b>${x.no}</b> ${esc(mkTitle(x))}</span><span class="muted" style="font-size:12px">${mkMax(x)}</span></button>`).join('')).join('');
  let body;
  if(it.ex){
    body = `<h2 style="margin:10px 0 6px">${it.no}　${ex.title}</h2><div style="line-height:1.75;color:#d3d9e6">${ex.task}</div>${givenHTML(ex)}
      <div class="editor" style="margin-top:12px"><div class="gut" id="gut">1</div><div class="wrap"><pre id="hl"></pre><textarea id="ed" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></div></div>
      <div class="toolbar"><button class="btn" onclick="mkTry()">▶ 編譯並跑公開範例</button></div>
      <div class="muted" style="font-size:12.5px;margin-top:8px">Ctrl + Enter 跑範例・Tab 縮排・會自動儲存。全形標點會自動換成半形（字串和註解裡不變）。這裡只跑公開範例，隱藏測試交卷後才計分。</div><div id="exOut" style="margin-top:12px"></div>`;
  } else {
    const pick = m.mc[it.no];
    body = `<h2 style="margin:10px 0 6px">${it.no}　${ex.q}</h2>${codeBlock(ex.code)}
      <div class="opts">${(m.ord?.[it.no] || ex.opts.map((_,k)=>k)).map((k,pos)=>`<button class="opt ${pick===k?'pick':''}" data-i="${k}" onclick="mkPick('${it.no}',${k})"><span class="k">${'ABCD'[pos]}</span><span>${ex.opts[k]}</span></button>`).join('')}</div>
      <div style="margin-top:14px"><b style="font-size:14px">說明原因</b><span class="muted" style="font-size:13px">（給檢核人員評分用：為什麼會這樣？要怎麼改？）</span>
      <textarea id="why" class="mk-why" placeholder="例如：因為……所以要改成……"></textarea></div>`;
  }
  setView(header(`🎯 術科考試・${P.name}`, `${P.sub}・已作答 ${done} / ${P.items.length} 題`) + `
   <div class="exam-bar fade" style="margin:0 0 14px"><div class="exam-clock" id="mkClock"></div><div class="exam-info">${m.realName?`應檢人：<b>${esc(m.realName)}</b>　`:''}${P.lock?`🔒 不可使用 AI。離開考試畫面第 ${mkMaxLeave(P)} 次會自動交卷（目前 ${(m.leaves||[]).length} 次）。`:'🤖 這一階段可以使用 AI 工具，但不可和其他人討論。'}時間到自動交卷。</div><button class="btn good sm" onclick="mkSubmit(false)">✋ 交卷</button></div>
   <div class="ide fade"><div class="card exlist">${list}</div>
    <div class="card" style="min-width:0">
      <div style="display:flex;gap:8px;flex-wrap:wrap"><span class="tag">${it.no[0]}　${P.parts[it.no[0]]}</span><span class="tag exam">扣分上限 ${mkMax(it)} 分${it.ex?`・建議 ${ex.time} 分鐘`:''}</span></div>
      ${body}
      <div class="actions" style="justify-content:space-between">${prev?`<button class="btn ghost sm" onclick="mkGo('${prev.no}')">← ${prev.no}</button>`:'<span></span>'}${next?`<button class="btn ghost sm" onclick="mkGo('${next.no}')">${next.no} →</button>`:`<button class="btn good sm" onclick="mkSubmit(false)">✋ 交卷</button>`}</div>
    </div></div>`);
  if(it.ex){
    const ed = $('ed');
    ed.value = JavaVM.half(m.code[it.no] ?? ex.starter);
    edSync();
    edBind(ed, ()=>{ edSync(); if(!U.mock) return; U.mock.code[it.no]=ed.value; clearTimeout(ed._t); ed._t=setTimeout(persist,600); mkMark(it); });
    ed.addEventListener('scroll', ()=>{ $('hl').scrollTop=ed.scrollTop; $('hl').scrollLeft=ed.scrollLeft; $('gut').scrollTop=ed.scrollTop; });
    ed.addEventListener('keydown', e=>{ if(imeKey(e)) return; if(e.key==='Enter' && (e.ctrlKey||e.metaKey)){ e.preventDefault(); mkTry(); return; } edKey(e); });
  } else {
    const w = $('why'); w.value = m.why[it.no] || '';
    w.addEventListener('input', ()=>{ if(!U.mock) return; U.mock.why[it.no]=w.value; clearTimeout(w._t); w._t=setTimeout(persist,600); });
  }
  clearInterval(MKT); mkClock(); MKT = setInterval(mkClock, 250);
  mkOverlay();
}
function mkMark(it){
  const P = mkPaper(); if(!P) return;
  const b = [...document.querySelectorAll('.exlist button')][P.items.indexOf(it)]?.querySelector('.ck'); if(!b) return;
  const ok = mkAnswered(it); b.classList.toggle('ok', ok); b.textContent = ok?'✓':'';
}
function mkGo(no){ if(!U.mock) return; persist(); go('#exam/'+no); }
function mkPick(no, k){
  if(!U.mock) return; U.mock.mc[no]=k; persist();
  document.querySelectorAll('.opt').forEach(o=>o.classList.toggle('pick', +o.dataset.i===k)); mkMark(mkItem(mkPaper(), no));
}

function mkTry(){   // 考試中：只編譯、跑公開範例
  if(!U.mock) return; const ex = mkEx(mkItem(mkPaper(), U.mock.cur));
  const r = judge(ex, $('ed').value, {sample:true});
  $('exOut').innerHTML = resultHTML(r) + (r.ok ? '<div class="muted" style="font-size:13px">公開範例都過了。隱藏測試會檢查其他情況，再想想有沒有漏掉的。</div>' : '');
}

/* ---- 交卷與計分 ---- */
function mkGrade(P, m){
  const det = {}; let total = 0;
  for(const it of P.items){
    const ex = mkEx(it), miss = []; let err = false;
    if(it.ex){
      const code = m.code[it.no] ?? ex.starter;
      if(!mkAnswered_(it, m)) it.d.forEach((d,k)=>miss.push([d[0], k?d[1]:'未作答']));
      else {
        const r = judge(ex, code);
        if(r.crash){ err = true; miss.push([0, '自動評分發生問題，這題請檢核人員人工評分']); }
        r.errors.slice(0,2).forEach(x=>miss.push([0, `編譯錯誤，第 ${x.line} 行：${x.msg}`]));
        it.d.forEach((d,k)=>{ const t = r.tests.find(t=>t.g===k && !t.ok); if(t) miss.push([d[0], d[1]+(r.errors.length||!t.msg?'':`（${t.name}：${t.msg.slice(0,90)}）`)]); });
      }
    } else if(m.mc[it.no]!==ex.a) miss.push([it.d, m.mc[it.no]==null ? '未作答' : '答錯原因']);
    const lost = Math.min(mkMax(it), miss.reduce((s,x)=>s+x[0],0));
    det[it.no] = { lost, miss:miss.map(x=>x[1]), ...(err?{err}:{}) };
    total += lost;
  }
  const score = Math.max(0, 100-total);
  return { det, total, score, conv: Math.round(score*P.rate*10)/10 };
}
async function mkSubmit(timeUp, why){
  const m = U.mock, P = mkPaper(); if(!m || !P) return;
  if(!timeUp){
    const left = P.items.length - P.items.filter(mkAnswered).length;
    if(!await ask(`確定要交卷嗎？${left?`\n還有 ${left} 題沒有作答。`:''}\n交卷後就不能再修改。`, {ok:'交卷'})) return;
    if(!U.mock) return;
  }
  clearInterval(MKT); MKT = null;
  const g = mkGrade(P, m), used = Math.round((Math.min(Date.now(), m.end)-m.start)/1000);
  const leaves = (m.leaves||[]).length;
  U.mockHist = [{ v:MK_VER, paper:P.id, at:Date.now(), used, timeUp, forced:why||null, leaves, realName:m.realName||'', ...g, code:m.code, mc:m.mc, why:m.why }, ...(U.mockHist||[])].slice(0,20);
  U.mock = null; persist(); mkOverlay();
  if(typeof teamExam==='function') teamExam(U.mockHist[0], P);
  if(document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(()=>{});
  if(why==='leave') toast(`🚫 離開考試畫面 ${leaves} 次，已自動交卷`); else if(timeUp) toast('⏰ 時間到，已自動交卷');
  go('#exam/r0');
}

/* ---- 成績單 ---- */
function mkResult(i){
  const h = (U.mockHist||[])[i], P = h && PAPERS[h.paper] && mkPaperOf(h); if(!P) return mkLanding();
  const rows = p => P.items.filter(it=>it.no[0]===p).map(it=>{
    const d = h.det[it.no] || {lost:0, miss:[]};
    return `<tr><td><b>${it.no}</b> ${esc(mkTitle(it))}</td><td class="${d.lost?'mk-lost':'mk-ok'}">${d.lost?`-${d.lost}`:'0'}</td><td>${d.miss.length?d.miss.map(esc).join('<br>'):'<span class="muted">全部符合</span>'}</td></tr>`;
  }).join('');
  const partLost = p => P.items.filter(it=>it.no[0]===p).reduce((s,it)=>s+(h.det[it.no]?.lost||0),0);
  const answers = P.items.map(it=>{
    const ex = mkEx(it);
    if(it.ex) return `<details class="mk-ans"><summary><b>${it.no}</b> ${esc(ex.title)}</summary><div class="muted" style="font-size:13px;margin-top:8px">你的作答</div>${codeBlock(h.code[it.no] ?? ex.starter)}<div class="muted" style="font-size:13px">參考答案</div>${codeBlock(ex.answer)}</details>`;
    const pk = h.mc[it.no];
    return `<details class="mk-ans"><summary><b>${it.no}</b> ${esc(mkTitle(it))}</summary><div style="margin-top:8px;font-size:14.5px;line-height:1.7">你的選擇：${pk==null?'未作答':ex.opts[pk]}<br>正確答案：${ex.opts[ex.a]}<br>你寫的原因：${h.why?.[it.no] ? esc(h.why[it.no]) : '<span class="muted">（沒有填）</span>'}</div><div class="tip">${ex.ex}</div></details>`;
  }).join('');
  setView(header(`🎯 ${P.name}成績單`, `${P.sub}・${mkDate(h.at)}・用時 ${mkDur(h.used)}${h.forced==='leave'?`（離開考試畫面 ${h.leaves} 次，自動交卷）`:h.timeUp?'（時間到自動交卷）':''}`) + `
   <div class="mk-score fade">
     <div class="card"><div class="muted">自動初評（待複核）</div><div class="big">${h.score}<small> / 100</small></div></div>
     <div class="card"><div class="muted">換算術科程式分數</div><div class="big">${h.conv}<small> / ${mkFull(P)}</small></div></div>
     <div class="card"><div class="muted">扣分總計</div><div class="big">-${h.total}</div></div>
   </div>
   ${P.lock?`<div class="tip" style="${h.leaves?'border-color:rgba(255,107,107,.5);background:rgba(255,107,107,.08)':''}">🖥 離開考試畫面：<b>${h.leaves||0} 次</b>${h.forced==='leave'?'（已達上限，自動交卷）':''}</div>`:''}
   <div class="tip">${h.realName?`應檢人：<b>${esc(h.realName)}</b>。`:''}這是網站實際執行程式後的<b>自動初評，待檢核人員複核</b>。${P.lock?'C 部分寫的原因':'實機測試、安全規範與抽問'}由檢核人員依題庫〈程式實作〉規範另外評定。兩階段各換算 ${mkFull(P)} 分，合計 ${PROG_TOTAL} 分。</div>
   <div class="card fade" style="margin-top:16px">
     ${Object.keys(P.parts).map(p=>`<h3 style="margin:6px 0 8px">${p}　${P.parts[p]}<span class="muted" style="font-weight:400;font-size:14px">　扣 ${partLost(p)} 分</span></h3>
       <table class="tbl mk-tbl"><tr><th style="width:30%">題目</th><th style="width:70px">扣分</th><th>沒做到的項目</th></tr>${rows(p)}</table>`).join('')}
   </div>
   <div class="card fade" style="margin-top:16px"><h3 style="margin:0 0 8px">作答內容與參考答案</h3>${answers}</div>
   <div class="actions"><button class="btn ghost" onclick="go('#exam')">← 回考試首頁</button><button class="btn ghost" onclick="mkCopy(${i})">📋 複製成績單</button><button class="btn" onclick="mkStart('${P.id}')">↻ 再考一次</button></div>`);
}
function mkCopy(i){
  const h = U.mockHist[i], P = h && PAPERS[h.paper] && mkPaperOf(h); if(!P) return;
  const lines = [`FRC8585 程式實作術科・${P.name}（${P.sub}，網站自動初評，待複核）`, `應檢人員：${h.realName||U.name}`, `時間：${mkDate(h.at)}　用時：${mkDur(h.used)}`];
  if(P.lock) lines.push(`離開考試畫面：${h.leaves||0} 次${h.forced==='leave'?'（已達上限，自動交卷）':''}`);
  lines.push('');
  for(const it of P.items){ const d = h.det[it.no]; lines.push(`${it.no} ${mkTitle(it)}：${d.lost?`-${d.lost}（${d.miss.join('；')}）`:'0'}`); }
  lines.push('', `扣分總計：-${h.total}`, `最終成績（100 分制）：${h.score}`, `換算術科程式分數（×${P.rate}）：${h.conv} / ${mkFull(P)}`, `※ ${P.lock?'C 部分原因':'實機、安全規範與抽問'}未計入，請檢核人員另外評定`);
  const txt = lines.join('\n');
  const fallback = () => { ask('複製下面的文字：\n\n'+txt, {ok:'好'}); };
  if(navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(()=>toast('📋 已複製成績單'), fallback); else fallback();
}

/* ---- 全螢幕與離開偵測（只有第一階段）：第 maxLeave 次自動交卷 ---- */
let MKFS = false;   // 這次是否真的進入過全螢幕
function mkFullscreen(){
  const el = document.documentElement;
  if(!el.requestFullscreen || document.fullscreenElement) return;
  el.requestFullscreen().then(()=>{ MKFS = true; }, ()=>{});
}
function mkLeave(){
  const m = U && U.mock, P = m && PAPERS[m.paper];
  if(!P || !P.lock || m.away || Date.now() >= m.end) return;
  m.leaves = m.leaves || []; m.leaves.push(Date.now()); m.away = true;
  if(m.leaves.length >= mkMaxLeave(P)){ mkSubmit(true, 'leave'); return; }
  saveDB(); mkOverlay();
}
function mkBack(){
  if(!U || !U.mock) return mkOverlay();
  U.mock.away = false; persist(); mkOverlay(); mkFullscreen();
  const el = document.querySelector('.exam-info'); if(el) route();
}
function mkOverlay(){
  let o = $('mkAway');
  const m = U && U.mock, P = m && PAPERS[m.paper], show = !!(P && P.lock && m.away && location.hash.startsWith('#exam'));
  if(!show){ if(o) o.remove(); return; }
  if(!o){ o = document.createElement('div'); o.id = 'mkAway'; o.className = 'dlg-wrap mk-away'; document.body.appendChild(o); }
  const n = (m.leaves||[]).length, left = mkMaxLeave(P) - n;
  o.innerHTML = `<div class="dlg card"><div style="font-size:40px">⚠️</div><h2 style="margin:6px 0">你離開了考試畫面</h2>
    <div class="dlg-msg">這是第 <b>${n}</b> 次（上限 ${mkMaxLeave(P)} 次）。再離開 <b>${left}</b> 次就會自動交卷。\n離開的次數會記在成績單上。計時沒有暫停。</div>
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
