/* =========================================================
   術科考試專用題庫：不會出現在「程式實作」「除錯挑戰」和每日挑戰，也不和練習題重複
   tests 的 g 是扣分項目編號，對應 exam.js 裡該題 d 的順序；hide 的測試考試中只在交卷後計分
   ========================================================= */
const EXAM_ROBOT = (field, body) => `
// ---------- Robot.java ----------
public class Robot extends TimedRobot {
    ${field}
    private final CommandXboxController controller = new CommandXboxController(0);

    public Robot() {
${body.map(l=>'        '+l+'\n').join('')}    }

    @Override
    public void robotPeriodic() {
        Scheduler.getDefault().run();
    }
}
`;
/* 測試用的小工具：不排程，只拿到指令；馬達第一次轉動的紀錄；除了預設指令以外還在跑的指令 */
const exCmd = (s, cls, m, ...a) => { s.o = s.make(cls); const c = s.call(s.o, m, ...a); s.ok(c!=null, `${m}() 回傳了 null，沒有得到指令`); return c; };
const exFirst = (s, id) => s.R.trace.find(e=>e.m.f_id===id && e.v!==0);
const exBusy = (s, idle) => s.R.S.run_.some(x=>x.cmd.f_nm!==idle);
/* 按住才執行、放開就取消。指令本身忘了 yield 而卡死時（另一項會扣分），改看按鍵綁定，不重複扣分 */
const exHold = (s, btn, label, idle, id) => {
  s.robot(); s.run(.1); s.ok(!exBusy(s,idle), `還沒按${label}就有其他指令在執行`);
  try{ s.press(btn); s.run(.3); s.ok(s.v(id)!==0, `按住${label}時馬達沒有轉`); s.release(btn); s.run(.1); s.ok(!exBusy(s,idle), `放開${label}之後指令還在執行`); }
  catch(e){
    if(e.kind!=='loop') throw e;
    const on = b => s.go(s.R.ci(b.tr,'getAsBoolean',[])), hit = s.R.S.binds.filter(b=>{ s.press(btn); const x=on(b); s.release(btn); return x && !on(b); });
    s.ok(hit.some(b=>b.k==='whileTrue'), `${label}沒有用 whileTrue 綁定`);
  }
};
/* 攔下 Robot 傳給 drive.arcade(...) 的兩個數值，和 arcade() 自己寫得對不對分開看 */
const exArcade = s => {
  const m = (s.R.K.Drive.mb.arcade||[])[0], cap = [];
  if(m){ const f = m.f; m.f = function*(self, ...a){ cap.splice(0, 2, ...a); return yield* f(self, ...a); }; }
  return i => { if(!cap[i]) return null; const v = s.go(s.R.ci(cap[i],'getAsDouble',[])); return typeof v==='number' ? v : v.v; };
};

