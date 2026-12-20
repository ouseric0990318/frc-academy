/* =========================================================
   首頁互動機器人：8585 的 CAD 圖，點機構 → 開教學視窗
   底圖和每個機構的圖層在 img/robot-*.webp，大小與位置完全重疊；
   熱點是一般的 <button>，所以 Tab、Enter、Space 都能用。
   程式片段都是示意，畫面上會標明。要改內容只要改 ROBOT_PARTS。
   ========================================================= */
const ROBOT_PARTS = {   // at：標籤中心，to：引線指到的位置（都是 ROBOT_SIZE 的座標）
  elevator: { name:'Elevator', zh:'升降機', at:[1170,150], to:[880,230],
    use:'把手臂送到不同高度。這台是三節連動的升降機：馬達只拉第一節，後面兩節靠鏈條一起動，所以第一節升多少，手臂就升三倍。',
    points:[['用高度控制，不是用時間','「轉 2 秒」每次停的位置都不同。要讀編碼器換算出高度，再用 PID 修正到目標。'],
            ['要抵抗重力','停在半空中時馬達也要出一點力，不然會慢慢滑下來。這個固定的出力叫重力補償。']],
    code:`public Command goToHeight(double targetMeters) {
  return run(coroutine -> {
    while (true) {
      double correction = pid.calculate(getHeight(), targetMeters);

      // GRAVITY：剛好撐住升降機、不上也不下的出力
      motor.set(correction + GRAVITY);

      coroutine.yield();
    }
  }).named("Go To Height");
}`,
    ask:'第一節升高 20 公分時，手臂會升高多少？另外，這個指令用了 while (true)，到達高度後也不會結束。為什麼要這樣設計？',
    ans:'手臂會升高 60 公分（三倍）。指令不結束，是因為到了目標高度還要繼續出力撐住；一結束、馬達停下來，升降機就會往下滑。自動程序需要「到了就做下一步」時，可以另外寫一個 atHeight() 讓其他指令判斷。',
    links:[['課程：手臂與升降機','#lesson/e-arm'],['課程：上半身協調','#lesson/e-super']] },
  arm: { name:'Arm', zh:'手臂', at:[1170,400], to:[1010,590],
    use:'繞著樞軸旋轉，改變夾持機構的角度，讓同一個機構可以收起、取物和得分。馬達經過 100:1 減速，轉得慢但很有力。',
    points:[['重力的影響會跟著角度變','手臂水平時最重，垂直時幾乎不用出力。補償量要乘上角度的餘弦（cos）。'],
            ['角度要有上下限','超過範圍會撞到升降機或地板。送出目標角度之前，先用程式限制範圍。']],
    code:`public Command holdAngle(double targetDegrees) {
  return run(coroutine -> {
    // 先限制範圍，避免撞到其他機構
    double target = Math.max(-55, Math.min(80, targetDegrees));

    while (true) {
      double angle = getAngle();   // 0 度 = 水平
      double gravity = GRAVITY * Math.cos(Math.toRadians(angle));
      motor.set(pid.calculate(angle, target) + gravity);
      coroutine.yield();
    }
  }).named("Hold Angle");
}`,
    ask:'減速比是 100:1，手臂要轉 90 度，馬達要轉幾圈？手臂垂直朝上時，上面的 gravity 會是多少？',
    ans:'90 度是四分之一圈，0.25 × 100 = 25 圈。垂直時 cos(90°) = 0，所以 gravity 是 0：重量直接壓在樞軸上，馬達不用出力撐。程式算出來會是非常接近 0 的小數，這是浮點數的正常誤差。',
    links:[['課程：手臂與升降機','#lesson/e-arm'],['學習專區：查語法','#learn']] },
  rollers: { name:'Rollers', zh:'滾輪', at:[1180,1090], to:[1180,905],
    use:'綠色滾輪把白色的珊瑚夾進來、固定住，反轉就把它送出去。滾輪表面有彈性，稍微壓住物件才抓得牢。',
    points:[['用感測器判斷有沒有夾到','在入口裝一個光電開關，物件擋住光束就停止。只靠固定時間，容易沒吸到或吸過頭。'],
            ['先弄清楚訊號的意思','很多光電開關沒被擋住時是 true，被擋住才是 false。把這個反轉包在一個方法裡，其他程式就不會搞混。']],
    code:`public class Rollers extends Mechanism {
  private final TalonFX motor = new TalonFX(4);
  private final DigitalInput beam = new DigitalInput(0);

  // 光束被擋住時 get() 是 false，所以要反過來
  public boolean hasCoral() {
    return !beam.get();
  }

  public Command collect() {
    return run(coroutine -> {
      motor.set(0.6);
      coroutine.waitUntil(this::hasCoral);
      motor.set(0);
    }).named("Collect");
  }
}`,
    ask:'比賽中光電開關的線鬆脫了，beam.get() 會一直回傳 true。這時執行 collect() 會發生什麼事？要怎麼保護機構？',
    ans:'hasCoral() 會一直是 false，waitUntil 永遠等不到，滾輪就不會停。可以加上時間上限，例如最多吸 3 秒就停止，並把感測器狀態顯示在儀表板，讓操作手看得出異常。',
    links:[['課程：Intake 吸取機構','#lesson/e-intake'],['課程：感測器與遙測','#lesson/e-sensor']] },
  swerve: { name:'Swerve', zh:'底盤', at:[180,540], to:[245,790],
    use:'四個角落各有一組輪子，每組有兩顆馬達：一顆讓輪子轉動，一顆改變輪子的方向。所以機器人可以朝任何方向平移，同時旋轉。',
    points:[['每個輪子都有速度和角度','駕駛只給「往哪裡、多快、轉多快」，程式負責算出四個輪子各自的速度和角度。'],
            ['用減速比換算距離','這台的驅動減速比是 10:1，輪子直徑 4 吋。馬達轉 10 圈，輪子才走一個圓周。']],
    code:`public class WheelMath {
  static final double GEAR_RATIO = 10.0;        // 馬達 10 圈 = 輪子 1 圈
  static final double WHEEL_DIAMETER = 0.1016;  // 4 吋，單位是公尺

  static double toMeters(double motorRotations) {
    double wheelRotations = motorRotations / GEAR_RATIO;
    return wheelRotations * Math.PI * WHEEL_DIAMETER;
  }
}`,
    ask:'想讓機器人前進 2 公尺，馬達要轉幾圈？先用計算機算，再寫一個反過來換算的方法 toMotorRotations(double meters)。',
    ans:'2 ÷ (π × 0.1016) ≈ 6.27，這是輪子的圈數；再乘以 10，馬達大約要轉 62.7 圈。方法裡就是 meters / (Math.PI * WHEEL_DIAMETER) * GEAR_RATIO。輪胎磨損後直徑會變小，所以要定期重新量。',
    links:[['課程：Swerve 運動學入門','#lesson/e-swerve'],['練習：馬達要轉幾圈','#practice/r-gear']] },
  electronics: { name:'Electronics', zh:'電控', at:[200,290], to:[425,640],
    use:'黑色是電池，黃色是配電盒 PDH，白色是執行程式的主控 roboRIO。電從電池經過 PDH 分配給每顆馬達，程式則在主控上每 20 ms 跑一圈。',
    points:[['電壓會一直變','全部馬達一起加速時，電壓會突然下降；太低時主控會限制馬達輸出來保護自己。'],
            ['把重要數值顯示出來','電壓、電流、感測器狀態都送到儀表板，出問題時才有線索可以查。']],
    code:`public class BatteryMonitor {
  private double lowest = 13.0;

  // 在 robotPeriodic() 裡呼叫，每一圈更新一次
  public void update() {
    double volts = RobotController.getBatteryVoltage();
    lowest = Math.min(lowest, volts);

    SmartDashboard.putNumber("Battery", volts);
    SmartDashboard.putNumber("Battery Lowest", lowest);
    SmartDashboard.putBoolean("Battery OK", volts > 11.5);
  }
}`,
    ask:'機器人一加速，Battery OK 就會閃一下變成 false，停下來又變回 true。怎麼改才能只在電池真的快沒電時才警告？',
    ans:'記錄電壓連續低於標準多久，例如用一個計數器：低於 11.5 就加 1，回到標準以上就歸零，累積到 50 圈（約 1 秒）才顯示警告。這樣加速時的短暫下降就不會誤報。',
    links:[['課程：CAN 匯流排與供電','#lesson/e-can'],['課程：感測器與遙測','#lesson/e-sensor']] },
};
const ROBOT_SIZE = [1360, 1210];
const ROBOT_IMG = 'img/robot-', ROBOT_IMG_V = '.webp?v=8';
/* 各機構的點擊範圍（透明多邊形）。後面的在上層，所以滾輪要排在手臂後面 */
const ROBOT_HITS = {
  elevator: [[[835,28],[927,64],[927,145],[898,515],[882,512],[810,572],[700,632],[675,630],[660,732],[620,755],[605,780],[632,820],[663,812],[663,895],[632,890],[602,840],[616,590],[632,315],[620,312],[380,878],[344,866],[345,845],[370,840],[590,310],[595,290],[632,220],[634,173],[650,135]]],
  electronics: [[[333,670],[438,612],[496,635],[492,760],[360,826],[330,810]],[[350,835],[420,790],[573,852],[535,882],[503,925],[370,875]],[[474,772],[560,725],[608,742],[608,848],[474,802]]],
  swerve: [[[198,755],[220,747],[242,755],[248,778],[275,752],[335,755],[350,805],[342,840],[300,860],[195,812]],[[498,645],[512,620],[546,602],[546,555],[570,548],[590,560],[590,594],[612,602],[612,735],[570,742],[532,735],[532,680]],[[618,965],[645,942],[642,898],[675,892],[702,902],[706,932],[742,968],[688,1002]]],
  arm: [[[667,630],[882,510],[992,550],[1130,645],[1132,680],[1305,818],[1250,942],[1112,1022],[935,872],[905,868],[845,780],[815,760],[762,802],[705,883],[655,883]],[[603,775],[620,755],[695,726],[708,755],[667,790],[632,816],[608,802]]],
  rollers: [[[840,618],[970,550],[985,565],[982,585],[865,645]],[[970,728],[1095,658],[1115,670],[1110,692],[995,755]],[[1130,866],[1255,790],[1272,802],[1268,822],[1155,888]],[[985,725],[1020,695],[1232,870],[1228,915],[1170,958],[1136,966],[1142,890]],[[942,758],[965,730],[985,748],[1142,870],[1140,904],[1105,904],[950,777]],[[960,845],[982,798],[1100,875],[1070,938]],[[840,765],[858,748],[876,760],[940,852],[920,874],[900,860]]],
};

