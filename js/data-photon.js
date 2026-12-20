/* =========================================================
   PhotonVision：延伸課程 1 門、練習題 5 題、除錯題 3 題、速查表 7 筆
   內容對照 PhotonVision 官方文件與 2026.3.4、2027.0.0-alpha-2 原始碼
   ========================================================= */
const PV_COURSE =
{ id:'e-photon', icon:'📷', title:'PhotonVision 實戰', level:'高階', mins:40,
  desc:'從接線、對焦、校正到寫程式：讀出 AprilTag、自動對準，再算出機器人在場上的位置。',
  lessons:[
  {title:'PhotonVision 在做什麼', body:`
   <p>PhotonVision 是免費的開源視覺軟體。它跑在機器人上的一台小電腦（協同處理器，例如 Orange Pi 5、Raspberry Pi），影像辨識都在那裡完成，不會拖慢主控。</p>
   <table class="tbl"><tr><th>順序</th><th>誰負責</th><th>做什麼</th></tr>
   <tr><td>1</td><td>相機</td><td>拍下畫面</td></tr>
   <tr><td>2</td><td>協同處理器上的 PhotonVision</td><td>找出 AprilTag，算出角度和距離</td></tr>
   <tr><td>3</td><td>網路（NetworkTables）</td><td>把結果傳給主控</td></tr>
   <tr><td>4</td><td>你的 Java 程式（PhotonLib）</td><td>讀結果，決定機器人怎麼動</td></tr></table>
   <p>你寫的只有第 4 步，但前三步沒設定好，程式寫對了也讀不到東西。</p>`,
   think:{q:'協同處理器在比賽中突然斷電重開，主控上的程式會當掉嗎？', a:'不會。主控只是收不到新結果，所以程式要先想好「沒有視覺時怎麼辦」，例如改由駕駛手動瞄準。'}},
  {title:'接線與網路', body:`
   <ul><li><b>供電要穩</b>：全隊馬達加速時電池電壓會掉，協同處理器可能重開機。官方強烈建議使用推薦的穩壓模組。</li>
   <li><b>網路線接到無線電或網路交換器</b>，不要直接接筆電。</li>
   <li><b>先確認無線電型號</b>：舊款無線電的第二個網路孔容易斷線，官方強烈建議加網路交換器。新款（VH-109）要先把 <b>DIP 開關 1、2 關掉</b>，不然供電功能可能燒壞協同處理器。</li>
   <li><b>設定隊號和固定 IP</b>：連上機器人網路，用瀏覽器開 <code>photonvision.local:5800</code>，在 Settings 填隊號，IP 改成 Static。</li></ul>
   <p>IP 的格式是 <code>10.TE.AM.xx</code>，最後一段用 6～19 之間沒人用的數字。8585 隊就是 <code>10.85.85.11</code> 這種。</p>`,
   tip:'固定 IP 只在接機器人無線電時使用。在家裡測試時不要改，不然可能連不進去。'},
  {title:'相機設定：順序不能亂', body:`
   <ol><li><b>取名字</b>：每台相機的名字都不能重複，程式靠名字找相機。</li>
   <li><b>對焦</b>：打開 Focus Mode，轉鏡頭讓分數最高，再固定鏡頭。</li>
   <li><b>校正</b>：用 ChArUco 校正板，在比賽要用的解析度下拍 50 張以上，角度要多變、蓋滿整個畫面。校正板要完全平整。</li>
   <li><b>選 AprilTag pipeline</b>：標籤家族選 36h11（2026 年使用，新球季請再確認）。</li>
   <li><b>降低曝光</b>：機器人移動時畫面會糊，曝光越低越清楚；太暗就調高增益（Gain）。</li></ol>
   <p>要用 3D 距離和位置，一定要先校正，再打開 3D 模式。</p>`,
   think:{q:'校正完才發現畫面有點糊，於是轉了一下鏡頭。接下來要做什麼？', a:'重新校正。對焦改變後，原本的校正就不準了，所以一定要先對焦再校正。'}},
  {title:'用程式讀結果', body:`
   <p>先在 VS Code 的 Vendor Dependencies 安裝 <b>PhotonLib</b>，版本要和協同處理器上的 PhotonVision 一致。</p>
   <p><code>getAllUnreadResults()</code> 會給你「上次讀完之後」的所有新結果，讀完就清空。所以：</p>
   <ul><li>每個循環<b>只能呼叫一次</b>。第二次呼叫會拿到空的清單。</li>
   <li>清單是空的，代表<b>還沒有新畫面</b>，不是看不到標籤。相機通常比主控的 50 Hz 慢，這很正常。</li></ul>
   <p>所以把讀取集中在一個 <code>Vision</code> 類別，其他程式都問它：</p>`,
   code:`public class Vision {
  private final PhotonCamera camera = new PhotonCamera("front");  // 和網頁上的名字一樣
  private List<PhotonTrackedTarget> targets = List.of();

  // 在 robotPeriodic() 呼叫，每個循環只呼叫一次
  public void update() {
    for (PhotonPipelineResult result : camera.getAllUnreadResults()) {
      targets = result.getTargets();   // 最後留下的是最新一張畫面
    }
  }

  public List<PhotonTrackedTarget> getTargets() {
    return targets;
  }
}`,
   tip:'網路上的舊範例常用 getLatestResult()。它已經標示為淘汰，可能漏掉或重複讀到同一張畫面，新程式請用 getAllUnreadResults()。',
   think:{q:'這個 Vision 有一個問題：協同處理器斷線後，targets 會變成什麼？', a:'會一直停在最後一張畫面的結果，機器人以為還看得到標籤。可以記錄最後一次收到畫面的時間，超過 0.2 秒就當作看不到；camera.isConnected() 也能檢查連線。'}},
  {title:'標籤裡有什麼資料', body:`
   <table class="tbl"><tr><th>方法</th><th>意思</th></tr>
   <tr><td><code>getFiducialId()</code></td><td>標籤編號</td></tr>
   <tr><td><code>getYaw()</code></td><td>左右偏幾度，正值在畫面<b>右邊</b></td></tr>
   <tr><td><code>getPitch()</code></td><td>上下偏幾度，正值在畫面上方</td></tr>
   <tr><td><code>getArea()</code></td><td>占畫面的百分比，越近越大</td></tr>
   <tr><td><code>getPoseAmbiguity()</code></td><td>3D 位置有多不確定，超過 0.2 就不太可靠</td></tr></table>
   <p>知道相機和標籤的高度，用 pitch 就能算出距離。不開 3D 模式也能用：</p>`,
   code:main_(`double cameraHeight = 0.30;   // 公尺
double tagHeight = 1.20;
double cameraPitch = 20;      // 相機往上仰 20 度

for (double pitch : new double[]{25, 10, 2}) {
  double angle = Math.toRadians(cameraPitch + pitch);
  double distance = (tagHeight - cameraHeight) / Math.tan(angle);
  System.out.printf("pitch = %4.1f → %.2f m%n", pitch, distance);
}`),
   tip:'PhotonVision 文件有一處寫 yaw「往左為正」，但它的程式碼是往右為正。遇到這種矛盾就實測：把標籤放在相機右邊，看網頁上的數字是正還是負。'},
  {title:'對準標籤', body:`
   <p>yaw 就是誤差，乘上一個比例就是轉向輸出。要注意方向：<b>yaw 往右為正，但 WPILib 的旋轉是往左（逆時針）為正</b>，所以要加負號。</p>`,
   code:`public Command faceTag(int id) {
  return run(coroutine -> {
    while (true) {
      double turn = 0;                       // 看不到就不轉
      for (PhotonTrackedTarget tag : vision.getTargets()) {
        if (tag.getFiducialId() == id) {
          turn = -0.02 * tag.getYaw();       // 標籤在右邊 → 往右轉
        }
      }
      driveRobotRelative(0, 0, MathUtil.clamp(turn, -0.4, 0.4));
      coroutine.yield();
    }
  }).named("Face Tag");
}`,
   tip:'第一次測試先把底盤架高。標籤放右邊，輪子轉的方向不對就馬上停，檢查正負號。',
   think:{q:'標籤離機器人很近時，對準會開始左右抖動。為什麼？', a:'同樣偏 5 公分，距離越近角度越大，輸出也跟著變大；影像又有延遲，修正就容易過頭。可以把比例調小、限制最大輸出，或加上 PID 的 D。'}},
  {title:'算出機器人在場上的位置', body:`
   <p>標籤在場上的位置是固定的，所以看到標籤就能反推機器人在哪裡。<code>PhotonPoseEstimator</code> 會幫你算，它需要兩樣資料：</p>
   <ul><li><b>場地的標籤位置表</b>：程式裡和 PhotonVision 網頁上要用同一份。2026 年有焊接版和 AndyMark 版兩種場地，比賽前要確認。</li>
   <li><b>相機裝在哪裡</b>：從機器人中心量到鏡頭，單位是公尺；角度用弧度。前方是 +X、左方是 +Y、上方是 +Z。</li></ul>
   <p>同時看到多個標籤（MultiTag）時最準，所以先試它，不行再用單一標籤。</p>`,
   code:`private final PhotonPoseEstimator estimator =
    new PhotonPoseEstimator(tagLayout, robotToCamera);

public void update() {
  for (PhotonPipelineResult result : camera.getAllUnreadResults()) {
    Optional<EstimatedRobotPose> estimate = estimator.estimateCoprocMultiTagPose(result);
    if (estimate.isEmpty()) {
      estimate = estimator.estimateLowestAmbiguityPose(result);
    }

    // 影像有延遲，一定要傳拍攝當下的時間
    estimate.ifPresent(e -> drive.addVisionMeasurement(
        e.estimatedPose.toPose2d(), e.timestampSeconds));
  }
}`,
   tip:'MultiTag 要先在網頁的 Output 分頁打開 Do Multi-Target Estimation，而且相機要校正過、開啟 3D 模式。2027 年的 WPILib 還在改版，tagLayout 的類別名稱可能不同，請看當年的官方範例。'},
  {title:'哪些結果不能信', body:`
   <p>只看到一個標籤時，常常有兩個位置都說得通，算出來會在兩邊跳。這叫<b>模糊度（ambiguity）</b>。把可疑的結果丟掉，比全部相信更準：</p>
   <ul><li>單一標籤，模糊度超過 0.2 → 丟掉；是 -1 代表沒有算出來，也要丟掉</li>
   <li>單一標籤，距離太遠（例如超過 4 公尺）→ 丟掉</li>
   <li>位置在場地外面 → 一定是錯的</li></ul>
   <p>讀不到資料時，照這個順序檢查：</p>
   <ol><li>網頁打得開嗎？打不開是供電或網路問題</li><li>網頁上看得到標籤嗎？看不到就調曝光、對焦、標籤家族</li><li>隊號填對了嗎？</li><li>程式裡的相機名稱和網頁上一樣嗎？</li><li>PhotonLib 和 PhotonVision 的版本一樣嗎？</li></ol>`,
   think:{q:'相機正對著標籤時，模糊度反而比較高。安裝相機時可以怎麼避免？', a:'讓相機斜一點，不要正對標籤，並盡量讓畫面裡同時出現兩個以上的標籤。'}},
  ],
  qs:[
   {t:'mc', q:'先校正相機、再轉鏡頭對焦，會怎樣？', opts:['沒有影響','校正變不準，要重新校正','標籤編號會改變','網路會斷線'], a:1, ex:'對焦會改變鏡頭的光學特性，所以要先對焦再校正。'},
   {t:'mc', q:'這個循環 getAllUnreadResults() 回傳空的清單，代表什麼？', opts:['看不到任何標籤','從上次讀取之後還沒有新畫面','相機壞了','標籤編號錯誤'], a:1, ex:'相機比主控慢，有些循環本來就沒有新畫面。看不到標籤時，會有一筆結果，但裡面沒有目標。'},
   {t:'mc', q:'同一個循環裡，A、B 兩個機構都呼叫 camera.getAllUnreadResults()。會發生什麼事？', opts:['兩個都拿到相同結果','先呼叫的拿走新結果，後呼叫的通常拿到空清單','程式無法編譯','結果會變成兩倍'], a:1, ex:'讀完就清空。所以要集中在一個 Vision 類別讀取。'},
   {t:'predict', q:'標籤在畫面右邊，yaw = 10。turn 是多少？（往左轉為正）', code:'double turn = -0.02 * 10;\nSystem.out.println(turn);', opts:['0.2','-0.2','-20.0','10.0'], a:1, ex:'負值代表往右轉，剛好轉向標籤。'},
   {t:'mc', q:'把視覺位置加進位置估計時，為什麼要附上 timestampSeconds？', opts:['為了顯示在儀表板','畫面是稍早拍的，要修正「當時」的位置','Java 規定要有','讓相機拍快一點'], a:1, ex:'拍照、辨識、傳輸都要時間，這段時間機器人已經移動了。'},
  ]};
{ const at = ELECTIVES.findIndex(e=>e.id==='e-vision'); ELECTIVES.splice(at<0 ? ELECTIVES.length : at+1, 0, PV_COURSE); }

