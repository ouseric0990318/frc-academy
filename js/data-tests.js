/* =========================================================
   練習題的測試案例
   程式會先在 java-vm.js 編譯，再用這裡的測試實際執行；不比對寫法，只看行為。
   call：呼叫方法比對回傳值　main：執行 main 比對輸出　sim：模擬機器人（時間、按鍵、感測器、馬達）
   need：題目指定要用的語法　hide：隱藏測試，只顯示有沒有通過
   ========================================================= */
(function(){
  const X = (id, o) => Object.assign(CODE_EX.find(e=>e.id===id), o);
  const INTAKE = `class Intake extends Mechanism {
  final SparkMax roller = new SparkMax(5, MotorType.kBrushless);
  final DigitalInput beamBreak = new DigitalInput(0);
  public boolean hasPiece() { return !beamBreak.get(); }
/*CODE*/
}`;

  X('c-const', { tests:[
    {name:'INTAKE_ID 是 5', on:false, call:'Constants.INTAKE_ID', want:5},{name:'MAX_SPEED 是 4.5', on:false, call:'Constants.MAX_SPEED', want:4.5},
    {name:'型別是 int 和 double，並宣告成 public static final', need:p=>/public\s+static\s+final\s+int\s+INTAKE_ID/.test(p)&&/public\s+static\s+final\s+double\s+MAX_SPEED/.test(p), msg:'兩個常數都要寫成 public static final，型別分別是 int 和 double'}]});
  X('c-method', { cls:'Rectangle', tests:[{call:'new Rectangle().area(2, 3.5)', want:7},{call:'new Rectangle().area(0.5, 0.5)', want:0.25},{call:'new Rectangle().area(0, 9)', want:0, hide:1}]});
  X('c-clamp', { bare:true, tests:[{call:'clamp(1.8)', want:1},{call:'clamp(-3.0)', want:-1},{call:'clamp(0.35)', want:0.35},{call:'clamp(-0.99)', want:-0.99, hide:1},{call:'clamp(1.0)', want:1, hide:1}]});
  X('c-ctor', { cls:'Arm', tests:[
    {name:'new Arm(30).getAngle()', on:false, call:'new Arm(30).getAngle()', want:30},{name:'兩個手臂各記各的角度', on:false, run:'Arm a = new Arm(10); Arm b = new Arm(75.5); return a.getAngle() + b.getAngle();', want:85.5},
    {name:'angle 是 private', need:/private\s+(final\s+)?double\s+angle/, msg:'angle 要宣告成 private double'}]});
  X('c-lambda', {
    wrap:'class Solution {\n  static class Stick { double y; double getLeftY() { return y; } }\n  static class Sensor { boolean p; boolean hasPiece() { return p; } }\n  static Object go(double y, boolean p, boolean first) {\n    Stick controller = new Stick(); Sensor intake = new Sensor();\n/*CODE*/\n    controller.y = y; intake.p = p;\n    if (first) return forward.getAsDouble();\n    return full.getAsBoolean();\n  }\n}',
    tests:[{name:'搖桿往前推（-0.8）時 forward 是 0.8', call:'go(-0.8, false, true)', want:0.8},{name:'吸到球時 full 是 true', call:'go(0, true, false)', want:true},{name:'沒有球時 full 是 false', call:'go(0, false, false)', want:false},{name:'full 用方法參考', need:/intake\s*::\s*hasPiece/, msg:'題目要求用方法參考 intake::hasPiece'}]});

  X('c-mech', { ctx:'class Constants { static final int INTAKE_ID = 5; }', tests:[
    {name:'Intake 繼承 Mechanism，滾輪是 CAN ID 5 的 SparkMax', sim:s=>{ const o=s.make('Intake'); s.ok(s.R.isA(o,'Mechanism'),'Intake 還沒有 extends Mechanism'); s.m(5,'SparkMax'); s.ok(s.f(o,'roller')===s.m(5),'欄位名稱要是 roller'); }},
    {name:'hasPiece() 會隨感測器改變', sim:s=>{ const o=s.make('Intake'); s.dio(0,true); s.ok(s.call(o,'hasPiece')===false,'光沒被擋住（get() 是 true）時，hasPiece() 應該是 false'); s.dio(0,false); s.ok(s.call(o,'hasPiece')===true,'光被擋住時，hasPiece() 應該是 true'); }}]});
  X('c-yield', { wrap:INTAKE, tests:[
    {name:'還沒吸到球時，滾輪以 0.8 持續轉動', sim:s=>{ s.cmd('Intake','grab'); s.run(.5); s.near(s.v(5),.8,'滾輪輸出'); }},
    {name:'吸到球後停止，指令結束', sim:s=>{ const c=s.cmd('Intake','grab'); s.run(.3); s.dio(0,false); s.run(.06); s.near(s.v(5),0,'吸到球後滾輪輸出'); s.ok(!s.running(c),'吸到球後指令應該要結束'); }},
    {name:'名稱是 "Intake Grab"', sim:s=>s.named(s.cmd('Intake','grab'),'Intake Grab')},
    {name:'一開始就有球時不轉', hide:1, sim:s=>{ s.dio(0,false); s.cmd('Intake','grab'); s.tick(); s.near(s.v(5),0,'滾輪輸出'); }}]});
  X('c-wait', { wrap:INTAKE, tests:[
    {name:'先以 -1.0 反轉', sim:s=>{ s.cmd('Intake','eject'); s.run(.3); s.near(s.v(5),-1,'0.3 秒時滾輪輸出'); }},
    {name:'剛好 0.5 秒後停止', sim:s=>{ const c=s.cmd('Intake','eject'); s.run(.46); s.near(s.v(5),-1,'0.46 秒時滾輪輸出'); s.run(.1); s.near(s.v(5),0,'0.56 秒時滾輪輸出'); s.ok(!s.running(c),'停止後指令應該要結束'); }}]});
  X('c-sensor', { wrap:'class Shooter extends Mechanism {\n  final SparkMax flywheel = new SparkMax(1, MotorType.kBrushless);\n  final SparkMax feeder = new SparkMax(2, MotorType.kBrushless);\n  boolean ready = false;\n  public boolean atSpeed() { return ready; }\n/*CODE*/\n}', tests:[
    {name:'飛輪先加速，轉速到之前不送球', sim:s=>{ s.cmd('Shooter','shoot'); s.run(.5); s.near(s.v(1),1,'飛輪輸出'); s.near(s.v(2),0,'轉速到之前 feeder 輸出'); }},
    {name:'轉速到了才送球，0.3 秒後全部停止', sim:s=>{ const c=s.cmd('Shooter','shoot'); s.run(.3); s.set(s.o,'ready',true); s.run(.2); s.near(s.v(2),1,'送球時 feeder 輸出'); s.near(s.v(1),1,'送球時飛輪輸出'); s.run(.2); s.near(s.v(2),0,'最後 feeder 輸出'); s.near(s.v(1),0,'最後飛輪輸出'); s.ok(!s.running(c),'射完指令應該要結束'); }}]});
  const FAKE = 'class Fake extends Mechanism {\n  private final String n; Fake(String n) { this.n = n; }\n  Command go(String what, double sec) { return run(co -> co.wait(Seconds.of(sec))).named(n + "." + what); }\n}\n';
  X('c-await', { wrap:'class Autos {\n  final FakeIntake intake = new FakeIntake(); final FakeArm arm = new FakeArm();\n/*CODE*/\n}', ctx:FAKE+'class FakeIntake extends Fake { FakeIntake() { super("intake"); } Command grab() { return go("grab", 0.2); } Command eject() { return go("eject", 0.2); } }\nclass FakeArm extends Fake { FakeArm() { super("arm"); } Command toAngle(double a) { return go("toAngle(" + a + ")", 0.3); } }', tests:[
    {name:'吸球 → 手臂到 90 度 → 吐球，一個做完才做下一個', sim:s=>{ const c=s.cmd('Autos','pickAndPlace'); s.run(1.2); s.order('intake.grab','arm.toAngle(90.0)','intake.eject'); s.ended('intake.eject'); s.ok(!s.running(c),'全部做完後指令應該要結束'); }},
    {name:'名稱是 "Pick And Place"', sim:s=>s.named(s.cmd('Autos','pickAndPlace'),'Pick And Place')}]});
  X('c-parallel', { wrap:'class Autos {\n  final FakeDrive drive = new FakeDrive(); final FakeArm arm = new FakeArm(); final FakeElevator elevator = new FakeElevator(); final FakeIntake intake = new FakeIntake();\n/*CODE*/\n}', ctx:FAKE+'class FakeDrive extends Fake { FakeDrive() { super("drive"); } Command driveDistance(Distance d) { return go("driveDistance(" + d.baseUnitMagnitude() + ")", 0.3); } }\nclass FakeArm extends Fake { FakeArm() { super("arm"); } Command toScore() { return go("toScore", 0.2); } }\nclass FakeElevator extends Fake { FakeElevator() { super("elevator"); } Command toTop() { return go("toTop", 0.5); } }\nclass FakeIntake extends Fake { FakeIntake() { super("intake"); } Command eject() { return go("eject", 0.2); } }', tests:[
    {name:'先開 2 公尺，到了才動手臂和升降機', sim:s=>{ s.cmd('Autos','scoreAuto'); s.run(2); s.order('drive.driveDistance(2.0)','arm.toScore'); s.order('drive.driveDistance(2.0)','elevator.toTop'); }},
    {name:'手臂和升降機同時開始', sim:s=>{ s.cmd('Autos','scoreAuto'); s.run(2); s.near(s.began('arm.toScore'),s.began('elevator.toTop'),'兩個指令的開始時間',.021); }},
    {name:'兩個都到位才吐球', sim:s=>{ const c=s.cmd('Autos','scoreAuto'); s.run(2); s.order('arm.toScore','intake.eject'); s.order('elevator.toTop','intake.eject'); s.ended('intake.eject'); s.ok(!s.running(c),'吐球後指令應該要結束'); s.named(c,'Score Auto'); }}]});
  X('c-bind', { wrap:'class Robot extends TimedRobot {\n  final Intake intake = new Intake(); final Shooter shooter = new Shooter();\n  final CommandXboxController controller = new CommandXboxController(0);\n/*CODE*/\n  @Override public void robotPeriodic() { Scheduler.getDefault().run(); }\n}', ctx:'class Intake extends Mechanism { final SparkMax m = new SparkMax(1, MotorType.kBrushless); public Command idle() { return run(c -> { while (true) { m.set(0); c.yield(); } }).named("idle"); } Command grab() { return run(c -> { m.set(0.8); c.wait(Seconds.of(0.5)); }).named("grab"); } }\nclass Shooter extends Mechanism { final SparkMax m = new SparkMax(2, MotorType.kBrushless); Command spinUp() { return run(c -> { m.set(1); c.park(); }).whenCanceled(() -> m.set(0)).named("spinUp"); } }', tests:[
    {name:'沒按按鍵時，intake 執行預設指令', sim:s=>{ s.robot(); s.run(.1); s.ok(s.running('idle'),'intake 的預設指令沒有在執行'); s.ok(!s.running('grab')&&!s.running('spinUp'),'沒按按鍵就有指令在跑'); }},
    {name:'點一下 A，grab 會做到完', sim:s=>{ s.robot(); s.run(.1); s.press('a'); s.run(.04); s.release('a'); s.run(.2); s.near(s.v(1),.8,'放開 A 之後滾輪輸出'); s.run(.5); s.ok(s.running('idle'),'grab 結束後沒有回到預設指令'); }},
    {name:'按住 B 轉、放開 B 停', sim:s=>{ s.robot(); s.run(.1); s.press('b'); s.run(.2); s.near(s.v(2),1,'按住 B 時飛輪輸出'); s.release('b'); s.run(.1); s.near(s.v(2),0,'放開 B 後飛輪輸出'); }}]});
  X('c-scheduler', { tests:[
    {name:'每 20 ms 都會推進排程器', sim:s=>{ s.robot(); for(let i=0;i<5;i++){ s.tick(); s.ok(s.R.S.ran,'robotPeriodic() 執行時沒有呼叫 Scheduler.getDefault().run()'); } }},
    {name:'有加 @Override', need:/@Override\s+public\s+void\s+robotPeriodic\s*\(/, msg:'robotPeriodic() 前面要加 @Override'}]});

  X('c-pid', { wrap:'class Arm extends Mechanism {\n  final TalonFX motor = new TalonFX(1);\n  final PIDController pid = new PIDController(0.01, 0, 0);\n  double angle = 0;\n  public double getAngle() { return angle; }\n  public boolean atAngle(double t) { return Math.abs(angle - t) < 2; }\n  public double gravityFF() { return 0.05 * Math.cos(Math.toRadians(angle)); }\n/*CODE*/\n}', tests:[
    {name:'輸出 = PID 計算結果 + 重力前饋', sim:s=>{ s.cmd('Arm','toAngle',60); s.tick(); s.near(s.v(1),.65,'在 0 度、目標 60 度時馬達輸出',1e-4); }},
    {name:'每個循環都用最新角度重算', sim:s=>{ s.cmd('Arm','toAngle',60); s.tick(); s.set(s.o,'angle',30); s.tick(); s.near(s.v(1),.3+.05*Math.cos(Math.PI/6),'移動到 30 度時馬達輸出',1e-4); }},
    {name:'手臂真的會到目標，到了就結束', sim:s=>{ const c=s.cmd('Arm','toAngle',60); for(let i=0;i<400&&s.running(c);i++){ s.tick(); s.set(s.o,'angle',s.f(s.o,'angle')+s.v(1)*6); } s.ok(!s.running(c),'模擬 8 秒後指令還沒結束'); s.near(s.f(s.o,'angle'),60,'最後角度',2.1); }},
    {name:'名稱是 "Arm To 60.0"', sim:s=>s.named(s.cmd('Arm','toAngle',60),'Arm To 60.0')}]});
  X('c-race', { wrap:'class Autos {\n  final FakeShooter shooter = new FakeShooter(); final Mechanism feeder = new Mechanism();\n  Command feedWhenReady() { return feeder.run(c -> c.wait(Seconds.of(0.4))).named("feed"); }\n/*CODE*/\n}', ctx:'class FakeShooter extends Mechanism { Command spinUp(double rpm) { return run(c -> c.park()).named("spinUp(" + rpm + ")"); } }', tests:[
    {name:'飛輪和送球同時開始', sim:s=>{ s.cmd('Autos','shootSequence'); s.run(.1); s.near(s.began('spinUp(4000.0)'),s.began('feed'),'兩個指令的開始時間',.021); }},
    {name:'送完球就取消飛輪，整個指令結束', sim:s=>{ const c=s.cmd('Autos','shootSequence'); s.run(.6); s.ended('feed'); s.ended('spinUp(4000.0)','cancel'); s.ok(!s.running(c),'送完球後整個指令應該要結束'); s.named(c,'Shoot'); }}]});

  X('c-deadband', { bare:true, tests:[{call:'applyDeadband(0.05)', want:0},{call:'applyDeadband(-0.05)', want:0},{call:'applyDeadband(0.6)', want:0.6},{call:'applyDeadband(-0.45)', want:-0.45},{name:'剛好 0.1', call:'applyDeadband(0.1)', want:0.1, hide:1}]});
  X('c-countdown', { tests:[{name:'依序印出 5 到 1', main:true, out:'5\n4\n3\n2\n1'},{name:'用 while 迴圈', need:/\bwhile\s*\(/, msg:'題目要求用 while 迴圈'},{name:'起點改成 8 也會正確倒數', main:true, sub:[[/int\s+n\s*=\s*5/,'int n = 8']], subMsg:'找不到 int n = 5;', out:'8\n7\n6\n5\n4\n3\n2\n1'}]});
  X('c-equals', { bare:true, tests:[{name:'isRed("Red")', call:'isRed(new StringBuilder("Red").toString())', want:true},{call:'isRed("Blue")', want:false},{name:'大小寫不同不算', call:'isRed("red")', want:false, hide:1}]});
  X('c-maxcurrent', { tests:[{name:'印出 41.7', main:true, out:'41.7'},{name:'最大值在第一個', main:true, sub:[['{12.5, 30.2, 18.0, 41.7, 25.3}','{50.5, 30.2, 18.0}']], out:'50.5'},{name:'最大值在最後一個', main:true, sub:[['{12.5, 30.2, 18.0, 41.7, 25.3}','{3.0, 8.0, 9.5}']], out:'9.5', hide:1}]});
})();