function robotHTML(){
  const [w, h] = ROBOT_SIZE, pc = (v, s) => (v/s*100).toFixed(2)+'%';
  const P = Object.entries(ROBOT_PARTS), img = (k, c) => `<img class="${c}" src="${ROBOT_IMG}${k}${ROBOT_IMG_V}" width="${w}" height="${h}" alt="" draggable="false" decoding="async"${c==='base'?'':` data-l="${k}"`}>`;
  return `<div class="robo" style="aspect-ratio:${w}/${h}">
    <div class="robo-img" role="img" aria-label="8585 機器人的 CAD 圖：紅色保險桿的 Swerve 底盤、藍色升降機、橘色手臂和綠色滾輪">${img('base','base')}${P.map(([id])=>img(id,'layer')).join('')}</div>
    <svg viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false">
      ${Object.entries(ROBOT_HITS).map(([id,ps])=>`<g class="hit" data-p="${id}">${ps.map(p=>`<polygon points="${p.join(' ')}"/>`).join('')}</g>`).join('')}
      ${P.map(([id,p])=>`<g class="lead" data-p="${id}"><path d="M${p.at.join(' ')}L${p.to.join(' ')}"/><circle cx="${p.to[0]}" cy="${p.to[1]}" r="11"/></g>`).join('')}</svg>
    ${P.map(([id,p])=>`<button type="button" class="hot" data-part="${id}" aria-haspopup="dialog" aria-expanded="false" aria-label="${p.zh} ${p.name}：開啟程式教學" style="left:${pc(p.at[0],w)};top:${pc(p.at[1],h)}"><b>${p.zh}</b><span>${p.name}</span></button>`).join('')}
  </div>`;
}
const calmMotion = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
/* 點擊效果：點到的地方擴散兩圈光環、噴出火花，機構彈起來亮橘光，接著才開視窗 */
function partFx(stage, id, x, y){
  const r = stage.getBoundingClientRect(), [w, h] = ROBOT_SIZE, p = ROBOT_PARTS[id];
  if(x==null){ x = p.to[0]/w*r.width; y = p.to[1]/h*r.height; } else { x -= r.left; y -= r.top; }
  const fx = document.createElement('div'); fx.className = 'fx'; fx.setAttribute('aria-hidden', 'true');
  fx.style.left = x+'px'; fx.style.top = y+'px';
  fx.innerHTML = '<i class="ring"></i><i class="ring late"></i>' + Array.from({length:10}, (_,k)=>`<i class="spark" style="--a:${k*36+Math.round(Math.random()*20-10)}deg;--d:${38+Math.round(Math.random()*34)}px"></i>`).join('');
  stage.appendChild(fx); setTimeout(()=>fx.remove(), 700);
}
(function(){
  const part = e => { const r = e.target.closest?.('.robo'); if(!r) return null;
    const n = e.target.closest('[data-part],[data-p]'), id = n && (n.dataset.part || n.dataset.p); return { r, id: ROBOT_PARTS[id] ? id : '' }; };
  const hot = e => { const t = part(e); if(t) t.r.dataset.hot = t.id; };
  document.addEventListener('pointerover', hot);
  document.addEventListener('focusin', hot);
  document.addEventListener('focusout', e => { const t = part(e); if(t) t.r.dataset.hot = ''; });
  document.addEventListener('pointerout', e => { const r = e.target.closest?.('.robo'); if(r && !r.contains(e.relatedTarget)) r.dataset.hot = ''; });
  let busy = false;
  document.addEventListener('click', e => {
    const t = part(e); if(!t || !t.id || busy || document.querySelector('dialog.part')) return;
    if(calmMotion()) return openPart(t.id, t.r);
    const byMouse = e.detail > 0;   // 鍵盤觸發時沒有座標，改從機構本身擴散
    partFx(t.r, t.id, byMouse ? e.clientX : null, e.clientY);
    t.r.dataset.sel = t.id; busy = true;
    setTimeout(()=>{ busy = false; if(t.r.isConnected) openPart(t.id, t.r); else { const s = document.querySelector('#view .robo'); if(s) openPart(t.id, s); } }, 380);
  });
})();