/* ---- 練習題用的模擬類別：方法名稱和 PhotonLib 相同 ---- */
const PV_TARGET = `class PhotonTrackedTarget {
  private final int id; private final double yaw;
  PhotonTrackedTarget(int id, double yaw) { this.id = id; this.yaw = yaw; }
  int getFiducialId() { return id; }
  double getYaw() { return yaw; }
}`;
const PV_CAMERA = PV_TARGET + `
class PhotonPipelineResult {
  private final List<PhotonTrackedTarget> targets;
  PhotonPipelineResult(List<PhotonTrackedTarget> targets) { this.targets = targets; }
  boolean hasTargets() { return !targets.isEmpty(); }
  List<PhotonTrackedTarget> getTargets() { return targets; }
}
class PhotonCamera {
  private List<PhotonPipelineResult> unread = new ArrayList<>();
  // 測試用：假裝相機拍到一張畫面
  void shoot(PhotonTrackedTarget... seen) { unread.add(new PhotonPipelineResult(List.of(seen))); }
  List<PhotonPipelineResult> getAllUnreadResults() { List<PhotonPipelineResult> r = unread; unread = new ArrayList<>(); return r; }
}`;
CODE_EX.push(
 { id:'v-find', cat:'PhotonVision', diff:'medium', title:'找出指定編號的標籤', wrap:'import java.util.*;\nclass Vision {\n/*CODE*/\n}', ctx:PV_TARGET,
   task:'畫面裡可能同時有好幾個標籤。完成 <code>yawOf</code>：在 <code>targets</code> 裡找出編號是 <code>id</code> 的標籤，回傳它的 yaw；找不到就回傳 <code>Optional.empty()</code>。',
   starter:'public static Optional<Double> yawOf(List<PhotonTrackedTarget> targets, int id) {\n    // 在這裡寫\n}\n',
   hint:'用 for 迴圈檢查 getFiducialId()，找到就 return Optional.of(...)；迴圈跑完都沒找到才 return Optional.empty()。',
   answer:'public static Optional<Double> yawOf(List<PhotonTrackedTarget> targets, int id) {\n    for (PhotonTrackedTarget target : targets) {\n        if (target.getFiducialId() == id) {\n            return Optional.of(target.getYaw());\n        }\n    }\n    return Optional.empty();\n}\n',
   tests:[{name:'只有一個標籤', on:false, run:'return Vision.yawOf(List.of(new PhotonTrackedTarget(7, 12.5)), 7).orElse(999.0);', want:12.5},{name:'目標不在第一個', on:false, run:'return Vision.yawOf(List.of(new PhotonTrackedTarget(3, -8.0), new PhotonTrackedTarget(7, 4.0)), 7).orElse(999.0);', want:4},{name:'畫面裡沒有這個編號', on:false, run:'return Vision.yawOf(List.of(new PhotonTrackedTarget(3, -8.0)), 7).isPresent();', want:false},{name:'什麼都沒看到', on:false, run:'return Vision.yawOf(new ArrayList<>(), 7).isPresent();', want:false},{name:'yaw 剛好是 0 也算看到', hide:1, on:false, run:'return Vision.yawOf(List.of(new PhotonTrackedTarget(7, 0.0)), 7).isPresent();', want:true}]},
 { id:'v-dist', cat:'PhotonVision', diff:'medium', title:'用仰角算距離', bare:true,
   task:'完成 <code>distanceTo</code>，回傳相機到標籤的水平距離（公尺）：<p><code>(標籤高度 - 相機高度) ÷ tan(相機仰角 + 目標 pitch)</code></p>兩個角度都是<b>度</b>，而 <code>Math.tan</code> 要用弧度。角度相加後小於或等於 0 時算不出距離，回傳 <code>-1</code>。',
   starter:'public static double distanceTo(double cameraHeight, double tagHeight, double cameraPitchDeg, double targetPitchDeg) {\n    // 在這裡寫\n}\n',
   hint:'先把兩個角度相加並檢查是不是 <= 0，再用 Math.toRadians 轉成弧度。',
   answer:'public static double distanceTo(double cameraHeight, double tagHeight, double cameraPitchDeg, double targetPitchDeg) {\n    double angle = cameraPitchDeg + targetPitchDeg;\n    if (angle <= 0) {\n        return -1;\n    }\n    return (tagHeight - cameraHeight) / Math.tan(Math.toRadians(angle));\n}\n',
   tests:[{name:'合計 45 度：距離等於高度差', call:'distanceTo(0.3, 1.3, 20, 25)', want:1},{name:'合計 30 度', call:'distanceTo(0.3, 1.2, 20, 10)', want:.9/Math.tan(Math.PI/6)},{name:'標籤在畫面下半部（pitch 是負的）', call:'distanceTo(0.25, 1.45, 30, -10)', want:1.2/Math.tan(Math.PI/9)},{name:'合計剛好 0 度 → -1', call:'distanceTo(0.3, 1.2, 20, -20)', want:-1},{name:'合計是負的 → -1', hide:1, call:'distanceTo(0.3, 1.2, 10, -15)', want:-1}]},
 { id:'v-read', cat:'PhotonVision', diff:'hard', title:'正確讀取相機', ctx:PV_CAMERA,
   wrap:'import java.util.*;\nclass Vision {\n  private final PhotonCamera camera;\n  private boolean visible = false;\n  private double yaw = 0;\n  Vision(PhotonCamera camera) { this.camera = camera; }\n  boolean isVisible() { return visible; }\n  double getYaw() { return yaw; }\n/*CODE*/\n}',
   task:'完成 <code>update()</code>，它每個循環會被呼叫一次。我們只在意 <b>7 號</b>標籤：<ul><li>這個循環<b>沒有新畫面</b>：<code>visible</code> 和 <code>yaw</code> 都保持原狀</li><li>有新畫面：以<b>最新一張</b>（清單的最後一個）為準。裡面有 7 號就把 <code>visible</code> 設成 true 並更新 <code>yaw</code>；沒有就設成 false，<code>yaw</code> 不變</li></ul>記得 <code>camera.getAllUnreadResults()</code> 讀完就會清空。',
   starter:'public void update() {\n    // 在這裡寫\n}\n',
   hint:'先把 getAllUnreadResults() 的結果存進變數，只呼叫一次。空的就直接 return；不然取 results.get(results.size() - 1)，先把 visible 設成 false 再找 7 號。',
   answer:'public void update() {\n    List<PhotonPipelineResult> results = camera.getAllUnreadResults();\n    if (results.isEmpty()) {\n        return;\n    }\n    PhotonPipelineResult latest = results.get(results.size() - 1);\n    visible = false;\n    for (PhotonTrackedTarget target : latest.getTargets()) {\n        if (target.getFiducialId() == 7) {\n            visible = true;\n            yaw = target.getYaw();\n        }\n    }\n}\n',
   tests:(()=>{ const P='PhotonCamera cam = new PhotonCamera(); Vision v = new Vision(cam); ', T=(i,y)=>`new PhotonTrackedTarget(${i}, ${y})`, R=' return v.isVisible() + " " + v.getYaw();';
     return [{name:'看到 7 號', on:false, run:P+`cam.shoot(${T(7,'5.0')}); v.update();`+R, want:'true 5.0'},{name:'沒有新畫面時保持原狀', on:false, run:P+`cam.shoot(${T(7,'5.0')}); v.update(); v.update(); v.update();`+R, want:'true 5.0'},{name:'一次來兩張，用最新那張', on:false, run:P+`cam.shoot(${T(7,'5.0')}); cam.shoot(${T(7,'-3.0')}); v.update();`+R, want:'true -3.0'},{name:'最新一張沒有 7 號 → 看不到', on:false, run:P+`cam.shoot(${T(7,'5.0')}); cam.shoot(${T(2,'9.0')}); v.update();`+R, want:'false 0.0'},{name:'同時有好幾個標籤', on:false, run:P+`cam.shoot(${T(2,'9.0')}, ${T(7,'1.5')}, ${T(4,'-6.0')}); v.update();`+R, want:'true 1.5'},{name:'標籤消失後 yaw 不變', hide:1, on:false, run:P+`cam.shoot(${T(7,'5.0')}); v.update(); cam.shoot(); v.update();`+R, want:'false 5.0'}]; })()},
 { id:'v-trust', cat:'PhotonVision', diff:'hard', title:'過濾不可靠的位置', bare:true,
   task:'完成 <code>shouldUse</code>，判斷視覺算出的位置能不能用。場地長 16.5 m、寬 8.0 m，左下角是 (0, 0)。<ul><li>沒看到標籤（<code>tagCount</code> 是 0）→ 不能用</li><li>位置在場地外面 → 不能用（剛好在邊線上可以）</li><li><b>只有 1 個標籤</b>時還要同時符合：模糊度在 0～0.2 之間（-1 代表沒算出來），而且距離不超過 4 m</li><li>2 個以上標籤：不用看模糊度和距離</li></ul>',
   starter:'public static boolean shouldUse(int tagCount, double ambiguity, double distance, double x, double y) {\n    // 在這裡寫\n}\n',
   hint:'把「不能用」的情況一個一個用 if 擋掉並 return false，最後 return true。',
   answer:'public static boolean shouldUse(int tagCount, double ambiguity, double distance, double x, double y) {\n    if (tagCount == 0) {\n        return false;\n    }\n    if (x < 0 || x > 16.5 || y < 0 || y > 8.0) {\n        return false;\n    }\n    if (tagCount == 1) {\n        return ambiguity >= 0 && ambiguity <= 0.2 && distance <= 4;\n    }\n    return true;\n}\n',
   tests:[{name:'單一標籤，又近又清楚', call:'shouldUse(1, 0.05, 2.0, 3.0, 4.0)', want:true},{name:'沒看到標籤', call:'shouldUse(0, 0.0, 0.0, 3.0, 4.0)', want:false},{name:'單一標籤，模糊度 0.35', call:'shouldUse(1, 0.35, 2.0, 3.0, 4.0)', want:false},{name:'單一標籤，距離 5.5 m', call:'shouldUse(1, 0.05, 5.5, 3.0, 4.0)', want:false},{name:'兩個標籤，距離 5.5 m 仍可用', call:'shouldUse(2, 0.35, 5.5, 3.0, 4.0)', want:true},{name:'兩個標籤，但位置在場外', call:'shouldUse(2, 0.0, 2.0, 17.2, 4.0)', want:false},{name:'模糊度 -1 不能用', hide:1, call:'shouldUse(1, -1.0, 2.0, 3.0, 4.0)', want:false},{name:'剛好在邊線上', hide:1, call:'shouldUse(1, 0.2, 4.0, 0.0, 8.0)', want:true},{name:'y 是負的', hide:1, call:'shouldUse(3, 0.0, 2.0, 3.0, -0.5)', want:false}]},
 { id:'v-align', cat:'PhotonVision', diff:'expert', title:'對準後自動結束',
   wrap:'class Drive extends Mechanism {\n  final TalonFX left = new TalonFX(1); final TalonFX right = new TalonFX(2);\n  final Vision vision = new Vision();\n  // 和 WPILib 一樣：正值往左轉（逆時針）\n  void rotate(double speed) { left.set(-speed); right.set(speed); }\n/*CODE*/\n}',
   ctx:'class Vision {\n  boolean visible = true; double yaw = 0;\n  boolean isVisible() { return visible; }\n  double getYaw() { return yaw; }   // PhotonVision：正值代表標籤在右邊\n}',
   task:'自動程序需要「對準了就做下一步」。完成 <code>faceTag()</code>，命名為 <code>"Face Tag"</code>。每個循環：<ul><li>看不到標籤：<code>rotate(0)</code></li><li>yaw 在 ±1.5 度以內：<code>rotate(0)</code>，並算一次「對準」</li><li>其他：用 <code>0.02 × yaw</code> 的大小<b>轉向標籤</b>，限制在 ±0.3</li></ul><b>連續 10 個循環</b>都對準才結束；中間偏掉或看不到就重新數。被取消時 <code>rotate(0)</code>。',
   starter:'public Command faceTag() {\n    // 在這裡寫\n}\n',
   hint:'注意正負號：標籤在右邊（yaw 為正）要往右轉，也就是 rotate 的負值。用 int count 計數，while (count < 10)，沒對準就 count = 0。',
   answer:'public Command faceTag() {\n    return run(coroutine -> {\n        int count = 0;\n        while (count < 10) {\n            double speed = 0;\n            if (!vision.isVisible()) {\n                count = 0;\n            } else if (Math.abs(vision.getYaw()) <= 1.5) {\n                count++;\n            } else {\n                count = 0;\n                speed = MathUtil.clamp(-0.02 * vision.getYaw(), -0.3, 0.3);\n            }\n            rotate(speed);\n            coroutine.yield();\n        }\n    }).whenCanceled(() -> rotate(0)).named("Face Tag");\n}\n',
   tests:(()=>{ const go=s=>{ const c=s.cmd('Drive','faceTag'); return [c,s.f(s.o,'vision')]; };
     return [{name:'標籤在右邊 10 度 → 往右轉 0.2', sim:s=>{ const [c,v]=go(s); s.set(v,'yaw',10); s.tick(); s.near(s.v(1),.2,'左側輸出'); s.near(s.v(2),-.2,'右側輸出'); }},{name:'標籤在左邊很遠 → 往左轉，限制在 0.3', sim:s=>{ const [c,v]=go(s); s.set(v,'yaw',-28); s.tick(); s.near(s.v(1),-.3,'左側輸出'); s.near(s.v(2),.3,'右側輸出'); }},{name:'看不到標籤：停住等待，不能結束', sim:s=>{ const [c,v]=go(s); s.set(v,'visible',false); s.run(.5); s.near(s.v(1),0,'左側輸出'); s.ok(s.running(c),'看不到標籤時，不應該當成對準而結束'); }},{name:'連續對準後結束，並停下來', sim:s=>{ const [c,v]=go(s); s.set(v,'yaw',12); s.run(.2); s.set(v,'yaw',1); s.run(.1); s.ok(s.running(c),'才對準約 5 個循環就結束了'); s.run(.3); s.ok(!s.running(c),'已經連續對準超過 10 個循環，指令應該要結束'); s.near(s.v(1),0,'結束後左側輸出'); }},{name:'中間偏掉要重新數', sim:s=>{ const [c,v]=go(s); for(let k=0;k<5;k++){ s.set(v,'yaw',.5); s.run(.12); s.set(v,'yaw',6); s.run(.04); } s.ok(s.running(c),'每次都沒有連續對準 10 個循環，不應該結束'); }},{name:'中間看不到也要重新數', hide:1, sim:s=>{ const [c,v]=go(s); for(let k=0;k<5;k++){ s.set(v,'visible',true); s.run(.12); s.set(v,'visible',false); s.run(.04); } s.ok(s.running(c),'標籤中途消失過，不應該繼續累計'); }},{name:'取消時停止', hide:1, sim:s=>{ const [c,v]=go(s); s.set(v,'yaw',10); s.run(.1); s.cancel(c); s.near(s.v(1),0,'取消後左側輸出'); s.named(c,'Face Tag'); }}]; })()},
);

