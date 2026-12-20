/* =========================================================
   管理後台（#admin）：只有管理員看得到，所有動作都由伺服器再檢查一次權限
   - 考試開關、時間、離開上限、考場代碼
   - 首頁公告、練習時能不能看答案
   - 術科成績：查看作答、填複核分數
   - 排行榜：移除不當的名稱
   - 管理員名單（只有最高權限管理員能改）
   ========================================================= */
let ADM = { tab:'exam', cfg:null, admins:[], owners:[], isOwner:false, rows:null, err:'' };

async function admPost(body){ return teamPost({ ...body, ...teamAuth(U) }); }

async function vAdmin(tab){
  if(isGuest || !U || !U.isAdmin){ toast('只有管理員可以進入管理後台'); return go('#home'); }
  if(tab) ADM.tab = tab;
  if(!ADM.cfg){
    setView(header('🛠️ 管理後台', '讀取設定中…'));
    try{
      const j = await admPost({ action:'admin_get' });
      if(!j.ok) throw new Error(j.error);
      Object.assign(ADM, { cfg:j.cfg, admins:j.admins||[], owners:j.owners||[], isOwner:!!j.isOwner, err:'' });
    }catch(e){
      ADM.err = e.message==='forbidden' ? '伺服器說你不是管理員。請確認 Code.gs 的 OWNER_EMAILS，或請最高權限管理員把你加入名單。'
        : e.message==='bad session' ? '登入已失效，請登出後重新用 Google 登入。' : '連不上伺服器：' + e.message;
      return setView(header('🛠️ 管理後台') + `<div class="card">${esc(ADM.err)}</div>`);
    }
  }
  admRender();
}
function admRender(){
  const tabs = { exam:'考試設定', site:'公告與功能', results:'術科成績', board:'排行榜', admins:'管理員' };
  let body = '';
  if(ADM.tab==='exam') body = admExam();
  else if(ADM.tab==='site') body = admSite();
  else if(ADM.tab==='results') body = admResults();
  else if(ADM.tab==='board') body = admBoard();
  else body = admAdmins();
  setView(header('🛠️ 管理後台', `以 ${esc(U.email||U.name)} 管理${ADM.isOwner?'（最高權限）':''}`) +
    `<div class="tabs" style="margin-bottom:18px">${Object.entries(tabs).map(([k,l])=>`<button class="${ADM.tab===k?'on':''}" onclick="go('#admin/${k}')">${l}</button>`).join('')}</div>` + body);
  if(ADM.tab==='results' && ADM.rows===null) admLoadResults();
}

/* ---- 考試設定 ---- */
function admExam(){
  const c = ADM.cfg.exam;
  const card = pid => { const P = PAPERS[pid], e = c[pid]; return `<div class="card">
    <div style="display:flex;align-items:center;gap:10px"><h3 style="margin:0;flex:1">${P.name}<span class="muted" style="font-weight:400;font-size:13px">　${P.sub}</span></h3>
      <label class="switch"><input type="checkbox" id="ao-${pid}" ${e.open?'checked':''}><span>${e.open?'開放中':'關閉'}</span></label></div>
    <div class="adm-form">
      <label>考試時間（分鐘）<input class="field" id="am-${pid}" type="number" min="5" max="240" value="${e.min}"></label>
      ${P.lock?`<label>離開畫面幾次自動交卷<input class="field" id="al-${pid}" type="number" min="1" max="20" value="${e.maxLeave}"></label>`:''}
      <label>考場代碼（留空 = 不需要）<input class="field" id="ac-${pid}" maxlength="30" value="${esc(e.code||'')}" placeholder="例如 8585A"></label>
    </div></div>`; };
  return `<div class="grid g2">${card('s1')}${card('s2')}</div>
    <div class="actions"><button class="btn" onclick="admSaveExam(this)">儲存考試設定</button></div>
    <p class="muted" style="font-size:13px">關閉後學生就不能「開始」考試；已經在考的人不受影響，仍可交卷。考場代碼只有伺服器知道，學生開考時要輸入，適合只在現場公布。</p>`;
}
async function admSaveExam(btn){
  const exam = {};
  Object.keys(PAPERS).forEach(pid=>{ exam[pid] = { open:$('ao-'+pid).checked, min:+$('am-'+pid).value, code:JavaVM.fold($('ac-'+pid).value).trim() };
    if($('al-'+pid)) exam[pid].maxLeave = +$('al-'+pid).value; });
  await admSaveCfg({ exam }, btn);
}
async function admSaveCfg(part, btn){
  if(btn) btn.disabled = true;
  try{
    const j = await admPost({ action:'admin_cfg', cfg:part });
    if(!j.ok) throw new Error(j.error);
    ADM.cfg = j.cfg; toast('✅ 已儲存');
    teamFetch();   // 讓這台電腦的公開設定也馬上更新
  }catch(e){ toast('儲存失敗：'+e.message, 3000); }
  if(btn) btn.disabled = false;
  admRender();
}

