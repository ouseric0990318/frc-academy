/* 主線課程：題庫與課文（由第一版遊戲移入） */
const CHAPTERS = [
 { id:'j1', track:'java', title:'變數與型別', desc:'int、double、boolean、final，馬達數值該用什麼存？', qs:[
  {t:'mc', q:'要儲存馬達輸出值 <code>0.75</code>，最適合用哪個型別？', opts:['<code>int</code>','<code>double</code>','<code>boolean</code>','<code>String</code>'], a:1,
   ex:'<code>double</code> 可以存小數。<code>int</code> 只能存整數，0.75 會無法直接指定。'},
  {t:'predict', q:'這段程式會印出什麼？', code:'int a = 7;\nint b = 2;\nSystem.out.println(a / b);', opts:['3.5','3','4','3.0'], a:1,
   ex:'兩個 <code>int</code> 相除是「整數除法」，小數部分直接捨去，所以是 <code>3</code>。'},
  {t:'fill', q:'填入型別，讓這行宣告一個「真／假」的變數：', code:'____ isEnabled = true;', ans:['boolean'],
   ex:'<code>boolean</code> 只有 <code>true</code> 與 <code>false</code> 兩個值，常用在感測器狀態、是否啟用等。'},
  {t:'mc', q:'<code>final double MAX_SPEED = 4.5;</code> 其中 <code>final</code> 代表什麼？', opts:['這個變數只能在最後使用','指定後就不能再修改（常數）','它會自動變成 public','它的值一定是整數'], a:1,
   ex:'<code>final</code> 讓變數指定一次後就不能再改，FRC 常用來寫 Constants（如 CAN ID、最大速度）。'},
  {t:'predict', q:'這段程式會印出什麼？', code:'double x = 7 / 2;\nSystem.out.println(x);', opts:['3.5','3','3.0','錯誤，無法編譯'], a:2,
   ex:'右邊 <code>7 / 2</code> 先以整數計算得到 <code>3</code>，再轉成 double 存起來變 <code>3.0</code>。想得到 3.5 要寫 <code>7.0 / 2</code>。'},
 ]},
 { id:'j2', track:'java', title:'條件與迴圈', desc:'if / else、for、while，以及布林運算。', qs:[
  {t:'predict', q:'sum 最後是多少？', code:'int sum = 0;\nfor (int i = 0; i < 3; i++) {\n  sum += i;\n}\nSystem.out.println(sum);', opts:['3','6','2','0'], a:0,
   ex:'i 依序為 0、1、2（i &lt; 3），0 + 1 + 2 = <code>3</code>。'},
  {t:'mc', q:'在 <code>if</code> 裡判斷「速度是否等於 0」應該用哪個？', opts:['<code>speed = 0</code>','<code>speed == 0</code>','<code>speed === 0</code>','<code>speed := 0</code>'], a:1,
   ex:'<code>=</code> 是指定值，<code>==</code> 才是比較。Java 沒有 <code>===</code>。'},
  {t:'fill', q:'填入關鍵字，把馬達輸出限制在 -1 ~ 1：', code:'if (speed > 1.0) {\n  speed = 1.0;\n} ____ if (speed < -1.0) {\n  speed = -1.0;\n}', ans:['else'],
   ex:'<code>else if</code> 在前一個條件不成立時才檢查下一個條件。（實務上也可以用 <code>MathUtil.clamp</code>）'},
  {t:'predict', q:'count 最後是多少？', code:'int n = 10;\nint count = 0;\nwhile (n > 1) {\n  n /= 2;\n  count++;\n}\nSystem.out.println(count);', opts:['5','3','4','2'], a:1,
   ex:'n：10 → 5 → 2 → 1，共執行 3 次，n 變成 1 時 <code>n &gt; 1</code> 不成立而停止。'},
  {t:'predict', q:'ok 的值是？', code:'boolean ok = (3 > 2) && (1 > 5);', opts:['true','false','1','編譯錯誤'], a:1,
   ex:'<code>&amp;&amp;</code>（且）需要兩邊都 true。<code>1 &gt; 5</code> 是 false，所以結果 <code>false</code>。'},
 ]},
 { id:'j3', track:'java', title:'方法與類別', desc:'class、建構子、private、回傳值，物件導向入門。', qs:[
  {t:'order', q:'把程式碼排成正確順序，寫出一個有建構子的 <code>Arm</code> 類別：', lines:['public class Arm {','  private double angle;','  public Arm(double start) {','    angle = start;','  }','}'],
   ex:'類別宣告 → 欄位 → 建構子（名稱與類別相同、沒有回傳型別）→ 依序關閉大括號。'},
  {t:'mc', q:'欄位宣告成 <code>private</code> 的意思是？', opts:['只有同一個類別內部可以存取','所有類別都能存取','只能讀不能寫','程式結束後才會建立'], a:0,
   ex:'<code>private</code> 是封裝：外部不能直接改馬達物件，只能透過你提供的方法（例如 <code>setSpeed()</code>）。'},
  {t:'predict', q:'這段程式會印出什麼？', code:'static int square(int x) {\n  return x * x;\n}\n\nSystem.out.println(square(3) + 1);', opts:['10','16','7','9'], a:0,
   ex:'<code>square(3)</code> 回傳 9，再加 1 等於 <code>10</code>。'},
  {t:'fill', q:'填入回傳型別：這個方法不回傳任何東西。', code:'public ____ stop() {\n  motor.set(0);\n}', ans:['void'],
   ex:'沒有回傳值的方法用 <code>void</code>。'},
  {t:'mc', q:'<code>Arm arm = new Arm(30.0);</code> 中 <code>new</code> 的作用是？', opts:['宣告一個新類別','建立 Arm 類別的一個物件（實例），並呼叫建構子','把 arm 變成 static','複製一個已存在的 Arm'], a:1,
   ex:'<code>new</code> 會配置一個新物件並執行建構子 <code>Arm(double start)</code>。'},
 ]},
 { id:'j4', track:'java', title:'繼承、介面與 Lambda', desc:'extends、Supplier、lambda、方法參考——v3 的必備語法。', qs:[
  {t:'fill', q:'讓 Drivetrain 繼承 Mechanism：', code:'public class Drivetrain ____ Mechanism {\n  // ...\n}', ans:['extends'],
   ex:'類別繼承類別用 <code>extends</code>；實作介面用 <code>implements</code>。'},
  {t:'predict', q:'這段程式會印出什麼？', code:'Supplier<Integer> s = () -> 5;\nSystem.out.println(s.get() * 2);', opts:['5','10','() -> 5','編譯錯誤'], a:1,
   ex:'<code>Supplier</code> 呼叫 <code>get()</code> 才會執行 lambda，得到 5，再乘 2 = <code>10</code>。'},
  {t:'mc', q:'<code>x -&gt; x * 2</code> 這個 lambda 最接近哪個意思？', opts:['把 x 指定成 x * 2','一個「接收 x、回傳 x * 2」的匿名函式','x 大於 x * 2 的比較','一個迴圈'], a:1,
   ex:'lambda 是「沒名字的函式」：箭頭左邊是參數，右邊是回傳的運算式或程式區塊。'},
  {t:'mc', q:'<code>() -&gt; arm.getAngle() &gt; 90</code> 最適合用哪個函式介面型別接收？', opts:['<code>Runnable</code>','<code>BooleanSupplier</code>','<code>Consumer&lt;Double&gt;</code>','<code>int</code>'], a:1,
   ex:'沒有參數、回傳 boolean → <code>BooleanSupplier</code>。在 v3 的 <code>waitUntil()</code>、<code>new Trigger(...)</code> 都會用到。'},
  {t:'mc', q:'方法參考 <code>this::stop</code> 等同於哪個 lambda？', opts:['<code>() -&gt; this.stop()</code>','<code>stop -&gt; this</code>','<code>this.stop</code>（欄位）','<code>() -&gt; new stop()</code>'], a:0,
   ex:'<code>物件::方法</code> 是 lambda 的簡寫，常見於 <code>Runnable</code>、<code>Supplier</code> 參數。'},
 ]},
 { id:'v1', track:'v3', title:'Mechanism 與 Command', desc:'v3 的基本單位：Mechanism、run()、named()。', qs:[
  {t:'mc', q:'在 Commands v3 中，取代 v2 <code>SubsystemBase</code> 的是什麼？', opts:['<code>Mechanism</code>','<code>Robot</code>','<code>CommandGroup</code>','<code>Coroutine</code>'], a:0,
   ex:'v3 用 <code>Mechanism</code> 代表機器上一組可被指令「佔用」的硬體，例如底盤、手臂、夾爪。'},
  {t:'mc', q:'在 Mechanism 裡用 <code>run(coroutine -&gt; {...})</code> 建立的指令，有什麼特性？', opts:['不需求任何 Mechanism','自動需求（require）這個 Mechanism','只能在自動階段使用','會立即在建構子中執行'], a:1,
   ex:'<code>run()</code> 是 Mechanism 提供的工廠方法，建立的指令會自動把自己（this）加入需求清單。'},
  {t:'mc', q:'為什麼 v3 的指令最後都要寫 <code>.named("...")</code>？', opts:['只是註解，可有可無','v3 要求每個指令都要有名稱，方便遙測與除錯；沒命名就無法完成建立','讓指令執行得更快','指定指令的優先權'], a:1,
   ex:'v3 的 builder 最後一步就是 <code>named()</code>，它才會產生真正的 <code>Command</code>。名稱會出現在儀表板與日誌中。'},
  {t:'order', q:'排出一個「持續轉動、永不自己結束」的 spinUp 指令：', lines:['public Command spinUp() {','  return run(coroutine -> {','    while (true) {','      motor.set(0.8);','      coroutine.yield();','    }','  }).named("Spin Up");','}'],
   ex:'在迴圈內設定馬達後呼叫 <code>coroutine.yield()</code>，把控制權交回排程器，下一個循環再繼續。最後別忘了 <code>.named()</code>。'},
  {t:'mc', q:'想寫一個「不佔用任何 Mechanism」的指令（例如整場自動程序的外殼），應從哪裡開始？', opts:['<code>new Command()</code>','<code>Command.noRequirements()</code>','<code>Mechanism.none()</code>','<code>Scheduler.empty()</code>'], a:1,
   ex:'<code>Command.noRequirements().executing(co -&gt; {...}).named("...")</code>。若要需求多個 Mechanism 則用 <code>Command.requiring(a, b)</code>。'},
 ]},
 { id:'v2', track:'v3', title:'Coroutine 協程', desc:'yield、wait、await、awaitAll —— 用「順序」寫出時間。', qs:[
  {t:'mc', q:'在 <code>while</code> 迴圈中忘記呼叫 <code>coroutine.yield()</code> 會怎樣？', opts:['沒差，排程器會自己處理','迴圈永遠不交回控制權，整個機器人程式卡住（loop overrun）','指令會自動結束','只會讓馬達轉比較慢'], a:1,
   ex:'Coroutine 是「合作式」的：只有你主動 <code>yield()</code>，排程器才能去跑其他指令與機器人主循環。'},
  {t:'fill', q:'填入方法名，讓指令在這裡等待 2 秒：', code:'coroutine.____(Seconds.of(2));', ans:['wait'],
   ex:'<code>coroutine.wait(時間)</code> 會暫停這個指令（期間仍在 yield），時間到才往下走。'},
  {t:'mc', q:'<code>coroutine.await(drive.driveDistance(d))</code> 的行為是？', opts:['只排程、不等待','執行該指令，並等它結束才繼續往下','取消 driveDistance','把 driveDistance 設為預設指令'], a:1,
   ex:'<code>await</code> 讓你像寫一般順序程式一樣串接指令，取代 v2 的 <code>andThen()</code>／SequentialCommandGroup。'},
  {t:'mc', q:'想讓手臂和升降機「同時」移動，兩個都完成後才繼續，應該用？', opts:['<code>co.await(arm.up()); co.await(elevator.up());</code>','<code>co.awaitAll(arm.up(), elevator.up());</code>','<code>co.awaitAny(arm.up(), elevator.up());</code>','<code>co.yield(arm.up(), elevator.up());</code>'], a:1,
   ex:'<code>awaitAll</code> = 平行 + 等全部；<code>awaitAny</code> = 平行 + 任一個結束就繼續（類似 v2 的 race）。第一個選項是依序執行，比較慢。'},
  {t:'order', q:'排出一個自動程序：先前進 2 公尺 → 手臂和升降機同時就位 → 吐出遊戲物件。', lines:['return Command.noRequirements().executing(co -> {','  co.await(drive.driveDistance(Meters.of(2)));','  co.awaitAll(arm.toScore(), elevator.toTop());','  co.await(intake.eject());','}).named("Score Auto");'],
   ex:'用 coroutine 寫自動程序，讀起來就像流程圖：一行一個步驟，平行的部分用 <code>awaitAll</code>。'},
 ]},
 { id:'v3', track:'v3', title:'需求、優先權、預設指令', desc:'兩個指令搶同一個 Mechanism 時誰會贏？', qs:[
  {t:'mc', q:'指令 A 正在使用 Arm。現在排程「同樣優先權」、也需求 Arm 的指令 B，會發生什麼事？', opts:['B 被忽略','A 被中斷，B 開始執行','A、B 同時控制 Arm','程式崩潰'], a:1,
   ex:'衝突時，優先權 <b>大於或等於</b> 正在執行指令的新指令會取得 Mechanism，舊指令被取消。'},
  {t:'mc', q:'Arm 正在執行優先權較<b>高</b>的指令，此時排程一個優先權較<b>低</b>、也需求 Arm 的指令，結果是？', opts:['低優先權的新指令不會被排程','高優先權的指令被中斷','兩個指令輪流執行','低優先權的指令排隊等待'], a:0,
   ex:'這是 v3 的優先權機制：例如「爬升」指令設高優先權，駕駛不小心按到其他按鈕也不會打斷它。'},
  {t:'mc', q:'Mechanism 的<b>預設指令</b>（default command）什麼時候執行？', opts:['機器人開機時執行一次','沒有其他指令佔用這個 Mechanism 時','只在自動階段','每次按下按鈕時'], a:1,
   ex:'常見用法：底盤的預設指令是搖桿駕駛、夾爪的預設指令是停住不動。其他指令結束後，預設指令會自動接手。'},
  {t:'mc', q:'指令被中斷時，馬達可能停在最後一次 <code>set()</code> 的輸出值。比較好的做法是？', opts:['什麼都不做，馬達會自己停','替指令加上被取消時的清理動作，或讓預設指令負責把馬達停下','把迴圈改成不 yield','每個指令都設最低優先權'], a:1,
   ex:'被取消的 coroutine 不會執行迴圈後面的程式碼，所以停止馬達的邏輯要放在「取消時的處理」或交給預設指令（例如 idle/stop）。'},
  {t:'predict', q:'底盤預設指令是「搖桿駕駛」。按下 A 鍵觸發 <code>drive.driveDistance(1m)</code>，它跑完之後底盤會執行什麼？', code:'drive.setDefaultCommand(drive.joystickDrive(controller));\ncontroller.a().onTrue(drive.driveDistance(Meters.of(1)));', opts:['什麼都不執行','再跑一次 driveDistance','回到預設指令 joystickDrive','機器人停用'], a:2,
   ex:'driveDistance 開始時中斷了預設指令；它結束後底盤空出來，排程器就會重新排程預設指令。'},
 ]},
 { id:'v4', track:'v3', title:'Trigger 與實戰除錯', desc:'按鈕綁定、排程器、找出 bug。', qs:[
  {t:'mc', q:'<code>controller.a().onTrue(intake.grab())</code> 的意思是？', opts:['按住 A 時不停重複排程','A 從未按下變成按下的那一刻，排程 grab 一次','放開 A 時排程','A 按下時取消 grab'], a:1,
   ex:'<code>onTrue</code> 在條件「上升沿」觸發一次，之後指令會跑到自己結束或被中斷。'},
  {t:'mc', q:'想要「按住 B 鍵時 shooter 轉動，放開就停」，應該用？', opts:['<code>onTrue</code>','<code>whileTrue</code>','<code>onFalse</code>','<code>setDefaultCommand</code>'], a:1,
   ex:'<code>whileTrue</code>：條件為真時排程，條件變假時取消指令。'},
  {t:'mc', q:'以下程式碼哪一行是 bug？', code:'public Command raise() {\n  return run(coroutine -> {          // 第 2 行\n    while (getAngle() < 90) {        // 第 3 行\n      motor.set(0.5);                // 第 4 行\n    }                                // 第 5 行\n    motor.set(0);                    // 第 6 行\n  }).named("Raise Arm");             // 第 7 行\n}', opts:['第 2 行：應該用 Command.noRequirements()','第 4~5 行之間：迴圈裡少了 coroutine.yield()','第 6 行：不能把馬達設為 0','第 7 行：名稱不能有空白'], a:1,
   ex:'沒有 yield，while 迴圈會在同一個循環裡一直跑，感測器數值也不會更新 → 機器人卡死。正確寫法在 <code>motor.set(0.5);</code> 後加 <code>coroutine.yield();</code>。'},
  {t:'fill', q:'在 <code>robotPeriodic()</code> 中推進所有指令，填入方法名：', code:'@Override\npublic void robotPeriodic() {\n  Scheduler.getDefault().____();\n}', ans:['run'],
   ex:'排程器必須每個循環被呼叫 <code>run()</code>，所有 coroutine 才會從上次 <code>yield()</code> 的地方繼續。'},
  {t:'mc', q:'一個 <code>while (true) { ...; coroutine.yield(); }</code> 的指令用 <code>onTrue</code> 綁定，它什麼時候會結束？', opts:['跑完一個循環就結束','放開按鈕時','只有被其他指令中斷或被取消時','5 秒後自動結束'], a:2,
   ex:'無限迴圈的指令不會自己結束，onTrue 也不會在放開時取消它。若想放開就停，改用 <code>whileTrue</code>。'},
 ]},
];