DEBUG.push(
 {id:'d33', diff:'medium', topic:'延伸', code:'PhotonCamera camera = new PhotonCamera("Front");\n// PhotonVision 網頁上的相機名稱：front_cam', q:'網頁上看得到標籤，程式卻一直讀不到結果。最可能的原因？', opts:['標籤太小','程式裡的相機名稱和網頁上不一樣','相機要先校正才能連線','要把 camera 設成 static'], a:1, ex:'程式靠名稱找相機，要和 PhotonVision 網頁上的名稱完全相同。'},
 {id:'d34', diff:'hard', topic:'延伸', code:'public void update() {\n  if (camera.getAllUnreadResults().isEmpty()) return;\n  var results = camera.getAllUnreadResults();\n  var latest = results.get(results.size() - 1);\n  targets = latest.getTargets();\n}', q:'一收到畫面就出現 IndexOutOfBoundsException。為什麼？', opts:['results.size() 要改成 results.length','第一次呼叫已經把結果清空，第二次拿到空清單，get(-1) 就出錯','getTargets() 回傳 null','相機的 FPS 太高'], a:1, ex:'只呼叫一次，存進變數後再檢查是不是空的。'},
 {id:'d35', diff:'hard', topic:'延伸', code:'estimate.ifPresent(e -> drive.addVisionMeasurement(\n    e.estimatedPose.toPose2d(),\n    Timer.getFPGATimestamp()));', q:'停著時位置很準，一開動位置就往後拉。怎麼修？', opts:['把相機裝高一點','改傳 e.timestampSeconds，也就是拍攝當下的時間','把 toPose2d() 拿掉','每個循環呼叫兩次'], a:1, ex:'畫面是稍早拍的。傳現在的時間，等於把舊位置當成現在的位置。'},
);

