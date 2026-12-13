/* =========================================================
   延伸課程：自由選修，不需解鎖
   每門課：lessons（課文頁）+ qs（測驗題，格式同主線）
   ========================================================= */
const ELECTIVES = [

/* ---------------- Intake ---------------- */
{ id:'e-intake', icon:'🧲', title:'Intake 吸取機構', level:'入門', mins:15,
  desc:'從零寫出一個會自動停下的吸取機構：馬達、光遮斷感測器、電流偵測。',
  lessons:[
  {title:'Intake 要做什麼？', body:`
   <p>Intake（吸取機構）負責把場上的遊戲物件抓進機器人。一個好的 Intake 程式需要：</p>
   <ol>
    <li><b>轉動滾輪</b>把東西吸進來</li>
    <li><b>知道東西進來了</b>，然後自動停下（不然會一直空轉或把東西吃太深）</li>
    <li>可以<b>反轉吐出</b></li>
    <li>沒事的時候<b>保持停止</b></li>
   </ol>
   <p>這四件事剛好對應四個指令：<code>grab()</code>、<code>hasPiece()</code> 判斷、<code>eject()</code>、預設指令 <code>idle()</code>。</p>`},
  {title:'偵測物件：光遮斷感測器', body:`
   <p>最常見的做法是用<b>光遮斷感測器（beam break）</b>：一邊發光、一邊接收，物件擋住光線時訊號會改變。它接在 roboRIO 的 DIO 腳位，用 <code>DigitalInput</code> 讀取。</p>
   <p>⚠️ 很多光遮斷感測器在<b>「沒被擋住」時回傳 true</b>，所以常常要加 <code>!</code> 反過來。上機前一定要實際測一次！</p>`,
   code:`public class Intake extends Mechanism {
  private final SparkMax roller = new SparkMax(Constants.INTAKE_ID, MotorType.kBrushless);
  private final DigitalInput beamBreak = new DigitalInput(Constants.INTAKE_BEAM_DIO);

  public boolean hasPiece() {
    return !beamBreak.get();   // 光被擋住 → 有東西
  }
}`,
   think:{q:'如果感測器接錯線（讀不到訊號），<code>beamBreak.get()</code> 通常會回傳什麼？會造成什麼後果？', a:'roboRIO 的 DIO 有上拉電阻，沒接東西時讀到 <code>true</code>。加了 <code>!</code> 之後 hasPiece() 永遠是 false → grab() 永遠不會停。所以感測器一定要測！'}},
  {title:'grab()：吸到就停', body:`<p>用第 6 關學到的 while + yield 模式：</p>`,
   code:`public Command grab() {
  return run(coroutine -> {
    while (!hasPiece()) {
      roller.set(Constants.INTAKE_SPEED);
      coroutine.yield();
    }
    roller.set(0);
  }).named("Intake Grab");
}

public Command eject() {
  return run(coroutine -> {
    roller.set(-1.0);
    coroutine.wait(Seconds.of(0.4));
    roller.set(0);
  }).named("Intake Eject");
}`,
   tip:'速度寫在 Constants 裡，練習場上調參數時只要改一個地方。'},
  {title:'沒有感測器？用電流偵測', body:`
   <p>有些隊伍不裝感測器，而是偵測<b>馬達電流</b>：物件卡進滾輪時，馬達變吃力、電流會突然升高。</p>
   <p>但馬達剛啟動時電流也很高！所以要先<b>等一小段時間</b>再開始判斷，並且要求電流<b>持續</b>偏高一段時間，避免誤判。</p>`,
   code:`public Command grabByCurrent() {
  return run(coroutine -> {
    roller.set(0.8);
    coroutine.wait(Seconds.of(0.25));        // 略過啟動瞬間的大電流
    int highCount = 0;
    while (highCount < 5) {                  // 連續 5 圈（0.1 秒）都偏高才算
      highCount = roller.getOutputCurrent() > 25 ? highCount + 1 : 0;
      coroutine.yield();
    }
    roller.set(0);
  }).named("Intake Grab (Current)");
}`},
  {title:'接上按鈕與預設指令', body:`<p>最後在 Robot 裡設定：</p>`,
   code:`intake.setDefaultCommand(intake.idle());           // 沒事就停
controller.leftBumper().onTrue(intake.grab());     // 按一下吸到為止
controller.rightBumper().onTrue(intake.eject());

// 進階：吸到東西時讓手把震動提醒駕駛
new Trigger(intake::hasPiece).onTrue(rumble(Seconds.of(0.3)));`,
   think:{q:'駕駛按了 grab，但改變主意想取消。有什麼方法？', a:'按 eject（同樣需求 intake，同優先權會中斷 grab）；或另外綁一顆按鈕排程 idle()。也可以把 grab 改成 whileTrue，放開就停。'}},
  ],
  qs:[
   {t:'mc', q:'光遮斷感測器「沒被擋住」時回傳 true。要寫 <code>hasPiece()</code> 應該怎麼寫？', opts:['<code>return beamBreak.get();</code>','<code>return !beamBreak.get();</code>','<code>return beamBreak.get() == 1;</code>','<code>return false;</code>'], a:1, ex:'被擋住時 get() 為 false，所以要取反。'},
   {t:'mc', q:'用電流偵測吸到物件時，為什麼要先 <code>wait(0.25 秒)</code>？', opts:['讓駕駛反應','馬達剛啟動時電流本來就很高，會誤判成吸到東西','電流感測器需要暖機','節省電池'], a:1, ex:'啟動電流（inrush）很大，要先略過。'},
   {t:'fill', q:'填入方法，讓 Intake 沒事時執行 idle：', code:'intake.____(intake.idle());', ans:['setDefaultCommand'], ex:'預設指令在沒有其他指令需求 intake 時執行。'},
   {t:'mc', q:'<code>grab()</code> 執行中，駕駛按下綁定 <code>eject()</code> 的按鈕，會發生什麼事？', opts:['兩個一起執行','eject 被忽略','grab 被中斷，eject 開始','grab 完成後才執行 eject'], a:2, ex:'兩者都需求 intake、優先權相同，新的會中斷舊的。'},
   {t:'order', q:'排出 grab() 的正確順序：', lines:['return run(coroutine -> {','  while (!hasPiece()) {','    roller.set(0.8);','    coroutine.yield();','  }','  roller.set(0);','}).named("Intake Grab");'], ex:'迴圈內設定輸出並 yield，迴圈結束後停止馬達。'},
  ]},

/* ---------------- Shooter ---------------- */
{ id:'e-shooter', icon:'🎯', title:'Shooter 飛輪射擊', level:'進階', mins:20,
  desc:'速度控制、等轉速到位再餵球、平行指令——一套完整的射擊流程。',
  lessons:[
  {title:'飛輪射擊的原理', body:`
   <p>Shooter 通常由兩個部分組成：</p>
   <ul>
    <li><b>飛輪（flywheel）</b>：高速旋轉，把物件射出去。轉速決定射程。</li>
    <li><b>餵料（feeder / indexer）</b>：把物件推進飛輪。</li>
   </ul>
   <p>關鍵：<b>飛輪轉速到位之前不能餵球</b>，不然每一球的距離都不一樣。</p>
   <p>所以射擊流程是：<b>加速 → 等到轉速 → 餵球 → 停止</b>。</p>`},
  {title:'為什麼不能只用 set(1.0)？', body:`
   <p><code>motor.set(1.0)</code> 是「給 100% 電壓」，但實際轉速會受<b>電池電壓</b>影響：比賽後段電池掉到 11V，轉速就會變慢，射程跟著變短。</p>
   <p>解法是<b>速度閉迴路控制</b>：告訴馬達控制器「我要 4000 RPM」，它會自己調整電壓維持轉速。大部分馬達控制器（TalonFX、SparkMax）都內建這個功能。</p>`,
   code:`// 開迴路：電壓固定，轉速會飄
flywheel.set(1.0);

// 閉迴路：目標轉速固定，控制器自己調整（實際 API 依廠商而定）
flywheel.setVelocity(Constants.SHOOT_RPM);`,
   tip:'各廠商的速度控制 API 名稱不同（例如 Phoenix 6 用 VelocityVoltage 控制請求），本課用 setVelocity() 代表「設定目標速度」。'},
  {title:'Shooter Mechanism', body:`<p>把飛輪包成一個 Mechanism，提供讀轉速與判斷是否到位的方法：</p>`,
   code:`public class Shooter extends Mechanism {
  private static final double TOLERANCE_RPM = 100;
  private double targetRpm = 0;

  public double getRpm() { return flywheel.getVelocityRpm(); }

  public boolean atSpeed() {
    return targetRpm > 0 && Math.abs(getRpm() - targetRpm) < TOLERANCE_RPM;
  }

  public Command spinUp(double rpm) {
    return run(coroutine -> {
      targetRpm = rpm;
      while (true) {                   // 一直維持轉速，直到被中斷
        flywheel.setVelocity(rpm);
        coroutine.yield();
      }
    }).named("Shooter Spin " + rpm);
  }
}`,
   think:{q:'<code>atSpeed()</code> 為什麼要用 <code>Math.abs(差值) &lt; 容許值</code>，而不是 <code>getRpm() == targetRpm</code>？', a:'轉速是浮點數、而且一直在微小波動，幾乎不可能剛好相等。用「誤差在容許範圍內」判斷才實際。'}},
  {title:'完整射擊：awaitAny + waitUntil', body:`
   <p>射擊需要同時控制 shooter 和 feeder。飛輪要<b>一直轉</b>（spinUp 永不結束），而餵料流程結束時要一起停下——這剛好是 <code>awaitAny</code>：任一個結束，其他取消。</p>`,
   code:`public Command shoot() {
  Command feedSequence = Command.requiring(feeder).executing(co -> {
    co.waitUntil(shooter::atSpeed);       // 等轉速到
    feeder.set(1.0);
    co.wait(Seconds.of(0.3));             // 餵球
    feeder.set(0);
  }).named("Feed When Ready");

  return Command.noRequirements().executing(co -> {
    co.awaitAny(shooter.spinUp(4000), feedSequence);
  }).named("Shoot");
}`,
   tip:'feedSequence 結束 → awaitAny 取消 spinUp → shooter 空出來，由它的預設指令（停止）接手。'},
  {title:'加入逾時保護', body:`
   <p>如果飛輪壞了永遠達不到轉速，<code>waitUntil(atSpeed)</code> 會永遠卡住，整個自動程序也跟著卡住。</p>
   <p>加一個「最多等 2 秒」的保護：</p>`,
   code:`co.awaitAny(
    Command.noRequirements().executing(c -> c.waitUntil(shooter::atSpeed)).named("Wait Speed"),
    Command.noRequirements().executing(c -> c.wait(Seconds.of(2))).named("Timeout"));
// 不管哪個先結束，都繼續往下餵球`,
   think:{q:'比賽中逾時保護觸發了，代表什麼？', a:'飛輪 2 秒內沒到轉速：可能電池太低、機構卡住或目標轉速設太高。應該把這件事記錄到日誌，賽後檢查。'}},
  ],
  qs:[
   {t:'mc', q:'為什麼飛輪要用速度閉迴路控制，而不是 <code>set(1.0)</code>？', opts:['比較省電','電池電壓下降時，固定電壓的轉速會變慢，射程不穩定','set() 不能用在飛輪','閉迴路比較安全'], a:1, ex:'閉迴路會自動補償電壓變化，維持目標轉速。'},
   {t:'mc', q:'餵球的正確時機是？', opts:['按下按鈕立刻餵','飛輪轉速到達目標（在容許誤差內）之後','飛輪停止後','任何時候都可以'], a:1, ex:'轉速未到就射，每球距離不一致。'},
   {t:'fill', q:'填入方法，讓指令等到飛輪轉速到位：', code:'co.____(shooter::atSpeed);', ans:['waitUntil'], ex:'waitUntil 每一圈檢查 BooleanSupplier，成立時才繼續。'},
   {t:'mc', q:'spinUp() 永不結束、feedSequence 會結束。想讓餵完球時兩者一起停，要用？', opts:['<code>awaitAll</code>','<code>awaitAny</code>','<code>await</code> 兩次','<code>yield</code>'], a:1, ex:'awaitAny：任一個結束就取消其他的。用 awaitAll 會永遠等不到 spinUp 結束。'},
   {t:'predict', q:'目標 4000 RPM、容許 100 RPM，目前 3920 RPM。<code>atSpeed()</code> 回傳？', code:'Math.abs(getRpm() - targetRpm) < TOLERANCE_RPM', opts:['true','false'], a:0, ex:'|3920 − 4000| = 80 &lt; 100，所以是 true。'},
  ]},

/* ---------------- Arm / Elevator ---------------- */
{ id:'e-arm', icon:'🦾', title:'手臂與升降機：位置控制', level:'進階', mins:25,
  desc:'PID 控制入門、重力補償、軟體極限、歸零——讓機構精準停在目標位置。',
  lessons:[
  {title:'位置控制的問題', body:`
   <p>我們想讓手臂停在 90 度。最直覺的寫法：「角度小於 90 就往上轉」：</p>`,
   code:`while (getAngle() < 90) {
  motor.set(0.5);
  coroutine.yield();
}
motor.set(0);`,
   think:{q:'這個寫法實際在機器上會有什麼問題？', a:'1. 手臂有慣性，停下時會<b>衝過頭</b>。2. 停下後重力會讓手臂<b>往下掉</b>。3. 速度固定 0.5，離目標很遠時太慢、很近時太快。'}},
  {title:'PID：離越遠、出力越大', body:`
   <p><b>PID 控制器</b>根據「誤差 = 目標 − 目前」計算輸出：</p>
   <ul>
    <li><b>P（比例）</b>：誤差越大，出力越大。離目標近了自然減速。</li>
    <li><b>I（積分）</b>：誤差累積很久還沒消除，就慢慢加大出力。FRC 中很少用。</li>
    <li><b>D（微分）</b>：誤差變化很快時踩煞車，減少衝過頭。</li>
   </ul>
   <p>WPILib 提供 <code>PIDController</code>：</p>`,
   code:`private final PIDController pid = new PIDController(0.02, 0, 0.001);  // kP, kI, kD

double output = pid.calculate(getAngle(), 90);   // (目前值, 目標值)
motor.set(output);`,
   tip:'調 PID 的順序：先把 I、D 設 0，慢慢加大 P 直到快速接近目標但開始抖動，再加一點 D 消除抖動。'},
  {title:'重力補償 Feedforward', body:`
   <p>手臂水平時，重力拉力最大；垂直向上時，重力幾乎不影響。只用 PID 的話，手臂會停在比目標稍低的位置（因為要有誤差才有出力抵抗重力）。</p>
   <p>解法：加上<b>前饋（feedforward）</b>——直接算出「抵抗重力需要多少出力」加上去：</p>`,
   code:`// 角度 0° = 水平。kG 是「水平時剛好撐住手臂」的輸出
double gravity = Constants.ARM_KG * Math.cos(Math.toRadians(getAngle()));
double output  = pid.calculate(getAngle(), target) + gravity;
motor.set(output);`,
   think:{q:'升降機（直上直下）也需要重力補償嗎？跟手臂有什麼不同？', a:'需要，但升降機在任何高度重力都一樣，所以 kG 是<b>固定值</b>，不用乘 cos。'}},
  {title:'寫成 v3 指令', body:`<p>把 PID + 前饋包成指令工廠，到位後結束：</p>`,
   code:`public Command toAngle(double target) {
  return run(coroutine -> {
    pid.reset();
    while (!atAngle(target)) {
      motor.set(pid.calculate(getAngle(), target) + gravityFF());
      coroutine.yield();
    }
  }).named("Arm To " + target);
}

public Command hold() {          // 預設指令：停在目前角度
  return run(coroutine -> {
    double holdAt = getAngle();  // ← 寫在 lambda 裡：每次開始執行時才讀
    while (true) {
      motor.set(pid.calculate(getAngle(), holdAt) + gravityFF());
      coroutine.yield();
    }
  }).named("Arm Hold");
}`,
   tip:'注意 toAngle 結束後並沒有 set(0)！因為預設指令 hold() 會馬上接手，把手臂維持在原位。'},
  {title:'軟體極限與歸零', body:`
   <ul>
    <li><b>軟體極限</b>：在 Mechanism 裡檢查，超過安全角度就不准再往那個方向出力，保護機構。</li>
    <li><b>歸零（homing）</b>：相對編碼器開機時讀數是 0，但機構不一定在 0 的位置。常見做法是慢慢往下轉，碰到極限開關時把編碼器設為 0。</li>
   </ul>`,
   code:`public Command home() {
  return run(coroutine -> {
    while (!bottomLimit.get()) {
      motor.set(-0.15);            // 慢慢往下
      coroutine.yield();
    }
    motor.set(0);
    encoder.setPosition(0);        // 到底了，這裡就是 0
  }).named("Elevator Home");
}`},
  ],
  qs:[
   {t:'mc', q:'P（比例）控制的特性是？', opts:['輸出固定','誤差越大，輸出越大','只在誤差為 0 時輸出','誤差越大，輸出越小'], a:1, ex:'輸出 = kP × 誤差，接近目標時自然減速。'},
   {t:'mc', q:'手臂只用 PID，常常停在比目標低一點的位置。最好的改善方式是？', opts:['把 kP 調到非常大','加上重力補償 feedforward','改用 set(1.0)','拿掉 PID'], a:1, ex:'前饋直接提供抵抗重力的出力，PID 只需處理剩下的誤差。'},
   {t:'fill', q:'填入 Java 方法，把角度轉成弧度給 cos 用：', code:'Math.cos(Math.____(angle))', ans:['toRadians'], ex:'Math.cos 吃的是弧度。'},
   {t:'mc', q:'<code>hold()</code> 為什麼要在 lambda 裡面讀 <code>getAngle()</code>，而不是在 run() 外面？', opts:['寫在外面會編譯錯誤','寫在外面只會在「建立指令」時讀一次，那時手臂可能在別的位置','效能比較好','沒有差別'], a:1, ex:'lambda 內的程式在指令開始執行時才跑，才能拿到當下的角度。'},
   {t:'mc', q:'升降機的重力補償和手臂有什麼不同？', opts:['升降機不需要','升降機的重力影響在每個高度都一樣，用固定的 kG','升降機要乘 sin','升降機要乘 tan'], a:1, ex:'直線運動不受角度影響。'},
  ]},

/* ---------------- Auto Path ---------------- */
{ id:'e-auto', icon:'🗺️', title:'自動路徑與 Odometry', level:'進階', mins:25,
  desc:'機器人怎麼知道自己在哪？怎麼沿著曲線開？用 v3 串出整套自動程序。',
  lessons:[
  {title:'機器人怎麼知道自己在哪？', body:`
   <p>自動階段沒有駕駛，機器人必須自己知道位置。這叫做<b>位姿估計（pose estimation）</b>。</p>
   <p>位姿 <code>Pose2d</code> 包含三個數字：場上的 <b>x、y 座標</b>（公尺）和<b>朝向角度</b>。</p>
   <p><b>Odometry（里程計）</b>用輪子編碼器 + 陀螺儀，每一圈累加「這 20ms 移動了多少」，推算出目前位置。</p>`,
   code:`Pose2d start = new Pose2d(1.5, 5.5, Rotation2d.fromDegrees(0));

// 每一圈更新（通常放在底盤 Mechanism 的 periodic 邏輯裡）
odometry.update(gyro.getRotation2d(), getModulePositions());
Pose2d now = odometry.getPoseMeters();`,
   think:{q:'Odometry 開了一段時間後，位置為什麼會越來越不準？', a:'每圈的小誤差（輪子打滑、碰撞）會<b>累積</b>。所以強隊會加上視覺（AprilTag）定位來修正。'}},
  {title:'路徑（Trajectory）是什麼？', body:`
   <p>路徑不只是「經過哪些點」，還包含<b>每個時間點應該在哪、速度多少</b>。例如：</p>
   <table class="tbl">
    <tr><th>時間</th><th>位置</th><th>速度</th></tr>
    <tr><td>0.0 s</td><td>(1.5, 5.5)</td><td>0 m/s</td></tr>
    <tr><td>0.5 s</td><td>(2.0, 5.6)</td><td>1.8 m/s</td></tr>
    <tr><td>1.0 s</td><td>(3.1, 5.9)</td><td>2.5 m/s</td></tr>
   </table>
   <p>路徑通常用圖形化工具畫出來（例如 <b>PathPlanner</b>、<b>Choreo</b>），它們會考慮機器人的最大速度與加速度，產生平滑的路徑檔。</p>`},
  {title:'跟隨路徑：誤差修正', body:`
   <p>跟隨路徑的核心想法：</p>
   <ol>
    <li>看現在是第幾秒，從路徑查出「應該在哪」</li>
    <li>和「實際在哪」比較，得到誤差</li>
    <li>速度 = 路徑原本的速度 + PID 修正誤差</li>
   </ol>
   <p>用 v3 寫起來非常直觀（以下為簡化示意，實際依你使用的路徑工具 API）：</p>`,
   code:`public Command followPath(Trajectory path) {
  return run(coroutine -> {
    Timer timer = new Timer();
    timer.start();
    while (timer.get() < path.getTotalTimeSeconds()) {
      var target = path.sample(timer.get());          // 現在應該在哪
      ChassisSpeeds speeds = controller.calculate(getPose(), target);
      drive(speeds);
      coroutine.yield();
    }
    stop();
  }).named("Follow " + path.getName());
}`,
   tip:'PathPlanner 和 Choreo 都有提供現成的跟隨器，通常你只需要把它們包進 v3 指令即可。'},
  {title:'重設起始位置', body:`
   <p>Odometry 只會「累加」移動量，所以自動階段開始時，必須先告訴它<b>機器人放在場上哪裡</b>。</p>
   <p>通常把路徑的起點當作起始位置：</p>`,
   code:`Command.noRequirements().executing(co -> {
  drive.resetPose(path1.getInitialPose());   // 一定要先做！
  co.await(drive.followPath(path1));
  ...
}).named("Two Piece Auto");`,
   think:{q:'忘了 resetPose 會發生什麼事？', a:'Odometry 以為機器人在 (0, 0)，路徑起點卻在 (1.5, 5.5)，跟隨器會拼命往「它以為的正確位置」衝 → 機器人暴衝。'}},
  {title:'整合：兩件自動程序', body:`<p>把路徑和機構動作用 coroutine 串起來，邊開邊準備：</p>`,
   code:`public Command twoPieceAuto() {
  return Command.noRequirements().executing(co -> {
    drive.resetPose(toNote.getInitialPose());
    co.await(shooter.shoot());                                 // 1. 射預載
    co.awaitAll(drive.followPath(toNote), intake.grab());      // 2. 邊開邊吸
    co.awaitAll(drive.followPath(toSpeaker), arm.toAngle(40)); // 3. 開回去並舉手臂
    co.await(shooter.shoot());                                 // 4. 射第二球
  }).named("Two Piece Auto");
}`,
   tip:'讓駕駛選自動程序：用 SendableChooser 放在儀表板上，autonomousInit() 時排程被選中的那一個。'},
  ],
  qs:[
   {t:'mc', q:'<code>Pose2d</code> 包含哪些資訊？', opts:['只有 x、y','x、y 與朝向角度','速度與加速度','馬達輸出'], a:1, ex:'Pose2d = 平移（x, y）+ 旋轉（角度）。'},
   {t:'mc', q:'Odometry 主要用哪些感測器推算位置？', opts:['相機','輪子編碼器與陀螺儀','光遮斷感測器','電流感測'], a:1, ex:'累加輪子的移動量並用陀螺儀得到方向。'},
   {t:'mc', q:'自動程序開始時忘了 resetPose，可能發生什麼？', opts:['什麼都不會發生','機器人以為自己在錯的位置，跟隨器會往錯誤方向修正，可能暴衝','路徑會自動修正','只有角度會錯'], a:1, ex:'一定要先把 odometry 設成路徑起點。'},
   {t:'mc', q:'想「邊沿路徑前進邊吸球，兩個都完成才繼續」，用？', opts:['<code>co.await(...)</code> 兩次','<code>co.awaitAll(drive.followPath(p), intake.grab())</code>','<code>co.awaitAny(...)</code>','<code>co.yield()</code>'], a:1, ex:'awaitAll 平行執行並等全部完成。'},
   {t:'mc', q:'為什麼 odometry 時間久了會變不準？', opts:['程式有 bug','輪子打滑、碰撞造成的誤差會不斷累積','陀螺儀會過熱','場地會移動'], a:1, ex:'所以常搭配 AprilTag 視覺修正。'},
  ]},

/* ---------------- Drivetrain ---------------- */
{ id:'e-drive', icon:'🚗', title:'底盤駕駛手感', level:'入門', mins:15,
  desc:'死區、輸入平方、加速度限制、場地導向——讓駕駛開起來更順手。',
  lessons:[
  {title:'搖桿的雜訊：死區', body:`
   <p>搖桿放開時，讀數通常不是剛好 0，而是 0.03、-0.02 這種小數字。直接拿去開，機器人會慢慢飄走。</p>
   <p><b>死區（deadband）</b>：絕對值小於某個值時直接當成 0。</p>`,
   code:`double forward = MathUtil.applyDeadband(-controller.getLeftY(), 0.08);`,
   tip:'注意搖桿 Y 軸「往前推」是負值，所以通常要加負號。'},
  {title:'輸入平方：細膩控制', body:`
   <p>把搖桿值<b>平方</b>（保留正負號），小幅度推時輸出更小、更好微調；推到底時仍然是 1。</p>`,
   code:`double squared = Math.copySign(forward * forward, forward);
// 0.5 → 0.25    -0.5 → -0.25    1.0 → 1.0`,
   think:{q:'為什麼要用 <code>Math.copySign</code>，不能直接 <code>forward * forward</code>？', a:'負數平方會變正數，往後推會變成往前開！copySign 把原本的正負號放回去。'}},
  {title:'加速度限制：防止翻車', body:`
   <p>重心高的機器人突然全速啟動或急停，可能會翹起來甚至翻倒。<b>SlewRateLimiter</b> 限制輸出每秒最多變化多少：</p>`,
   code:`private final SlewRateLimiter limiter = new SlewRateLimiter(3.0); // 每秒最多變化 3.0

double smooth = limiter.calculate(squared);   // 每一圈呼叫`},
  {title:'寫成預設指令', body:`<p>把上面三個步驟組合成底盤的預設指令：</p>`,
   code:`public Command joystickDrive(DoubleSupplier fwd, DoubleSupplier rot) {
  return run(coroutine -> {
    SlewRateLimiter limiter = new SlewRateLimiter(3.0);
    while (true) {
      double f = MathUtil.applyDeadband(fwd.getAsDouble(), 0.08);
      f = limiter.calculate(Math.copySign(f * f, f));
      double r = MathUtil.applyDeadband(rot.getAsDouble(), 0.08);
      arcadeDrive(f, r);
      coroutine.yield();
    }
  }).named("Joystick Drive");
}`,
   tip:'limiter 建在 lambda 裡，每次指令重新開始時都會是全新的狀態。'},
  {title:'Swerve 的場地導向', body:`
   <p>Swerve（全向輪）底盤可以往任何方向移動。<b>場地導向（field-relative）</b>讓「搖桿往前推」永遠代表「往對方聯盟牆移動」，不管機器人車頭朝哪。</p>
   <p>做法是用陀螺儀角度把搖桿方向「轉回」機器人座標：</p>`,
   code:`ChassisSpeeds speeds = ChassisSpeeds.fromFieldRelativeSpeeds(
    vx, vy, omega, gyro.getRotation2d());`,
   think:{q:'場地導向模式下，比賽中陀螺儀被撞歪了怎麼辦？', a:'通常會綁一個按鈕「重設陀螺儀方向」，讓駕駛把車頭對準前方後按下重新歸零。'}},
  ],
  qs:[
   {t:'mc', q:'死區（deadband）的作用是？', opts:['讓機器人更快','搖桿放開時的小雜訊不會讓機器人飄走','限制最高速度','反轉方向'], a:1, ex:'小於門檻的讀數直接當 0。'},
   {t:'predict', q:'結果是多少？', code:'double f = -0.5;\ndouble out = Math.copySign(f * f, f);', opts:['0.25','-0.25','-0.5','0.5'], a:1, ex:'0.25 加回負號 → -0.25。'},
   {t:'mc', q:'SlewRateLimiter 主要用來？', opts:['限制最高速度','限制輸出變化的快慢，防止急加速翻車','過濾陀螺儀','計算 PID'], a:1, ex:'限制的是「變化率」不是最大值。'},
   {t:'fill', q:'填入 WPILib 工具類別名稱：', code:'double f = ____.applyDeadband(x, 0.08);', ans:['MathUtil'], ex:'MathUtil 提供 applyDeadband、clamp 等工具。'},
   {t:'mc', q:'場地導向（field-relative）需要哪個感測器？', opts:['光遮斷','陀螺儀','極限開關','電流感測'], a:1, ex:'需要知道機器人目前朝哪個方向。'},
  ]},

/* ---------------- Sensors & Telemetry ---------------- */
{ id:'e-sensor', icon:'📡', title:'感測器與遙測', level:'入門', mins:15,
  desc:'編碼器、極限開關、陀螺儀，以及把數值丟上儀表板除錯。',
  lessons:[
  {title:'常見感測器一覽', body:`
   <table class="tbl">
    <tr><th>感測器</th><th>量什麼</th><th>常見用途</th></tr>
    <tr><td>編碼器 Encoder</td><td>轉了幾圈、轉多快</td><td>底盤距離、手臂角度、飛輪轉速</td></tr>
    <tr><td>絕對編碼器</td><td>目前的絕對角度（斷電不會忘）</td><td>Swerve 輪子方向、手臂</td></tr>
    <tr><td>極限開關</td><td>有沒有被壓到</td><td>機構行程終點、歸零</td></tr>
    <tr><td>光遮斷 / ToF 距離</td><td>有沒有東西、距離多遠</td><td>Intake 偵測物件</td></tr>
    <tr><td>陀螺儀 IMU</td><td>機器人朝向、旋轉速度</td><td>場地導向、odometry</td></tr>
    <tr><td>相機</td><td>AprilTag、遊戲物件位置</td><td>定位、自動瞄準</td></tr>
   </table>`},
  {title:'編碼器單位換算', body:`
   <p>編碼器回報的是<b>馬達轉幾圈</b>，但我們想要的是<b>手臂角度</b>或<b>輪子走幾公尺</b>。中間隔了齒輪比：</p>`,
   code:`// 手臂：馬達轉 60 圈，手臂轉 1 圈（60:1）
double armDegrees = motorRotations / 60.0 * 360.0;

// 底盤：馬達轉 6.75 圈，輪子轉 1 圈；輪徑 4 吋
double wheelCircumference = Math.PI * Units.inchesToMeters(4);
double meters = motorRotations / 6.75 * wheelCircumference;`,
   think:{q:'如果把 <code>/ 60.0</code> 寫成 <code>/ 60</code> 會有問題嗎？', a:'如果 motorRotations 是 double 就沒問題；但要是寫成 <code>1 / 60</code> 這種兩個整數相除，就會變成 0！第 1 關的陷阱。'}},
  {title:'把數值放上儀表板', body:`
   <p>除錯最強的工具：把感測器數值即時顯示在儀表板（SmartDashboard / Shuffleboard / Elastic）。</p>`,
   code:`SmartDashboard.putNumber("Arm/Angle", arm.getAngle());
SmartDashboard.putBoolean("Intake/HasPiece", intake.hasPiece());
SmartDashboard.putNumber("Shooter/RPM", shooter.getRpm());

// 反過來：從儀表板讀數值，方便現場調參數
double kP = SmartDashboard.getNumber("Arm/kP", 0.02);`,
   tip:'用「機構/數值」的命名方式，儀表板會自動分成資料夾，比較好找。'},
  {title:'日誌 Logging', body:`
   <p>比賽時機器人出問題，你沒辦法即時看儀表板。<b>日誌</b>會把數值記錄到檔案，賽後可以用工具（例如 AdvantageScope）回放：</p>
   <ul>
    <li>WPILib 的 <code>DataLogManager.start()</code> 會自動把 NetworkTables 的資料寫進日誌</li>
    <li>Commands v3 的<b>指令名稱</b>也會被記錄——這就是 <code>.named()</code> 的價值</li>
   </ul>
   <p>賽後回放時，你可以看到「第 47 秒：Intake Grab 被 Eject 中斷」，馬上知道發生什麼事。</p>`},
  ],
  qs:[
   {t:'mc', q:'想知道手臂斷電重開後的真實角度，最適合哪種感測器？', opts:['相對編碼器','絕對編碼器','光遮斷','陀螺儀'], a:1, ex:'絕對編碼器斷電不會失去位置。'},
   {t:'predict', q:'馬達轉了 30 圈，齒輪比 60:1，手臂轉了幾度？', code:'double deg = 30 / 60.0 * 360.0;', opts:['180.0','30.0','0.0','360.0'], a:0, ex:'30 / 60 = 0.5 圈 × 360 = 180 度。'},
   {t:'fill', q:'填入方法，把 boolean 放上儀表板：', code:'SmartDashboard.____("Intake/HasPiece", intake.hasPiece());', ans:['putBoolean'], ex:'putNumber、putBoolean、putString 各對應不同型別。'},
   {t:'mc', q:'比賽中機器人行為怪異，賽後想知道發生什麼事，最好的工具是？', opts:['重新比一場','日誌（Logging）回放','問駕駛','看比賽影片就好'], a:1, ex:'日誌記錄每一圈的數值與指令狀態。'},
   {t:'mc', q:'Odometry 和場地導向都需要哪個感測器？', opts:['陀螺儀 IMU','極限開關','光遮斷','電流感測'], a:0, ex:'兩者都要知道機器人朝向。'},
  ]},
];