/* ---- 公告與功能 ---- */
function admSite(){
  return `<div class="card"><b>首頁公告</b><p class="muted" style="font-size:13px;margin:4px 0 8px">會顯示在每個人首頁最上方，留空就不顯示。</p>
      <textarea class="field mk-why" id="aNotice" maxlength="500" placeholder="例如：12/20（六）09:00 術科第一階段，請帶筆電與充電器">${esc(ADM.cfg.notice||'')}</textarea></div>
    <div class="card" style="margin-top:14px"><label class="switch"><input type="checkbox" id="aAns" ${ADM.cfg.practiceAnswers?'checked':''}><span>程式實作練習可以「看答案」</span></label>
      <p class="muted" style="font-size:13px;margin:6px 0 0">關掉後，學生在程式實作頁只能看提示，不能看參考答案（考前一週可以關掉）。</p></div>
    <div class="actions"><button class="btn" onclick="admSaveCfg({ notice:$('aNotice').value, practiceAnswers:$('aAns').checked }, this)">儲存</button></div>`;
}

/* ---- 術科成績 ---- */
async function admLoadResults(){
  ADM.rows = 'loading';
  try{ const j = await admPost({ action:'admin_exams' }); if(!j.ok) throw new Error(j.error); ADM.rows = j.rows; }
  catch(e){ ADM.rows = null; toast('讀取成績失敗：'+e.message, 3000); }
  if(location.hash.startsWith('#admin')) admRender();
}
function admResults(){
  if(ADM.rows===null || ADM.rows==='loading') return '<div class="card muted">讀取成績中…</div>';
  if(!ADM.rows.length) return `<div class="card">還沒有人交卷。<button class="btn ghost sm" style="margin-left:10px" onclick="ADM.rows=null;admRender()">重新整理</button></div>`;
  const d = t => typeof t==='number' ? mkDate(t) : esc(t);
  return `<div style="display:flex;gap:10px;align-items:center;margin-bottom:10px"><span class="muted" style="flex:1">最近 ${ADM.rows.length} 筆（新的在上面），也可以直接在試算表「術科成績」看。</span><button class="btn ghost sm" onclick="ADM.rows=null;admRender()">重新整理</button></div>
   ${ADM.rows.map(r=>`<details class="card adm-row">
     <summary><b>${esc(r.realName||'（未填姓名）')}</b><span class="muted">${esc(r.paper)}・${d(r.at)}</span><span>初評 <b>${esc(r.score)}</b>・換算 ${esc(r.conv)} / ${esc(r.full)}</span>${r.review!==''?`<span class="tag easy">複核 ${esc(r.review)}</span>`:'<span class="tag">待複核</span>'}</summary>
     <div class="adm-detail">
       <div class="muted" style="font-size:13px">${esc(r.email)}・帳號名稱 ${esc(r.name)}・用時 ${esc(r.used)} 分・離開 ${r.leaves===''?'—':esc(r.leaves)+' 次'}・${esc(r.how)}</div>
       <div style="margin-top:8px"><b>各題扣分</b><br>${esc(r.det)}</div>
       ${r.why?`<div style="margin-top:8px"><b>C 部分選擇與原因</b><br>${esc(r.why).replace(/｜/g,'<br>')}</div>`:''}
       ${r.code?`<div style="margin-top:8px"><b>作答程式碼</b>${codeBlock(String(r.code))}</div>`:''}
       <div class="adm-form" style="margin-top:8px"><label>複核分數（100 分制）<input class="field" id="rv-${r.row}" type="number" min="0" max="100" value="${esc(r.review)}"></label>
         <label style="flex:2">備註<input class="field" id="rn-${r.row}" maxlength="300" value="${esc(r.note||'')}"></label>
         <button class="btn sm" style="align-self:flex-end" onclick="admReview(${r.row}, this)">儲存複核</button></div>
     </div></details>`).join('')}`;
}
async function admReview(row, btn){
  btn.disabled = true;
  try{
    const review = $('rv-'+row).value, note = $('rn-'+row).value;
    const j = await admPost({ action:'admin_review', row, review, note }); if(!j.ok) throw new Error(j.error);
    const r = ADM.rows.find(x=>x.row===row); if(r){ r.review = review===''?'':+review; r.note = note; }
    toast('✅ 已寫入試算表');
  }catch(e){ toast('儲存失敗：'+e.message, 3000); }
  btn.disabled = false;
}