const EXAM_EX = [
 /* ---------- 第一階段 A：Java 基礎 ---------- */
 { id:'t-var', title:'變數與輸出', time:3,
   task:'宣告 <code>int</code> 變數 <code>teamNumber</code>，值為 <code>8585</code>；以及 <code>String</code> 變數 <code>name</code>，值為你的名字。然後用 <code>System.out.println</code> 印出「我是 ○○○，隊號 8585」（要用這兩個變數組出來）。',
   starter:`public class Main {
    public static void main(String[] args) {
        // 在這裡寫
    }
}
`,
   answer:`public class Main {
    public static void main(String[] args) {
        int teamNumber = 8585;
        String name = "小明";
        System.out.println("我是 " + name + "，隊號 " + teamNumber);
    }
}
`,
   tests:[
    {g:0, name:'有 int teamNumber = 8585 和 String name', need:p=>/\bint\s+teamNumber\b/.test(p)&&/\bteamNumber\s*=\s*8585\s*[;,]/.test(p)&&/\bString\s+name\b/.test(p)&&/\bname\s*=\s*"_"\s*[;,]/.test(p), msg:'需要 int teamNumber = 8585; 和 String name = "你的名字";'},
    {g:1, name:'印出「我是 ○○○，隊號 8585」', main:true, out:/我是\s*\S.*[，,]\s*隊號\s*8585/},
    {g:1, name:'句子是用兩個變數組出來的', hide:1, main:true, sub:[[/=\s*(?:8585\b|"8585")/, m=>m.includes('"')?'= "254"':'= 254'],[/=\s*"(?!254")[^"\n]*"\s*(?=[;,])/, '= "測試員"']], subMsg:'找不到兩個變數的值，句子要用變數組出來', out:/我是\s*測試員\s*[，,]\s*隊號\s*254/}]},
 { id:'t-battery', title:'電池能不能用', time:5, bare:true,
   task:'完成 <code>batteryStatus</code>：電壓 <code>voltage</code> 在 12.0 V 以上（含 12.0）回傳 <code>"可用"</code>，否則回傳 <code>"請更換"</code>。',
   starter:`public static String batteryStatus(double voltage) {
    // 在這裡寫 if / else
}
`,
   answer:`public static String batteryStatus(double voltage) {
    if (voltage >= 12.0) {
        return "可用";
    } else {
        return "請更換";
    }
}
`,
   tests:[
    {g:0, name:'剛好 12.0 V', call:'batteryStatus(12.0)', want:'可用', hide:1},{g:0, name:'11.99 V', call:'batteryStatus(11.99)', want:'請更換', hide:1},
    {g:1, call:'batteryStatus(12.6)', want:'可用'},{g:1, call:'batteryStatus(13.1)', want:'可用', hide:1},
    {g:2, call:'batteryStatus(11.2)', want:'請更換'},{g:2, call:'batteryStatus(0.0)', want:'請更換', hide:1}]},
 { id:'t-sum', title:'1 加到 100', time:5,
   task:'用 <code>for</code> 迴圈算出 1 + 2 + … + 100，存在 <code>int</code> 變數 <code>sum</code> 裡，最後印出 <code>sum</code>（答案是 5050）。',
   starter:`public class Main {
    public static void main(String[] args) {
        int sum = 0;
        // 在這裡寫 for 迴圈
    }
}
`,
   answer:`public class Main {
    public static void main(String[] args) {
        int sum = 0;
        for (int i = 1; i <= 100; i++) {
            sum += i;
        }
        System.out.println(sum);
    }
}
`,
   tests:[
    {g:0, name:'印出的結果是 5050', main:true, out:/(^|\D)5050\s*$/},
    {g:1, name:'用 for 迴圈加出來，沒有直接寫答案', need:p=>/\bfor\s*\(/.test(p)&&!/\b5050\b/.test(p), msg:'要用 for 迴圈一個一個加進 sum，不能直接寫 5050'},
    {g:1, name:'每個數字都有加進 sum', hide:1, main:true, out:o=>{ const n=+(o.match(/(\d+)\s*$/)||[])[1]; return [4949,4950,5049,5050,5150,5151].includes(n)||'迴圈裡沒有把每個數字累加到 sum'; }},
    {g:2, name:'迴圈結束後印出一次 sum', main:true, out:o=>!/\d/.test(o)?'沒有印出 sum':o.trim().split('\n').length===1||'sum 要在迴圈結束後只印一次'}]},
 { id:'t-scores', title:'比賽總分與平均', time:8,
   task:'用迴圈把 <code>scores</code> 加總到 <code>int total</code>，再算出 <code>double average</code>（平均要有小數）。最後依序印出 <code>total</code> 和 <code>average</code>，各一行。',
   starter:`public class Main {
    public static void main(String[] args) {
        int[] scores = {45, 62, 38, 71, 55};
        int total = 0;
        // 在這裡寫
    }
}
`,
   answer:`public class Main {
    public static void main(String[] args) {
        int[] scores = {45, 62, 38, 71, 55};
        int total = 0;
        for (int s : scores) {
            total += s;
        }
        double average = (double) total / scores.length;
        System.out.println(total);
        System.out.println(average);
    }
}
`,
   tests:[
    {g:0, name:'用迴圈走訪 scores', need:p=>/\b(for|while)\s*\(/.test(p)&&(p.match(/\bscores\b/g)||[]).length>=2, msg:'需要用迴圈走過 scores'},
    {g:1, name:'印出總分 271', main:true, out:/(^|\D)271(\D|$)/},
    {g:1, name:'換成別場的分數，總分也要對', hide:1, main:true, sub:[['{45, 62, 38, 71, 55}','{10, 11, 20, 30, 40}']], out:/(^|\D)111(\D|$)/},
    {g:2, name:'印出平均 54.2', main:true, out:/(^|\D)54\.2(\D|$)/},
    {g:2, name:'換成別場的分數，平均也要對', hide:1, main:true, sub:[['{45, 62, 38, 71, 55}','{10, 11, 20, 30, 40}']], out:/(^|\D)22\.2(\D|$)/}]},
 { id:'t-max', title:'較大的數', time:5, cls:'Main',
   task:'寫一個 <code>public static int maxOf(int a, int b)</code>，回傳兩數中較大的那個，並在 <code>main</code> 裡呼叫一次 <code>maxOf</code>。',
   starter:`public class Main {
    // 在這裡寫 maxOf

    public static void main(String[] args) {
        // 在這裡呼叫 maxOf
    }
}
`,
   answer:`public class Main {
    public static int maxOf(int a, int b) {
        if (a > b) {
            return a;
        }
        return b;
    }

    public static void main(String[] args) {
        System.out.println(maxOf(3, 7));
    }
}
`,
   tests:[
    {g:0, name:'宣告成 public static int maxOf(int a, int b)', need:/public\s+static\s+int\s+maxOf\s*\(\s*(final\s+)?int\s+\w+\s*,\s*(final\s+)?int\s+\w+\s*\)/, msg:'方法要寫成 public static int maxOf(int a, int b)'},
    {g:1, call:'Main.maxOf(3, 7)', want:7},{g:1, call:'Main.maxOf(9, 2)', want:9},{g:1, call:'Main.maxOf(-5, -8)', want:-5, hide:1},{g:1, call:'Main.maxOf(4, 4)', want:4, hide:1},
    {g:2, name:'main 裡有呼叫 maxOf', need:p=>(p.match(/\bmaxOf\s*\(/g)||[]).length>=2, msg:'main 裡還沒有呼叫 maxOf'}]},

 /* ---------- 第二階段 B：Commands v3 ---------- */
 { id:'t-stick', title:'顯示搖桿數值', time:8,
   task:'把左搖桿 Y 軸的值即時顯示在 SmartDashboard 上，名稱用 <code>"Left Y"</code>。要放在每 20 ms 都會執行的地方，數值才會一直更新。',
   starter:`public class Robot extends TimedRobot {
    private final CommandXboxController controller = new CommandXboxController(0);

    @Override
    public void robotPeriodic() {
        Scheduler.getDefault().run();
        // 在這裡寫
    }
}
`,
   answer:`public class Robot extends TimedRobot {
    private final CommandXboxController controller = new CommandXboxController(0);

    @Override
    public void robotPeriodic() {
        Scheduler.getDefault().run();
        SmartDashboard.putNumber("Left Y", controller.getLeftY());
    }
}
`,
   tests:[
    {g:0, name:'儀表板的 "Left Y" 是左搖桿 Y 軸', sim:s=>{ s.axis('leftY',.4); s.axis('leftX',.1); s.axis('rightX',.2); s.axis('rightY',-.7); s.robot(); s.tick(); const d=s.dash('Left Y'); s.ok(d,'儀表板上沒有 "Left Y"'); s.near(d.v,.4,'Left Y '); }},
    {g:1, name:'推動搖桿時，儀表板的數值立刻更新', sim:s=>{ s.robot(); for(const v of [.1,-.5,.9]){ for(const a of ['leftY','leftX','rightX','rightY']) s.axis(a,v); s.tick(); s.ok(Object.values(s.R.dash).some(d=>Math.abs(Math.abs(d.v)-Math.abs(v))<1e-6),`搖桿推到 ${v} 時，儀表板的數值沒有跟著變`); } }},
    {g:1, name:'自動階段也會更新', hide:1, sim:s=>{ s.robot('auto'); for(const v of [.2,-.6]){ for(const a of ['leftY','leftX','rightX','rightY']) s.axis(a,v); s.tick(); s.ok(Object.values(s.R.dash).some(d=>Math.abs(Math.abs(d.v)-Math.abs(v))<1e-6),'不是每個模式都會更新，要寫在 robotPeriodic() 裡'); } }}]},
 { id:'t-kraken', title:'按住 A 讓 Kraken 轉', time:10,
   task:'在 <code>Roller</code> 裡寫 <code>spin()</code>：用 <code>run(coroutine -&gt; ...)</code> 一直讓 <code>motor</code> 以 0.3 轉動並 <code>yield</code>，命名為 <code>"Roller Spin"</code>。再到下面的 <code>Robot</code> 建構子：把預設指令設為 <code>roller.idle()</code>，並讓 A 鍵 <code>whileTrue</code> 綁定 <code>roller.spin()</code>（按住轉、放開停）。',
   starter:`public class Roller extends Mechanism {
    private final TalonFX motor = new TalonFX(1); // Kraken

    public Command idle() {
        return run(coroutine -> {
            while (true) {
                motor.set(0);
                coroutine.yield();
            }
        }).named("Roller Idle");
    }

    // 在這裡寫 spin()
}
` + EXAM_ROBOT('private final Roller roller = new Roller();', ['// 在這裡寫預設指令與 A 鍵綁定']),
   answer:`public class Roller extends Mechanism {
    private final TalonFX motor = new TalonFX(1); // Kraken

    public Command idle() {
        return run(coroutine -> {
            while (true) {
                motor.set(0);
                coroutine.yield();
            }
        }).named("Roller Idle");
    }

    public Command spin() {
        return run(coroutine -> {
            while (true) {
                motor.set(0.3);
                coroutine.yield();
            }
        }).named("Roller Spin");
    }
}
` + EXAM_ROBOT('private final Roller roller = new Roller();', ['roller.setDefaultCommand(roller.idle());','controller.a().whileTrue(roller.spin());']),
   tests:[
    {g:0, name:'spin() 是用 run(...) 寫成的指令', sim:s=>{ const c=exCmd(s,'Roller','spin'); s.ok(c.f_rq.a.includes(s.o),'spin() 的指令沒有需求 Roller，要用 run(coroutine -> ...) 建立'); }},
    {g:1, name:'執行 spin() 時馬達以 0.3 持續轉動', sim:s=>{ const c=s.cmd('Roller','spin'); s.run(.3); s.near(s.v(1),.3,'馬達輸出'); s.ok(s.running(c),'spin() 太早結束了，要一直執行到被取消'); }},
    {g:2, name:'名稱是 "Roller Spin"', sim:s=>s.named(exCmd(s,'Roller','spin'),'Roller Spin')},
    {g:3, name:'沒按按鍵時執行 idle()', sim:s=>{ s.robot(); s.run(.1); s.ok(s.running('Roller Idle'),'預設指令不是 idle()'); }},
    {g:4, name:'按住 A 才轉，放開就取消 spin()', sim:s=>exHold(s,'a',' A 鍵','Roller Idle',1)}]},
 { id:'t-arcade', title:'底盤 Arcade 控制', time:12,
   task:'在 <code>arcade()</code> 的迴圈裡呼叫 <code>diffDrive.arcadeDrive</code>，把 <code>forward</code> 和 <code>turn</code> 的值傳進去。再到下面的 <code>Robot</code> 建構子，把 drive 的預設指令設為 <code>drive.arcade(...)</code>：前進用左搖桿 Y 軸、轉向用右搖桿 X 軸（兩個都要加負號）。',
   starter:`public class Drive extends Mechanism {
    private final TalonFX left = new TalonFX(1);
    private final TalonFX right = new TalonFX(2);
    private final DifferentialDrive diffDrive = new DifferentialDrive(left::set, right::set);

    public Command arcade(DoubleSupplier forward, DoubleSupplier turn) {
        return run(coroutine -> {
            while (true) {
                // 在這裡呼叫 arcadeDrive
                coroutine.yield();
            }
        }).named("Arcade Drive");
    }
}
` + EXAM_ROBOT('private final Drive drive = new Drive();', ['// 在這裡設定 drive 的預設指令']),
   answer:`public class Drive extends Mechanism {
    private final TalonFX left = new TalonFX(1);
    private final TalonFX right = new TalonFX(2);
    private final DifferentialDrive diffDrive = new DifferentialDrive(left::set, right::set);

    public Command arcade(DoubleSupplier forward, DoubleSupplier turn) {
        return run(coroutine -> {
            while (true) {
                diffDrive.arcadeDrive(forward.getAsDouble(), turn.getAsDouble());
                coroutine.yield();
            }
        }).named("Arcade Drive");
    }
}
` + EXAM_ROBOT('private final Drive drive = new Drive();', ['drive.setDefaultCommand(drive.arcade(() -> -controller.getLeftY(), () -> -controller.getRightX()));']),
   tests:[
    {g:0, name:'arcade() 會用 forward 和 turn 的最新值', sim:s=>{ let f=0, t=0; const sup=g=>s.R.lam(function*(){ return g(); },'DoubleSupplier'); s.cmd('Drive','arcade',sup(()=>f),sup(()=>t)); const at=(a,b)=>{ f=a; t=b; s.run(.06); return [s.v(1),s.v(2)]; };
      let [l,r]=at(1,0); s.ok(l>.9&&r>.9,`forward 是 1、turn 是 0 時，左 ${l.toFixed(2)}、右 ${r.toFixed(2)}，兩邊都應該是 1`); [l,r]=at(-1,0); s.ok(l<-.9&&r<-.9,`forward 變成 -1 時，左 ${l.toFixed(2)}、右 ${r.toFixed(2)}，兩邊都應該是 -1`); [l,r]=at(0,1); s.ok(l<-.3&&r>.3,`turn 是 1（左轉）時，左 ${l.toFixed(2)}、右 ${r.toFixed(2)}，應該左負右正`); }},
    {g:1, name:'沒有其他指令時，底盤執行 drive.arcade(...)', sim:s=>{ s.robot(); s.run(.1); s.ok(s.running('Arcade Drive'),'底盤的預設指令不是 drive.arcade(...)'); }},
    {g:1, name:'被其他指令打斷後，會自動恢復駕駛', hide:1, sim:s=>{ s.robot(); s.run(.1); const c=s.R.S.run_.find(x=>x.cmd.f_nm==='Arcade Drive'); s.ok(c,'底盤沒有執行 drive.arcade(...)'); s.cancel(c.cmd); s.run(.1); s.ok(s.running('Arcade Drive'),'被中斷後沒有自動恢復，要用 setDefaultCommand 設成預設指令'); }},
    {g:2, name:'左搖桿往前推是前進、往後拉是後退', sim:s=>{ const val=exArcade(s); s.robot(); const at=y=>{ s.axis('leftY',y); s.run(.1); return [s.v(1),s.v(2),val(0)]; }, [l,r,f]=at(-1), [l2,r2,f2]=at(.8);
      if(Math.abs(f-1)<1e-6&&Math.abs(f2+.8)<1e-6) return; s.ok(f!=null,'Robot 裡沒有呼叫 drive.arcade(...)'); s.ok(l>.9&&r>.9&&l2<-.3&&r2<-.3,`左搖桿往前推到底（-1）時，forward 是 ${f.toFixed(2)}，應該是 1`); }},
    {g:3, name:'右搖桿往右推是右轉', sim:s=>{ const val=exArcade(s); s.robot(); s.axis('rightX',.8); s.run(.1); const t=val(1); if(t!=null&&Math.abs(t+.8)<1e-6) return; s.ok(t!=null,'Robot 裡沒有呼叫 drive.arcade(...)'); s.ok(s.v(1)>.3&&s.v(2)<-.3,`右搖桿往右推 0.8 時，turn 是 ${t.toFixed(2)}，應該是 -0.8`); }}]},
 { id:'t-intake', title:'補完 Intake 機構', time:12, ctx:'class Constants { static final int INTAKE_ID = 5; }',
   task:'讓 <code>Intake</code> 繼承 <code>Mechanism</code>，並寫 <code>intakeIn()</code>：一直讓 <code>roller</code> 以 0.6 轉動並 <code>yield</code>，命名為 <code>"Intake In"</code>。再到下面的 <code>Robot</code> 建構子：預設指令設為 <code>intake.idle()</code>，右肩鍵 <code>rightBumper()</code> 用 <code>whileTrue</code> 綁定 <code>intake.intakeIn()</code>。',
   starter:`public class Intake {
    private final SparkMax roller = new SparkMax(Constants.INTAKE_ID, MotorType.kBrushless);

    public Command idle() {
        return run(coroutine -> {
            while (true) {
                roller.set(0);
                coroutine.yield();
            }
        }).named("Intake Idle");
    }

    // 在這裡寫 intakeIn()
}
` + EXAM_ROBOT('private final Intake intake = new Intake();', ['// 在這裡寫預設指令與右肩鍵綁定']),
   answer:`public class Intake extends Mechanism {
    private final SparkMax roller = new SparkMax(Constants.INTAKE_ID, MotorType.kBrushless);

    public Command idle() {
        return run(coroutine -> {
            while (true) {
                roller.set(0);
                coroutine.yield();
            }
        }).named("Intake Idle");
    }

    public Command intakeIn() {
        return run(coroutine -> {
            while (true) {
                roller.set(0.6);
                coroutine.yield();
            }
        }).named("Intake In");
    }
}
` + EXAM_ROBOT('private final Intake intake = new Intake();', ['intake.setDefaultCommand(intake.idle());','controller.rightBumper().whileTrue(intake.intakeIn());']),
   tests:[
    {g:0, name:'Intake 繼承 Mechanism', sim:s=>s.ok(s.R.isA(s.make('Intake'),'Mechanism'),'Intake 還沒有 extends Mechanism')},
    {g:1, name:'intakeIn() 是用 run(...) 寫成的指令', sim:s=>{ const c=exCmd(s,'Intake','intakeIn'); s.ok(c.f_rq.a.includes(s.o),'intakeIn() 的指令沒有需求 Intake，要用 run(coroutine -> ...) 建立'); }},
    {g:2, name:'執行 intakeIn() 時滾輪以 0.6 持續轉動', sim:s=>{ const c=s.cmd('Intake','intakeIn'); s.run(.3); s.near(s.v(5),.6,'滾輪輸出'); s.ok(s.running(c),'intakeIn() 太早結束了，要一直執行到被取消'); }},
    {g:3, name:'名稱是 "Intake In"', sim:s=>s.named(exCmd(s,'Intake','intakeIn'),'Intake In')},
    {g:4, name:'沒按按鍵時執行 idle()', sim:s=>{ s.robot(); s.run(.1); s.ok(s.running('Intake Idle'),'預設指令不是 idle()'); }},
    {g:5, name:'按住右肩鍵才轉，放開就取消 intakeIn()', sim:s=>exHold(s,'rightBumper','右肩鍵','Intake Idle',5)}]},
 { id:'t-auto2s', title:'自動前進 2 秒', time:10, wrap:'class Drive extends Mechanism {\n  final TalonFX left = new TalonFX(1);\n  final TalonFX right = new TalonFX(2);\n/*CODE*/\n}',
   task:'完成 <code>forwardTwoSeconds()</code>：左右馬達都設為 0.3（右側已設定反轉），用 coroutine 等待 <code>Seconds.of(2)</code>，再把左右馬達都設為 0。',
   starter:`public Command forwardTwoSeconds() {
    return run(coroutine -> {
        // 在這裡寫
    }).named("Forward 2s");
}
`,
   answer:`public Command forwardTwoSeconds() {
    return run(coroutine -> {
        left.set(0.3);
        right.set(0.3);
        coroutine.wait(Seconds.of(2));
        left.set(0);
        right.set(0);
    }).named("Forward 2s");
}
`,
   tests:[
    {g:0, name:'左馬達以 0.3 前進', sim:s=>{ s.cmd('Drive','forwardTwoSeconds'); try{ s.tick(); }catch(e){} const e=exFirst(s,1); s.ok(e,'左馬達沒有轉'); s.near(e.v,.3,'左馬達輸出'); }},
    {g:1, name:'右馬達以 0.3 前進', sim:s=>{ s.cmd('Drive','forwardTwoSeconds'); try{ s.tick(); }catch(e){} const e=exFirst(s,2); s.ok(e,'右馬達沒有轉'); s.near(e.v,.3,'右馬達輸出'); }},
    {g:2, name:'剛好等待 2 秒，沒有卡住機器人', sim:s=>{ const c=s.cmd('Drive','forwardTwoSeconds'); s.run(1.96); s.ok(s.running(c),'不到 2 秒指令就結束了'); s.run(.1); s.ok(!s.running(c),'超過 2 秒了指令還沒結束'); }},
    {g:3, name:'等待之後左右馬達都停止', sim:s=>{ const c=s.cmd('Drive','forwardTwoSeconds'); s.run(1); s.ok(s.v(1)!==0||s.v(2)!==0,'沒有前進一段時間，馬達就停了'); for(let i=0;i<500&&s.running(c);i++) s.tick(); s.near(s.v(1),0,'最後左馬達輸出'); s.near(s.v(2),0,'最後右馬達輸出'); }}]},
];

const EXAM_BUG = [
 { id:'dt1', code:'public Command drive(double speed) {\n  return run(coroutine -> {\n    while (true) {\n      left.set(speed);\n      right.set(speed);\n      coroutine.yield();\n    }\n  }).named("Drive");\n}\n// 測試：按前進，機器人卻在原地打轉', q:'左右兩側的馬達是面對面裝的。為什麼按前進會原地打轉？',
   opts:['右側馬達沒有設定反轉，兩邊實際上往相反方向轉','speed 太小','少了 coroutine.yield()','.named 的名稱寫錯'], a:0,
   ex:'兩側馬達鏡像安裝，同樣送正值會一邊往前、一邊往後。要把右側設成反轉，或送 <code>-speed</code>。' },
 { id:'dt2', code:'public Robot() {\n  intake.setDefaultCommand(intake.idle());\n  controller.b().whileTrue(intake.intakeIn());\n}\n// 題目要求：按住 A 鍵吸入', q:'按住 A 鍵沒反應，原因是？',
   opts:['按鍵寫成 b()，應改成 a()','whileTrue 要改成 onTrue','預設指令不能是 idle()','排程器沒有啟動'], a:0,
   ex:'程式綁的是 B 鍵。改成 <code>controller.a().whileTrue(intake.intakeIn());</code>' },
];
