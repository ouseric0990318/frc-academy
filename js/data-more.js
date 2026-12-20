/* =========================================================
   v3 擴充：延伸課程 +9 門
   level：入門／進階／高階，測驗每題 XP 依序是 15／30／60
   程式碼裡有 main 的範例，課文頁會出現「執行看看」按鈕
   ========================================================= */
const main_ = (body, pre='') => `${pre}public class Main {\n  public static void main(String[] args) {\n${body.trim().split('\n').map(l=>l?'    '+l:l).join('\n')}\n  }\n}`;

ELECTIVES.push(
/* ---------------- 集合 ---------------- */
{ id:'e-coll', icon:'📦', title:'List、Map 與集合', level:'入門', mins:20,
  desc:'陣列長度固定，機器人的資料常常不固定。學會用 List、Map、Set 整理自動程序、CAN ID 和調參表。',
  lessons:[
  {title:'ArrayList：會長大的陣列', body:`
   <p>陣列 <code>int[]</code> 建立後長度就固定了。<code>List</code> 可以隨時加、刪，是 Java 最常用的集合。</p>
   <ul><li><code>add(x)</code> 加到最後、<code>get(i)</code> 取第 i 個、<code>size()</code> 數量</li>
   <li>角括號裡是「裝什麼」。只能放物件型別，所以 int 要寫成 <code>Integer</code>、double 寫成 <code>Double</code></li></ul>`,
   code:main_(`List<String> autoSteps = new ArrayList<>();
autoSteps.add("開 2 公尺");
autoSteps.add("射球");
autoSteps.add(1, "瞄準");   // 插在索引 1
System.out.println(autoSteps.size());
for (String step : autoSteps) {
  System.out.println(step);
}`,'import java.util.*;\n\n'),
   think:{q:'陣列用 <code>.length</code>、String 用 <code>.length()</code>、List 用什麼？', a:'<code>.size()</code>。三個長得不一樣，寫錯時編譯器會直接告訴你找不到。'}},
  {title:'Map：用名字查資料', body:`
   <p><code>Map&lt;鍵, 值&gt;</code> 像字典：給它一個鍵，它還你一個值。適合「裝置名稱 → CAN ID」「高度名稱 → 公尺」。</p>
   <p>查不到時 <code>get()</code> 會回傳 <code>null</code>，直接拿去計算會出錯，所以常用 <code>getOrDefault(鍵, 預設值)</code>。</p>`,
   code:main_(`Map<String, Integer> canIds = new HashMap<>();
canIds.put("drive", 1);
canIds.put("intake", 5);
System.out.println(canIds.get("intake"));
System.out.println(canIds.getOrDefault("climber", -1));
for (Map.Entry<String, Integer> e : canIds.entrySet()) {
  System.out.println(e.getKey() + " = " + e.getValue());
}`,'import java.util.*;\n\n'),
   tip:'HashMap 不保證順序。要照放進去的順序用 <code>LinkedHashMap</code>，要照大小排序用 <code>TreeMap</code>。'},
  {title:'Set 與 Deque', body:`
   <p><b>Set</b> 不收重複的東西，<code>add()</code> 回傳 false 就表示「已經有了」——拿來檢查 CAN ID 有沒有重複剛剛好。</p>
   <p><b>Deque</b> 兩端都能進出：<code>addLast</code> 排隊、<code>pollFirst</code> 取出最前面的。記錄「最近 5 筆感測器數值」就用它。</p>`,
   code:main_(`int[] ids = {1, 2, 5, 2};
Set<Integer> seen = new HashSet<>();
for (int id : ids) {
  if (!seen.add(id)) System.out.println("重複的 ID：" + id);
}
Deque<Double> recent = new ArrayDeque<>();
for (double v : new double[]{1.0, 1.2, 9.9, 1.1}) {
  recent.addLast(v);
  if (recent.size() > 3) recent.pollFirst();
}
System.out.println(recent);`,'import java.util.*;\n\n')},
  {title:'一邊走訪一邊刪，會出事', body:`
   <p>for-each 走訪 List 的時候刪掉裡面的東西，會丟出 <code>ConcurrentModificationException</code>。要刪就用 <code>removeIf(條件)</code>。</p>
   <p>執行下面的程式，再把註解的那段打開想想看會怎樣。</p>`,
   code:main_(`List<Integer> shots = new ArrayList<>(List.of(90, 12, 88, 5));
// for (int s : shots) if (s < 50) shots.remove(Integer.valueOf(s));  // 會出錯
shots.removeIf(s -> s < 50);
System.out.println(shots);
Collections.sort(shots);
System.out.println(shots);`,'import java.util.*;\n\n'),
   think:{q:'<code>List&lt;Integer&gt;</code> 的 <code>remove(5)</code> 是刪掉「5」還是「第 5 個」？', a:'是刪掉<b>索引 5</b> 的元素。要刪掉數值 5 得寫 <code>remove(Integer.valueOf(5))</code>。'}},
  ],
  qs:[
   {t:'mc', q:'事先不知道會有幾個自動步驟，最適合用什麼存？', opts:['<code>String[]</code>','<code>ArrayList&lt;String&gt;</code>','<code>String</code>','<code>boolean</code>'], a:1, ex:'List 可以隨時增加，陣列長度固定。'},
   {t:'predict', q:'印出什麼？', code:'Map<String, Integer> m = new HashMap<>();\nm.put("arm", 3);\nm.put("arm", 7);\nSystem.out.println(m.size() + " " + m.get("arm"));', opts:['2 3','1 7','1 3','2 7'], a:1, ex:'同一個鍵放兩次，後面的會蓋掉前面的。'},
   {t:'fill', q:'填入方法：找不到 "climber" 時回傳 -1：', code:'int id = canIds.____("climber", -1);', ans:['getOrDefault'], ex:'<code>get()</code> 找不到會回傳 null，放進 int 會出現 NullPointerException。'},
   {t:'mc', q:'<code>Set.add(x)</code> 回傳 false 代表什麼？', opts:['x 已經在裡面了','Set 滿了','x 是 null','加入成功'], a:0, ex:'Set 不收重複的元素。'},
   {t:'mc', q:'走訪 List 時要刪掉不合格的元素，正確做法是？', opts:['在 for-each 裡呼叫 remove','用 <code>removeIf(條件)</code>','把元素設成 0','重新開機'], a:1, ex:'在 for-each 裡增刪會丟出 ConcurrentModificationException。'},
  ]},

/* ---------------- 字串與例外 ---------------- */
{ id:'e-text', icon:'🔤', title:'字串、格式化與例外', level:'入門', mins:20,
  desc:'把數字變成好讀的訊息，處理格式錯誤的輸入，看懂紅色的錯誤堆疊。',
  lessons:[
  {title:'常用的字串方法', body:`
   <p>String 是不可變的：每個方法都<b>回傳新字串</b>，不會改原本那個。</p>
   <ul><li><code>substring(a, b)</code>：取索引 a 到 b-1</li><li><code>split(",")</code>：切成陣列</li><li><code>trim()</code>：去掉頭尾空白</li><li><code>contains / startsWith / indexOf</code>：搜尋</li></ul>`,
   code:main_(`String msg = "  Red,8585,12.4 ";
msg.trim();                       // 沒有接住結果，等於沒做
System.out.println("[" + msg + "]");
msg = msg.trim();
String[] parts = msg.split(",");
System.out.println(parts.length + " " + parts[1]);
System.out.println(msg.substring(0, 3).toUpperCase());`)},
  {title:'String.format：控制小數位數', body:`
   <p><code>%d</code> 整數、<code>%f</code> 小數、<code>%s</code> 任何東西、<code>%n</code> 換行。<code>%.2f</code> 是小數兩位，<code>%05d</code> 是補零到 5 位。</p>
   <p>型別要對：把 double 給 <code>%d</code> 會在<b>執行時</b>丟出例外，編譯器不會提醒你。</p>`,
   code:main_(`double volts = 12.3456;
int id = 7;
System.out.println(String.format("馬達 %02d：%.1f V", id, volts));
System.out.printf("%-8s|%6.2f|%n", "Intake", 0.8);`)},
  {title:'例外：出錯時發生什麼事', body:`
   <p>程式遇到做不下去的事會<b>丟出例外</b>，一路往外傳；沒有人接住，機器人程式就會重開，比賽中大約失去好幾秒。</p>
   <p>用 <code>try / catch</code> 接住預期會發生的錯誤，並給一個安全的替代值。</p>`,
   code:main_(`String fromDashboard = "0.8x";
double speed;
try {
  speed = Double.parseDouble(fromDashboard);
} catch (NumberFormatException e) {
  System.out.println("看不懂：" + e.getMessage());
  speed = 0;
}
System.out.println("使用 " + speed);`),
   tip:'不要寫空的 <code>catch (Exception e) { }</code>。錯誤會被藏起來，之後更難找。'},
  {title:'看懂錯誤訊息', body:`
   <p>錯誤堆疊從上往下看：第一行是<b>例外的種類與原因</b>，接著找<b>第一個屬於你們隊程式</b>的檔名與行號。</p>
   <table class="tbl"><tr><th>例外</th><th>常見原因</th></tr>
   <tr><td><code>NullPointerException</code></td><td>物件還沒 new 就使用</td></tr>
   <tr><td><code>ArrayIndexOutOfBoundsException</code></td><td>迴圈多跑一次（<code>&lt;=</code> length）</td></tr>
   <tr><td><code>ArithmeticException</code></td><td>整數除以 0</td></tr>
   <tr><td><code>NumberFormatException</code></td><td>文字轉數字失敗</td></tr></table>`,
   code:`Exception in thread "main" java.lang.NullPointerException
    at com.team8585.robot.Intake.grab(Intake.java:42)   ← 從這裡開始看
    at com.team8585.robot.Robot.<init>(Robot.java:18)`},
  ],
  qs:[
   {t:'predict', q:'印出什麼？', code:'String s = "intake";\ns.toUpperCase();\nSystem.out.println(s);', opts:['INTAKE','intake','Intake','編譯錯誤'], a:1, ex:'String 不會被改變，要寫 <code>s = s.toUpperCase();</code>。'},
   {t:'fill', q:'填入格式，讓 12.3456 變成 "12.35"：', code:'String.format("____", 12.3456)', ans:['%.2f'], ex:'<code>%.2f</code>：小數點後兩位，會四捨五入。'},
   {t:'mc', q:'<code>String.format("%d", 0.5)</code> 會怎樣？', opts:['得到 "0"','得到 "0.5"','執行時丟出例外','編譯錯誤'], a:2, ex:'%d 只收整數，這種錯誤要執行到才會發現。'},
   {t:'mc', q:'錯誤堆疊有 20 行，應該先看哪裡？', opts:['最後一行','第一行的原因，和第一個屬於自己程式的檔名行號','隨便挑一行','直接重開機'], a:1, ex:'第一行說「發生什麼」，自己程式的那一行說「在哪裡」。'},
   {t:'predict', q:'印出什麼？', code:'String[] p = "3,15,27".split(",");\nSystem.out.println(p[0] + p[1]);', opts:['18','315','3,15','編譯錯誤'], a:1, ex:'切出來還是文字，+ 是接起來。要相加得先 <code>Integer.parseInt</code>。'},
  ]},

/* ---------------- enum / record ---------------- */
{ id:'e-state', icon:'🚦', title:'enum、record 與狀態', level:'進階', mins:20,
  desc:'用 enum 取代到處散落的數字和字串，用 record 把一組資料綁在一起。',
  lessons:[
  {title:'為什麼要用 enum', body:`
   <p>用 <code>1、2、3</code> 或 <code>"high"</code> 代表高度，打錯字編譯器不會發現。<code>enum</code> 把所有可能的值列出來，寫錯就無法編譯。</p>
   <p>enum 可以有欄位和建構子，把「名稱」和「數值」綁在一起：</p>`,
   code:main_(`for (Level lv : Level.values()) {
  System.out.println(lv + " → " + lv.meters + " m");
}
Level target = Level.valueOf("MID");
System.out.println(target == Level.MID);`,`enum Level {
  LOW(0.3), MID(0.8), HIGH(1.5);

  final double meters;
  Level(double meters) { this.meters = meters; }
}

`),
   tip:'enum 的常數全程式只有一份，所以可以放心用 <code>==</code> 比較。'},
  {title:'switch 搭配 enum', body:`
   <p>新式 <code>switch</code> 用箭頭 <code>-&gt;</code>，不會掉到下一個 case，還能直接算出一個值。漏寫任何一個常數，編譯器會提醒你。</p>`,
   code:main_(`State s = State.HOLDING;
String color = switch (s) {
  case EMPTY -> "紅";
  case INTAKING -> "黃";
  case HOLDING -> "綠";
};
System.out.println("LED：" + color);`,`enum State { EMPTY, INTAKING, HOLDING }

`),
   think:{q:'之後新增一個狀態 <code>SHOOTING</code>，這個 switch 會怎樣？', a:'編譯失敗，告訴你少處理 SHOOTING。這是好事：比賽前就會發現，而不是比賽中。'}},
  {title:'record：一行定義一組資料', body:`
   <p><code>record</code> 適合「只是裝資料」的類別。一行就有建構子、讀取方法、<code>equals</code> 和 <code>toString</code>，而且內容不能改。</p>`,
   code:main_(`Setpoint a = new Setpoint(1.2, 45);
Setpoint b = new Setpoint(1.2, 45);
System.out.println(a);
System.out.println(a.height() + " " + a.equals(b));`,`record Setpoint(double height, double angle) { }

`)},
  {title:'狀態轉換表', body:`
   <p>「現在是什麼狀態＋發生什麼事 → 下一個狀態」就是<b>狀態機</b>。先在白板上畫圓圈和箭頭，再寫成程式，會比一堆 <code>boolean</code> 清楚很多。</p>`,
   code:main_(`State s = State.EMPTY;
s = next(s, true, false);
System.out.println(s);
s = next(s, true, true);
System.out.println(s);`,`enum State { EMPTY, INTAKING, HOLDING }

`).replace('  public static void main',`  static State next(State now, boolean button, boolean sensor) {
    return switch (now) {
      case EMPTY -> button ? State.INTAKING : State.EMPTY;
      case INTAKING -> sensor ? State.HOLDING : button ? State.INTAKING : State.EMPTY;
      case HOLDING -> sensor ? State.HOLDING : State.EMPTY;
    };
  }

  public static void main`)},
  ],
  qs:[
   {t:'mc', q:'用 enum 代替字串表示升降機高度，最大的好處是？', opts:['執行比較快','打錯字時編譯就會失敗','可以存小數','不用寫 switch'], a:1, ex:'字串打錯字要到執行才發現，enum 在編譯時就擋下來。'},
   {t:'predict', q:'印出什麼？', code:'enum Gear { LOW, HIGH }\n\nSystem.out.println(Gear.HIGH.ordinal());', opts:['HIGH','1','2','0'], a:1, ex:'ordinal 是宣告順序，從 0 開始。不過程式邏輯別依賴它，順序一改就壞了。'},
   {t:'mc', q:'<code>record Point(double x, double y) { }</code> 要怎麼讀 x？', opts:['<code>p.getX()</code>','<code>p.x()</code>','<code>p[0]</code>','<code>Point.x</code>'], a:1, ex:'record 的讀取方法和欄位同名，沒有 get。'},
   {t:'mc', q:'箭頭式 switch 和冒號式最大的差別是？', opts:['箭頭式不會掉到下一個 case','箭頭式只能用數字','冒號式比較新','沒有差別'], a:0, ex:'冒號式忘記 break 會繼續執行下一個 case。'},
   {t:'mc', q:'程式裡有 <code>isIntaking</code>、<code>isHolding</code>、<code>isShooting</code> 三個 boolean，有什麼風險？', opts:['記憶體不夠','可能同時是 true，出現不合理的組合','boolean 不能超過兩個','沒有風險'], a:1, ex:'三個 boolean 有 8 種組合，合理的只有幾種。一個 enum 變數一次只會是一個狀態。'},
  ]},

/* ---------------- 介面 ---------------- */
{ id:'e-oop', icon:'🧱', title:'介面與可替換的硬體', level:'進階', mins:25,
  desc:'讓同一份機構程式，不改一行就能換馬達、跑模擬、在沒有機器人的時候測試。',
  lessons:[
  {title:'問題：程式和硬體黏在一起', body:`
   <p>Intake 裡直接 <code>new SparkMax(...)</code>，沒有機器人就不能測。換成別牌馬達時，整個類別都要改。</p>
   <p>解法：先定義「Intake 需要馬達做什麼」，這份約定就是<b>介面</b>。</p>`,
   code:`public interface RollerIO {
  void setSpeed(double speed);
  double getCurrent();
}`},
  {title:'兩份實作：真的和假的', body:`
   <p>真的機器人用 <code>SparkRoller</code>，測試時用 <code>FakeRoller</code>。Intake 只認得 <code>RollerIO</code>，不知道也不在乎是哪一種——這叫<b>多型</b>。</p>`,
   code:main_(`FakeRoller fake = new FakeRoller();
Intake intake = new Intake(fake);
intake.update();
System.out.println(fake.speed);
fake.current = 45;            // 假裝吸到球，電流變大
intake.update();
System.out.println(fake.speed);`,`interface RollerIO {
  void setSpeed(double speed);
  double getCurrent();
}

class FakeRoller implements RollerIO {
  double speed, current;
  public void setSpeed(double s) { speed = s; }
  public double getCurrent() { return current; }
}

class Intake {
  private final RollerIO roller;
  Intake(RollerIO roller) { this.roller = roller; }
  void update() { roller.setSpeed(roller.getCurrent() > 30 ? 0 : 0.8); }
}

`),
   tip:'這個網站的測試也是這樣做的：你的程式用的是模擬馬達，所以不用接機器人就能檢查輸出。'},
  {title:'從建構子傳進去', body:`
   <p>Intake 不自己 new 硬體，而是從建構子收進來（依賴注入）。由 <code>Robot</code> 決定現在要用哪一種：</p>`,
   code:`public Robot() {
  RollerIO io = isReal() ? new SparkRoller(5) : new FakeRoller();
  intake = new Intake(io);
}`,
   think:{q:'為什麼不要在 Intake 裡寫 <code>if (isReal())</code>？', a:'每多一種硬體，Intake 就多一個分支。判斷只放在 Robot 一個地方，機構的程式才會乾淨。'}},
  {title:'介面還是繼承？', body:`
   <ul><li><b>extends</b>：「是一種」。Intake <b>是一種</b> Mechanism。只能有一個父類別。</li>
   <li><b>implements</b>：「做得到」。SparkRoller <b>做得到</b> RollerIO 要求的事。可以有很多個。</li></ul>
   <p>不確定的時候，優先用介面加上「把別的物件當欄位」，比層層繼承好改。</p>`},
  ],
  qs:[
   {t:'mc', q:'Intake 的欄位型別寫成介面 <code>RollerIO</code> 有什麼好處？', opts:['馬達會轉比較快','可以換成不同的實作而不用改 Intake','不用寫建構子','可以省電'], a:1, ex:'Intake 只依賴約定，不依賴特定硬體。'},
   {t:'mc', q:'類別 <code>implements</code> 一個介面，但少寫了其中一個方法，會怎樣？', opts:['執行時那個方法沒反應','編譯錯誤','自動補上空的方法','變成抽象方法回傳 0'], a:1, ex:'除非類別宣告成 abstract，不然介面要求的方法都要實作。'},
   {t:'fill', q:'填入關鍵字：', code:'class FakeRoller ____ RollerIO { ... }', ans:['implements'], ex:'類別實作介面用 implements，繼承類別用 extends。'},
   {t:'predict', q:'印出什麼？', code:'interface Io { String name(); }\nclass A implements Io { public String name() { return "real"; } }\nclass B implements Io { public String name() { return "sim"; } }\n\nIo io = new B();\nSystem.out.println(io.name());', opts:['real','sim','Io','編譯錯誤'], a:1, ex:'執行哪個方法，看的是「實際建立的物件」，不是變數的型別。'},
   {t:'mc', q:'決定用真馬達還是假馬達的判斷，最適合放在哪裡？', opts:['每個指令裡','Robot 建立機構的地方','馬達廠商的函式庫','儀表板'], a:1, ex:'集中在一個地方決定，其他程式都不用知道。'},
  ]},

/* ---------------- 電力與 CAN ---------------- */
{ id:'e-can', icon:'🔌', title:'CAN 匯流排與供電', level:'入門', mins:15,
  desc:'程式沒問題，機器人卻不動？很多時候是 CAN ID、接線或電壓。程式組也要懂的電路常識。',
  lessons:[
  {title:'CAN ID：每個裝置的門牌', body:`
   <p>馬達控制器、陀螺儀都串在同一條 CAN 線上，靠 <b>ID</b> 分辨。程式裡的數字要和裝置上設定的一樣。</p>
   <ul><li>同一種裝置的 ID <b>不能重複</b>，重複時會互相干擾或只有一個有反應</li>
   <li>新的裝置出廠 ID 通常一樣，裝上去前先用廠商工具改好</li>
   <li>把 ID 貼標籤在馬達旁，並集中寫在 <code>Constants</code></li></ul>`,
   code:`public final class Constants {
  // 10 號開頭：底盤；20 號開頭：上半身
  public static final int DRIVE_LEFT_ID = 11;
  public static final int DRIVE_RIGHT_ID = 12;
  public static final int INTAKE_ID = 21;
}`},
  {title:'接線：一條線串到底', body:`
   <p>CAN 是黃、綠兩條線絞在一起，從主控制器一路串到配電板，兩端各要有一個 <b>120 Ω 終端電阻</b>（通常內建在主控制器和配電板裡）。</p>
   <p>中間任何一個接頭鬆掉，<b>後面的裝置全部消失</b>。所以「後半段的馬達都沒反應」時，先找第一個消失的裝置前面的接頭。</p>`,
   think:{q:'五個裝置 A-B-C-D-E 依序串接，D 和 E 找不到，最可能是哪裡鬆了？', a:'C 和 D 之間的線。C 之前都正常，表示訊號有傳到 C。'}},
  {title:'電壓不足 Brownout', body:`
   <p>很多馬達同時出力，電池電壓會瞬間掉下來。低到門檻時，主控制器會<b>先關掉馬達輸出</b>保護自己，看起來就是機器人一頓一頓。</p>
   <ul><li>比賽用充飽的電池，量到的靜止電壓大約 12.5 V 以上</li>
   <li>主斷路器是 120 A，個別馬達的斷路器多半是 40 A</li>
   <li>門檻電壓依控制器型號不同，請查官方文件</li></ul>`},
  {title:'電流限制：程式組的責任', body:`
   <p>馬達被卡住時電流最大。設定<b>電流限制</b>可以保護馬達、避免跳斷路器，也能減少電壓驟降。</p>
   <p>每顆馬達都要設。數值先參考廠商建議，再依機構調整。</p>`,
   code:`// 實際寫法依廠商與版本不同，這裡以 REV 為例
SparkMaxConfig config = new SparkMaxConfig();
config.smartCurrentLimit(30);        // 滾輪：30 A
config.inverted(false);
// 再用 configure(...) 套用到馬達控制器`,
   tip:'加速時很頓、電壓掉很多，可以再加上 <code>SlewRateLimiter</code> 限制加速度（底盤駕駛手感那一課有教）。'},
  ],
  qs:[
   {t:'mc', q:'兩顆 Spark Max 的 CAN ID 都是 5，會發生什麼事？', opts:['自動變成 5 和 6','兩顆互相干擾，行為不正常','速度變兩倍','完全沒影響'], a:1, ex:'同類裝置的 ID 必須唯一。'},
   {t:'mc', q:'CAN 線上後半段的裝置全部消失，先檢查什麼？', opts:['重寫程式','第一個消失的裝置前面那個接頭','換電池','換馬達'], a:1, ex:'串接的線，斷點之後的裝置都收不到訊號。'},
   {t:'mc', q:'加速時機器人一頓一頓，最可能的原因是？', opts:['名稱打錯','電壓掉太低，控制器關掉馬達輸出','排程器沒有執行','搖桿死區太大'], a:1, ex:'這是 brownout。檢查電池、電流限制和加速度。'},
   {t:'mc', q:'為什麼要把所有 CAN ID 寫在 <code>Constants</code>？', opts:['Java 規定','一眼看出有沒有重複，換線時只改一個地方','程式會變快','這樣才能編譯'], a:1, ex:'ID 分散在各檔案，重複了很難發現。'},
   {t:'mc', q:'馬達什麼時候電流最大？', opts:['空轉時','被卡住不動、但還在出力時','停止時','反轉時'], a:1, ex:'堵轉電流最大，所以一定要設電流限制。'},
  ]},

/* ---------------- v3 進階 ---------------- */
{ id:'e-v3adv', icon:'⚡', title:'Commands v3 進階用法', level:'高階', mins:30,
  desc:'fork、優先權、whenCanceled、逾時保護：寫出不會卡住、被打斷也安全的指令。',
  lessons:[
  {title:'fork：開始了就不等它', body:`
   <p><code>await</code> 會等指令做完，<code>fork</code> 只是把它叫起來，自己馬上往下走。父指令結束時，fork 出去的子指令也會一起被取消。</p>
   <p>典型用法：整段自動程序期間，讓飛輪持續暖機。</p>`,
   code:`Command auto = Command.noRequirements().executing(co -> {
  co.fork(shooter.holdSpeed(4000));   // 永不結束的指令，fork 才不會卡住
  co.await(drive.driveDistance(Meters.of(2)));
  co.waitUntil(shooter::atSpeed);
  co.await(feeder.feed());
}).named("Two Piece");               // 結束時飛輪指令自動取消`,
   think:{q:'把第一行改成 <code>co.await(shooter.holdSpeed(4000))</code> 會怎樣？', a:'holdSpeed 永遠不會結束，整個自動程序卡在第一行，機器人一動也不動。'}},
  {title:'whenCanceled：被打斷時的收尾', body:`
   <p>指令被取消時，coroutine 會<b>直接停在原地</b>，後面的程式碼不會執行。要做收尾就用 <code>whenCanceled</code>。</p>
   <p>正常結束時不會呼叫它，所以兩條路都要處理好。較新的版本還有 <code>whenExited</code>，不管正常結束或被取消都會執行，只要寫一次。</p>`,
   code:`public Command grab() {
  return run(coroutine -> {
    roller.set(0.8);
    coroutine.waitUntil(this::hasPiece);
    roller.set(0);                    // 正常結束
  }).whenCanceled(() -> roller.set(0)) // 被打斷
    .named("Grab");
}`},
  {title:'優先權：誰可以打斷誰', body:`
   <p>兩個指令搶同一個 Mechanism 時，新指令的優先權<b>大於或等於</b>正在執行的，就會取代它；比較低則不會被排程。預設都是 0。</p>
   <p>安全動作（收手臂、緊急停止）給高優先權，駕駛按其他按鈕就不會打斷它。</p>`,
   code:`public Command emergencyStow() {
  return run(coroutine -> {
    motor.set(-0.6);
    coroutine.waitUntil(this::atBottom);
    motor.set(0);
  }).withPriority(100).named("Emergency Stow");
}`,
   tip:'優先權不要到處亂加。全隊約定好幾個等級（例如 0 一般、10 自動化、100 安全）就夠了。'},
  {title:'逾時保護', body:`
   <p>感測器壞掉時，<code>waitUntil(...)</code> 會永遠等下去。用 <code>awaitAny</code> 讓「工作」和「計時」一起跑，誰先結束就往下走。</p>`,
   code:`// 自己組合：一個計時的指令，和工作一起跑
Command timeout = Command.waitFor(Seconds.of(1.5)).named("Timeout");
co.awaitAny(intake.grab(), timeout);

// 內建的簡寫，效果一樣
co.await(intake.grab().withTimeout(Seconds.of(1.5)));`,
   think:{q:'逾時之後，<code>intake.grab()</code> 會怎樣？', a:'awaitAny 會取消還沒結束的指令，所以 grab 被取消。這時就會用到它的 whenCanceled。'}},
  ],
  qs:[
   {t:'mc', q:'想讓飛輪在整段自動程序期間一直轉，應該用？', opts:['<code>co.await(...)</code>','<code>co.fork(...)</code>','<code>co.wait(...)</code>','<code>Thread.sleep(...)</code>'], a:1, ex:'await 會等它結束，永不結束的指令就卡住了。'},
   {t:'mc', q:'父指令結束時，它 fork 出去的子指令會？', opts:['繼續執行到自己結束','一起被取消','重新開始','變成預設指令'], a:1, ex:'子指令的生命週期跟著父指令。'},
   {t:'mc', q:'指令正常做完時，<code>whenCanceled</code> 會執行嗎？', opts:['會','不會，只有被取消時才會','隨機','只有第一次會'], a:1, ex:'所以正常結束的停止動作要寫在 coroutine 最後面。'},
   {t:'mc', q:'執行中的指令優先權是 10，新排程的指令是 0，搶同一個機構，結果是？', opts:['新指令取代','新指令不會被排程','兩個一起執行','兩個都取消'], a:1, ex:'新指令要大於或等於執行中的優先權才能取代。'},
   {t:'fill', q:'填入方法：哪個先結束就往下走，並取消另一個：', code:'co.____(intake.grab(), timeout);', ans:['awaitAny'], ex:'awaitAll 是全部結束才往下。'},
  ]},

/* ---------------- Superstructure ---------------- */
{ id:'e-super', icon:'🎛️', title:'上半身協調：Superstructure', level:'高階', mins:30,
  desc:'升降機、手臂、夾爪一起動又不會撞在一起。把機構組合成「收起、取球、得分」幾個姿勢。',
  lessons:[
  {title:'為什麼需要協調', body:`
   <p>單獨測試都正常，一起動卻撞到底盤，是最常見的上半身事故。機構之間有<b>限制</b>：例如升降機要高於 0.4 m，手臂才能往外轉。</p>
   <p>做法是不讓按鈕直接控制單一機構，而是選擇一個<b>姿勢</b>，由 Superstructure 決定先後順序。</p>`},
  {title:'把姿勢寫成 enum', body:`<p>每個姿勢記錄各機構的目標。新增一個姿勢只要加一行：</p>`,
   code:main_(`for (Pose p : Pose.values()) {
  System.out.printf("%-8s 高度 %.2f m，手臂 %.0f 度%n", p, p.height, p.angle);
}`,`enum Pose {
  STOW(0.10, 0), PICKUP(0.20, -30), SCORE(1.30, 45);

  final double height, angle;
  Pose(double height, double angle) {
    this.height = height;
    this.angle = angle;
  }
}

`)},
  {title:'安全順序', body:`
   <p>往上得分：升降機先動，<b>過了安全高度</b>才轉手臂，不用等它完全到頂。收回時反過來：手臂先收好，升降機才下降。</p>`,
   code:`public Command toScore() {
  return Command.noRequirements().executing(co -> {
    co.fork(elevator.toHeight(Pose.SCORE.height));
    co.waitUntil(() -> elevator.getHeight() > 0.4);
    co.await(arm.toAngle(Pose.SCORE.angle));
    co.waitUntil(elevator::atGoal);
  }).named("To Score");
}

public Command toStow() {
  return Command.noRequirements().executing(co -> {
    co.await(arm.toAngle(Pose.STOW.angle));      // 先收手臂
    co.await(elevator.toHeight(Pose.STOW.height));
  }).named("To Stow");
}`,
   think:{q:'為什麼 <code>toStow()</code> 用兩個 await，不用 awaitAll？', a:'awaitAll 會同時動，手臂還沒收好升降機就下降，可能撞到底盤。'}},
  {title:'最後一道防線放在機構裡', body:`
   <p>順序寫對了還不夠，有人可能用別的按鈕直接叫手臂動。<b>軟體極限</b>要寫在機構自己的輸出方法裡，不管誰呼叫都有效：</p>`,
   code:`private void setOutput(double out) {
  if (getAngle() > MAX_ANGLE && out > 0) out = 0;
  if (getAngle() < MIN_ANGLE && out < 0) out = 0;
  motor.set(out);
}`,
   tip:'只擋「往外」的方向。兩個方向都擋的話，一旦超出範圍就再也開不回來。'},
  ],
  qs:[
   {t:'mc', q:'收回時，為什麼手臂要比升降機先動？', opts:['手臂馬達比較快','避免升降機下降時手臂撞到底盤','省電','規則規定'], a:1, ex:'先排除碰撞，再移動下一個機構。'},
   {t:'mc', q:'升降機過 0.4 m 就能轉手臂。最有效率又安全的寫法是？', opts:['await 升降機到頂，再轉手臂','fork 升降機，waitUntil 高度 &gt; 0.4，再轉手臂','awaitAll 兩個一起動','用 Thread.sleep 等'], a:1, ex:'不用等到頂，過了安全高度就能開始轉。'},
   {t:'mc', q:'軟體極限只擋「往外」方向的原因是？', opts:['比較省程式碼','兩個方向都擋的話，超出範圍後就回不來','馬達不能反轉','沒有差別'], a:1, ex:'超出範圍時仍要允許往回走。'},
   {t:'mc', q:'軟體極限應該寫在哪裡？', opts:['每個指令裡各寫一次','機構自己的輸出方法裡','Robot 建構子','儀表板'], a:1, ex:'所有指令都經過同一個出口，才不會漏掉。'},
   {t:'mc', q:'把姿勢寫成 enum 的好處是？', opts:['自動避免碰撞','目標數值集中在一起，新增姿勢只要加一行','馬達會更準','不用寫指令'], a:1, ex:'數值集中好調整；避免碰撞還是要靠順序和極限。'},
  ]},

/* ---------------- 視覺 ---------------- */
{ id:'e-vision', icon:'👁️', title:'AprilTag 視覺瞄準', level:'高階', mins:25,
  desc:'讓機器人自己對準目標：從相機拿到角度、算出轉向、看不到目標時也安全。',
  lessons:[
  {title:'AprilTag 給你什麼', body:`
   <p>場地上的 AprilTag 像 QR code，每個有自己的編號，位置是固定的。相機系統（PhotonVision、Limelight）會告訴你：</p>
   <ul><li>看到哪個編號</li><li><b>tx</b>：目標在畫面左右偏幾度，0 是正中間</li><li>相機相對標籤的距離與角度，進一步可以算出機器人在場上的位置</li></ul>
   <p>最簡單也最有用的第一步：用 tx 讓底盤轉向目標。</p>`},
  {title:'比例控制瞄準', body:`
   <p>偏越多轉越快、快對準時慢下來，這就是只有 P 的控制。記得<b>限制最大輸出</b>，並設<b>容許誤差</b>避免一直抖。</p>`,
   code:main_(`double[] samples = {20, 10, 4, 0.5, -6};
for (double tx : samples) {
  System.out.printf("tx = %5.1f → turn = %.2f%n", tx, turn(tx));
}`).replace('  public static void main',`  static double turn(double tx) {
    if (Math.abs(tx) < 1.0) return 0;          // 夠準了
    double out = 0.03 * tx;
    return Math.max(-0.4, Math.min(0.4, out)); // 限制速度
  }

  public static void main`),
   tip:'正負號一定要實測：架高底盤，把標籤放右邊，看機器人是不是往右轉。反了就會越轉越遠。'},
  {title:'看不到目標怎麼辦', body:`
   <p>標籤被擋住時，相機不會更新數值。如果程式繼續用<b>上一次的 tx</b>，機器人會一直轉。每次都要先檢查 <code>hasTarget()</code>：</p>`,
   code:`public Command aim() {
  return drive.run(coroutine -> {
    while (true) {
      double turn = camera.hasTarget() ? aimOutput(camera.getTx()) : 0;
      drive.arcade(0, turn);
      coroutine.yield();
    }
  }).whenCanceled(drive::stop).named("Aim");
}`,
   think:{q:'標籤偶爾消失一兩個循環又出現，上面的寫法會有什麼感覺？', a:'會一頓一頓。可以用 Debouncer，連續消失超過 0.1 秒才當作真的看不到。'}},
  {title:'更進一步：修正位置估計', body:`
   <p>只靠輪子推算位置，撞到東西或打滑後誤差會越來越大。把相機算出的位置和輪子的位置融合（WPILib 的 pose estimator），就能隨時修正。</p>
   <ul><li>距離越遠，視覺誤差越大，給它的信任度要降低</li><li>影像有延遲，要用<b>拍攝當下的時間</b>加進去</li></ul>`},
  ],
  qs:[
   {t:'mc', q:'tx = 0 代表什麼？', opts:['看不到目標','目標在畫面左右的正中間','距離是 0','相機沒開'], a:1, ex:'看不到目標要用 hasTarget 判斷，不能用 tx == 0。'},
   {t:'mc', q:'為什麼要先檢查有沒有看到目標？', opts:['省電','不然會拿上一次的舊數值繼續轉','Java 規定','讓畫面更清楚'], a:1, ex:'資料沒更新時，要停下來或改用其他資訊。'},
   {t:'predict', q:'kP = 0.03、上限 0.4，tx = 20 時輸出是多少？', code:'double out = 0.03 * 20;\nSystem.out.println(Math.min(0.4, out));', opts:['0.6','0.4','0.03','20.0'], a:1, ex:'0.6 超過上限，被限制成 0.4。'},
   {t:'mc', q:'機器人越瞄越偏，最先檢查什麼？', opts:['轉向輸出的正負號','標籤的顏色','電池','指令的名稱'], a:0, ex:'正負號相反時，誤差越大轉得越離譜。'},
   {t:'mc', q:'離標籤很遠時，視覺算出的位置應該？', opts:['完全相信','降低信任度','一定不能用','乘以 2'], a:1, ex:'距離越遠，一個像素代表的誤差越大。'},
  ]},

/* ---------------- Swerve ---------------- */
{ id:'e-swerve', icon:'🛞', title:'Swerve 運動學入門', level:'高階', mins:30,
  desc:'四個輪子都能轉向的底盤怎麼算？從向量開始，看懂場地導向、模組最佳化和速度限制。',
  lessons:[
  {title:'一個模組有兩顆馬達', body:`
   <p>每個 swerve 模組：一顆馬達負責<b>轉動輪子</b>（速度），一顆負責<b>轉向</b>（角度），外加一個絕對編碼器記住輪子朝哪邊。</p>
   <p>底盤的動作由三個數字決定：<code>vx</code> 前後、<code>vy</code> 左右、<code>omega</code> 旋轉。運動學就是把這三個數字變成四組「速度＋角度」。</p>`},
  {title:'平移加旋轉，就是向量相加', body:`
   <p>每個輪子的速度 = 平移速度 + 旋轉造成的速度。輪子在中心的 (x, y) 位置時：</p>
   <p><code>wx = vx - omega * y</code>、<code>wy = vy + omega * x</code>，再用 <code>hypot</code> 算大小、<code>atan2</code> 算方向。</p>`,
   code:main_(`double vx = 1.0, vy = 0, omega = 1.0;
double[][] wheels = {{0.3, 0.3}, {0.3, -0.3}, {-0.3, 0.3}, {-0.3, -0.3}};
for (double[] w : wheels) {
  double wx = vx - omega * w[1];
  double wy = vy + omega * w[0];
  System.out.printf("速度 %.2f，角度 %.1f%n", Math.hypot(wx, wy), Math.toDegrees(Math.atan2(wy, wx)));
}`),
   tip:'實際寫程式時用 WPILib 的 <code>SwerveDriveKinematics</code>，它會幫你算好。懂原理是為了看得出哪裡怪怪的。'},
  {title:'場地導向', body:`
   <p>駕駛往前推，機器人應該往<b>場地</b>的前方走，不管車頭朝哪。做法是把搖桿向量用陀螺儀角度<b>反向旋轉</b>：</p>`,
   code:main_(`double fx = 1, fy = 0;                 // 駕駛要往場地前方
double heading = Math.toRadians(90);  // 車頭轉向左邊
double rx =  fx * Math.cos(heading) + fy * Math.sin(heading);
double ry = -fx * Math.sin(heading) + fy * Math.cos(heading);
System.out.printf("機器人座標：前 %.1f，左 %.1f%n", rx, ry);`),
   think:{q:'車頭朝左時要往場地前方走，對機器人來說是哪個方向？', a:'右邊。所以算出來「左」是 -1。'}},
  {title:'模組最佳化與速度飽和', body:`
   <p><b>最佳化</b>：輪子現在朝 0 度，要往 170 度走。與其轉 170 度，不如轉 -10 度然後<b>反著跑</b>。轉向差超過 90 度就翻轉方向。</p>
   <p><b>飽和</b>：算出來某個輪子要 5 m/s，但最快只有 4。要把<b>四個輪子一起等比例縮小</b>，只縮一個會讓機器人歪掉。</p>`,
   code:main_(`double[] speeds = {5.0, 4.0, 3.0, 2.0};
double max = 4.0, top = 0;
for (double s : speeds) top = Math.max(top, Math.abs(s));
if (top > max) {
  for (int i = 0; i < speeds.length; i++) speeds[i] *= max / top;
}
System.out.println(Arrays.toString(speeds));`,'import java.util.Arrays;\n\n')},
  ],
  qs:[
   {t:'mc', q:'一個 swerve 模組需要幾顆馬達？', opts:['1','2','3','4'], a:1, ex:'一顆負責驅動、一顆負責轉向。'},
   {t:'mc', q:'輪子現在朝 0 度，目標是 170 度、速度 1。最佳化後應該？', opts:['轉到 170 度，速度 1','轉到 -10 度，速度 -1','轉到 10 度，速度 1','不動'], a:1, ex:'差超過 90 度，轉相反方向並把速度反過來，只要轉 10 度。'},
   {t:'mc', q:'某個輪子算出的速度超過上限，應該？', opts:['只把那個輪子降到上限','四個輪子等比例縮小','不管它','停止機器人'], a:1, ex:'等比例縮小，行進方向才不會變。'},
   {t:'mc', q:'場地導向需要哪個感測器？', opts:['光遮斷','陀螺儀','極限開關','電流感測'], a:1, ex:'要知道車頭朝哪，才能把場地方向換成機器人方向。'},
   {t:'predict', q:'印出什麼？', code:'System.out.println(Math.hypot(3, 4));', opts:['7.0','5.0','25.0','12.0'], a:1, ex:'hypot 是 √(x² + y²)，用來算向量的大小。'},
  ]},
);