/* ---- 排行榜 ---- */
function admBoard(){
  const rows = (TEAM.rows||[]).slice().sort((a,b)=>(b.xp||0)-(a.xp||0));
  if(!rows.length) return '<div class="card muted">排行榜目前沒有資料（或還沒連上伺服器）。</div>';
  return `<div class="card" style="padding:8px">${rows.map(r=>`<div class="rank-row" style="grid-template-columns:auto 1fr auto auto"><span>${avatar(String(r.name||'?'))}</span><span><b>${esc(r.name)}</b><span class="muted" style="font-size:12px">　Lv ${r.lv}</span></span><span class="v">${r.xp} XP</span>
    <button class="btn ghost sm" style="border-color:var(--bad);color:#ff8a8a" onclick="admBoardDel('${esc(r.key)}','${esc(r.name).replace(/'/g,'')}')">移除</button></div>`).join('')}</div>
    <p class="muted" style="font-size:13px">移除只會刪掉排行榜上的那一列；對方之後有新進度時會再出現。要永久處理不當名稱，請直接和本人溝通。</p>`;
}
async function admBoardDel(key, name){
  if(!await ask(`從排行榜移除「${name}」？`, {ok:'移除'})) return;
  try{ const j = await admPost({ action:'admin_board_del', key }); if(!j.ok) throw new Error(j.error); toast(j.deleted?'已移除':'找不到這一列'); await teamFetch(); }
  catch(e){ toast('移除失敗：'+e.message, 3000); }
  admRender();
}

/* ---- 管理員名單 ---- */
function admAdmins(){
  return `<div class="card"><b>最高權限管理員</b><p class="muted" style="font-size:13px;margin:4px 0 0">${ADM.owners.map(esc).join('、')}（寫在 Apps Script 的 OWNER_EMAILS，只能在那裡修改）</p></div>
    <div class="card" style="margin-top:14px"><b>其他管理員</b><p class="muted" style="font-size:13px;margin:4px 0 8px">一行一個 Google 帳號 email。管理員可以開關考試、看成績和複核，但不能修改這份名單。</p>
      <textarea class="field mk-why" id="aAdmins" ${ADM.isOwner?'':'disabled'} placeholder="teacher@gmail.com">${esc(ADM.admins.join('\n'))}</textarea>
      ${ADM.isOwner?`<div class="actions"><button class="btn" onclick="admSaveAdmins(this)">儲存名單</button></div>`:'<p class="muted" style="font-size:13px">只有最高權限管理員可以修改。</p>'}</div>`;
}
async function admSaveAdmins(btn){
  btn.disabled = true;
  try{
    const admins = JavaVM.fold($('aAdmins').value).split(/[\s,;、]+/).map(x=>x.trim()).filter(Boolean);
    const j = await admPost({ action:'admin_admins', admins }); if(!j.ok) throw new Error(j.error);
    ADM.admins = j.admins; toast('✅ 已儲存管理員名單（對方重新登入後生效）', 3000);
  }catch(e){ toast('儲存失敗：'+e.message, 3000); }
  btn.disabled = false; admRender();
}