REFERENCE.push(
 {cat:'PhotonVision', term:'PhotonCamera', desc:'代表一台相機，名稱要和 PhotonVision 網頁上完全相同。', code:'PhotonCamera camera = new PhotonCamera("front");\ncamera.isConnected();'},
 {cat:'PhotonVision', term:'getAllUnreadResults', desc:'上次讀取後的所有新結果，讀完就清空。每個循環只呼叫一次。', code:'for (var result : camera.getAllUnreadResults()) {\n  targets = result.getTargets();\n}'},
 {cat:'PhotonVision', term:'hasTargets / getBestTarget', desc:'先確認有目標再取，不然會發生 null 錯誤。', code:'if (result.hasTargets()) {\n  var best = result.getBestTarget();\n}'},
 {cat:'PhotonVision', term:'PhotonTrackedTarget', desc:'一個目標：編號、左右角度（右為正）、上下角度（上為正）、面積百分比。', code:'tag.getFiducialId();\ntag.getYaw();\ntag.getPitch();\ntag.getArea();'},
 {cat:'PhotonVision', term:'getPoseAmbiguity', desc:'單一標籤的 3D 位置有多不確定。超過 0.2 不可靠，-1 是沒算出來。', code:'double a = tag.getPoseAmbiguity();\nboolean ok = a >= 0 && a <= 0.2;'},
 {cat:'PhotonVision', term:'PhotonUtils 算距離', desc:'用高度差和角度算距離，長度是公尺、角度是弧度。', code:'PhotonUtils.calculateDistanceToTargetMeters(\n  cameraHeight, tagHeight, cameraPitch,\n  Units.degreesToRadians(tag.getPitch()));'},
 {cat:'PhotonVision', term:'PhotonPoseEstimator', desc:'用標籤反推機器人位置。先試多標籤，沒有結果再用單一標籤。', code:'var pose = estimator.estimateCoprocMultiTagPose(result);\nif (pose.isEmpty())\n  pose = estimator.estimateLowestAmbiguityPose(result);'},
);