/* =========================================================
   進階除錯題
   ========================================================= */
DEBUG.push(
 {id:'d24', diff:'medium', topic:'Java', code:'String[] names = new String[3];\nnames[0] = "Intake";\nfor (String n : names) {\n  System.out.println(n.length());\n}', q:'印出 6 之後就出錯了，原因是？', opts:['陣列長度應該是 1','其他格子還是 null，對 null 呼叫方法會丟出 NullPointerException','for-each 不能用在 String 陣列','length() 應該寫成 length'], a:1, ex:'物件陣列一開始每格都是 null。走訪前要全部放好，或先檢查 <code>n != null</code>。'},
 {id:'d25', diff:'medium', topic:'v3', code:'Command auto = Command.noRequirements().executing(co -> {\n  intake.grab();\n  co.await(drive.driveDistance(Meters.of(2)));\n}).named("Auto");', q:'機器人有前進，但 intake 完全沒動。為什麼？', opts:['intake.grab() 只建立了指令，沒有用 await 或 fork 執行它','driveDistance 把 intake 取消了','noRequirements 不能用 intake','少了 yield'], a:0, ex:'建立指令不等於執行。要寫 <code>co.await(intake.grab())</code> 或 <code>co.fork(intake.grab())</code>。'},
 {id:'d26', diff:'hard', topic:'Java', code:'public class Drive {\n  private SlewRateLimiter limiter;\n\n  public Drive() {\n    SlewRateLimiter limiter = new SlewRateLimiter(3.0);\n  }\n\n  public void go(double x) {\n    motor.set(limiter.calculate(x));\n  }\n}', q:'一呼叫 go() 就出現 NullPointerException。為什麼？', opts:['SlewRateLimiter 不能放在欄位','建構子裡又宣告了一個同名的區域變數，欄位還是 null','3.0 太大','motor 不能用 set'], a:1, ex:'建構子裡多寫了型別，變成新的區域變數。拿掉型別，寫成 <code>limiter = new SlewRateLimiter(3.0);</code>，並把欄位宣告成 final，編譯器就會幫你抓。'},
 {id:'d27', diff:'hard', topic:'v3', code:'public Command drive(double forward) {\n  return run(coroutine -> {\n    while (true) {\n      left.set(forward);\n      right.set(forward);\n      coroutine.yield();\n    }\n  }).named("Drive");\n}\n\n// Robot 建構子\ndrive.setDefaultCommand(drive.drive(-controller.getLeftY()));', q:'推搖桿底盤沒反應。為什麼？', opts:['getLeftY() 在建構子裡只讀了一次（開機時是 0），要改傳 DoubleSupplier','少了 named','預設指令不能控制底盤','負號寫錯'], a:0, ex:'參數是 double，傳進去的是開機那一刻的值。改成 <code>DoubleSupplier forward</code>，傳 <code>() -&gt; -controller.getLeftY()</code>，在迴圈裡用 <code>getAsDouble()</code>。'},
 {id:'d28', diff:'expert', topic:'v3', code:'private final Command grab = intake.grab();\n\nCommand auto = Command.noRequirements().executing(co -> {\n  co.awaitAll(\n      drive.driveDistance(Meters.of(2)),\n      Command.requiring(drive, intake).executing(c -> {\n        c.await(grab);\n      }).named("Grab While Driving"));\n}).named("Auto");', q:'執行到 awaitAll 就丟出例外。真正的原因是？', opts:['awaitAll 最多只能放一個指令','兩個要平行執行的指令都需求 drive，需求衝突','grab 不能存成欄位','Meters.of(2) 太遠'], a:1, ex:'平行執行的指令不能需求同一個 Mechanism。抓球那個指令只需要 <code>Command.requiring(intake)</code>，甚至直接放 <code>grab</code> 就好。'},
 {id:'d29', diff:'expert', topic:'延伸', code:'public void periodic() {\n  double error = targetAngle - gyro.getDegrees();  // gyro 範圍 -180 ~ 180\n  drive.turn(0.02 * error);\n}\n// 目標 170 度，現在 -170 度', q:'機器人應該轉 20 度就到，卻繞了一大圈 340 度。怎麼修？', opts:['把 0.02 改小','把誤差換算到 -180 ~ 180 之間，例如 MathUtil.inputModulus(error, -180, 180)','改用編碼器','目標改成 190'], a:1, ex:'170 - (-170) = 340，其實等於 -20。角度會繞圈，誤差要換算到最短的方向；PIDController 可以用 <code>enableContinuousInput(-180, 180)</code>。'},
 {id:'d30', diff:'expert', topic:'Java', code:'List<Runnable> actions = new ArrayList<>();\nint total = 0;\nfor (int id : new int[]{1, 2, 3}) {\n  actions.add(() -> total += id);\n}\nactions.forEach(Runnable::run);\nSystem.out.println(total);', q:'這段程式無法編譯，原因是？', opts:['forEach 不能用方法參考','lambda 裡不能修改外面的區域變數 total','id 不是 final','List 不能裝 Runnable'], a:1, ex:'lambda 用到的區域變數必須是 final 或實際上沒再改過。要累加可以改用欄位、陣列，或直接用 stream 的 <code>sum()</code>。id 每次迴圈都是新變數，所以沒問題。'},
);