function openPart(id, stage){
  const p = ROBOT_PARTS[id], btn = stage.querySelector(`[data-part="${id}"]`);
  if(!p || document.querySelector('dialog.part')) return;
  const d = document.createElement('dialog');
  d.className = 'part'; d.setAttribute('aria-labelledby', 'partTitle');
  const inApp = typeof U !== 'undefined' && U;   // 還沒登入時課程連結打不開，先不顯示
  d.innerHTML = `<div class="part-box">
    <header><h2 id="partTitle">${p.zh}<span>${p.name}</span></h2><button type="button" class="part-x" data-close aria-label="關閉教學視窗"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
    <div class="part-body" tabindex="-1">
      <p class="part-use">${p.use}</p>
      <h3>程式重點</h3>
      <dl>${p.points.map(([t,x])=>`<div><dt>${t}</dt><dd>${x}</dd></div>`).join('')}</dl>
      <div class="part-code"><h3>Java 概念範例</h3><span class="tag medium">示意程式</span><button type="button" class="btn ghost sm" data-copy>複製程式片段</button></div>
      ${codeBlock(p.code)}
      <p class="part-note">這段程式用來說明概念，不能直接部署。方法名稱請依你們的 WPILib、Commands 版本和隊伍自己的 API 調整。</p>
      <h3>換你試試</h3>
      <p>${esc(p.ask)}</p>
      <details><summary>想好了再看參考想法</summary><p>${esc(p.ans)}</p></details>
      ${inApp?`<nav class="part-links" aria-label="延伸學習">${p.links.map(([t,h])=>`<a class="btn ghost sm" href="${h}">${t}</a>`).join('')}</nav>`:''}
    </div></div>`;
  const cp = d.querySelector('[data-copy]'); let ct;
  cp.setAttribute('aria-live', 'polite');
  cp.addEventListener('click', async ()=>{
    const ok = await copyText(p.code, d);
    if(!ok){ const s = getSelection(), r = document.createRange(); r.selectNodeContents(d.querySelector('pre.code')); s.removeAllRanges(); s.addRange(r); }
    cp.textContent = ok ? '已複製' : '無法自動複製，已選取，請按 Ctrl + C';
    clearTimeout(ct); ct = setTimeout(()=>{ cp.textContent = '複製程式片段'; }, ok ? 2000 : 6000);
  });
  // 瀏覽器的 close 事件會晚一點才來，所以收尾直接在這裡做完，關掉後馬上就能開下一個部位
  let shut = false;
  const close = () => {
    if(shut) return; shut = true;
    window.removeEventListener('hashchange', close); clearTimeout(ct);
    if(d.open) d.close(); d.remove();
    document.documentElement.classList.remove('noscroll'); delete stage.dataset.sel;
    btn?.setAttribute('aria-expanded', 'false');
    // 視窗開著時首頁可能因為排行榜更新而重畫，這時改找新畫面上的同一個熱點
    const back = btn?.isConnected ? btn : document.querySelector(`#view .hot[data-part="${id}"]`);
    back?.focus({preventScroll:true});
  };
  window.addEventListener('hashchange', close);
  d.addEventListener('cancel', e => { e.preventDefault(); close(); });   // Esc
  d.addEventListener('close', close);
  // 按下和放開都在背景上才關閉，避免從視窗內拖曳選字時誤關
  let downOnBg = false;
  d.addEventListener('pointerdown', e => { downOnBg = e.target===d; });
  d.addEventListener('click', e => {
    const a = e.target.closest('.part-links a');
    if(a){ e.preventDefault(); close(); go(a.getAttribute('href')); }
    else if(e.target.closest('[data-close]') || (e.target===d && downOnBg)) close();
  });
  document.body.appendChild(d);
  stage.dataset.sel = id; btn?.setAttribute('aria-expanded', 'true');
  document.documentElement.classList.add('noscroll');
  d.showModal(); d.querySelector('.part-x').focus();
}
async function copyText(text, host){
  try{ if(navigator.clipboard && window.isSecureContext){ await navigator.clipboard.writeText(text); return true; } }catch(e){}
  const t = document.createElement('textarea'); t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
  const back = document.activeElement; host.appendChild(t); t.select();   // 要放在視窗裡面，外面的元素在視窗開啟時不能操作
  let ok = false; try{ ok = document.execCommand('copy'); }catch(e){}
  t.remove(); back?.focus?.(); return ok;
}
if(document.getElementById('authRobot')) document.getElementById('authRobot').innerHTML = robotHTML();