const LESSONS = {

/* ---------- 第 1 關 ---------- */
j1: [
 {title:'程式是什麼？', body:`
  <p>程式就是一連串給電腦的<b>指令</b>，電腦會<b>從上到下、一行一行</b>執行。</p>
  <p>FRC 機器人程式使用 <b>Java</b>。Java 有幾個一定要記住的規則：</p>
  <ul>
   <li>每一行「敘述」最後都要加分號 <code>;</code>，就像中文句子的句號。</li>
   <li>大小寫有差：<code>speed</code> 和 <code>Speed</code> 是兩個不同的東西。</li>
   <li>大括號 <code>{ }</code> 把程式碼包成一個「區塊」，一定要成對出現。</li>
   <li><code>//</code> 後面是<b>註解</b>，寫給人看的，電腦會忽略。</li>
  </ul>`,
  code:`public class Main {
  public static void main(String[] args) {
    // 這行會在畫面上印出文字
    System.out.println("Hello, FRC!");
  }
}`,
  tip:'現在先不用懂 public、static 是什麼，後面的關卡會一一解釋。先注意分號和大括號！'},

 {title:'變數：有名字的盒子', body:`
  <p><b>變數</b>就像一個貼了標籤的盒子，可以把資料放進去，之後用名字拿出來用。</p>
  <p>宣告變數的格式：</p>
  <p style="text-align:center;font-size:18px"><code>型別 名稱 = 初始值;</code></p>
  <p>「型別」決定盒子裡能放什麼東西。放錯型別，Java 會直接拒絕編譯——這其實是在保護你。</p>`,
  code:`int canId = 5;               // 整數
double speed = 0.5;          // 小數
boolean hasPiece = false;    // 真 / 假
String name = "Intake";      // 文字（注意 String 的 S 是大寫）

speed = 0.8;                 // 之後可以改變內容，不用再寫型別`},

 {title:'四個最常用的型別', body:`
  <table class="tbl">
   <tr><th>型別</th><th>存什麼</th><th>FRC 例子</th></tr>
   <tr><td><code>int</code></td><td>整數</td><td>CAN ID、按鈕編號、計數器</td></tr>
   <tr><td><code>double</code></td><td>小數</td><td>馬達輸出（-1.0 ~ 1.0）、角度、距離、速度</td></tr>
   <tr><td><code>boolean</code></td><td><code>true</code> / <code>false</code></td><td>感測器有沒有偵測到東西、手臂是否到位</td></tr>
   <tr><td><code>String</code></td><td>文字</td><td>指令名稱、儀表板上的標籤</td></tr>
  </table>
  <p>前三個是<b>基本型別</b>（小寫開頭）。<code>String</code> 其實是一個<b>類別</b>，所以大寫開頭，第 3 關會解釋差別。</p>`,
  think:{q:'要存「手臂目前角度 37.5 度」，該用哪個型別？', a:'<code>double</code>，因為有小數點。'}},

 {title:'運算與「整數除法」陷阱', body:`
  <p>數學運算子：<code>+</code> 加、<code>-</code> 減、<code>*</code> 乘、<code>/</code> 除、<code>%</code> 取餘數。</p>
  <p>⚠️ <b>最常見的陷阱</b>：兩個 <code>int</code> 相除，結果還是 <code>int</code>，小數直接被<b>捨去</b>（不是四捨五入）。</p>`,
  code:`int a = 7 / 2;         // 3     （整數除法）
double b = 7 / 2;      // 3.0   （先算出 3，再變成 3.0）
double c = 7.0 / 2;    // 3.5   （只要有一邊是小數就 OK）
int d = 7 % 2;         // 1     （7 除以 2 餘 1）

double gearRatio = 1.0 / 12;   // 齒輪比要寫 1.0，不然會變成 0！`,
  think:{q:'<code>10 % 3</code> 等於多少？<code>1 / 12</code> 呢？', a:'<code>10 % 3</code> = 1（10 除以 3 餘 1）。<code>1 / 12</code> = 0（整數除法），這是寫齒輪比時超常見的 bug。'}},

 {title:'更新變數的簡寫', body:`
  <p>程式裡常常需要「把變數改成原本的值再加一點」，Java 有一些簡寫：</p>`,
  code:`int count = 0;
count = count + 1;   // 完整寫法：count 變成 1
count += 1;          // 簡寫：count 變成 2
count++;             // 再簡寫（只能 +1）：count 變成 3

double speed = 1.0;
speed *= 0.5;        // speed = speed * 0.5 → 0.5
speed -= 0.1;        // 0.4`,
  tip:'程式裡的 = 不是「等於」，而是「把右邊的值放進左邊的盒子」。所以 count = count + 1 在數學上很奇怪，在程式裡完全合理。'},

 {title:'final 與常數', body:`
  <p>加上 <code>final</code> 的變數只能指定<b>一次</b>，之後不能再改。這種變數叫<b>常數</b>。</p>
  <p>FRC 隊伍通常會把所有常數集中放在 <code>Constants</code> 類別裡：CAN ID、齒輪比、PID 參數……</p>
  <p><b>命名慣例</b>：</p>
  <ul>
   <li>一般變數用 <b>小駝峰</b>：<code>armAngle</code>、<code>hasPiece</code></li>
   <li>常數用 <b>全大寫 + 底線</b>：<code>MAX_SPEED</code>、<code>INTAKE_CAN_ID</code></li>
  </ul>`,
  code:`public final class Constants {
  public static final int INTAKE_CAN_ID = 5;
  public static final double MAX_SPEED = 4.5;    // 公尺/秒
  public static final double ARM_GEAR_RATIO = 1.0 / 60;
}

// MAX_SPEED = 5.0;   ← 編譯錯誤！final 不能再改`,
  think:{q:'為什麼要把 CAN ID 寫成常數，而不是直接在程式裡寫數字 5？', a:'1. 名字比數字好懂（INTAKE_CAN_ID 比 5 清楚）。2. 換線路時只要改一個地方。3. final 防止程式不小心改到它。'}},

 {title:'印出東西來除錯', body:`
  <p><code>System.out.println(...)</code> 會把內容印到 Driver Station 的主控台，是最簡單的除錯工具。</p>
  <p>用 <code>+</code> 可以把文字和數字<b>串接</b>起來：</p>`,
  code:`double speed = 0.75;
System.out.println("目前速度：" + speed);   // 目前速度：0.75

System.out.println(1 + 2 + "3");   // "33"   先算 1+2=3，再接上 "3"
System.out.println("1" + 2 + 3);   // "123"  從文字開始，後面全都變成串接`,
  tip:'在比賽程式裡大量 println 會拖慢機器人。正式比賽時改用 SmartDashboard 或日誌（Logging）。'},
],

/* ---------- 第 2 關 ---------- */
j2: [
 {title:'比較運算子', body:`
  <p>比較兩個值，結果一定是 <code>boolean</code>（true 或 false）。</p>
  <table class="tbl">
   <tr><th>符號</th><th>意思</th><th>例子</th></tr>
   <tr><td><code>==</code></td><td>等於</td><td><code>count == 3</code></td></tr>
   <tr><td><code>!=</code></td><td>不等於</td><td><code>mode != 0</code></td></tr>
   <tr><td><code>&gt;</code> <code>&lt;</code></td><td>大於、小於</td><td><code>angle &gt; 90</code></td></tr>
   <tr><td><code>&gt;=</code> <code>&lt;=</code></td><td>大於等於、小於等於</td><td><code>speed &lt;= 1.0</code></td></tr>
  </table>
  <p>⚠️ <code>=</code> 是「指定」，<code>==</code> 才是「比較」，千萬別搞混！</p>`,
  code:`double angle = 95.0;
boolean tooHigh = angle > 90;    // true
boolean atZero  = angle == 0;    // false`},

 {title:'邏輯運算：且、或、不是', body:`
  <ul>
   <li><code>&amp;&amp;</code>（且 AND）：兩邊<b>都</b> true 才是 true</li>
   <li><code>||</code>（或 OR）：<b>任一邊</b> true 就是 true</li>
   <li><code>!</code>（不是 NOT）：把 true / false 反過來</li>
  </ul>
  <p>Java 會「短路」：<code>&amp;&amp;</code> 左邊已經是 false 時，右邊根本不會執行。</p>`,
  code:`boolean canShoot = hasPiece && shooterAtSpeed;   // 有球「且」轉速到了
boolean stop     = limitSwitch || overCurrent;    // 碰到極限開關「或」電流過大
boolean empty    = !hasPiece;                     // 「沒有」球`,
  think:{q:'<code>(5 &gt; 3) || (2 &gt; 9)</code> 的結果是？<code>!(5 &gt; 3)</code> 呢？', a:'第一個是 <code>true</code>（左邊成立就夠了）。第二個是 <code>false</code>（5 &gt; 3 是 true，取反變 false）。'}},

 {title:'if / else if / else', body:`
  <p>根據條件決定要不要執行某段程式。Java 會<b>由上往下</b>檢查，遇到第一個成立的就執行它，其餘全部跳過。</p>`,
  code:`if (speed > 1.0) {
  speed = 1.0;              // 太快就限制在 1.0
} else if (speed < -1.0) {
  speed = -1.0;             // 太慢（反轉太快）就限制在 -1.0
} else {
  // 在範圍內，什麼都不用做
}`,
  tip:'這種「把數值夾在範圍內」的動作叫 clamp。WPILib 已經幫你寫好：MathUtil.clamp(speed, -1.0, 1.0)。'},

 {title:'for 迴圈：重複固定次數', body:`
  <p><code>for</code> 的小括號裡有三個部分，用分號隔開：</p>
  <p style="text-align:center"><code>for (初始化; 條件; 每圈結束後做什麼)</code></p>
  <ol>
   <li>先執行一次「初始化」</li>
   <li>檢查「條件」，false 就結束迴圈</li>
   <li>執行大括號裡的內容</li>
   <li>執行「每圈結束後做什麼」，回到第 2 步</li>
  </ol>`,
  code:`for (int i = 0; i < 3; i++) {
  System.out.println("第 " + i + " 圈");
}
// 印出：第 0 圈、第 1 圈、第 2 圈（i = 3 時條件不成立，結束）`,
  think:{q:'<code>for (int i = 0; i &lt; 5; i += 2)</code> 會讓 i 依序是哪些值？', a:'0、2、4。i 變成 6 時 6 &lt; 5 不成立，迴圈結束。'}},

 {title:'while 迴圈：條件成立就一直做', body:`
  <p><code>while</code> 不知道要跑幾次，只要條件是 true 就繼續。</p>`,
  code:`int n = 10;
int count = 0;
while (n > 1) {
  n /= 2;       // 10 → 5 → 2 → 1
  count++;
}
// count = 3`,
  tip:'⚠️ 重要預告：在機器人程式裡，一般的 while 迴圈如果等很久（例如「while 手臂還沒到 90 度」），會讓整個機器人卡住！第 6 關會學到 Commands v3 用 coroutine.yield() 來解決這個問題。'},

 {title:'陣列與 for-each', body:`
  <p><b>陣列</b>是一排同型別的盒子，用 <code>[索引]</code> 存取，索引<b>從 0 開始</b>。</p>`,
  code:`double[] speeds = {0.2, 0.5, 0.8};
System.out.println(speeds[0]);       // 0.2
System.out.println(speeds.length);   // 3

// for-each：依序取出每一個元素
for (double s : speeds) {
  System.out.println(s);
}`,
  think:{q:'<code>speeds[3]</code> 會得到什麼？', a:'會發生錯誤（ArrayIndexOutOfBoundsException）。長度 3 的陣列，索引只有 0、1、2。'}},
],

/* ---------- 第 3 關 ---------- */
j3: [
 {title:'方法：把程式包起來重複使用', body:`
  <p><b>方法（method）</b>是一段有名字的程式，可以重複呼叫。格式：</p>
  <p style="text-align:center"><code>修飾詞 回傳型別 方法名稱(參數) { ... }</code></p>`,
  code:`public double clamp(double value, double min, double max) {
  if (value > max) return max;
  if (value < min) return min;
  return value;
}

double s = clamp(1.7, -1.0, 1.0);   // s = 1.0`,
  tip:'方法名稱通常用動詞開頭：getAngle()、setSpeed()、stop()、isAtGoal()。'},

 {title:'參數與回傳值', body:`
  <ul>
   <li><b>參數</b>：呼叫時傳進去的資料，寫在小括號裡。</li>
   <li><b>回傳值</b>：方法算完交回來的結果，用 <code>return</code>。</li>
   <li>不回傳任何東西的方法，回傳型別寫 <code>void</code>。</li>
   <li><code>return</code> 執行後方法<b>立刻結束</b>，後面的程式不會跑。</li>
  </ul>`,
  code:`int square(int x) {          // 參數 x，回傳 int
  return x * x;
}

void stop() {                // 不回傳東西
  motor.set(0);
}

boolean isTooHot() {         // 回傳 boolean 的方法常用 is / has 開頭
  return motor.getTemperature() > 80;
}`,
  think:{q:'<code>square(square(2))</code> 是多少？', a:'先算裡面 square(2) = 4，再算 square(4) = 16。'}},

 {title:'類別與物件', body:`
  <p><b>類別（class）</b>是設計圖，<b>物件（object）</b>是照設計圖做出來的東西。</p>
  <p>例如「手臂」這個類別描述了：手臂<b>有什麼</b>（欄位：馬達、角度）、手臂<b>能做什麼</b>（方法：舉起、停止）。</p>
  <p>用 <code>new</code> 根據設計圖建立一個真正的物件：</p>`,
  code:`public class Arm {
  // 欄位（field）：物件擁有的資料
  private double angle = 0;

  // 方法：物件能做的事
  public void raise() {
    angle += 5;
  }
  public double getAngle() {
    return angle;
  }
}

Arm arm = new Arm();   // 建立物件
arm.raise();           // 用「.」呼叫它的方法
arm.getAngle();        // 5.0`},

 {title:'建構子與 this', body:`
  <p><b>建構子（constructor）</b>是 <code>new</code> 的時候自動執行的特殊方法：</p>
  <ul>
   <li>名稱<b>和類別一模一樣</b></li>
   <li><b>沒有</b>回傳型別（連 void 都不寫）</li>
  </ul>
  <p><code>this</code> 代表「這個物件自己」，常用來區分欄位和同名的參數。</p>`,
  code:`public class Arm {
  private final SparkMax motor;
  private double angle;

  public Arm(int canId, double startAngle) {
    this.motor = new SparkMax(canId, MotorType.kBrushless);
    this.angle = startAngle;    // this.angle 是欄位，angle 是參數
  }
}

Arm arm = new Arm(7, 30.0);   // 執行建構子`,
  think:{q:'FRC 程式中，馬達物件通常在哪裡建立？', a:'在 Mechanism（或 v2 的 Subsystem）的<b>欄位或建構子</b>裡建立一次。不要在每個循環都 new 一個馬達！'}},

 {title:'public 與 private：封裝', body:`
  <ul>
   <li><code>public</code>：任何地方都能用</li>
   <li><code>private</code>：只有<b>這個類別內部</b>能用</li>
  </ul>
  <p>好習慣：<b>欄位設 private，透過 public 方法讓外部操作</b>。這叫<b>封裝</b>。</p>
  <p>為什麼？如果外面可以直接 <code>arm.motor.set(1.0)</code>，就沒辦法保證安全限制。只開放 <code>setSpeed()</code>，你就能在方法裡做檢查。</p>`,
  code:`public class Arm {
  private final SparkMax motor = new SparkMax(7, MotorType.kBrushless);

  public void setSpeed(double speed) {
    if (getAngle() > 120 && speed > 0) {
      speed = 0;   // 超過極限就不准再往上
    }
    motor.set(speed);
  }
}`},

 {title:'static：屬於類別本身', body:`
  <p>一般的欄位和方法屬於「每個物件」；加了 <code>static</code> 的則屬於「類別本身」，<b>不用 new 就能使用</b>。</p>`,
  code:`Math.abs(-3.2);              // 3.2  —— Math 類別的 static 方法
Math.max(0.5, 0.8);          // 0.8
Constants.MAX_SPEED;         // 不用 new Constants()

public static double deadband(double v) {
  return Math.abs(v) < 0.05 ? 0 : v;   // 搖桿死區
}`,
  tip:'上面用到的 「條件 ? A : B」 叫三元運算子：條件成立給 A，否則給 B。'},
],

/* ---------- 第 4 關 ---------- */
j4: [
 {title:'繼承：extends', body:`
  <p><b>繼承</b>讓一個類別「拿到」另一個類別已經寫好的功能，再加上自己的東西。</p>
  <p>在 Commands v3 中，你寫的每個機構都會 <code>extends Mechanism</code>，於是自動擁有 <code>run()</code>、<code>setDefaultCommand()</code> 等方法。</p>`,
  code:`public class Intake extends Mechanism {
  // Intake 自動擁有 Mechanism 的所有 public 方法
  // 再加上自己的：
  public boolean hasPiece() { ... }
}

intake.run(...);         // 來自 Mechanism
intake.hasPiece();       // 自己寫的`},

 {title:'@Override 與 super', body:`
  <ul>
   <li><code>@Override</code>：表示「我要改寫父類別的這個方法」。寫錯名字時編譯器會警告你。</li>
   <li><code>super</code>：呼叫父類別的版本（例如父類別的建構子）。</li>
  </ul>`,
  code:`public class Robot extends TimedRobot {
  @Override
  public void robotPeriodic() {
    // 每 20ms 被呼叫一次，改寫父類別的空方法
  }
}`},

 {title:'介面：一份能力合約', body:`
  <p><b>介面（interface）</b>只規定「要有哪些方法」，不管怎麼做。類別用 <code>implements</code> 來實作。</p>
  <p>其中只有<b>一個</b>抽象方法的介面叫<b>函式介面</b>，它們是 lambda 的基礎。Java 內建了很多：</p>
  <table class="tbl">
   <tr><th>介面</th><th>參數</th><th>回傳</th><th>呼叫方式</th></tr>
   <tr><td><code>Runnable</code></td><td>無</td><td>無</td><td><code>run()</code></td></tr>
   <tr><td><code>Supplier&lt;T&gt;</code></td><td>無</td><td>T</td><td><code>get()</code></td></tr>
   <tr><td><code>BooleanSupplier</code></td><td>無</td><td>boolean</td><td><code>getAsBoolean()</code></td></tr>
   <tr><td><code>DoubleSupplier</code></td><td>無</td><td>double</td><td><code>getAsDouble()</code></td></tr>
   <tr><td><code>Consumer&lt;T&gt;</code></td><td>T</td><td>無</td><td><code>accept(t)</code></td></tr>
  </table>
  <p><code>&lt;T&gt;</code> 叫<b>泛型</b>，代表「填入某個型別」，例如 <code>Supplier&lt;Integer&gt;</code> 是回傳 Integer 的 Supplier。</p>`},

 {title:'Lambda：沒有名字的函式', body:`
  <p>Lambda 讓你用很短的寫法產生一個函式介面的物件。</p>
  <p style="text-align:center;font-size:18px"><code>(參數) -&gt; 結果或程式區塊</code></p>`,
  code:`Runnable stop          = () -> motor.set(0);           // 沒參數、沒回傳
BooleanSupplier atTop  = () -> arm.getAngle() > 90;    // 沒參數、回傳 boolean
DoubleSupplier forward = () -> -controller.getLeftY(); // 回傳 double
Consumer<Double> set   = speed -> motor.set(speed);    // 一個參數

// 多行時用大括號，需要回傳就寫 return
Supplier<String> status = () -> {
  if (hasPiece()) return "有球";
  return "沒球";
};

atTop.getAsBoolean();   // 這時候才真正執行 arm.getAngle() > 90`,
  think:{q:'<code>Supplier&lt;Integer&gt; s = () -&gt; 5;</code> 執行這行時會印出什麼嗎？', a:'不會。lambda 只是「被存起來」，要呼叫 <code>s.get()</code> 時才執行並得到 5。'}},

 {title:'為什麼 FRC 這麼愛 Lambda？', body:`
  <p>因為機器人需要的常常是「<b>每次都重新讀取</b>的值」，而不是「現在這一刻的值」。</p>`,
  code:`// ❌ 錯誤：只在建立時讀一次搖桿，之後永遠是那個值
drive.joystickDrive(controller.getLeftY());

// ✅ 正確：傳入 lambda，指令每個循環呼叫它，拿到最新的搖桿值
drive.joystickDrive(() -> controller.getLeftY());`,
  think:{q:'Commands v3 的 <code>run(coroutine -&gt; { ... })</code> 裡面那一段是什麼？', a:'是一個 lambda！參數是 <code>coroutine</code>，大括號裡是指令要做的事。排程器之後才會執行它。'}},

 {title:'方法參考：::', body:`
  <p>如果 lambda 只是「呼叫某個現成的方法」，可以用 <code>::</code> 更簡短地寫：</p>`,
  code:`() -> this.stop()          ⟶   this::stop
() -> intake.hasPiece()    ⟶   intake::hasPiece
x -> Math.abs(x)           ⟶   Math::abs

new Trigger(intake::hasPiece)   // 等同 new Trigger(() -> intake.hasPiece())`,
  tip:'恭喜！到這裡你已經學完讀懂 Commands v3 所需的全部 Java 語法。'},
],

/* ---------- 第 5 關 ---------- */
v1: [
 {title:'機器人程式怎麼跑？', body:`
  <p>FRC 機器人程式是一個<b>每 20 毫秒（ms）重複一次</b>的循環，一秒 50 次。</p>
  <p>每一圈都要：讀感測器 → 決定每個馬達的輸出 → 送出 → 等下一圈。</p>
  <p>⚠️ 如果某段程式「卡住」超過 20ms（例如寫了 <code>while (手臂還沒到) { }</code>），整個機器人就會停擺：其他機構不會動、搖桿沒反應，Driver Station 會出現 <b>loop overrun</b> 警告。</p>
  <p>所以我們需要一個框架，讓「舉手臂」、「開底盤」、「吸球」這些動作<b>分散在很多圈裡一點一點做</b>，看起來就像同時進行。這就是<b>指令式架構（Command-based）</b>。</p>`},

 {title:'三個主角', body:`
  <table class="tbl">
   <tr><th>角色</th><th>是什麼</th><th>比喻</th></tr>
   <tr><td><b>Mechanism</b></td><td>機器上的一個機構（底盤、手臂、吸球器），包含它的馬達和感測器</td><td>工廠的一台機台</td></tr>
   <tr><td><b>Command</b></td><td>一個要做的動作（把手臂舉到 90 度、吸到球為止）</td><td>一張工單</td></tr>
   <tr><td><b>Scheduler</b></td><td>排程器：每圈推進所有正在執行的指令，處理衝突</td><td>現場領班</td></tr>
  </table>
  <p>關鍵規則：<b>一個 Mechanism 同一時間只能被一個 Command 使用</b>。指令要宣告它「需求（require）」哪些 Mechanism。</p>`},

 {title:'v2 和 v3 差在哪？', body:`
  <p>舊版（v2）要把一個動作拆成四個方法，自己管理狀態；v3 用 <b>coroutine（協程）</b>，可以<b>從上到下</b>一口氣寫完。</p>`,
  code:`// ===== v2：拆成四段 =====
class RaiseArm extends Command {
  public void initialize() { }
  public void execute()    { arm.setSpeed(0.5); }
  public boolean isFinished() { return arm.getAngle() >= 90; }
  public void end(boolean interrupted) { arm.setSpeed(0); }
}

// ===== v3：一段由上而下的程式 =====
public Command raise() {
  return run(coroutine -> {
    while (getAngle() < 90) {
      motor.set(0.5);
      coroutine.yield();     // 先暫停，下一圈再繼續
    }
    motor.set(0);
  }).named("Raise Arm");
}`,
  tip:'v3 的寫法讀起來就像一般的程式，複雜的流程（先做 A、等 1 秒、再做 B）也不用拆成狀態機。'},

 {title:'寫一個 Mechanism', body:`
  <p>建立一個類別，<code>extends Mechanism</code>，把硬體和讀取感測器的方法放進去：</p>`,
  code:`public class Intake extends Mechanism {
  private final SparkMax motor = new SparkMax(5, MotorType.kBrushless);
  private final DigitalInput sensor = new DigitalInput(0);

  public boolean hasPiece() {
    return !sensor.get();
  }

  // 下一頁：在這裡加入「指令工廠」方法
}`},

 {title:'用 run() 建立指令', body:`
  <p>在 Mechanism 裡呼叫 <code>run(...)</code> 就能建立一個指令，並且<b>自動需求這個 Mechanism</b>。</p>
  <p>這種「回傳 Command 的方法」叫做<b>指令工廠</b>：每呼叫一次，就產生一個新的指令物件。</p>`,
  code:`public Command grab() {
  return run(coroutine -> {
    while (!hasPiece()) {        // 還沒吸到球就一直轉
      motor.set(0.8);
      coroutine.yield();
    }
    motor.set(0);                // 吸到了，停下來
  }).named("Grab Piece");        // 指令結束
}

public Command eject() {
  return run(coroutine -> {
    motor.set(-1.0);
    coroutine.wait(Seconds.of(0.5));   // 反轉 0.5 秒
    motor.set(0);
  }).named("Eject");
}`,
  think:{q:'grab() 這個指令什麼時候結束？', a:'當 lambda 執行到最後一行（<code>motor.set(0)</code> 之後）就結束了。也就是吸到球時。'}},

 {title:'.named()：每個指令都要有名字', body:`
  <p>在 v3 中，建立指令的最後一步一定是 <code>.named("名稱")</code>，沒有它就不會產生 <code>Command</code>。</p>
  <p>名字會出現在儀表板、日誌、錯誤訊息裡。比賽後看日誌時，「Grab Piece 被 Eject 中斷」比「Command@3fa2 被中斷」好懂太多了。</p>
  <p><b>命名建議</b>：用「動作 + 對象」，必要時加參數：</p>`,
  code:`.named("Grab Piece")
.named("Arm To " + angle + " deg")
.named("Drive " + distance)`},

 {title:'不屬於單一 Mechanism 的指令', body:`
  <p>有些指令不屬於某個機構（例如自動程序的「總指揮」），或需要同時控制好幾個機構。這時用 <code>Command</code> 的靜態方法開始建立：</p>`,
  code:`// 不需求任何 Mechanism
Command auto = Command.noRequirements()
    .executing(coroutine -> {
      // ...
    })
    .named("My Auto");

// 同時需求兩個 Mechanism
Command handoff = Command.requiring(intake, shooter)
    .executing(coroutine -> {
      // 同時操作 intake 和 shooter 的馬達
    })
    .named("Handoff");`,
  tip:'mechanism.run(...) 其實就是 Command.requiring(this).executing(...) 的簡寫。'},
],

/* ---------- 第 6 關 ---------- */
v2: [
 {title:'Coroutine 是什麼？', body:`
  <p><b>Coroutine（協程）</b>是一種可以「<b>暫停</b>，之後再從同一個地方<b>繼續</b>」的函式。</p>
  <p>每個指令的 lambda 就是一個 coroutine。當你呼叫 <code>coroutine.yield()</code>，就是在說：</p>
  <p style="text-align:center;font-size:17px">「我這一圈做完了，<b>下一圈再從這裡繼續</b>。」</p>
  <p>排程器拿回控制權後，會去推進其他指令，然後讓機器人完成這一圈。</p>
  <pre class="code" style="font-size:13px">第 1 圈：[手臂] set(0.5) → yield ⏸   [底盤] 讀搖桿 → yield ⏸
第 2 圈：[手臂] ▶ 檢查角度 → set(0.5) → yield ⏸   [底盤] ▶ ...
第 3 圈：[手臂] ▶ 到 90 度了！→ set(0) → 結束 ✅   [底盤] ▶ ...</pre>`},

 {title:'基本模式：while + yield', body:`
  <p>絕大多數指令都長這樣：</p>`,
  code:`return run(coroutine -> {
  // 1. 開始時做一次的事（可省略）
  encoder.reset();

  // 2. 重複直到完成：每一圈都要 yield
  while (!完成條件) {
    motor.set(輸出);
    coroutine.yield();
  }

  // 3. 結束時做一次的事
  motor.set(0);
}).named("...");`,
  think:{q:'如果把 <code>coroutine.yield()</code> 拿掉會發生什麼事？', a:'while 會在同一圈內無限執行，永遠不把控制權還給排程器。感測器數值不會更新（因為還在同一圈），條件永遠不會成立 → 機器人整個卡死。'}},

 {title:'永遠不結束的指令', body:`
  <p>有些指令應該一直跑，直到被別人中斷，例如搖桿駕駛、讓飛輪保持轉速：</p>`,
  code:`public Command joystickDrive(DoubleSupplier forward, DoubleSupplier turn) {
  return run(coroutine -> {
    while (true) {
      arcadeDrive(forward.getAsDouble(), turn.getAsDouble());
      coroutine.yield();
    }
  }).named("Joystick Drive");
}`,
  tip:'注意這裡用 DoubleSupplier：每一圈都呼叫 getAsDouble() 拿到最新的搖桿值（第 4 關學過的！）。'},

 {title:'等待：wait 與 waitUntil', body:`
  <p>不用自己寫計時器的 while 迴圈，coroutine 已經幫你準備好了：</p>`,
  code:`coroutine.wait(Seconds.of(1.5));            // 等 1.5 秒
coroutine.waitUntil(() -> arm.atGoal());    // 等到條件成立

// 例：射球
return run(coroutine -> {
  flywheel.set(1.0);
  coroutine.waitUntil(() -> getRPM() > 5000);  // 等轉速到
  feeder.set(1.0);
  coroutine.wait(Seconds.of(0.3));             // 餵球 0.3 秒
  feeder.set(0);
  flywheel.set(0);
}).named("Shoot");`,
  think:{q:'waitUntil 裡面為什麼要放 lambda <code>() -&gt; ...</code>，不能直接寫 <code>getRPM() &gt; 5000</code>？', a:'直接寫只會算一次（例如當下是 false），之後永遠不會變。用 lambda，coroutine 每一圈都能重新檢查。'}},

 {title:'await：執行另一個指令並等它', body:`
  <p>在一個指令裡，可以用 <code>await</code> 執行<b>另一個指令</b>，等它結束再繼續往下。這就是 v3 組合指令的方式。</p>`,
  code:`Command.noRequirements().executing(co -> {
  co.await(intake.grab());       // 先吸球，等吸到
  co.await(arm.toAngle(90));     // 再舉手臂，等到位
  co.await(intake.eject());      // 最後吐出
}).named("Pick And Place");`,
  tip:'被 await 的子指令各自需求自己的 Mechanism，外層用 noRequirements() 就好。'},

 {title:'平行執行：awaitAll 與 awaitAny', body:`
  <table class="tbl">
   <tr><th>寫法</th><th>行為</th><th>v2 對應</th></tr>
   <tr><td><code>co.await(a); co.await(b);</code></td><td>先 a 再 b（依序）</td><td>sequence / andThen</td></tr>
   <tr><td><code>co.awaitAll(a, b)</code></td><td>同時開始，<b>全部</b>結束才繼續</td><td>parallel</td></tr>
   <tr><td><code>co.awaitAny(a, b)</code></td><td>同時開始，<b>任一個</b>結束就繼續（其他取消）</td><td>race</td></tr>
  </table>`,
  code:`// 手臂和升降機同時移動，都到位才繼續
co.awaitAll(arm.toScore(), elevator.toTop());

// 吸球最多 3 秒，吸不到也放棄
co.awaitAny(intake.grab(), Command.noRequirements()
    .executing(c -> c.wait(Seconds.of(3))).named("Timeout"));`,
  think:{q:'awaitAll 的兩個指令能不能需求同一個 Mechanism？', a:'不行。同一個 Mechanism 同時只能被一個指令使用，兩個會互相衝突。平行執行的指令必須控制<b>不同</b>的機構。'}},

 {title:'完整範例：自動程序', body:`
  <p>把學過的全部組合起來，自動程序讀起來就像一份流程圖：</p>`,
  code:`public Command scoreAuto() {
  return Command.noRequirements().executing(co -> {
    co.await(drive.driveDistance(Meters.of(2)));      // 1. 前進 2 公尺
    co.awaitAll(arm.toScore(), elevator.toTop());     // 2. 手臂與升降機就位
    co.await(intake.eject());                         // 3. 放置遊戲物件
    co.awaitAll(arm.stow(), elevator.toBottom());     // 4. 收回
    co.await(drive.driveDistance(Meters.of(-1)));     // 5. 倒退離開
  }).named("Score Auto");
}`},

 {title:'Coroutine 常見錯誤', body:`
  <ul>
   <li>❌ <b>迴圈裡忘了 yield</b> → 機器人卡死。</li>
   <li>❌ <b>使用 <code>Thread.sleep()</code></b> → 一樣會卡住整個機器人。要等待請用 <code>coroutine.wait()</code>。</li>
   <li>❌ <b>忘了 <code>.named()</code></b> → 拿不到 Command，編譯不過。</li>
   <li>❌ <b>在 lambda 外面讀感測器</b>，例如在 run() 之前先 <code>double start = getAngle();</code> → 這是在「建立指令時」讀的，不是「執行指令時」。要放進 lambda 裡。</li>
   <li>❌ <b>在 coroutine 裡使用別的 coroutine 物件</b> → 每個 lambda 只用自己拿到的那個 coroutine 參數。</li>
  </ul>`},
],

/* ---------- 第 7 關 ---------- */
v3: [
 {title:'為什麼需要「需求」？', body:`
  <p>想像「舉手臂」指令叫馬達 +0.5，同時「放下手臂」指令叫同一顆馬達 -0.5。每一圈輸出亂跳，手臂抖動，甚至損壞。</p>
  <p>所以每個指令都要宣告它<b>需求（require）</b>哪些 Mechanism。排程器保證：<b>同一個 Mechanism，同時只會有一個指令在用</b>。</p>
  <ul>
   <li><code>mechanism.run(...)</code>：自動需求該 mechanism</li>
   <li><code>Command.requiring(a, b)</code>：需求 a 和 b</li>
   <li><code>Command.noRequirements()</code>：不需求任何東西，永遠不會和別人衝突</li>
  </ul>`},

 {title:'衝突時誰贏？優先權', body:`
  <p>v3 的每個指令都有一個<b>優先權（priority）</b>數字，數字越大越重要。當新指令和正在跑的指令需求同一個 Mechanism：</p>
  <table class="tbl">
   <tr><th>新指令的優先權</th><th>結果</th></tr>
   <tr><td>比較高 或 <b>一樣</b></td><td>舊指令被<b>取消</b>，新指令開始</td></tr>
   <tr><td>比較低</td><td>新指令<b>不會被排程</b>，舊指令繼續</td></tr>
  </table>
  <p>大部分指令用預設優先權就好，所以「後按的按鈕」通常會贏。</p>`,
  think:{q:'比賽最後 20 秒，機器人正在執行「爬升」。駕駛不小心按到「吸球」按鈕（也需求同一個機構）。怎麼避免爬升被中斷？', a:'把爬升指令設成<b>較高</b>的優先權。吸球的優先權較低，就不會被排程，爬升不受影響。（設定優先權的方法名稱請查閱你所用 WPILib 版本的 API 文件。）'}},

 {title:'預設指令 Default Command', body:`
  <p>當一個 Mechanism <b>沒有被任何指令使用</b>時，排程器會自動執行它的<b>預設指令</b>。</p>
  <p>其他指令一開始，預設指令就被中斷；那個指令結束後，預設指令又會自動回來。</p>`,
  code:`// 底盤：沒事的時候就用搖桿開
drive.setDefaultCommand(
    drive.joystickDrive(() -> -controller.getLeftY(),
                        () -> -controller.getRightX()));

// 手臂：沒事的時候就停住（保持位置）
arm.setDefaultCommand(arm.hold());`,
  tip:'預設指令通常是「永遠不結束」的 while(true) 指令。如果它自己結束了，下一圈排程器又會重新啟動它。'},

 {title:'指令被取消時會發生什麼？', body:`
  <p>這是 v3 最需要注意的地方！</p>
  <p>當指令被取消（被別人中斷、按鈕放開等），它的 coroutine <b>直接停止，後面的程式碼都不會執行</b>。</p>`,
  code:`return run(coroutine -> {
  while (!hasPiece()) {
    motor.set(0.8);
    coroutine.yield();     // ← 若在這裡被取消……
  }
  motor.set(0);            // ← 這行永遠不會執行！
}).named("Grab");`,
  think:{q:'上面的指令如果被取消，馬達會怎樣？', a:'馬達會<b>停在最後一次 set 的 0.8</b>，繼續轉！（大部分馬達控制器會維持最後的輸出值。）'}},

 {title:'解決方法：讓馬達安全停下', body:`
  <p>兩種常見做法：</p>
  <ol>
   <li><b>用預設指令負責「停下」</b>：指令被取消後 Mechanism 空出來，預設指令接手，在第一圈就把馬達設為 0。這是最簡單可靠的做法。</li>
   <li><b>替指令註冊「取消時要做的事」</b>：v3 的 builder 有提供取消時的回呼（callback），可以在裡面停止馬達。詳細方法名稱請查閱 API 文件。</li>
  </ol>`,
  code:`public Command stop() {
  return run(coroutine -> {
    while (true) {
      motor.set(0);
      coroutine.yield();
    }
  }).named("Intake Idle");
}

// 在建構子或 Robot 中：
intake.setDefaultCommand(intake.stop());`},

 {title:'組合指令與需求', body:`
  <p>外層的「總指揮」指令（例如自動程序）用 <code>noRequirements()</code>，裡面 <code>await</code> 的子指令再各自需求自己的機構。</p>
  <p>這樣的好處：</p>
  <ul>
   <li>外層不會佔住所有機構，沒用到的機構還能跑預設指令。</li>
   <li>子指令之間的衝突依然由排程器處理。</li>
  </ul>
  <p>當外層指令被取消時，它正在 await 的子指令也會一起被取消。</p>`},
],

/* ---------- 第 8 關 ---------- */
v4: [
 {title:'Trigger：把條件和指令綁在一起', body:`
  <p><b>Trigger</b> 是一個「會變化的 boolean 條件」。你可以告訴它：條件改變時要排程什麼指令。</p>
  <p>手把上的每個按鈕都可以當成 Trigger，也可以用任何 <code>BooleanSupplier</code> 自己做一個：</p>`,
  code:`CommandXboxController controller = new CommandXboxController(0);

Trigger aButton  = controller.a();                 // A 鍵
Trigger hasPiece = new Trigger(intake::hasPiece);  // 感測器也能當 Trigger！`},

 {title:'onTrue 與 whileTrue', body:`
  <table class="tbl">
   <tr><th>綁定</th><th>什麼時候排程</th><th>什麼時候取消</th><th>適合</th></tr>
   <tr><td><code>onTrue</code></td><td>條件從 false 變 true 的那一刻</td><td>不會自動取消</td><td>按一下就做完的動作</td></tr>
   <tr><td><code>onFalse</code></td><td>條件從 true 變 false 的那一刻</td><td>不會自動取消</td><td>放開按鈕時做的事</td></tr>
   <tr><td><code>whileTrue</code></td><td>條件變 true 時</td><td>條件變 false 時</td><td>按住才動、放開就停</td></tr>
  </table>`,
  code:`controller.a().onTrue(intake.grab());          // 按一下，吸到球為止
controller.b().whileTrue(shooter.spinUp());    // 按住才轉
controller.x().onTrue(arm.toAngle(90));`,
  think:{q:'用 onTrue 綁定一個 while(true) 的指令，會發生什麼事？', a:'按一下之後它會一直跑，放開按鈕也不會停，直到被其他指令中斷。若想放開就停，要用 <code>whileTrue</code>。'}},

 {title:'組合 Trigger', body:`
  <p>Trigger 可以用邏輯組合，做出更精準的條件：</p>`,
  code:`// 按住右板機「且」有球時才射
controller.rightTrigger().and(hasPiece).onTrue(shooter.shoot());

// 吸到球時自動震動手把提醒駕駛
hasPiece.onTrue(rumble());

// 沒有球時才能吸
controller.a().and(hasPiece.negate()).onTrue(intake.grab());`},

 {title:'讓排程器跑起來', body:`
  <p>排程器必須<b>每一圈被呼叫一次</b>，所有 coroutine 才會從上次 yield 的地方繼續。把它放在 <code>robotPeriodic()</code>：</p>`,
  code:`public class Robot extends TimedRobot {
  @Override
  public void robotPeriodic() {
    Scheduler.getDefault().run();
  }
}`,
  tip:'忘了這一行是新手最常見的錯誤：程式完全沒錯誤訊息，但所有指令都不會動！'},

 {title:'完整的機器人程式', body:`
  <p>把所有東西組合在一起：</p>`,
  code:`public class Robot extends TimedRobot {
  private final Drivetrain drive = new Drivetrain();
  private final Intake intake = new Intake();
  private final Arm arm = new Arm();
  private final CommandXboxController controller = new CommandXboxController(0);

  public Robot() {
    // 預設指令
    drive.setDefaultCommand(drive.joystickDrive(
        () -> -controller.getLeftY(), () -> -controller.getRightX()));
    intake.setDefaultCommand(intake.stop());
    arm.setDefaultCommand(arm.hold());

    // 按鈕綁定
    controller.a().onTrue(intake.grab());
    controller.b().onTrue(intake.eject());
    controller.y().onTrue(arm.toAngle(90));
  }

  @Override
  public void robotPeriodic() {
    Scheduler.getDefault().run();
  }

  @Override
  public void autonomousInit() {
    Scheduler.getDefault().schedule(scoreAuto());
  }
}`},

 {title:'除錯檢查清單', body:`
  <p>指令沒反應或行為怪怪的？依序檢查：</p>
  <ol>
   <li>☐ <code>robotPeriodic()</code> 裡有呼叫 <code>Scheduler.getDefault().run()</code> 嗎？</li>
   <li>☐ 每個 while 迴圈裡都有 <code>coroutine.yield()</code> 嗎？</li>
   <li>☐ 指令需求的 Mechanism 對嗎？是不是被另一個優先權更高的指令佔住了？</li>
   <li>☐ 用 onTrue 還是 whileTrue？放開時該不該停？</li>
   <li>☐ 指令被取消時，馬達有沒有被安全停下（預設指令）？</li>
   <li>☐ 感測器讀取是寫在 lambda <b>裡面</b>嗎？</li>
   <li>☐ 查看儀表板上正在執行的指令名稱——這就是為什麼 <code>.named()</code> 很重要！</li>
  </ol>
  <p style="text-align:center;font-size:18px;margin-top:18px">🎓 準備好了嗎？開始最後一個測驗！</p>`},
],
};
