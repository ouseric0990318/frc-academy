/* =========================================================
   v2 擴充題庫：主線每關 +3 題、除錯 +8 題、程式實作 +4 題
   主線測驗每次從該關題庫隨機抽 5 題，所以題庫越大，重考越不會背答案
   ========================================================= */
(function(){
  const add = (id, qs) => CHAPTERS.find(c=>c.id===id).qs.push(...qs);

  add('j1', [
    {t:'predict', q:'這段程式會印出什麼？', code:'int x = 10;\nx += 5;\nx *= 2;\nSystem.out.println(x);', opts:['30','20','25','15'], a:0,
     ex:'<code>x += 5</code> 變 15，<code>x *= 2</code> 再變 <code>30</code>。複合指定運算子是「先算再存回去」。'},
    {t:'mc', q:'下面哪一個是<b>合法</b>的 Java 變數名稱？', opts:['<code>2ndMotor</code>','<code>motor-speed</code>','<code>motorSpeed</code>','<code>final</code>'], a:2,
     ex:'變數名稱不能用數字開頭、不能有 <code>-</code>、也不能是關鍵字。習慣用小駝峰：<code>motorSpeed</code>。'},
    {t:'predict', q:'這段程式會印出什麼？', code:'System.out.println(17 % 5);', opts:['3','2','3.4','12'], a:1,
     ex:'<code>%</code> 是取餘數：17 除以 5 商 3 餘 <code>2</code>。常用來判斷奇偶數（<code>n % 2 == 0</code>）。'},
  ]);
  add('j2', [
    {t:'predict', q:'count 最後是多少？', code:'int count = 0;\nfor (int i = 10; i > 0; i -= 3) {\n  count++;\n}\nSystem.out.println(count);', opts:['3','4','10','1'], a:1,
     ex:'i 依序是 10、7、4、1，共 4 次；下一次 i = -2 不再大於 0。'},
    {t:'predict', q:'r 的值是？', code:'boolean r = !(5 > 3) || (2 == 2);', opts:['true','false','編譯錯誤','2'], a:0,
     ex:'<code>!(5 &gt; 3)</code> 是 false，但 <code>||</code>（或）只要一邊是 true 結果就是 <code>true</code>。'},
    {t:'mc', q:'迴圈裡執行到 <code>break;</code> 會發生什麼事？', opts:['跳過這一次，直接進行下一次','立刻跳出最近的那一層迴圈','結束整個程式','回到迴圈第一次'], a:1,
     ex:'<code>break</code> 跳出迴圈；<code>continue</code> 才是「跳過這次、繼續下一次」。'},
  ]);
  add('j3', [
    {t:'mc', q:'方法宣告成 <code>static</code> 代表什麼？', opts:['這個方法不能被呼叫','它屬於類別本身，不用先 new 物件就能呼叫','它只能回傳整數','它的值不能改'], a:1,
     ex:'例如 <code>Math.abs(x)</code> 就是 static 方法，直接用類別名稱呼叫。'},
    {t:'predict', q:'這段程式會印出什麼？', code:'class Counter {\n  int n = 0;\n  void add() { n++; }\n}\n\nCounter c = new Counter();\nc.add();\nc.add();\nSystem.out.println(c.n);', opts:['0','1','2','編譯錯誤'], a:2,
     ex:'同一個物件 <code>c</code> 的欄位 <code>n</code> 被加了兩次，所以是 <code>2</code>。'},
    {t:'fill', q:'參數和欄位同名時，填入關鍵字指定「這個物件的欄位」：', code:'public Shooter(double speed) {\n  ____.speed = speed;\n}', ans:['this'],
     ex:'<code>this.speed</code> 是欄位，右邊的 <code>speed</code> 是參數。少了 this 就變成參數指定給自己，欄位不會改。'},
  ]);
  add('j4', [
    {t:'mc', q:'<code>Runnable r = () -&gt; System.out.println("hi");</code> 這一行執行後，什麼時候會印出 hi？', opts:['這一行執行時馬上印','呼叫 <code>r.run()</code> 的時候','程式結束時','永遠不會'], a:1,
     ex:'lambda 只是「把一段程式包起來」，要呼叫介面的方法（Runnable 是 <code>run()</code>）才會真的執行。v3 的指令也是同樣道理。'},
    {t:'fill', q:'<code>DoubleSupplier</code> 要取出數值，填入方法名：', code:'DoubleSupplier stick = () -> controller.getLeftY();\ndouble v = stick.____();', ans:['getAsDouble'],
     ex:'<code>DoubleSupplier</code> 用 <code>getAsDouble()</code>，<code>BooleanSupplier</code> 用 <code>getAsBoolean()</code>，<code>Supplier&lt;T&gt;</code> 用 <code>get()</code>。'},
    {t:'predict', q:'這段程式會印出什麼？', code:'Function<Integer, Integer> f = x -> x + 1;\nSystem.out.println(f.apply(f.apply(1)));', opts:['2','3','1','編譯錯誤'], a:1,
     ex:'內層 <code>f.apply(1)</code> = 2，外層 <code>f.apply(2)</code> = <code>3</code>。'},
  ]);
  add('v1', [
    {t:'mc', q:'宣告一個手臂機構，正確的寫法是？', opts:['<code>public class Arm extends Mechanism</code>','<code>public class Arm implements Command</code>','<code>public class Arm extends Command</code>','<code>public class Arm extends Robot</code>'], a:0,
     ex:'機構（硬體）繼承 <code>Mechanism</code>；指令則是由 Mechanism 的 <code>run()</code> 等工廠方法建立出來。'},
    {t:'mc', q:'在 Robot 建構子裡只寫了一行 <code>arm.raise();</code>（沒有綁按鈕、也沒有排程），手臂會動嗎？', opts:['會，開機就舉起','不會，這只是建立了一個 Command 物件，沒有被排程就不會執行','會，但只動一個循環','編譯錯誤'], a:1,
     ex:'建立指令 ≠ 執行指令。要交給排程器（綁 Trigger、設預設指令、或在其他指令裡 await）才會跑。'},
    {t:'mc', q:'<code>Command.requiring(intake, shooter)</code> 建立的指令代表什麼？', opts:['只需求 intake','同時佔用 intake 和 shooter，執行時會中斷正在用這兩個機構的指令','不需求任何機構','讓 intake 和 shooter 各跑一次'], a:1,
     ex:'一個指令控制了哪些機構的馬達，就要把它們都列進需求，排程器才能正確處理衝突。'},
  ]);
  add('v2', [
    {t:'fill', q:'填入方法名，讓指令等到「感測器偵測到物件」才往下：', code:'coroutine.____(() -> intake.hasPiece());', ans:['waitUntil'],
     ex:'<code>waitUntil(條件)</code> 每個循環檢查一次條件，期間會自動 yield，條件成立才繼續。'},
    {t:'mc', q:'一個指令正在 <code>coroutine.wait(Seconds.of(2))</code>，這 2 秒內機器人的其他指令還會運作嗎？', opts:['會，wait 期間一直把控制權交回排程器','不會，整台機器人暫停 2 秒','只有底盤會動','要看優先權'], a:0,
     ex:'wait 和 Thread.sleep 最大的差別：wait 是「這個指令先等一下」，其他指令照常執行。'},
    {t:'mc', q:'為什麼指令裡不能用 <code>Thread.sleep(1000)</code>？', opts:['因為 Java 沒有這個方法','它會讓整個機器人主循環停住 1 秒，所有指令和安全檢查都卡住','它只能用在 main 方法','它的單位是秒，太久了'], a:1,
     ex:'機器人程式每 20 ms 要跑一次主循環。sleep 會整個卡住，可能觸發 loop overrun 甚至馬達安全停止。要用 <code>coroutine.wait()</code>。'},
  ]);
  add('v3', [
    {t:'mc', q:'Intake 和 Shooter 是兩個不同的 Mechanism。同時排程「只需求 Intake」和「只需求 Shooter」的兩個指令，會怎樣？', opts:['後來的取消先來的','兩個同時執行，互不影響','兩個都被取消','只執行優先權高的'], a:1,
     ex:'只有「需求同一個 Mechanism」才會衝突。不同機構的指令可以同時跑。'},
    {t:'mc', q:'Mechanism 的預設指令通常寫成什麼樣子？', opts:['跑一次就結束的指令','不會自己結束的指令（例如 while(true) + yield 持續停住馬達或讀搖桿）','需求所有 Mechanism 的指令','用 Thread.sleep 等待的指令'], a:1,
     ex:'預設指令負責「沒人用的時候該做什麼」，所以通常持續執行，直到被其他指令中斷。'},
    {t:'mc', q:'shooter 沒有設定預設指令。一個讓飛輪轉動的指令被取消後，飛輪會？', opts:['自動停止','可能繼續以最後一次 set() 的輸出轉動','反轉','重新開機'], a:1,
     ex:'馬達控制器會保持最後收到的輸出。所以要給機構一個會停下馬達的預設指令，或在取消時處理。'},
  ]);
  add('v4', [
    {t:'mc', q:'<code>controller.a().onFalse(arm.stow())</code> 什麼時候排程 stow？', opts:['按下 A 的那一刻','放開 A 的那一刻','按住 A 的期間一直排程','從來不會'], a:1,
     ex:'<code>onFalse</code> 在條件從 true 變成 false（下降沿）時觸發一次，也就是放開按鈕時。'},
    {t:'fill', q:'讓「按住 B 時飛輪轉動，放開就取消」，填入方法名：', code:'controller.b().____(shooter.spinUp());', ans:['whileTrue'],
     ex:'<code>whileTrue</code>：條件為真時排程，變假時取消。'},
    {t:'mc', q:'<code>new Trigger(() -&gt; intake.hasPiece()).onTrue(leds.flashGreen())</code> 的效果是？', opts:['一直閃綠燈','感測器偵測到物件的那一刻，排程閃綠燈一次','放開按鈕時閃燈','編譯錯誤，Trigger 只能綁按鈕'], a:1,
     ex:'Trigger 可以綁任何 boolean 條件，不只按鈕。常用在感測器、比賽時間等自動提示。'},
  ]);

  DEBUG.push(
    {id:'d16', diff:'easy', topic:'Java', code:'String alliance = getAlliance();\nif (alliance == "Red") {\n  leds.setRed();\n}', q:'明明是紅色聯盟，燈卻常常沒變紅。為什麼？', opts:['getAlliance 錯了','字串要用 .equals() 比較內容，== 比較的是是不是同一個物件','要用 = 比較','"Red" 要寫成小寫'], a:1,
     ex:'改成 <code>"Red".equals(alliance)</code>。字串、物件比較內容一律用 equals。'},
    {id:'d17', diff:'easy', topic:'Java', code:'int[] ids = {11, 12, 13};\nfor (int i = 0; i <= ids.length; i++) {\n  System.out.println(ids[i]);\n}', q:'執行時會發生什麼事？', opts:['印出 11 12 13','印完 3 個後發生 ArrayIndexOutOfBoundsException','什麼都不印','編譯錯誤'], a:1,
     ex:'陣列索引是 0～length-1，條件要寫 <code>i &lt; ids.length</code>。'},
    {id:'d18', diff:'medium', topic:'Java', code:'int made = 3;\nint shots = 4;\ndouble rate = made / shots * 100;\nSystem.out.println(rate);', q:'命中率應該是 75，為什麼印出 0.0？', opts:['shots 是 0','made / shots 是整數除法，先得到 0 再乘 100','double 不能存百分比','println 印錯'], a:1,
     ex:'先轉成小數再除：<code>(double) made / shots * 100</code>。'},
    {id:'d19', diff:'medium', topic:'Java', code:'switch (level) {\n  case 1:\n    elevator.toLow();\n  case 2:\n    elevator.toMid();\n    break;\n  case 3:\n    elevator.toHigh();\n    break;\n}', q:'level 是 1 的時候，升降機最後停在哪？', opts:['低','中，因為 case 1 少了 break，會繼續往下執行 case 2','高','不會動'], a:1,
     ex:'沒有 break 的 case 會「貫穿」到下一個 case。每個 case 結尾記得 break，或改用 <code>case 1 -&gt;</code> 新寫法。'},
    {id:'d20', diff:'easy', topic:'v3', code:'public Robot() {\n  arm.raise();\n  intake.grab();\n}', q:'開機後手臂和 Intake 都沒動。為什麼？', opts:['馬達沒接','只建立了指令，沒有綁按鈕或排程，指令不會執行','raise 要先 grab','建構子不能寫程式'], a:1,
     ex:'要寫成 <code>controller.a().onTrue(arm.raise())</code> 之類的綁定，或在其他指令裡 <code>co.await(...)</code>。'},
    {id:'d21', diff:'medium', topic:'v3', code:'// intake.grab() 是 while (true) { roller.set(0.8); co.yield(); }\nCommand auto = Command.noRequirements().executing(co -> {\n  co.await(intake.grab());\n  co.await(arm.toScore());\n}).named("Auto");', q:'自動程序一直停在吸東西，手臂從來不舉起。為什麼？', opts:['arm 沒有需求','await 會等 grab 結束，但 grab 是無限迴圈、永遠不會結束','yield 太多','名稱重複'], a:1,
     ex:'await 的指令必須會結束。讓 grab 用 <code>while (!hasPiece())</code> 當條件，或改用 <code>awaitAny</code> 加上逾時。'},
    {id:'d22', diff:'medium', topic:'延伸', code:'double x = controller.getLeftY();\nif (Math.abs(x) > 0.05) {\n  x = 0;\n}\ndrive.arcadeDrive(x, turn);', q:'加了搖桿死區（deadband）之後，底盤完全推不動。為什麼？', opts:['0.05 太大','條件寫反了：應該是「小於 0.05 才歸零」，現在是把正常的推桿都歸零','arcadeDrive 參數錯','getLeftY 要加負號'], a:1,
     ex:'死區是把「很接近 0 的雜訊」歸零：<code>if (Math.abs(x) &lt; 0.05) x = 0;</code>。'},
    {id:'d23', diff:'hard', topic:'延伸', code:'double angleDeg = arm.getAngleDegrees();\ndouble gravity = kG * Math.cos(angleDeg);\nmotor.setVoltage(pidOut + gravity);', q:'手臂的重力補償時大時小，完全不準。為什麼？', opts:['kG 太小','Math.cos 吃的是弧度，這裡傳入角度（degree）','setVoltage 不能加法','pidOut 要乘 2'], a:1,
     ex:'改成 <code>Math.cos(Math.toRadians(angleDeg))</code>。Java 的三角函數一律用弧度。'}
  );

  CODE_EX.push(
    { id:'c-deadband', cat:'Java 基礎', diff:'easy', title:'搖桿死區',
      task:'完成 <code>applyDeadband</code>：如果 <code>x</code> 的絕對值<b>小於 0.1</b>，回傳 <code>0.0</code>；否則原封不動回傳 <code>x</code>。',
      starter:'public static double applyDeadband(double x) {\n    // 在這裡寫\n}\n',
      checks:[
        {re:/if\s*\(\s*Math\.abs\s*\(\s*x\s*\)\s*<\s*0?\.1\s*\)/, msg:'需要用 if (Math.abs(x) < 0.1) 判斷'},
        {re:/return\s+0(\.0)?\s*;/, msg:'在死區內要 return 0.0;'},
        {re:/return\s+x\s*;/, msg:'死區外要 return x;'}],
      forbid:[{fn:plain=>/if\s*\(\s*Math\.abs\s*\(\s*x\s*\)\s*<\s*0?\.1\s*\)\s*\{?\s*return\s+x\s*;/.test(plain), msg:'判斷寫反了：絕對值小於 0.1 時要回傳 0'}],
      hint:'Math.abs(x) 會把負數變正數，所以 -0.05 和 0.05 都會被歸零。',
      answer:'public static double applyDeadband(double x) {\n    if (Math.abs(x) < 0.1) {\n        return 0.0;\n    }\n    return x;\n}\n'},
    { id:'c-countdown', cat:'Java 基礎', diff:'easy', title:'自動倒數',
      task:'用 <code>while</code> 迴圈從 5 倒數到 1，每次印出目前的數字（5、4、3、2、1）。變數名稱用 <code>n</code>。',
      starter:'public class Main {\n    public static void main(String[] args) {\n        // 在這裡寫\n    }\n}\n',
      checks:[
        {re:/int\s+n\s*=\s*5\s*;/, msg:'需要 int n = 5;'},
        {re:/while\s*\(\s*n\s*(>=\s*1|>\s*0)\s*\)/, msg:'需要 while (n >= 1) 或 while (n > 0)'},
        {re:/System\.out\.println\s*\(\s*n\s*\)\s*;/, msg:'迴圈裡要 System.out.println(n);'},
        {re:/n\s*(--|-=\s*1)\s*;|n\s*=\s*n\s*-\s*1\s*;/, msg:'每次要讓 n 減 1（n--;），不然會無限迴圈'}],
      hint:'先印再減：println(n); 然後 n--;',
      answer:'public class Main {\n    public static void main(String[] args) {\n        int n = 5;\n        while (n >= 1) {\n            System.out.println(n);\n            n--;\n        }\n    }\n}\n'},
    { id:'c-equals', cat:'Java 基礎', diff:'easy', title:'判斷聯盟顏色',
      task:'完成 <code>isRed</code>：<code>alliance</code> 是 <code>"Red"</code> 時回傳 <code>true</code>，否則 <code>false</code>。要用正確的方式比較字串。',
      starter:'public static boolean isRed(String alliance) {\n    // 在這裡寫\n}\n',
      checks:[
        {re:/return\s+("Red"\s*\.\s*equals\s*\(\s*alliance\s*\)|alliance\s*\.\s*equals\s*\(\s*"Red"\s*\))\s*;|if\s*\(\s*("Red"\s*\.\s*equals\s*\(\s*alliance\s*\)|alliance\s*\.\s*equals\s*\(\s*"Red"\s*\))\s*\)/, msg:'需要用 .equals("Red") 比較字串內容'}],
      forbid:[{re:/==\s*"Red"|"Red"\s*==/, msg:'字串不能用 == 比較內容，要用 equals'}],
      hint:'"Red".equals(alliance) 還有一個好處：alliance 是 null 也不會出錯。',
      answer:'public static boolean isRed(String alliance) {\n    return "Red".equals(alliance);\n}\n'},
    { id:'c-maxcurrent', cat:'Java 基礎', diff:'medium', title:'找出最大電流',
      task:'用迴圈找出 <code>currents</code> 裡最大的值，存在 <code>double max</code>，最後印出 <code>max</code>。',
      starter:'public class Main {\n    public static void main(String[] args) {\n        double[] currents = {12.5, 30.2, 18.0, 41.7, 25.3};\n        double max = currents[0];\n        // 在這裡寫\n    }\n}\n',
      checks:[
        {re:/for\s*\(\s*double\s+(\w+)\s*:\s*currents\s*\)|for\s*\(\s*int\s+\w+\s*=\s*[01]\s*;\s*\w+\s*<\s*currents\.length/, msg:'需要用 for 迴圈走過 currents'},
        {re:/if\s*\(\s*(\w+(\[\w+\])?)\s*>\s*max\s*\)|if\s*\(\s*max\s*<\s*(\w+(\[\w+\])?)\s*\)/, msg:'需要判斷目前的值是否比 max 大'},
        {re:/max\s*=\s*\w+(\[\w+\])?\s*;/, msg:'比較大就要更新 max'},
        {re:/System\.out\.println\s*\(\s*max\s*\)\s*;/, msg:'最後要 System.out.println(max);'}],
      hint:'先假設第一個最大，再一個一個比，遇到更大的就換掉。',
      answer:'public class Main {\n    public static void main(String[] args) {\n        double[] currents = {12.5, 30.2, 18.0, 41.7, 25.3};\n        double max = currents[0];\n        for (double c : currents) {\n            if (c > max) {\n                max = c;\n            }\n        }\n        System.out.println(max);\n    }\n}\n'}
  );
})();