/* ---- 參考手冊補充 ---- */
REFERENCE.push(
 {cat:'Java 語法', term:'List / ArrayList', desc:'長度可變的清單。add、get、size、remove、removeIf。', code:'List<Integer> ids = new ArrayList<>();\nids.add(5);\nids.get(0);'},
 {cat:'Java 語法', term:'Map / HashMap', desc:'用鍵查值。查不到時 get 回傳 null，可改用 getOrDefault。', code:'Map<String, Integer> ids = new HashMap<>();\nids.put("arm", 3);\nids.getOrDefault("climber", -1);'},
 {cat:'Java 語法', term:'enum', desc:'列出所有可能的值，打錯字無法編譯。可以有欄位與方法。', code:'enum Level { LOW(0.3), HIGH(1.5);\n  final double meters;\n  Level(double m) { meters = m; }\n}'},
 {cat:'Java 語法', term:'record', desc:'一行定義裝資料的類別，自動有建構子、讀取方法、equals。', code:'record Spot(double x, double y) { }\nnew Spot(1, 2).x();'},
 {cat:'Java 語法', term:'switch 箭頭式', desc:'不會掉到下一個 case，可以直接得到一個值。', code:'String c = switch (state) {\n  case EMPTY -> "紅";\n  case HOLDING -> "綠";\n};'},
 {cat:'Java 語法', term:'try / catch', desc:'接住預期會發生的錯誤，給安全的替代值。', code:'try { v = Double.parseDouble(s); }\ncatch (NumberFormatException e) { v = 0; }'},
 {cat:'Java 語法', term:'String.format', desc:'%d 整數、%.2f 小數兩位、%s 任何東西、%02d 補零。', code:'String.format("%s: %.1f V", name, volts);'},
 {cat:'Commands v3', term:'coroutine.fork', desc:'啟動指令但不等它；父指令結束時會一起取消。', code:'co.fork(shooter.holdSpeed(4000));'},
 {cat:'Commands v3', term:'whenCanceled', desc:'指令被取消時執行的收尾動作，正常結束時不會呼叫。', code:'run(co -> { ... })\n  .whenCanceled(() -> motor.set(0))\n  .named("Grab");'},
 {cat:'Commands v3', term:'withTimeout', desc:'最多執行多久，時間到就取消。', code:'co.await(intake.grab().withTimeout(Seconds.of(1.5)));'},
 {cat:'Commands v3', term:'Command.sequence / parallel / race', desc:'把指令依序、同時執行，或比誰先結束。最後要 named。', code:'Command.sequence(a, b).named("A then B");\nCommand.parallel(a, b).named("Both");\nCommand.race(a, b).named("First");'},
 {cat:'Commands v3', term:'withPriority', desc:'設定優先權，預設 0。安全動作給較高的數字。', code:'.withPriority(100).named("Emergency Stow");'},
 {cat:'Commands v3', term:'toggleOnTrue', desc:'按一下啟動，再按一下取消。', code:'controller.x().toggleOnTrue(led.on());'},
 {cat:'控制與感測', term:'MathUtil.clamp / inputModulus', desc:'限制範圍；把角度換算到指定範圍（例如 -180～180）。', code:'MathUtil.clamp(out, -0.3, 0.8);\nMathUtil.inputModulus(error, -180, 180);'},
);
