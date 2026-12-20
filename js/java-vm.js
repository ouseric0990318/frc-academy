/* =========================================================
   Java 虛擬機（1/2）：語法分析、型別檢查、編譯成可執行程式
   學生的 Java 先在這裡編譯，有錯就報第幾行；通過後交給 java-lib.js 的執行環境跑測試。
   全部在學生自己的瀏覽器裡執行，不會把程式碼送到任何伺服器。
   ========================================================= */
const JavaVM = (function(){
'use strict';
class CErr extends Error { constructor(msg, line){ super(msg); this.line = line; } }

/* ---------------- 0. 全形轉半形 ----------------
   輸入法在全形／中文標點模式打出來的 ；（）“” 等，轉成程式用的半形。一個字換一個字，游標位置不會跑掉。
   字串和註解裡的文字保持原樣（中文句子本來就會用全形標點）。 */
const HALF = {'　':' ','“':'"','”':'"','„':'"','‘':"'",'’':"'",'。':'.','、':',','【':'[','】':']','〔':'[','〕':']','《':'<','》':'>','〈':'<','〉':'>','−':'-','–':'-'};
const half1 = c => c>='！' && c<='～' ? String.fromCharCode(c.charCodeAt(0)-0xFEE0) : HALF[c] || c;
const fold = s => String(s).replace(/[！-～　“”‘’]/g, half1);   // 比對輸出文字用：全形半形視為相同
function half(src){
  if(!/[^\x00-\x7f]/.test(src)) return src;
  const n = src.length; let o = '', q = '';
  for(let i=0;i<n;i++){
    const c = src[i], h = half1(c);
    if(c==='\n'){ q = ''; o += c; continue; }
    if(q){
      if(c==='\\'){ o += c; if(i+1<n && src[i+1]!=='\n') o += src[++i]; continue; }
      if(c===q){ q = ''; o += c; continue; }
      if(h===q){   // 字串裡的全形引號：後面沒有配對的半形引號，才當成字串結尾
        const e = src.indexOf('\n', i), rest = src.slice(i+1, e<0?n:e).replace(/\\./g,'');
        if((rest.split(q).length-1)%2===0){ q = ''; o += h; continue; }
      }
      o += c; continue;
    }
    if(h==='/' && i+1<n){
      const d = half1(src[i+1]);
      if(d==='/'){ const e = src.indexOf('\n', i), j = e<0?n:e; o += '//'+src.slice(i+2, j); i = j-1; continue; }
      if(d==='*'){ const e = src.indexOf('*/', i+2), j = e<0?n:e+2; o += '/*'+src.slice(i+2, j); i = j-1; continue; }
    }
    if(h==='"' || h==="'") q = h;
    o += h;
  }
  return o;
}

/* ---------------- 1. 斷詞 ---------------- */
const KWS = new Set('abstract assert boolean break byte case catch char class continue default do double else enum extends final finally float for if implements import instanceof int interface long native new package private protected public return short static super switch synchronized this throw throws transient try void volatile while true false null'.split(' '));
const PRIM = new Set(['int','double','boolean','char','long','float','short','byte']);
const OPS = ['>>>=','<<=','>>=','...','->','::','++','--','&&','||','==','!=','<=','>=','+=','-=','*=','/=','%=','&=','|=','^=','<<'];
const FULL = {'；':';','，':',','（':'(','）':')','｛':'{','｝':'}','“':'"','”':'"','‘':"'",'’':"'",'＝':'=','＋':'+','－':'-','＊':'*','／':'/','＜':'<','＞':'>','．':'.','：':':','　':'空白','！':'!','［':'[','］':']','、':','};
function lex(src){
  const T = []; let i = 0, line = 1; const n = src.length;
  const ID0 = /[\p{L}_$]/u, ID = /[\p{L}\p{N}_$]/u;
  while(i < n){
    const c = src[i];
    if(c==='\n'){ line++; i++; continue; }
    if(c===' ' || c==='\t' || c==='\r' || /[\u00a0\u2000-\u200d\u202f\u2060\ufeff]/.test(c)){ i++; continue; }
    if(c==='/' && src[i+1]==='/'){ while(i<n && src[i]!=='\n') i++; continue; }
    if(c==='/' && src[i+1]==='*'){ const e = src.indexOf('*/', i+2); if(e<0) throw new CErr('註解 /* 沒有用 */ 結束（unclosed comment）', line); for(let k=i;k<e;k++) if(src[k]==='\n') line++; i = e+2; continue; }
    if(FULL[c]) throw new CErr(`這裡用了全形符號「${c}」，程式碼要改用半形「${FULL[c]}」（illegal character）`, line);
    if(ID0.test(c)){ let j=i+1; while(j<n && ID.test(src[j])) j++; const v = src.slice(i,j); T.push({t:KWS.has(v)?'kw':'id', v, line, p:i}); i=j; continue; }
    if(/[0-9]/.test(c) || (c==='.' && /[0-9]/.test(src[i+1]||''))){
      let m = /^0[xX][0-9a-fA-F_]+[lL]?|^0[bB][01_]+[lL]?/.exec(src.slice(i,i+70)), nt='int', v;
      if(m){ let s = m[0].replace(/_/g,''); if(/[lL]$/.test(s) ){ nt='long'; s=s.slice(0,-1); } v = Number(s); if(nt==='int') v = v|0; }
      else { m = /^(\d[\d_]*)?(\.\d[\d_]*|\.(?![\w.]))?([eE][+-]?\d+)?[fFdDlL]?/.exec(src.slice(i,i+70)); let s = m[0].replace(/_/g,''); const suf = s.slice(-1);
        if(/[lL]/.test(suf)){ nt='long'; v = s.slice(0,-1); }
        else if(/[fF]/.test(suf)){ nt='float'; v = parseFloat(s); }
        else if(/[dD]/.test(suf) || m[2] || m[3]){ nt='double'; v = parseFloat(s); }
        else { v = Number(s); if(v > 2147483648) throw new CErr(`整數 ${s} 太大，超過 int 的範圍（integer number too large）`, line); } }
      i += m[0].length;
      if(ID0.test(src[i]||'')) throw new CErr(`名稱不能用數字開頭（看到「${m[0]}${src[i]}」）`, line);
      T.push({t:'num', v, nt, line, p:i}); continue;
    }
    if(c==='"' || c==="'"){
      let j=i+1, s='';
      for(;;){
        if(j>=n || src[j]==='\n') throw new CErr(c==='"' ? '字串少了結尾的 "（unclosed string literal）' : "字元少了結尾的 '（unclosed character literal）", line);
        if(src[j]===c) break;
        if(src[j]==='\\'){ const e = src[j+1]; const M = {n:'\n',t:'\t',r:'\r','0':'\0','\\':'\\','"':'"',"'":"'",b:'\b',s:' '};
          if(e==='u'){ s += String.fromCharCode(parseInt(src.slice(j+2,j+6),16)); j+=6; continue; }
          if(!(e in M)) throw new CErr(`不認識的跳脫字元 \\${e}（illegal escape character）`, line); s += M[e]; j+=2; continue; }
        s += src[j++];
      }
      if(c==="'" && s.length!==1) throw new CErr("單引號裡只能放一個字元，字串請用雙引號 \"...\"（unclosed character literal）", line);
      T.push({t:c==='"'?'str':'chr', v:s, line, p:i}); i=j+1; continue;
    }
    const op = OPS.find(o=>src.startsWith(o,i)) || ('+-*/%=<>!&|^~?:;,.(){}[]@'.includes(c) ? c : null);
    if(!op) throw new CErr(`看不懂的字元「${c}」（illegal character）`, line);
    T.push({t:'op', v:op, line, p:i}); i += op.length;
  }
  T.push({t:'eof', v:'檔案結尾', line, p:n});
  return T;
}

/* ---------------- 2. 語法分析 ---------------- */
class Parser {
  constructor(src){ this.T = lex(src); this.i = 0; }
  get k(){ return this.T[this.i]; }
  at(v, o=0){ const t=this.T[this.i+o]; return !!t && t.v===v && (t.t==='op'||t.t==='kw'||t.t==='id'); }
  isId(o=0){ const t=this.T[this.i+o]; return !!t && t.t==='id'; }
  eat(v){ if(this.at(v)){ this.i++; return true; } return false; }
  prevLine(){ return this.i ? this.T[this.i-1].line : 1; }
  need(v, why){
    if(this.at(v)) return this.T[this.i++];
    const c = this.k, show = c.t==='str' ? `"${c.v}"` : c.v;
    if(v===';') throw new CErr(`這一行結尾少了分號 ;（';' expected）`, this.prevLine());
    if(c.t==='eof') throw new CErr(`程式結束了，但還少了 ${v}，檢查大括號有沒有成對（reached end of file while parsing）`, this.prevLine());
    throw new CErr(`這裡應該是 ${v}，卻看到「${show}」${why?'：'+why:''}（'${v}' expected）`, v===')'||v===']' ? this.prevLine() : c.line);
  }
  ident(what='名稱'){ const c=this.k; if(c.t==='id'){ this.i++; return c.v; }
    throw new CErr(c.t==='kw' ? `「${c.v}」是 Java 關鍵字，不能當作${what}（<identifier> expected）` : `這裡應該是${what}，卻看到「${c.v}」（<identifier> expected）`, c.line); }
  tryP(f){ const s=this.i; try{ const r=f(); if(r) return r; }catch(e){ if(!(e instanceof CErr)) throw e; } this.i=s; return null; }

  type(){
    const c=this.k; let t;
    if(c.t==='kw' && (PRIM.has(c.v)||c.v==='void')){ this.i++; t={n:c.v, line:c.line}; }
    else if(this.at('?')){ this.i++; if(this.eat('extends')||this.eat('super')) return this.type(); return {n:'?'}; }
    else {
      let n=this.ident('型別名稱'), a;
      if(this.at('<')) a=this.targs();
      while(this.at('.') && this.isId(1)){ this.i++; n=this.ident(); a=this.at('<')?this.targs():undefined; }
      t={n, line:c.line}; if(a) t.a=a;
    }
    let d=0; while(this.at('[') && this.at(']',1)){ this.i+=2; d++; }
    if(d) t.d=d;
    return t;
  }
  targs(){ this.need('<'); const a=[]; if(!this.at('>')) do a.push(this.type()); while(this.eat(',')); this.need('>'); return a; }
  mods(){ const m=new Set(); m.ann=[]; for(;;){ if(this.at('@') && !this.at('interface',1)){ this.i++; m.ann.push(this.ident()); if(this.at('(')){ let d=0; do{ if(this.at('(')) d++; if(this.at(')')) d--; if(this.k.t==='eof') this.need(')'); this.i++; }while(d); } continue; }
      if(this.k.t==='kw' && /^(public|private|protected|static|final|abstract|native|synchronized|transient|volatile)$/.test(this.k.v)){ m.add(this.k.v); this.i++; continue; }
      if(this.at('default') && !this.at(':',1) && !this.at('->',1)){ m.add('default'); this.i++; continue; }
      if((this.at('sealed')) && (this.at('class',1)||this.at('interface',1))){ this.i++; continue; }
      return m; } }
  unit(){
    const out=[];
    while(this.at('package')||this.at('import')){ while(!this.at(';')){ if(this.k.t==='eof') this.need(';'); this.i++; } this.i++; }
    while(this.k.t!=='eof'){
      if(this.eat(';')) continue;
      const m=this.mods(); const c=this.classDecl(m);
      if(!c) throw new CErr(this.at('}') ? '多了一個 }，檢查大括號有沒有成對（class, interface, enum, or record expected）' : `「${this.k.v}」不能放在類別外面（class, interface, enum, or record expected）`, this.k.line);
      out.push(c);
    }
    return out;
  }
  tps(){ const a=[]; if(this.eat('<')){ do{ a.push(this.ident()); if(this.eat('extends')){ this.type(); while(this.eat('&')) this.type(); } } while(this.eat(',')); this.need('>'); } return a; }
  classDecl(m){
    const line=this.k.line; let kind=null;
    if(this.at('class')||this.at('interface')||this.at('enum')) kind=this.T[this.i++].v;
    else if(this.at('record') && this.isId(1) && (this.at('(',2)||this.at('<',2))){ this.i++; kind='record'; }
    else return null;
    const c={k:'class', kind, name:this.ident('類別名稱'), mods:m, tps:this.tps(), ext:null, impl:[], mem:[], line};
    if(kind==='record'){ this.need('('); c.comps=this.params(); }
    if(this.eat('extends')){ if(kind==='interface') do c.impl.push(this.type()); while(this.eat(',')); else c.ext=this.type(); }
    if(this.eat('implements')) do c.impl.push(this.type()); while(this.eat(','));
    if(this.at('(')) throw new CErr(`類別名稱後面不能有小括號（'{' expected）`, line);
    this.body(c); return c;
  }
  body(c){
    this.need('{');
    if(c.kind==='enum'){ c.consts=[];
      while(this.isId()||this.at('@')){ this.mods(); const l=this.k.line, n=this.ident(); let args=[]; if(this.at('(')) args=this.args(); if(this.at('{')) throw new CErr('這個虛擬機不支援列舉常數自己的大括號內容', this.k.line); c.consts.push({n,args,line:l}); if(!this.eat(',')) break; }
      if(!this.eat(';') && !this.at('}')) this.need('}'); }
    while(!this.at('}')){ if(this.k.t==='eof') this.need('}'); if(this.eat(';')) continue; this.member(c); }
    c.end=this.k.line; this.need('}');
  }
  params(){ const ps=[]; if(!this.at(')')) do{ const m=this.mods(); const t=this.type(); let va=false; if(this.eat('...')){ va=true; t.d=(t.d||0)+1; } const line=this.k.line, n=this.ident('參數名稱'); while(this.at('[')){ this.i++; this.need(']'); t.d=(t.d||0)+1; } ps.push({t,n,va,line,fin:m.has('final')}); } while(this.eat(',')); this.need(')'); return ps; }
  member(c){
    const m=this.mods(), line=this.k.line;
    const inner=this.classDecl(m); if(inner){ inner.inner=true; c.mem.push(inner); return; }
    if(this.at('{')){ c.mem.push({k:'init', st:m.has('static'), b:this.block(), line}); return; }
    const tps=this.tps();
    if(this.isId() && this.at('(',1)){
      const n=this.ident(); if(n!==c.name) throw new CErr(`方法「${n}」少了回傳型別，例如 public void ${n}(...)；如果是建構子，名稱要和類別 ${c.name} 一樣（invalid method declaration; return type required）`, line);
      this.need('('); const ps=this.params(), th=this.throws_(); c.mem.push({k:'ctor', mods:m, ps, th, b:m.has('native')&&this.eat(';')?{k:'block',b:null,line,end:line}:this.block(), line}); return; }
    if(this.isId() && this.at('{',1) && c.kind==='record' && this.k.v===c.name){ this.i++; c.mem.push({k:'ctor', compact:true, mods:m, ps:c.comps, th:[], b:this.block(), line}); return; }
    if(this.k.t==='kw' && !PRIM.has(this.k.v) && this.k.v!=='void') throw new CErr(`「${this.k.v}」這類敘述要寫在方法裡面，不能直接放在類別裡（illegal start of type）`, line);
    if(this.isId() && (this.at('.',1)||this.at('=',1)) ){ const sv=this.i; const ty=this.tryP(()=>{ const t=this.type(); return this.isId()?t:null; }); this.i=sv; if(!ty) throw new CErr('執行的敘述要寫在方法（或建構子）裡面，不能直接放在類別裡（<identifier> expected）', line); }
    const t=this.type(), nl=this.k.line, n=this.ident();
    if(this.eat('(')){ const ps=this.params(); const th=this.throws_(); let b=null; if(this.at('{')) b=this.block(); else this.need(';');
      c.mem.push({k:'method', mods:m, tps, ret:t, n, ps, th, b, line:nl}); return; }
    if(t.n==='void') throw new CErr('void 只能當方法的回傳型別，不能拿來宣告變數', line);
    const vs=this.vars(t, n); this.need(';'); for(const v of vs) c.mem.push({k:'field', mods:m, t:v.t, n:v.n, init:v.init, line:v.line});
  }
  throws_(){ const a=[]; if(this.eat('throws')) do a.push(this.type()); while(this.eat(',')); return a; }
  vars(t, first){ const vs=[]; let n=first; for(;;){ const line=this.prevLine(); let d=0; while(this.at('[')){ this.i++; this.need(']'); d++; } const vt=d?{...t,d:(t.d||0)+d}:t; let init=null; if(this.eat('=')) init=this.at('{')?this.arrLit():this.expr(); vs.push({t:vt,n,init,line}); if(!this.eat(',')) break; n=this.ident('變數名稱'); } return vs; }
  arrLit(){ const line=this.k.line; this.need('{'); const els=[]; while(!this.at('}')){ els.push(this.at('{')?this.arrLit():this.expr()); if(!this.eat(',')) break; } this.need('}'); return {k:'arrlit', els, line}; }
  block(){ const line=this.k.line; this.need('{'); const b=[]; while(!this.at('}')){ if(this.k.t==='eof') this.need('}'); b.push(this.stmt()); } const end=this.k.line; this.need('}'); return {k:'block', b, line, end}; }
  paren(){ this.need('('); const e=this.expr(); this.need(')'); return e; }
  localDecl(){ // 型別 名稱 ...
    if(!(this.isId() || (this.k.t==='kw'&&PRIM.has(this.k.v)))) return null;
    return this.tryP(()=>{ const t=this.type(); if(!this.isId()) return null; const nx=this.T[this.i+1]; if(nx.t==='op' && /^[=;,:\[]$/.test(nx.v)) return t; if(nx.t!=='op') return t; return null; });
  }
  stmt(){
    const line=this.k.line, c=this.k;
    if(c.t==='op'){ if(c.v==='{') return this.block(); if(c.v===';'){ this.i++; return {k:'empty', line}; } if(c.v==='@'){ this.mods(); return this.stmt(); } }
    if(c.t==='kw') switch(c.v){
      case 'if': { this.i++; const e=this.paren(), a=this.stmt(); let b=null; if(this.eat('else')) b=this.stmt(); return {k:'if', e, a, b, line}; }
      case 'while': { this.i++; const e=this.paren(); return {k:'while', e, b:this.stmt(), line}; }
      case 'do': { this.i++; const b=this.stmt(); this.need('while'); const e=this.paren(); this.need(';'); return {k:'do', e, b, line}; }
      case 'for': { this.i++; this.need('('); const m=this.mods(); const t=this.localDecl();
        if(t && this.at(':',1)){ const n=this.ident(); this.i++; const e=this.expr(); this.need(')'); return {k:'foreach', t, n, e, b:this.stmt(), line}; }
        let init=[]; if(t){ const n=this.ident(); init=[{k:'local', vs:this.vars(t,n), fin:m.has('final'), line}]; } else if(!this.at(';')) do init.push({k:'expr', e:this.expr(), line}); while(this.eat(','));
        if(!this.at(';')) throw new CErr(`for 的小括號裡要用分號隔開三個部分：for (起點; 條件; 每次做什麼)（';' expected）`, line); this.i++;
        const e=this.at(';')?null:this.expr(); if(!this.at(';')) throw new CErr(`for 的小括號裡要用分號隔開三個部分：for (起點; 條件; 每次做什麼)（';' expected）`, line); this.i++;
        const u=[]; if(!this.at(')')) do u.push(this.expr()); while(this.eat(',')); this.need(')'); return {k:'for', init, e, u, b:this.stmt(), line}; }
      case 'return': { this.i++; const e=this.at(';')?null:this.expr(); this.need(';'); return {k:'return', e, line}; }
      case 'break': case 'continue': { this.i++; const l=this.isId()?this.ident():null; this.need(';'); return {k:c.v, l, line}; }
      case 'throw': { this.i++; const e=this.expr(); this.need(';'); return {k:'throw', e, line}; }
      case 'try': { this.i++; if(this.at('(')) throw new CErr('這個虛擬機不支援 try (...) 資源寫法', line); const b=this.block(), cs=[]; while(this.eat('catch')){ this.need('('); this.mods(); const ts=[this.type()]; while(this.eat('|')) ts.push(this.type()); const n=this.ident(); this.need(')'); cs.push({ts,n,b:this.block(),line:this.prevLine()}); } const f=this.eat('finally')?this.block():null; if(!cs.length&&!f) throw new CErr("try 後面要接 catch 或 finally（'try' without 'catch', 'finally' or resource declarations）", line); return {k:'try', b, cs, f, line}; }
      case 'switch': { const s=this.switch_(); if(this.at('.')||this.at(';')) this.eat(';'); s.stmt=true; return s; }
      case 'else': throw new CErr("else 前面沒有對應的 if，常見原因是 if 的條件後面多了分號（illegal start of expression: 'else' without 'if'）", line);
      case 'case': case 'default': throw new CErr(`${c.v} 只能寫在 switch 裡（orphaned ${c.v}）`, line);
      case 'catch': case 'finally': throw new CErr(`${c.v} 前面沒有 try（'${c.v}' without 'try'）`, line);
      case 'assert': { this.i++; const e=this.expr(); let m=null; if(this.eat(':')) m=this.expr(); this.need(';'); return {k:'empty', line}; }
      case 'class': case 'enum': case 'interface': case 'abstract': case 'final': case 'static': {
        const m=this.mods(), cd=this.classDecl(m); if(cd) return {k:'localclass', c:cd, line};
        if(m.has('static')) throw new CErr('方法裡面不能用 static（illegal start of expression）', line);
        const t=this.type(), n=this.ident('變數名稱'); const vs=this.vars(t,n); this.need(';'); return {k:'local', vs, fin:true, line}; }
      case 'public': case 'private': case 'protected': throw new CErr(`方法裡面不能再寫 ${c.v}。是不是上一個方法少了 }？（illegal start of expression）`, line);
    }
    if(this.at('record') && this.isId(1) && this.at('(',2)) return {k:'localclass', c:this.classDecl(this.mods()), line};
    if(this.at('yield') && !(this.at('(',1)||this.at('=',1)||this.at('.',1))){ this.i++; const e=this.expr(); this.need(';'); return {k:'yield', e, line}; }
    if(this.isId() && this.at(':',1)){ const l=this.ident(); this.i++; return {k:'label', l, b:this.stmt(), line}; }
    const t=this.localDecl();
    if(t){ const n=this.ident('變數名稱'); if(this.at('(')) throw new CErr(`方法裡面不能再宣告方法 ${n}()。是不是上一個方法少了 }？（';' expected）`, line); const vs=this.vars(t,n); this.need(';'); return {k:'local', vs, line}; }
    const e=this.expr(); if(!/^(call|assign|pre|post|new|ctorcall)$/.test(e.k)){ if(this.at(';')||this.at('}')) throw new CErr('這一行算出值卻沒有使用，不是完整的敘述（not a statement）', line); }
    this.need(';'); return {k:'expr', e, line};
  }
  switch_(){
    const line=this.k.line; this.need('switch'); const e=this.paren(); this.need('{'); const cs=[]; let arrow=null;
    while(!this.at('}')){ const cl=this.k.line, c={ls:[], def:false, line:cl};
      if(this.eat('default')) c.def=true; else { this.need('case'); do{ if(this.eat('default')) c.def=true; else c.ls.push(this.tern()); } while(this.eat(',')); }
      const ar=this.at('->'); if(!ar) this.need(':'); else this.i++;
      if(arrow===null) arrow=ar; else if(arrow!==ar) throw new CErr('同一個 switch 不能混用 case X: 和 case X ->（different case kinds used in the switch）', cl);
      if(ar){ if(this.at('{')) c.b=[this.block()]; else if(this.at('throw')) c.b=[this.stmt()]; else { const x=this.expr(); this.need(';'); c.x=x; } }
      else { c.b=[]; while(!this.at('case')&&!this.at('default')&&!this.at('}')){ if(this.k.t==='eof') this.need('}'); c.b.push(this.stmt()); } }
      cs.push(c); }
    this.need('}'); return {k:'switch', e, cs, arrow:!!arrow, line};
  }
  args(){ this.need('('); const a=[]; if(!this.at(')')) do a.push(this.expr()); while(this.eat(',')); this.need(')'); return a; }
  expr(){
    const line=this.k.line;
    if(this.isId() && this.at('->',1)){ const n=this.ident(); this.i++; return this.lam([{n}], line); }
    if(this.at('(')){ let d=0,j=this.i; do{ const t=this.T[j]; if(t.t==='op'){ if(t.v==='(') d++; if(t.v===')') d--; } if(t.t==='eof') break; j++; } while(d);
      if(!d && this.T[j] && this.T[j].t==='op' && this.T[j].v==='->'){ this.i++; const ps=[]; if(!this.at(')')) do{ if(this.isId() && (this.at(',',1)||this.at(')',1))) ps.push({n:this.ident()}); else { this.mods(); const t=this.type(); ps.push({t:t.n==='var'?undefined:t, n:this.ident()}); } } while(this.eat(',')); this.need(')'); this.need('->'); return this.lam(ps,line); } }
    const l=this.tern();
    if(this.k.t==='op'){ let op=null; if(/^([+\-*\/%&|^]|<<)?=$/.test(this.k.v)) op=this.T[this.i++].v; else if(this.at('>')&&this.at('>=',1)){ op='>>='; this.i+=2; }
      if(op){ if(!/^(name|field|idx)$/.test(l.k)) throw new CErr('等號左邊必須是變數（unexpected type; required: variable）', line); const r=this.at('{')?this.arrLit():this.expr(); return {k:'assign', op, l, r, line}; } }
    return l;
  }
  lam(ps,line){ if(this.at('{')) return {k:'lambda', ps, b:this.block(), line}; return {k:'lambda', ps, x:this.expr(), line}; }
  tern(){ const c=this.bin(0); if(this.at('?')){ const line=this.k.line; this.i++; const a=this.expr(); this.need(':'); const b=this.expr(); return {k:'cond', c, a, b, line}; } return c; }
  binop(){ const t=this.k; if(t.t!=='op') return null;
    if(t.v==='>'){ if(this.at('>',1) && this.T[this.i+1].p===t.p+1){ if(this.at('>',2)&&this.T[this.i+2].p===t.p+2) return ['>>>',3]; if(this.at('>=',2)&&this.T[this.i+2].p===t.p+2) return null; return ['>>',2]; } if(this.at('>=',1)&&this.T[this.i+1].p===t.p+1) return null; return ['>',1]; }
    return [t.v,1]; }
  bin(min){
    const P={'||':1,'&&':2,'|':3,'^':4,'&':5,'==':6,'!=':6,'<':7,'>':7,'<=':7,'>=':7,'<<':8,'>>':8,'>>>':8,'+':9,'-':9,'*':10,'/':10,'%':10};
    let a=this.unary();
    for(;;){
      if(this.at('instanceof')){ if(min>7) return a; const line=this.k.line; this.i++; this.eat('final'); const t=this.type(); const v=this.isId()?this.ident():null; a={k:'inst', e:a, t, v, line}; continue; }
      const o=this.binop(); if(!o || !P[o[0]] || P[o[0]]<=min) return a;
      const line=this.k.line; this.i+=o[1]; const b=this.bin(P[o[0]]); a={k:'bin', op:o[0], a, b, line};
    }
  }
  unary(){
    const t=this.k, line=t.line;
    if(t.t==='op'){
      if(t.v==='-'&&this.T[this.i+1].t==='num'){ const nx=this.T[this.i+1]; this.i+=2; const L={k:'lit', v:nx.nt==='long'?'-'+nx.v:-nx.v, t:nx.nt, line}; return this.postfix(L); }
      if(/^[-+!~]$/.test(t.v)){ this.i++; return {k:'un', op:t.v, e:this.unary(), line}; }
      if(t.v==='++'||t.v==='--'){ this.i++; return {k:'pre', op:t.v, e:this.unary(), line}; }
      if(t.v==='('){
        const n1=this.T[this.i+1];
        if(n1.t==='kw'&&PRIM.has(n1.v)){ const r=this.tryP(()=>{ this.i++; const ty=this.type(); return this.eat(')')&&ty; }); if(r) return {k:'cast', t:r, e:this.unary(), line}; }
        else if(n1.t==='id'){ const r=this.tryP(()=>{ this.i++; const ty=this.type(); if(!this.eat(')')) return null; const x=this.k; return (x.t==='id'||x.t==='num'||x.t==='str'||x.t==='chr'||(x.t==='op'&&(x.v==='('||x.v==='!'))||(x.t==='kw'&&/^(this|new|super|true|false|null|switch)$/.test(x.v))) && ty; }); if(r) return {k:'cast', t:r, e:this.at('(')||this.isId()?(this.isLam()?this.expr():this.unary()):this.unary(), line}; }
      }
    }
    return this.postfix(this.primary());
  }
  isLam(){ if(this.isId()) return this.at('->',1); let d=0,j=this.i; do{ const t=this.T[j]; if(t.t==='op'){ if(t.v==='(') d++; if(t.v===')') d--; } if(t.t==='eof') return false; j++; } while(d); return this.T[j].t==='op'&&this.T[j].v==='->'; }
  primary(){
    const t=this.k, line=t.line;
    if(t.t==='num'){ this.i++; if(t.nt==='int'&&t.v>2147483647) throw new CErr(`整數 ${t.v} 太大，超過 int 的範圍（integer number too large）`, line); return {k:'lit', v:t.v, t:t.nt, line}; }
    if(t.t==='str'){ this.i++; return {k:'lit', v:t.v, t:'String', line}; }
    if(t.t==='chr'){ this.i++; return {k:'lit', v:t.v, t:'char', line}; }
    if(t.t==='id'){
      const mr=this.tryP(()=>{ const ty=this.type(); return (ty.a||ty.d) && this.at('::') && ty; }); if(mr){ this.i++; const n=this.eat('new')?'new':this.ident(); return {k:'mref', ty:mr, n, line}; }
      this.i++; if(this.at('(')) return {k:'call', o:null, n:t.v, args:this.args(), line}; return {k:'name', v:t.v, line}; }
    if(t.t==='op' && t.v==='('){ this.i++; const e=this.expr(); this.need(')'); return e.k==='lambda'?e:{...e, par:true}; }
    if(t.t==='kw'){
      if(t.v==='true'||t.v==='false'){ this.i++; return {k:'lit', v:t.v==='true', t:'boolean', line}; }
      if(t.v==='null'){ this.i++; return {k:'lit', v:null, t:'null', line}; }
      if(t.v==='this'){ this.i++; if(this.at('(')) return {k:'ctorcall', w:'this', args:this.args(), line}; return {k:'this', line}; }
      if(t.v==='super'){ this.i++; if(this.at('(')) return {k:'ctorcall', w:'super', args:this.args(), line}; return {k:'super', line}; }
      if(t.v==='switch') return this.switch_();
      if(t.v==='new') return this.new_();
      if(PRIM.has(t.v)){ const ty=this.type(); if(this.eat('::')){ this.need('new'); return {k:'mref', ty, n:'new', line}; } throw new CErr(`這裡不能放型別「${t.v}」（'.class' expected）`, line); }
      throw new CErr(`「${t.v}」不能放在這裡（illegal start of expression）`, line);
    }
    if(t.t==='eof') this.need('}');
    throw new CErr(`「${t.v}」不能放在這裡，前後可能少寫或多寫了東西（illegal start of expression）`, line);
  }
  new_(){
    const line=this.k.line; this.need('new'); const c=this.k; let t;
    if(c.t==='kw'&&PRIM.has(c.v)){ this.i++; t={n:c.v,line}; } else { let n=this.ident('類別名稱'), a; if(this.at('<')) a=this.targs(); while(this.at('.')){ this.i++; n=this.ident(); if(this.at('<')) a=this.targs(); } t={n,line}; if(a) t.a=a; }
    if(this.at('[')){ const dims=[]; let d=0; while(this.at('[')){ this.i++; if(this.at(']')){ this.i++; d++; } else { dims.push(this.expr()); this.need(']'); d++; } } if(this.at('{')) { const L=this.arrLit(); return {k:'newarr', t:{...t,d}, init:L, line}; } if(!dims.length) throw new CErr('建立陣列要寫長度或內容，例如 new int[5]（array dimension missing）', line); return {k:'newarr', t:{...t,d}, dims, line}; }
    if(!this.at('(')) throw new CErr(`new ${t.n} 後面少了小括號 ()（'(' or '[' expected）`, line);
    const args=this.args(); let body=null; if(this.at('{')){ body={k:'class', kind:'class', name:'', mods:new Set(), tps:[], impl:[], mem:[], line}; body.mods.ann=[]; this.body(body); }
    return {k:'new', t, args, body, line};
  }
  postfix(e){
    for(;;){ const t=this.k, line=t.line; if(t.t!=='op') return e;
      if(t.v==='.'){ this.i++; if(this.at('new')) throw new CErr('這個虛擬機不支援 outer.new 寫法', line); if(this.eat('this')){ e={k:'othis', o:e, line}; continue; } if(this.at('class')){ this.i++; e={k:'classlit', o:e, line}; continue; } if(this.at('<')) this.targs();
        if(this.k.t!=='id') throw new CErr(`「.」後面要接欄位或方法名稱，卻看到「${this.k.v}」（<identifier> expected）`, line);
        const n=this.ident(); if(this.at('(')) e={k:'call', o:e, n, args:this.args(), line}; else e={k:'field', o:e, n, line}; continue; }
      if(t.v==='['){ this.i++; const i=this.expr(); this.need(']'); e={k:'idx', o:e, i, line}; continue; }
      if(t.v==='++'||t.v==='--'){ this.i++; e={k:'post', op:t.v, e, line}; continue; }
      if(t.v==='::'){ this.i++; const n=this.eat('new')?'new':this.ident(); e={k:'mref', o:e, n, line}; continue; }
      return e; }
  }
}

/* ---------------- 3. 型別 ---------------- */
const BOX={int:'Integer',double:'Double',boolean:'Boolean',char:'Character',long:'Long',float:'Float',short:'Short',byte:'Byte'}, UNBOX=Object.fromEntries(Object.entries(BOX).map(([a,b])=>[b,a]));
const ANY={n:'?'}, T=n=>({n}), INT=T('int'), DBL=T('double'), BOOL=T('boolean'), STR=T('String'), VOID=T('void'), NUL=T('null');
const RANK={byte:1,short:2,char:2,int:3,long:4,float:5,double:6};
const isP=t=>!t.d&&PRIM.has(t.n), any=t=>t.n==='?'&&!t.d, ub=t=>!t.d&&UNBOX[t.n]?T(UNBOX[t.n]):t, bx=t=>!t.d&&BOX[t.n]?T(BOX[t.n]):t, isN=t=>!t.d&&t.n in RANK;
const ts=t=>t.n+(t.a&&t.a.length?'<'+t.a.map(ts).join(', ')+'>':'')+'[]'.repeat(t.d||0);
const prom=(a,b)=>{ const m=Math.max(RANK[a.n],RANK[b.n],3); return m===6?DBL:m===5?T('float'):m===4?T('long'):INT; };
const Q=JSON.stringify;
function subst(t, env){ if(env && t.tv && t.n in env){ const r=env[t.n]; if(!r) return t; return t.d?{...r,d:(r.d||0)+t.d}:r; } return t.a?{...t,a:t.a.map(x=>subst(x,env))}:t; }
const er=t=>t.tv?(t.d?{n:'?',d:t.d}:ANY):t.a?{...t,a:t.a.map(er)}:t;   // 型別參數在本體裡一律當成「任何型別」

/* ---------------- 4. 檢查＋產生程式 ---------------- */
class Compiler {
  constructor(base){ this.C=Object.assign(Object.create(null), base||{}); this.errs=[]; this.warns=[]; this.uid=0; this.user=[]; }
  err(msg,line){ if(this.mute) { this.muted++; return; } if(this.errs.length<12 && !this.errs.some(e=>e.line===line&&e.msg===msg)) this.errs.push({msg,line}); }
  near(n, list){ const lo=n.toLowerCase(); let best=null,bd=3; for(const x of list){ if(x.startsWith('$')) continue; if(x.toLowerCase()===lo) return x; if(Math.abs(x.length-n.length)>2||n.length<4) continue; const d=lev(lo,x.toLowerCase()); if(d<bd){ bd=d; best=x; } } return best; }
  hint(n,list){ const s=this.near(n,list); return s?`，是不是要寫 ${s}？`:''; }
  rt(t, tv, line){ // 解析並確認型別存在
    const ln=t.line||line; if(t.n==='?'||t.n==='void'||PRIM.has(t.n)) return {n:t.n,d:t.d||0};
    const r={n:t.n,d:t.d||0};
    if(tv && tv.has(t.n) || this.mtv && this.mtv.has(t.n)){ r.tv=true; return r; }
    if(!this.C[t.n]){ this.err(`找不到型別「${t.n}」${t.n==='string'?'，Java 的字串型別是 String（S 大寫）':t.n==='bool'?'，Java 的布林型別是 boolean':this.hint(t.n,Object.keys(this.C))}（cannot find symbol: class ${t.n}）`, ln); return {n:'?',d:t.d||0}; }
    if(t.a){ r.a=t.a.map(x=>{ if(PRIM.has(x.n)&&!x.d) this.err(`角括號裡不能放基本型別 ${x.n}，要改用 ${BOX[x.n]}（unexpected type; required: reference）`, ln); return this.rt(x,tv,ln); }); }
    return r;
  }
  /* 類別登記 */
  declare(nodes, outer, lib){
    for(const c of nodes){ if(!c.name) c.name=(outer?outer.name:'')+'$'+(++this.uid);
      const old=this.C[c.name]; if(old && !old.lib && !lib) this.err(`類別 ${c.name} 重複宣告（duplicate class: ${c.name}）`, c.line);
      const k={name:c.name, kind:c.kind, node:c, outer:outer||null, lib:!!lib, tps:new Set(c.tps), tpl:c.tps, f:Object.create(null), m:Object.create(null), ct:[], ab:c.mods.has('abstract')||c.kind==='interface', st:!outer||c.mods.has('static')||c.kind!=='class'||outer.kind==='interface', anon:c.anon};
      this.C[c.name]=k; c.K=k; this.user.push(k);
      this.declare(c.mem.filter(m=>m.k==='class'), k, lib); }
  }
  headers(nodes){
    for(const c of nodes){ const k=c.K, tv=new Set(k.tps); for(let o=k.outer;o;o=o.outer) o.tps.forEach(x=>tv.add(x)); k.tv=tv;
      k.sup=c.kind==='enum'?T('Enum'):c.ext?this.rt(c.ext,tv,c.line):k.name==='Object'?null:T('Object');
      if(c.ext && this.C[c.ext.n]){ const s=this.C[c.ext.n]; if(s.kind==='interface') this.err(`${c.ext.n} 是介面，要用 implements（no interface expected here）`,c.line); else if(s.node&&s.node.mods.has('final')&&!c.test) this.err(`${c.ext.n} 是 final，不能被繼承（cannot inherit from final ${c.ext.n}）`,c.line); for(let x=s,g=0;x&&g<50;x=x.node&&x.node.ext?this.C[x.node.ext.n]:null,g++) if(x===k){ this.err('類別不能繼承自己（cyclic inheritance）',c.line); k.sup=T('Object'); break; } }
      /* 2027 alpha-7 起 Mechanism 是介面（implements），更早是類別（extends），兩種寫法都接受 */
      if(!c.ext&&c.kind==='class'&&this.C.Mechanism&&this.C.Mechanism.lib&&c.impl.some(t=>t.n==='Mechanism')){ c.impl=c.impl.filter(t=>t.n!=='Mechanism'); c.ext=T('Mechanism'); k.sup=T('Mechanism'); }
      k.ifs=c.impl.map(t=>{ const r=this.rt(t,tv,c.line); if(this.C[t.n]&&this.C[t.n].kind!=='interface') this.err(`${t.n} 是類別，要用 extends（interface expected here）`,c.line); return r; });
      if(c.kind==='record') for(const p of c.comps){ p.rt=this.rt(p.t,tv,c.line); k.f[p.n]={n:p.n,t:p.rt,fin:true,priv:true,K:k}; if(!c.mem.some(m=>m.k==='method'&&m.n===p.n&&!m.ps.length)) (k.m[p.n]=k.m[p.n]||[]).push({n:p.n,ps:[],ret:p.rt,tps:new Set(),K:k,th:[]}); }
      if(c.kind==='enum'){ for(const e of c.consts) k.f[e.n]={n:e.n,t:T(c.name),st:true,fin:true,K:k,ec:true}; k.m.values=[{n:'values',ps:[],ret:{n:c.name,d:1},st:true,tps:new Set(),K:k,th:[]}]; k.m.valueOf=[{n:'valueOf',ps:[STR],ret:T(c.name),st:true,tps:new Set(),K:k,th:[]}]; }
      for(const m of c.mem){
        if(m.k==='field'){ if(k.f[m.n]) this.err(`欄位 ${m.n} 重複宣告（variable ${m.n} is already defined in class ${k.name}）`,m.line); k.f[m.n]=m.F={n:m.n,t:this.rt(m.t,tv,m.line),st:m.mods.has('static')||c.kind==='interface',fin:m.mods.has('final')||c.kind==='interface',priv:m.mods.has('private'),init:!!m.init,K:k,line:m.line}; }
        else if(m.k==='method'){ const mt=new Set([...tv,...m.tps]); const s={n:m.n,ps:m.ps.map(p=>this.rt(p.t,mt,m.line)),va:m.ps.some(p=>p.va),ret:this.rt(m.ret,mt,m.line),st:m.mods.has('static'),tps:new Set(m.tps),K:k,priv:m.mods.has('private'),ab:!m.b&&!m.mods.has('native'),th:m.th.map(t=>this.rt(t,tv,m.line)),line:m.line,pub:m.mods.has('public'),fin:m.mods.has('final')}; m.S=s;
          if(s.ab&&c.kind!=='interface'&&!m.mods.has('abstract')) this.err(`方法 ${m.n}() 少了大括號的內容（missing method body, or declare abstract）`,m.line);
          if(m.b&&m.mods.has('abstract')) this.err(`abstract 方法 ${m.n}() 不能有內容（abstract methods cannot have a body）`,m.line);
          if(m.b&&c.kind==='interface'&&!m.mods.has('default')&&!s.st&&!s.priv) this.err(`介面裡有內容的方法要加 default（interface abstract methods cannot have body）`,m.line);
          if(m.mods.has('abstract')&&!k.ab) this.err(`有 abstract 方法的類別，自己也要宣告成 abstract class（${k.name} is not abstract）`,c.line);
          const L=k.m[m.n]=k.m[m.n]||[]; if(!k.lib&&L.some(x=>x.ps.length===s.ps.length&&x.ps.every((p,i)=>ts(p)===ts(s.ps[i])))) this.err(`方法 ${m.n}(${s.ps.map(ts).join(', ')}) 重複宣告（method ${m.n} is already defined in class ${k.name}）`,m.line); L.push(s); }
        else if(m.k==='ctor'){ m.S={ps:m.ps.map(p=>this.rt(p.t,tv,m.line)),va:m.ps.some(p=>p.va),tps:new Set(),K:k,priv:m.mods.has('private'),th:m.th.map(t=>this.rt(t,tv,m.line))}; k.ct.push(m.S); }
      }
      if(c.kind==='record'&&!c.mem.some(m=>m.k==='ctor'&&(m.compact||m.ps.length===c.comps.length))) k.ct.push({ps:c.comps.map(p=>p.rt),tps:new Set(),K:k,th:[]});
      this.headers(c.mem.filter(m=>m.k==='class'));
    }
  }
  /* 查詢 */
  supers(t){ const k=this.C[t.n]; if(!k||t.d) return []; const env={}; k.tpl.forEach((p,i)=>env[p]=t.a&&t.a[i]||ANY); const r=[]; if(k.sup) r.push(subst(k.sup,env)); for(const x of k.ifs||[]) r.push(subst(x,env)); return r; }
  asSup(t,n,g=0){ if(t.n===n) return t; if(g>30) return null; for(const s of this.supers(t)){ const r=this.asSup(s,n,g+1); if(r) return r; } return null; }
  field(t,n){ const k=this.C[t.n]; if(!k) return null; if(k.f[n]){ const env={}; k.tpl.forEach((p,i)=>env[p]=t.a&&t.a[i]||ANY); return {...k.f[n], t:subst(k.f[n].t,env), raw:k.f[n]}; } for(const s of this.supers(t)){ const r=this.field(s,n); if(r) return r; } return null; }
  methods(t,n,out=[],g=0){ const k=this.C[t.n]; if(!k||g>30) return out; if(k.m[n]){ const env={}; k.tpl.forEach((p,i)=>env[p]=t.a&&t.a[i]||ANY); for(const m of k.m[n]) if(!out.some(o=>o.m.ps.length===m.ps.length&&o.m.ps.every((p,i)=>p.n===m.ps[i].n||p.tv||m.ps[i].tv))) out.push({m,env}); } for(const s of this.supers(t)) this.methods(s,n,out,g+1); if(k.kind==='interface'&&!k.sup) this.methods(T('Object'),n,out,g+1); return out; }
  fnSig(t){ const k=this.C[t.n]; if(!k||k.kind!=='interface'||t.d) return null; let r=null; const walk=(x)=>{ const c=this.C[x.n]; if(!c) return; const env={}; c.tpl.forEach((p,i)=>env[p]=x.a&&x.a[i]||ANY); for(const n in c.m) for(const m of c.m[n]) if(m.ab&&!r) r={ps:m.ps.map(p=>subst(p,env)),ret:subst(m.ret,env),n}; for(const s of c.ifs||[]) walk(subst(s,env)); }; walk(t); return r; }
  sub(a,b){ return !!this.asSup(a,b.n) || b.n==='Object'; }
  /* 能不能把 from 放進 to；lit 是整數常數值 */
  ok(f,t,lit){
    if(f.n==='?'||t.n==='?') return true; if(t.tv||f.tv) return true;
    if(f.n==='void') return false;
    if(isP(t)){ if(f.n==='null') return false; const u=ub(f); if(u.d) return false; if(u.n===t.n) return true; if(!isP(u)){ return false; } if(t.n==='boolean'||u.n==='boolean') return false; if(lit!=null&&(t.n==='byte'||t.n==='short'||t.n==='char')&&isP(f)) return t.n==='byte'?lit>=-128&&lit<128:t.n==='short'?lit>=-32768&&lit<32768:lit>=0&&lit<65536; if(t.n==='char'||(u.n==='char'&&t.n==='short')) return false; return RANK[u.n]<RANK[t.n]; }
    if(f.n==='null') return true;
    if(isP(f)){ if(t.d) return false; return this.sub(T(BOX[f.n]),t); }
    if((f.d||0)!==(t.d||0)) return (f.d||0)>0&&!t.d&&t.n==='Object';
    if(f.d&&(isP(T(f.n))||isP(T(t.n)))) return f.n===t.n;
    return this.sub(f,t);
  }
  mis(f,t,line,what=''){
    let s;
    if(f.n==='void') s='這個方法是 void，沒有回傳值，不能拿來用（\'void\' type not allowed here）';
    else if(isP(t)&&isN(ub(f))&&isN(t)) s=`${what}型別不符：${ts(f)} 不能直接放進 ${ts(t)}，會遺失小數或超出範圍，需要時用 (${ts(t)}) 轉型（incompatible types: possible lossy conversion from ${ts(f)} to ${ts(t)}）`;
    else if(this.C[f.n]&&/BuilderStage$/.test(f.n)&&t.n==='Command') s=`指令還沒建立完成，${f.n==='NeedsExecutionBuilderStage'?'要先接 .executing(coroutine -> { ... })，':''}最後一定要接 .named("名稱") 才會得到 Command（incompatible types: ${f.n} cannot be converted to Command）`;
    else s=`${what}型別不符：需要 ${ts(t)}，卻是 ${f.n==='null'?'null':ts(f)}（incompatible types: ${f.n==='null'?'<null>':ts(f)} cannot be converted to ${ts(t)}）`;
    this.err(s,line);
  }
  co(x,t){ // 轉成目標型別的執行期表示
    if(isP(t)&&x.t.n!==t.n||isP(t)&&x.t.d) return t.n==='boolean'&&x.t.n!=='?'&&x.t.n!=='Boolean'?x.c:`R.co(${x.c},${Q(t.n)})`;
    if(!isP(t)&&!t.d&&UNBOX[t.n]&&x.t.n==='?') return x.c; return x.c; }
  conv(x,t,line,what){ if(!this.ok(x.t,t,x.lit)) this.mis(x.t,t,line,what); return this.co(x,t); }

  /* 變數範圍 */
  push(){ this.sc.push(new Map()); } pop(){ for(const v of this.sc.pop().values()) this.fin(v); }
  fin(v){ if(v.cap&&v.asg>1) this.err(`lambda（或內部類別）裡用到的區域變數 ${v.n} 之後不能再改值。可以另外宣告一個 final 變數存起來（local variables referenced from a lambda expression must be final or effectively final）`, v.cap); }
  vdecl(n,t,line,o={}){ for(const s of this.sc) if(s.has(n)){ const v=s.get(n); if(v.cls===this.cls){ this.err(`變數 ${n} 在這個範圍裡已經宣告過了（variable ${n} is already defined）`,line); break; } } const v={n,t,js:`v_${n}$${++this.uid}`,asg:o.init?1:0,dep:this.dep,line,fin:o.fin,cls:this.cls}; this.sc[this.sc.length-1].set(n,v); if(!o.init) this.un.add(v); return v; }
  look(n){ for(let i=this.sc.length-1;i>=0;i--) if(this.sc[i].has(n)) return this.sc[i].get(n); return null; }
  tmp(){ const t='$t'+(++this.uid); this.tmps.push(t); return t; }
  lexField(n){ let js='$this', st=this.st; for(let k=this.cls;k;k=k.outer){ const f=this.field(this.selfT(k),n); if(f) return {f,k,js,st}; if(k.st) st=true; js+='.$o'; if(k.ctxStatic) st=true; } return null; }
  selfT(k){ return {n:k.name, a:k.tpl.length?k.tpl.map(()=>ANY):undefined}; }

  /* ---- 運算式 ---- */
  x(e,want){ const r=this['x_'+e.k](e,want); if(!r.t) r.t=ANY; return r; }
  val(e,want){ const r=this.x(e,want); if(r.t.n==='void'&&!r.t.d){ this.err("這個方法是 void，沒有回傳值，不能拿來用（'void' type not allowed here）",e.line); r.t=ANY; } return r; }
  bool(e){ const r=this.val(e,BOOL); if(!this.ok(r.t,BOOL)){ if(e.k==='assign'&&e.op==='=') this.err('條件裡要用 == 比較，= 是指定值（incompatible types: cannot be converted to boolean）',e.line); else this.mis(r.t,BOOL,e.line,'條件'); } return r; }
  x_lit(e){ switch(e.t){ case 'int': return {c:e.v<0?`(${e.v})`:String(e.v),t:INT,lit:e.v,k:1}; case 'double': case 'float': return {c:`R.d(${Object.is(e.v,-0)?'-0':e.v})`,t:T(e.t),k:1}; case 'long': return {c:`R.L(${Q(String(e.v))})`,t:T('long'),k:1}; case 'String': return {c:Q(e.v),t:STR,k:1}; case 'char': return {c:`R.c(${e.v.charCodeAt(0)})`,t:T('char'),k:1}; case 'boolean': return {c:String(e.v),t:BOOL,k:1,bv:e.v}; } return {c:'null',t:NUL}; }
  x_arrlit(e,want){ if(want&&want.n==='?') return {c:'null',t:ANY}; if(!want||!want.d){ this.err('大括號內容只能用來初始化陣列（illegal initializer）',e.line); return {c:'null',t:ANY}; } const et={...want,d:want.d-1}; return {c:`R.arr(${Q(isP(et)?et.n:'')},[${e.els.map(x=>this.conv(this.val(x,et),et,x.line)).join(',')}])`,t:want}; }
  x_newarr(e){ const t=er(this.rt(e.t,this.cls.tv,e.line)); if(e.init) return this.x_arrlit(e.init,t); return {c:`R.mkarr(${Q(t.n)},${t.d},[${e.dims.map(d=>this.conv(this.val(d),INT,e.line,'陣列長度')).join(',')}])`,t}; }
  x_this(e){ if(this.st) this.err('static 方法裡不能用 this（non-static variable this cannot be referenced from a static context）',e.line); return {c:'$this',t:this.selfT(this.cls)}; }
  x_othis(e){ let js='$this'; for(let k=this.cls;k;k=k.outer){ if(e.o.k==='name'&&k.name===e.o.v) return {c:js,t:this.selfT(k)}; js+='.$o'; } this.err('找不到外層類別',e.line); return {c:'null',t:ANY}; }
  x_super(e){ this.err('super 後面要接 . 或小括號（\'.\' expected）',e.line); return {c:'null',t:ANY}; }
  x_classlit(e){ return {c:`({$cl:${Q(e.o.v||'')}})`,t:ANY}; }
  x_name(e,w,lhs){
    const v=this.look(e.v);
    if(v){ if(v.dep<this.dep) { if(!v.cap) v.cap=e.line; } if(!lhs&&this.un.has(v)){ this.err(`變數 ${e.v} 還沒有給值就拿來用了（variable ${e.v} might not have been initialized）`,e.line); this.un.delete(v); } return {c:v.js,t:v.t,v}; }
    const L=this.lexField(e.v);
    if(L){ const {f,js,st}=L; if(f.st) return {c:this.stat(f.K)+'.f_'+e.v,t:er(f.t),f,st:1}; if(st) this.err(`static 方法裡不能直接用非 static 的欄位 ${e.v}（non-static variable ${e.v} cannot be referenced from a static context）`,e.line); return {c:`${js}.f_${e.v}`,t:er(f.t),f,self:js==='$this'}; }
    const names=[]; this.sc.forEach(s=>names.push(...s.keys())); for(let k=this.cls;k;k=k.outer) names.push(...Object.keys(k.f));
    this.err(this.C[e.v]?`${e.v} 是類別名稱，不能當成變數用（cannot find symbol: variable ${e.v}）`:`找不到變數「${e.v}」，還沒宣告或名稱打錯${this.hint(e.v,names)}（cannot find symbol: variable ${e.v}）`,e.line);
    return {c:'null',t:ANY};
  }
  stat(K){ return `(K[${Q(K.name)}].ok?K[${Q(K.name)}].s:(yield* R.si(${Q(K.name)})))`; }
  isCls(o){ return o.k==='name'&&!this.look(o.v)&&!this.lexField(o.v)&&this.C[o.v] ? this.C[o.v] : o.k==='field'&&this.C[o.n]&&(this.isCls(o.o)||this.isPkg(o.o)) ? this.C[o.n] : null; }
  isPkg(o){ return o.k==='name'?/^(java|edu|org|com)$/.test(o.v):o.k==='field'&&this.isPkg(o.o); }
  x_field(e){
    const K=this.isCls(e.o);
    if(K){ const f=this.field(T(K.name),e.n); if(!f){ this.err(`${K.name} 裡沒有「${e.n}」${this.hint(e.n,Object.keys(K.f))}（cannot find symbol: variable ${e.n}）`,e.line); return {c:'null',t:ANY}; } this.acc(f,e.n,e.line); if(!f.st) this.err(`${e.n} 不是 static，要先 new 一個 ${K.name} 物件才能用（non-static variable ${e.n} cannot be referenced from a static context）`,e.line); return {c:this.stat(f.K)+'.f_'+e.n,t:er(f.t),f,st:1}; }
    if(e.o.k==='super'){ const f=this.field(this.cls.sup,e.n); return {c:`$this.f_${e.n}`,t:f?er(f.t):ANY,f}; }
    const o=this.val(e.o);
    if(o.t.d){ if(e.n==='length') return {c:`R.nn(${o.c}).a.length`,t:INT,len:1}; this.err(`陣列沒有「${e.n}」，長度是 .length（cannot find symbol: variable ${e.n}）`,e.line); return {c:'0',t:ANY}; }
    if(any(o.t)) return {c:`R.gf(${o.c},${Q(e.n)})`,t:ANY,dyn:o.c,n:e.n};
    if(isP(o.t)){ this.err(`${ts(o.t)} 是基本型別，沒有欄位（${ts(o.t)} cannot be dereferenced）`,e.line); return {c:'null',t:ANY}; }
    const f=this.field(o.t,e.n);
    if(!f){ const ms=this.methods(o.t,e.n); this.err(ms.length?`${e.n} 是方法，後面要加小括號 ()（cannot find symbol: variable ${e.n}）`:`${ts(o.t)} 裡沒有欄位「${e.n}」${this.hint(e.n,this.C[o.t.n]?Object.keys(this.C[o.t.n].f):[])}（cannot find symbol: variable ${e.n}）`,e.line); return {c:'null',t:ANY}; }
    this.acc(f,e.n,e.line); if(f.st) return {c:this.stat(f.K)+'.f_'+e.n,t:er(f.t),f,st:1};
    return {c:`R.nn(${o.c}).f_${e.n}`,t:er(f.t),f,obj:o.c,self:e.o.k==='this'};
  }
  top(k){ while(k.outer) k=k.outer; return k; }
  acc(f,n,line,call){ if(f.priv&&this.top(f.K)!==this.top(this.cls)&&!this.cls.node.test) this.err(`${n}${call?'()':''} 在 ${f.K.name} 裡是 private，外面不能直接用（${n} has private access in ${f.K.name}）`,line); }
  x_idx(e){ const o=this.val(e.o), i=this.val(e.i); if(!o.t.d&&!any(o.t)) this.err(`${ts(o.t)} 不是陣列，不能用 [ ]${this.C[o.t.n]&&this.methods(o.t,'get').length?'，要用 .get(i)':o.t.n==='String'?'，要用 .charAt(i)':''}（array required, but ${ts(o.t)} found）`,e.line); const ic=this.conv(i,INT,e.line,'索引'); return {c:`R.ag(${o.c},${ic})`,t:o.t.d?{...o.t,d:o.t.d-1}:ANY,ao:o.c,ai:ic}; }
  x_un(e){ const r=e.op==='!'?this.bool(e.e):this.val(e.e); if(e.op==='!') return {c:`(!${r.c})`,t:BOOL}; const t=ub(r.t); if(!isN(t)&&!any(t)) this.err(`${ts(r.t)} 不能用「${e.op}」運算（bad operand type ${ts(r.t)} for unary operator '${e.op}'）`,e.line); return {c:`R.${e.op==='-'?'neg':e.op==='~'?'inv':'pos'}(${r.c})`,t:any(t)?ANY:prom(t,INT)}; }
  x_bin(e){
    const op=e.op;
    if(op==='&&'||op==='||'){ const a=this.bool(e.a),b=this.bool(e.b); return {c:`(${a.c}${op}${b.c})`,t:BOOL}; }
    const a=this.val(e.a), b=this.val(e.b), A=ub(a.t), B=ub(b.t);
    const bad=()=>{ this.err(`${ts(a.t)} 和 ${ts(b.t)} 不能用「${op}」運算（bad operand types for binary operator '${op}'）`,e.line); return {c:'null',t:/^(==|!=|<|>|<=|>=)$/.test(op)?BOOL:ANY}; };
    if(op==='+'&&(a.t.n==='String'&&!a.t.d||b.t.n==='String'&&!b.t.d)) return {c:`(${this.sc_(a)}+${this.sc_(b)})`,t:STR,k:a.k&&b.k};
    if(op==='=='||op==='!='){
      const N=op==='!='?'!':'';
      if(any(A)||any(B)) return {c:`(${N}R.eq(${a.c},${b.c}))`,t:BOOL};
      if(isP(a.t)||isP(b.t)){ if(!(isN(A)&&isN(B)||A.n==='boolean'&&B.n==='boolean'&&!A.d&&!B.d)) return bad(); return {c:A.n==='int'&&B.n==='int'&&isP(a.t)&&isP(b.t)?`(${a.c}${N?'!==':'==='}${b.c})`:`(${N}R.eq(${a.c},${b.c}))`,t:BOOL}; }
      if(a.t.n!=='null'&&b.t.n!=='null'&&!this.ok(a.t,b.t)&&!this.ok(b.t,a.t)&&!(this.C[a.t.n]||{}).ab&&!(this.C[b.t.n]||{}).ab){ this.err(`${ts(a.t)} 和 ${ts(b.t)} 是不同型別，不能比較（incomparable types）`,e.line); }
      if(a.t.n==='String'&&b.t.n==='String'){ if(!(a.k&&b.k)) this.warns.push({line:e.line,msg:'字串用 == 比的是「是不是同一個物件」，比內容要用 .equals()'}); return {c:`(${N}R.seq(${a.c},${b.c},${!!(a.k&&b.k)}))`,t:BOOL}; }
      return {c:`(${N}R.eq(${a.c},${b.c}))`,t:BOOL};
    }
    if(/^[&|^]$/.test(op)&&A.n==='boolean'&&B.n==='boolean') return {c:`(!!(${a.c}${op}${b.c}))`,t:BOOL};
    if(!(isN(A)||any(A))||!(isN(B)||any(B))) return bad();
    const cmp=/^[<>]=?$/.test(op), known=!any(A)&&!any(B), ii=isP(a.t)&&isP(b.t)&&A.n==='int'&&B.n==='int', dd=isP(a.t)&&isP(b.t)&&A.n==='double'&&B.n==='double';
    if(cmp) return {c:ii?`(${a.c}${op}${b.c})`:dd?`(${a.c}.v${op}${b.c}.v)`:`R.cmp(${a.c},${b.c},${Q(op)})`,t:BOOL};
    const sh=/^(<<|>>>?)$/.test(op);
    if(known&&(sh||/^[&|^]$/.test(op))&&(RANK[A.n]>4||RANK[B.n]>4)) return bad();
    const t=known?(sh?prom(A,INT):prom(A,B)):ANY;
    if(ii&&/^[+-]$/.test(op)) return {c:`((${a.c}${op}${b.c})|0)`,t}; if(ii&&op==='*') return {c:`Math.imul(${a.c},${b.c})`,t};
    if(dd&&/^[-+*\/]$/.test(op)) return {c:`R.d(${a.c}.v${op}${b.c}.v)`,t};
    return {c:`R.op(${Q(op)},${a.c},${b.c})`,t};
  }
  sc_(r){ if(r.t.n==='void'){ this.err("void 方法沒有回傳值，不能拿來組字串（'void' type not allowed here）",0); } return r.t.n==='String'&&r.k?r.c:isP(r.t)||r.t.n==='String'&&!r.t.d||UNBOX[r.t.n]?`R.sp(${r.c})`:`(yield* R.str(${r.c}))`; }
  x_cond(e,want){ const c=this.bool(e.c); let a=this.val(e.a,want), b=this.val(e.b,want), t; const A=ub(a.t),B=ub(b.t);
    if(want&&isP(want)&&false) t=want; else if(isN(A)&&isN(B)&&(isP(a.t)||isP(b.t))) t=A.n===B.n?A:(A.n==='char'&&b.lit!=null)?A:(B.n==='char'&&a.lit!=null)?B:prom(A,B); else if(A.n==='boolean'&&B.n==='boolean') t=BOOL; else if(any(a.t)||any(b.t)) t=want||ANY; else if(a.t.n==='null') t=bx(b.t); else if(b.t.n==='null') t=bx(a.t); else if(this.ok(a.t,b.t)) t=b.t; else if(this.ok(b.t,a.t)) t=a.t; else t=want&&!isP(want)?want:T('Object');
    return {c:`(${c.c}?${this.co(a,t)}:${this.co(b,t)})`,t}; }
  x_cast(e){ const t=er(this.rt(e.t,this.cls.tv,e.line)); const r=this.val(e.e,t); if(isP(t)){ const u=ub(r.t); if(!any(u)&&!(isN(u)&&isN(t))&&u.n!==t.n&&r.t.n!=='Object'&&r.t.n!=='Number') this.mis(r.t,t,e.line,'轉型'); return {c:`R.cast(${r.c},${Q(t.n)})`,t}; }
    if(isP(r.t)){ if(!this.ok(r.t,t)) this.mis(r.t,t,e.line,'轉型'); return {c:r.c,t}; } if(e.e.k==='lambda'||e.e.k==='mref') return {c:r.c,t};
    if(!any(t)&&!any(r.t)&&!this.ok(r.t,t)&&!this.ok(t,r.t)&&!(this.C[t.n]||{}).ab&&!(this.C[r.t.n]||{}).ab) this.mis(r.t,t,e.line,'轉型'); return {c:any(t)?r.c:`R.cref(${r.c},${Q(t.n)},${t.d||0})`,t}; }
  x_inst(e){ const r=this.val(e.e), t=er(this.rt(e.t,this.cls.tv,e.line)); if(isP(r.t)) this.err('instanceof 只能檢查物件（unexpected type; required: reference）',e.line); if(e.v){ const v=this.vdecl(e.v,t,e.line,{init:true}); this.hoist.push(v.js); const p=this.tmp(); return {c:`((${p}=${r.c},R.isA(${p},${Q(t.n)},${t.d||0}))&&(${v.js}=${p},true))`,t:BOOL}; } return {c:`R.isA(${r.c},${Q(t.n)},${t.d||0})`,t:BOOL}; }
  assignable(l,line){ // 檢查能不能寫入，回傳 set(c) 產生器
    if(l.v){ const v=l.v; if(v.fin&&!this.un.has(v)) this.err(`${v.n} 是 final，不能再改值（cannot assign a value to final variable ${v.n}）`,line); v.asg++; if(this.loopD>(v.ld||0)&&!v.init0) v.asg++; if(v.dep<this.dep){ v.cap=v.cap||line; v.asg++; } this.un.delete(v); return; }
    if(l.len) return this.err('陣列的長度不能修改（cannot assign a value to final variable length）',line);
    if(l.f&&l.f.fin){ const ok=(this.inCtor&&!l.f.st&&l.f.K===this.cls&&l.self!==false&&!l.f.raw.init&&!this.dep)||(this.inSI&&l.f.st); if(!ok) this.err(`${l.f.n} 是 final，不能再改值（cannot assign a value to final variable ${l.f.n}）`,line); else l.f.raw.set=true; }
  }
  x_assign(e){
    const l=e.l.k==='name'?this.x_name(e.l,null,e.op==='='):this.x(e.l); const lv=l.v;
    if(e.op==='='){ const r=this.val(e.r,l.t); const c=this.conv(r,l.t,e.line); this.assignable(l,e.line); return {c:this.put(l,c),t:l.t}; }
    const op=e.op.slice(0,-1), r=this.val(e.r); this.assignable(l,e.line);
    if(op==='+'&&l.t.n==='String'&&!l.t.d) return {c:this.rmw(l,x=>`(R.sp(${x})+${this.sc_(r)})`),t:l.t};
    const A=ub(l.t),B=ub(r.t); if(/^[&|^]$/.test(op)&&A.n==='boolean'&&B.n==='boolean') return {c:this.rmw(l,x=>`!!(${x}${op}${r.c})`),t:l.t};
    if(!(isN(A)||any(A))||!(isN(B)||any(B))) this.err(`${ts(l.t)} 和 ${ts(r.t)} 不能用「${e.op}」運算（bad operand types for binary operator '${op}'）`,e.line);
    const ii=l.t.n==='int'&&r.t.n==='int', dd=l.t.n==='double'&&r.t.n==='double';
    return {c:this.rmw(l,x=>ii&&/^[+-]$/.test(op)?`((${x}${op}${r.c})|0)`:dd&&/^[-+*\/]$/.test(op)?`R.d(${x}.v${op}${r.c}.v)`:any(A)?`R.like(${x},R.op(${Q(op)},${x},${r.c}))`:`R.cast(R.op(${Q(op)},${x},${r.c}),${Q(A.n)})`),t:l.t};
  }
  put(l,c){ if(l.ao) return `R.as(${l.ao},${l.ai},${c})`; if(l.dyn) return `(R.nn(${l.dyn})[${Q('f_'+l.n)}]=${c})`; if(l.c==='null') return c; return `(${l.c}=${c})`; }
  rmw(l,f){ if(l.ao){ const a=this.tmp(),i=this.tmp(); return `(${a}=${l.ao},${i}=${l.ai},R.as(${a},${i},${f(`R.ag(${a},${i})`)}))`; } if(l.obj){ const o=this.tmp(); return `(${o}=R.nn(${l.obj}),${o}.f_${l.f.n}=${f(`${o}.f_${l.f.n}`)})`; } if(l.dyn||l.c==='null') return f(l.c); return `(${l.c}=${f(l.c)})`; }
  incdec(e,post){ if(!/^(name|field|idx)$/.test(e.e.k)){ this.err(`${e.op} 只能用在變數上（unexpected type; required: variable）`,e.line); return {c:'0',t:ANY}; } const l=this.x(e.e); this.assignable(l,e.line); const A=ub(l.t); if(!isN(A)&&!any(A)) this.err(`${ts(l.t)} 不能用「${e.op}」（bad operand type for unary operator '${e.op}'）`,e.line); const o=e.op[0];
    const up=x=>l.t.n==='int'?`((${x}${o}1)|0)`:`R.like(${x},R.op('${o}',${x},1))`; if(!post) return {c:this.rmw(l,up),t:l.t}; const t=this.tmp(); return {c:`(${this.rmw(l,x=>`(${t}=${x},${up(t)})`)},${t})`,t:l.t}; }
  x_pre(e){ return this.incdec(e,false); } x_post(e){ return this.incdec(e,true); }
  x_ctorcall(e){ this.err(`${e.w}(...) 只能寫在建構子的第一行（call to ${e.w} must be first statement in constructor）`,e.line); return {c:'null',t:ANY}; }
  /* 選出要呼叫的方法，並處理 lambda 參數 */
  pick(cands, args, line, label, showCls){
    const pre=args.map(a=>a.k==='lambda'||a.k==='mref'?null:this.val(a,cands.length===1&&cands[0].m.ps[args.indexOf(a)]?er(subst(cands[0].m.ps[args.indexOf(a)],cands[0].env)):undefined)); let best=null,bs=1e9;
    const fit=(c)=>{ const m=c.m, n=m.ps.length; const pt=i=>m.va&&i>=n-1?{...m.ps[n-1],d:m.ps[n-1].d-1}:m.ps[i];
      const tryV=(va)=>{ if(va?args.length<n-1:args.length!==n) return -1; let s=va?50:0; for(let i=0;i<args.length;i++){ const p=er(subst(va?pt(i):m.ps[i],c.env)); if(!pre[i]){ if(any(p)){ s+=2; continue; } const g=this.fnSig(p); if(!g) return -1; if(args[i].k==='lambda'&&g.ps.length!==args[i].ps.length) return -1; if(args[i].k==='lambda'&&args[i].x&&g.ret.n!=='void'&&args[i].x.k==='assign') return -1; s+=1; continue; } const t=pre[i].t; if(!this.ok(t,p,null)) return -1; s+=t.n===p.n&&!t.d===!p.d?0:any(p)||any(t)?3:isP(t)&&isP(p)?RANK[p.n]-RANK[t.n]:isP(t)!==isP(p)?12+(p.n==='Object'?3:0):p.n==='Object'?4:2; } return s; };
      let s=tryV(false), va=false; if(s<0&&m.va){ s=tryV(true); va=true; } return {s,va,pt}; };
    for(const c of cands){ const r=fit(c); if(r.s>=0&&r.s<bs){ bs=r.s; best={...c,va:r.va,pt:r.pt}; } }
    if(!best){
      if(cands.length===1){ const m=cands[0].m; if(args.length!==m.ps.length&&!m.va) this.err(`${label} 需要 ${m.ps.length} 個參數（${m.ps.map(p=>ts(er(p))).join(', ')||'沒有參數'}），你給了 ${args.length} 個（actual and formal argument lists differ in length）`,line);
        else { let done=false; args.forEach((a,i)=>{ const p=er(subst(m.va&&i>=m.ps.length-1?{...m.ps[m.ps.length-1],d:m.ps[m.ps.length-1].d-1}:m.ps[i]||ANY,cands[0].env)); if(pre[i]&&!this.ok(pre[i].t,p)&&!done){ const f=this.fnSig(p); if(f&&pre[i].t.n!=='?') this.err(`${label} 的第 ${i+1} 個參數要傳「之後才執行」的 lambda，例如 () -> ...，不能直接傳 ${ts(pre[i].t)} 的值（incompatible types: ${ts(pre[i].t)} cannot be converted to ${ts(p)}）`,a.line); else this.mis(pre[i].t,p,a.line,`${label} 的第 ${i+1} 個參數`); done=true; } else if(!pre[i]&&!any(p)&&!done){ const f=this.fnSig(p); this.err(f?`${label} 的第 ${i+1} 個參數：lambda 的參數數量不對，應該有 ${f.ps.length} 個（incompatible parameter types in lambda expression）`:`${label} 的第 ${i+1} 個參數要傳 ${ts(p)}，不能傳 lambda（${ts(p)} is not a functional interface）`,a.line); done=true; } }); } }
      else this.err(`${label} 沒有接受 (${pre.map(p=>p?ts(p.t):'lambda').join(', ')}) 這種參數的版本（no suitable method found）`,line);
      args.forEach((a,i)=>{ if(!pre[i]) { const sv=[this.mute,this.muted]; this.mute=true; pre[i]=this.val(a,ANY); [this.mute,this.muted]=sv; } }); return {args:pre.map(p=>p.c),ret:ANY,m:null};
    }
    const m=best.m, env={...best.env}; for(const p of m.tps) env[p]=null;
    const raw=i=>best.va?best.pt(i):m.ps[i];
    args.forEach((a,i)=>{ if(pre[i]) this.unify(subst(raw(i),best.env),pre[i].t,env,m.tps); });
    const out=args.map((a,i)=>{ if(pre[i]) return this.co(pre[i],er(subst(raw(i),env))); const p=subst(raw(i),best.env); const r=this.val(a,{...p,env,mt:m.tps}); if(r.fr&&!any(r.fr)){ const g=this.fnSig(p); if(g) this.unify(g.ret,r.fr,env,m.tps); } return r.c; });
    for(const p of m.tps) if(!env[p]) env[p]=ANY;
    for(const t of m.th) this.needCatch(t,line);
    return {args:out, ret:m.ret?er(subst(m.ret,env)):VOID, m};
  }
  unify(p,a,env,tps){ if(p.tv&&tps.has(p.n)){ if(a.n==='null'||any(a)) return; const d=(a.d||0)-(p.d||0); if(d<0) return; const b=d?{...a,d}:bx({...a,d:0}); const o=env[p.n]; if(!o) env[p.n]=b; else if(o.n!==b.n){ env[p.n]=this.ok(o,b)?b:this.ok(b,o)?o:ANY; } return; } if(p.a){ const s=a.d?null:this.asSup(a,p.n); if(s&&s.a) p.a.forEach((x,i)=>s.a[i]&&this.unify(x,s.a[i],env,tps)); } }
  needCatch(t,line){ if(!this.asSup(t,'Exception')||this.asSup(t,'RuntimeException')) return; for(const h of this.hs) if(h.some(x=>this.sub(t,x))) return; this.err(`這裡可能丟出 ${t.n}，要用 try / catch 處理，或在方法加上 throws ${t.n}（unreported exception ${t.n}; must be caught or declared to be thrown）`,line); }
  x_call(e){
    if(!e.o){
      let js='$this', st=this.st;
      for(let k=this.cls;k;k=k.outer){ const c=this.methods(this.selfT(k),e.n); if(c.length){ const r=this.pick(c,e.args,e.line,`${e.n}()`); const S=r.m?r.m.st:c[0].m.st; if(!S&&st) this.err(`static 方法裡不能直接呼叫非 static 的 ${e.n}()（non-static method ${e.n}() cannot be referenced from a static context）`,e.line);
          return {c:S?`(yield* R.cs(${Q((r.m||c[0].m).K.name)},${Q(e.n)},[${r.args}],${e.line}))`:`(yield* R.ci(${js},${Q(e.n)},[${r.args}],${e.line}))`,t:r.ret}; } if(k.st||k.ctxStatic) st=true; js+='.$o'; }
      const names=[]; for(let k=this.cls;k;k=k.outer){ names.push(...Object.keys(k.m)); for(let s=k.sup;s&&this.C[s.n];s=this.C[s.n].sup) names.push(...Object.keys(this.C[s.n].m)); }
      const mech=/^run$/.test(e.n)&&this.cls.sup&&this.cls.sup.n==='Object';
      this.err(this.C[e.n]?`建立物件要加 new：new ${e.n}(...)（cannot find symbol: method ${e.n}）`:mech?`找不到方法 run()。${this.cls.name} 要先 implements Mechanism（舊版是 extends Mechanism）才能用 run(...) 建立指令（cannot find symbol: method run）`:`找不到方法「${e.n}()」${this.hint(e.n,names)}（cannot find symbol: method ${e.n}）`,e.line);
      e.args.forEach(a=>{ if(a.k!=='lambda'&&a.k!=='mref') this.val(a); }); return {c:'null',t:ANY};
    }
    if(e.o.k==='super'){ const c=this.methods(this.cls.sup||T('Object'),e.n); if(!c.length) for(const i of this.cls.ifs) this.methods(i,e.n,c); if(!c.length){ this.err(`父類別裡沒有方法「${e.n}()」（cannot find symbol: method ${e.n}）`,e.line); return {c:'null',t:ANY}; } const r=this.pick(c,e.args,e.line,`super.${e.n}()`); return {c:`(yield* R.sup(${Q(this.cls.name)},${Q(e.n)},$this,[${r.args}],${e.line}))`,t:r.ret}; }
    const K=this.isCls(e.o);
    if(K){ const c=this.methods(T(K.name),e.n); if(!c.length){ this.err(`${K.name} 裡沒有方法「${e.n}()」${this.hint(e.n,Object.keys(K.m))}（cannot find symbol: method ${e.n}）`,e.line); e.args.forEach(a=>{ if(a.k!=='lambda'&&a.k!=='mref') this.val(a); }); return {c:'null',t:ANY}; } const r=this.pick(c,e.args,e.line,`${K.name}.${e.n}()`); if(r.m){ this.acc(r.m,e.n,e.line,true); if(!r.m.st) this.err(`${e.n}() 不是 static，要先 new 一個 ${K.name} 物件，再用物件呼叫（non-static method ${e.n}() cannot be referenced from a static context）`,e.line); } return {c:`(yield* R.cs(${Q((r.m||c[0].m).K.name)},${Q(e.n)},[${r.args}],${e.line}))`,t:r.ret}; }
    const o=this.val(e.o);
    if(any(o.t)||o.t.tv){ return {c:`(yield* R.ci(${o.c},${Q(e.n)},[${e.args.map(a=>this.val(a,ANY).c)}],${e.line}))`,t:ANY}; }
    if(o.t.d){ if(e.n==='length') this.err('陣列的長度是 .length，後面不用加小括號（cannot find symbol: method length()）',e.line); else if(e.n==='clone') return {c:`R.aclone(${o.c})`,t:o.t}; else this.err(`陣列沒有方法「${e.n}()」（cannot find symbol: method ${e.n}）`,e.line); return {c:'null',t:ANY}; }
    if(isP(o.t)){ this.err(`${ts(o.t)} 是基本型別，不能用「.」呼叫方法${e.n==='equals'?'，直接用 == 比較':''}（${ts(o.t)} cannot be dereferenced）`,e.line); return {c:'null',t:ANY}; }
    const c=this.methods(o.t,e.n);
    if(!c.length){ const ck=this.C[o.t.n], ns=[]; for(let t=o.t;t&&this.C[t.n];t=this.C[t.n].sup) ns.push(...Object.keys(this.C[t.n].m)); this.err(`${ts(o.t)} 裡沒有方法「${e.n}()」${o.t.n==='String'&&e.n==='size'?'，字串長度用 .length()':/BuilderStage$/.test(o.t.n)?'，檢查 .executing(...) 與 .named("名稱") 的順序':ck?this.hint(e.n,ns):''}（cannot find symbol: method ${e.n}）`,e.line); e.args.forEach(a=>{ if(a.k!=='lambda'&&a.k!=='mref') this.val(a); }); return {c:'null',t:ANY}; }
    const r=this.pick(c,e.args,e.line,`${e.n}()`); if(r.m) this.acc(r.m,e.n,e.line,true);
    if(e.n==='remove'&&r.m&&r.m.K.lib&&r.m.ps.length===1&&r.m.ps[0].n!=='int'&&this.asSup(o.t,'Collection')&&!this.asSup(o.t,'Set')) return {c:`(yield* R.ci(${o.c},"removeObj",[${r.args}],${e.line}))`,t:r.ret};
    return {c:r.m&&r.m.st?`(yield* R.cs(${Q(r.m.K.name)},${Q(e.n)},[${r.args}],${e.line}))`:`(yield* R.ci(${o.c},${Q(e.n)},[${r.args}],${e.line}))`,t:r.ret};
  }
  outerFor(K){ // 建立內部類別時要帶的外層物件
    if(K.st) return 'null'; let js='$this', st=this.st; for(let k=this.cls;k;k=k.outer){ if(K.outer&&this.sub(this.selfT(k),this.selfT(K.outer))) return st?null:js; if(k.st) st=true; js+='.$o'; } return null; }
  x_new(e,want){
    let t=this.rt(e.t,this.cls.tv,e.line); if(any(t)){ e.args.forEach(a=>{ if(a.k!=='lambda'&&a.k!=='mref') this.val(a); }); return {c:'null',t:ANY}; } t=er(t);
    const K=this.C[t.n]; if(e.t.a&&!e.t.a.length) t={...t,a:want&&want.a&&K.tpl.length?want.a.map(x=>x.tv?ANY:x):undefined};
    if(e.body) return this.anon(e,t,K);
    if(K.ab) this.err(`${K.name} 是${K.kind==='interface'?'介面':'抽象類別'}，不能直接 new（${K.name} is abstract; cannot be instantiated）`,e.line);
    if(K.kind==='enum') this.err('列舉不能用 new 建立，直接寫 '+K.name+'.常數名稱（enum classes must not be instantiated）',e.line);
    const env={}; K.tpl.forEach((p,i)=>env[p]=t.a&&t.a[i]||ANY);
    const c=K.ct.length?K.ct.map(m=>({m,env})):[{m:{ps:[],tps:new Set(),th:[],K},env}]; const r=this.pick(c,e.args,e.line,`new ${K.name}()`); if(r.m&&r.m.priv) this.acc(r.m,K.name,e.line,true);
    const o=this.outerFor(K); if(o===null) this.err(`${K.name} 是內部類別，在 static 方法裡不能直接 new，把它宣告成 static class（non-static variable this cannot be referenced from a static context）`,e.line);
    return {c:`(yield* R.nw(${Q(K.name)},[${r.args}],${o||'null'},${e.line}))`,t};
  }
  anon(e,t,K){
    const b=e.body; b.anon=true; b.line=e.line; if(K.kind==='interface') b.impl=[e.t]; else b.ext=e.t; b.name=''; const keep=this.user.length; this.declare([b],this.cls,false); b.K.st=false; b.K.ctxStatic=this.st; this.headers([b]);
    let args=[]; if(K.kind!=='interface'){ const c=K.ct.length?K.ct.map(m=>({m,env:{}})):[{m:{ps:[],tps:new Set(),th:[],K},env:{}}]; args=this.pick(c,e.args,e.line,`new ${K.name}()`).args; }
    this.user.length=keep; const js=this.klass(b,true); return {c:`(yield* R.nwk(R.def(${js}),[${args}],${this.st?'null':'$this'},${e.line}))`,t};
  }
  /* lambda：want 是目標函式介面 */
  inFn(f){ const s={dep:this.dep,tmps:this.tmps,hoist:this.hoist,hs:this.hs,ret:this.ret,lam:this.lam,loops:this.loops,un:new Set(this.un),sy:this.sy,loopD:this.loopD}; this.dep++; this.tmps=[]; this.hoist=[]; this.hs=[]; this.loops=[]; this.sy=null; this.push(); try{ return f(); } finally { this.pop(); const t=this.tmps; Object.assign(this,s); this.lastT=t; } }
  x_lambda(e,want){
    if(!want||any(want)||want.tv){ want=ANY; } const g=any(want)?null:this.fnSig(want); const env=want.env||{};
    if(!any(want)&&!g){ this.err(`lambda 不能放進 ${ts(want)}，它不是函式介面（incompatible types: ${ts(want)} is not a functional interface）`,e.line); want=ANY; }
    if(g&&g.ps.length!==e.ps.length){ this.err(`lambda 的參數數量不對：${want.n} 需要 ${g.ps.length} 個，你寫了 ${e.ps.length} 個（incompatible parameter types in lambda expression）`,e.line); }
    const rr=g?subst(g.ret,env):null, open=g&&(function f(t){ return t.tv||(t.a||[]).some(f); })(rr), rt=g?er(rr):ANY; let fr=null;
    const body=this.inFn(()=>{
      const ps=e.ps.map((p,i)=>this.vdecl(p.n,p.t?er(this.rt(p.t,this.cls.tv,e.line)):g&&g.ps[i]?er(subst(g.ps[i],env)):ANY,e.line,{init:true}));
      this.lam={rts:[],open}; let js;
      if(e.x){ const r=rt.n==='void'?this.x(e.x):this.val(e.x,open?undefined:rt); fr=r.t; if(rt.n==='void'){ if(!/^(call|assign|pre|post|new)$/.test(e.x.k)) this.err('這個 lambda 不需要回傳值，內容要是一個動作，例如 motor.set(0)（bad return type in lambda expression）',e.line); js=`${r.c};`; } else { if(g&&!this.ok(r.t,rt,r.lit)) { if(r.t.n==='void') this.err(`這個 lambda 要回傳 ${ts(rt)}，但裡面的方法沒有回傳值（bad return type in lambda expression: void cannot be converted to ${ts(rt)}）`,e.line); else this.mis(r.t,rt,e.line,'lambda 回傳的'); } js=`return ${g?this.co(r,rt):r.c};`; } js=`$.l=${e.x.line};`+js; }
      else { this.ret=g&&!open?rt:null; const s=this.block_(e.b); if(g&&rt.n!=='void'&&s.n&&!any(rt)) this.err(`lambda 裡有一條路徑沒有 return ${ts(rt)} 的值（lambda body is neither value nor void compatible）`,e.b.end); js=s.c; fr=this.lam.rts[0]||(s.n?VOID:ANY); }
      return `R.lam(function*(${ps.map(p=>p.js).join(',')}){${this.tmps.concat(this.hoist).length?'let '+this.tmps.concat(this.hoist).join(',')+';':''}$.k();${js}},${Q(any(want)?'':want.n)})`; });
    const t={...want}; delete t.env; delete t.mt; return {c:body,t:t,fr:fr&&fr.n!=='void'?fr:null};
  }
  x_mref(e,want){
    if(!want||any(want)||want.tv) want=ANY; const g=any(want)?null:this.fnSig(want), env=want.env||{}; const I=Q(any(want)?'':want.n), n=Q(e.n); const t={...want}; delete t.env; delete t.mt; let fr=null;
    if(!any(want)&&!g) this.err(`方法參考不能放進 ${ts(want)}（${ts(want)} is not a functional interface）`,e.line);
    const chkRet=(ret)=>{ fr=ret.n==='void'?null:ret; if(g){ const w=er(subst(g.ret,env)); if(w.n!=='void'&&!this.ok(ret,w)) this.err(`方法參考 ::${e.n} 的回傳型別是 ${ts(ret)}，但這裡需要 ${ts(w)}（bad return type in method reference）`,e.line); } };
    if(e.ty){ const ty=er(this.rt(e.ty,this.cls.tv,e.line)); if(ty.d) return {c:`R.lam(function*(n){return R.mkarr(${Q(ty.n)},${ty.d},[n])},${I})`,t,fr:ty}; e.o={k:'name',v:ty.n,line:e.line}; }
    const K=this.isCls(e.o);
    if(K){ if(e.n==='new') return {c:`R.lam(function*(...a){return yield* R.nw(${Q(K.name)},a,null,${e.line})},${I})`,t,fr:T(K.name)}; const ms=this.methods(T(K.name),e.n); if(!ms.length) this.err(`${K.name} 裡沒有方法「${e.n}()」${this.hint(e.n,Object.keys(K.m))}（invalid method reference）`,e.line); else { const na=g?g.ps.length:null; const m=ms.find(x=>x.m.st&&(na==null||x.m.ps.length===na))||ms.find(x=>!x.m.st&&(na==null||x.m.ps.length===na-1)); if(!m) this.err(`方法參考 ${K.name}::${e.n} 的參數和這裡需要的不符（incompatible types: invalid method reference）`,e.line); else { const p0=g&&g.ps[0]?er(subst(g.ps[0],env)):ANY; const self=m.m.st?null:this.asSup(p0,K.name); const en=self?Object.fromEntries(K.tpl.map((p,i)=>[p,self.a&&self.a[i]||ANY])):m.env; chkRet(er(subst(m.m.ret,en))); } } return {c:`R.lam(function*(...a){return yield* R.mr(${Q(K.name)},${n},a,${e.line})},${I})`,t,fr}; }
    if(e.o.k==='super') return {c:`R.lam(function*(...a){return yield* R.sup(${Q(this.cls.name)},${n},$this,a,${e.line})},${I})`,t};
    const o=this.val(e.o); if(!any(o.t)){ const ms=this.methods(o.t,e.n), na=g?g.ps.length:null; if(!ms.length) this.err(`${ts(o.t)} 裡沒有方法「${e.n}()」（invalid method reference）`,e.line); else { const m=ms.find(x=>na==null||x.m.ps.length===na||x.m.va); if(!m) this.err(`方法參考 ::${e.n} 的參數數量和這裡需要的不符（invalid method reference）`,e.line); else { this.acc(m.m,e.n,e.line,true); chkRet(er(subst(m.m.ret,m.env))); } } }
    const p=this.tmp(); return {c:`(${p}=R.nn(${o.c}),(o=>R.lam(function*(...a){return yield* R.ci(o,${n},a,${e.line})},${I}))(${p}))`,t,fr};
  }
  /* ---- switch ---- */
  x_switch(e,want){ const sy={ts:[],want}; const s=this.inSw(()=>this.switch_(e,sy)); let t=want&&!any(want)&&!want.tv?want:null; if(!t){ const L=sy.ts.filter(x=>x.n!=='null'); t=L.length?L.reduce((a,b)=>a.n===b.n&&(a.d||0)===(b.d||0)?a:isN(ub(a))&&isN(ub(b))?prom(ub(a),ub(b)):this.ok(a,b)?b:this.ok(b,a)?a:T('Object')):ANY; } return {c:`R.co0((yield* (function*(){${s}})()),${Q(isP(t)?t.n:'')})`,t}; }
  inSw(f){ const s=[this.loops,this.sy]; this.loops=[]; try{ return f(); } finally { [this.loops,this.sy]=s; } }
  switch_(e,sy){
    const v=this.val(e.e), vt=ub(v.t), en=this.C[vt.n]&&this.C[vt.n].kind==='enum'?this.C[vt.n]:null; if(!any(vt)&&!en&&!/^(int|char|short|byte|String)$/.test(vt.n)||vt.d) this.err(`switch 不能用在 ${ts(v.t)}，只能用 int、char、String 或列舉（incompatible types in switch）`,e.line);
    const L={brk:false,sw:true}; if(!sy) this.loops.push(L); else this.sy=sy; let out='', def=false, seen=new Set(), norm=false, un0=new Set(this.un), unO=null; const merge=()=>{ unO=unO?new Set([...unO,...this.un]):new Set(this.un); };
    this.push(); let prevN=true;
    e.cs.forEach((c,ci)=>{
      for(const l of c.ls){ let key; if(en){ if(l.k!=='name'||!en.f[l.v]||!en.f[l.v].ec){ this.err(`case 要寫 ${en.name} 的常數名稱（an enum switch case label must be the unqualified name of an enumeration constant）`,c.line); continue; } key=Q('e:'+l.v); } else { const r=this.val(l); if(!this.ok(r.t,vt,r.lit)) this.mis(r.t,vt,c.line,'case 的'); key=`R.key(${r.c})`; } if(seen.has(key)) this.err('case 重複了（duplicate case label）',c.line); seen.add(key); out+=`case ${key}:`; }
      if(c.def){ def=true; out+='default:'; }
      this.un=e.arrow||!prevN?new Set(un0):new Set([...un0].filter(x=>this.un.has(x)||un0.has(x)));
      if(c.x){ if(sy){ const r=this.val(c.x,sy.want&&!any(sy.want)?sy.want:undefined); sy.ts.push(r.t); if(sy.want&&!any(sy.want)&&!this.ok(r.t,sy.want,r.lit)) this.mis(r.t,sy.want,c.line); out+=`{$.l=${c.line};return ${r.c};}`; } else { const r=this.x(c.x); if(!/^(call|assign|pre|post|new)$/.test(c.x.k)) this.err('這一行算出值卻沒有使用（not a statement）',c.line); out+=`{$.l=${c.line};${r.c};break;}`; norm=true; merge(); } prevN=false; }
      else { if(e.arrow) this.push(); const s=this.stmts(c.b); if(e.arrow) this.pop(); out+=e.arrow?`{${s.c}${s.n&&!sy?'break;':''}}`:s.c; if(s.n){ if(e.arrow||ci===e.cs.length-1){ norm=true; merge(); } if(sy&&e.arrow) this.err('switch 運算式的大括號裡要用 yield 給出結果',c.line); } prevN=s.n; }
    });
    this.pop(); if(!sy) this.loops.pop(); if(en&&sy&&!def){ const miss=Object.keys(en.f).filter(n=>en.f[n].ec&&!seen.has(Q('e:'+n))); if(miss.length) this.err(`switch 沒有涵蓋所有情況，還少了 ${miss.join('、')}（the switch expression does not cover all possible input values）`,e.line); } else if(sy&&!def) this.err('switch 運算式要有 default（the switch expression does not cover all possible input values）',e.line);
    if(!def||!e.cs.length){ norm=true; } if(L.brk||!def) unO=new Set(un0); this.un=unO||un0;
    const js=`switch(R.key(${v.c})){${out}}`; if(sy) return this.sy=null, js+`throw R.ex("IllegalStateException","switch 沒有符合的 case");`; e.n_=norm||L.brk; return js;
  }
  /* ---- 敘述：回傳 {c 程式, n 會不會往下走} ---- */
  stmts(b){ let c='',n=true; for(const s of b){ if(!n){ this.err('這一行永遠不會被執行到（unreachable statement）',s.line); n=true; } const r=this.s(s); c+=r.c; n=r.n; } return {c,n}; }
  block_(b){ this.push(); const r=this.stmts(b.b); this.pop(); return {c:`{${r.c}}`,n:r.n}; }
  s(s){ return this['s_'+s.k](s); }
  ln(s){ return `$.l=${s.line};`; }
  s_empty(){ return {c:';',n:true}; } s_block(s){ return this.block_(s); }
  s_expr(s){ const r=this.x(s.e); return {c:`${this.ln(s)}${r.c};`,n:true}; }
  s_local(s){ let c=this.ln(s); for(const v of s.vs){ let t; if(v.t.n==='var'&&!this.C.var){ if(!v.init) { this.err('var 一定要給初始值（cannot infer type for local variable）',s.line); t=ANY; } else { const r=this.val(v.init); t=r.t.n==='null'?ANY:r.t; const d=this.vdecl(v.n,t,s.line,{init:true,fin:s.fin}); d.ld=this.loopD; c+=`let ${d.js}=${r.c};`; continue; } } else t=er(this.rt(v.t,this.cls.tv,s.line)); if(v.init){ const r=v.init.k==='arrlit'?this.x_arrlit(v.init,t):this.val(v.init,t); const x=this.conv(r,t,v.init.line||s.line); const d=this.vdecl(v.n,t,s.line,{init:true,fin:s.fin}); d.ld=this.loopD; c+=`let ${d.js}=${x};`; } else { const d=this.vdecl(v.n,t,s.line,{fin:s.fin}); d.ld=this.loopD; c+=`let ${d.js};`; } } return {c,n:true}; }
  s_localclass(s){ const keep=this.user.length; s.c.mods.add('static'); this.declare([s.c],this.cls,false); this.headers([s.c]); this.user.length=keep; const all=[]; const f=c=>{ all.push(`R.def(${this.klass(c,true)});`); c.mem.filter(m=>m.k==='class').forEach(f); }; f(s.c); return {c:all.join(''),n:true}; }
  s_if(s){ const c=this.bool(s.e); const u=new Set(this.un); this.push(); const a=this.s(s.a); this.pop(); const ua=this.un; this.un=new Set(u); let b=null; if(s.b){ this.push(); b=this.s(s.b); this.pop(); } const ubb=this.un; this.un=a.n&&(b?b.n:true)?new Set([...ua,...ubb]):a.n?ua:ubb;
    if(s.a.k==='local') this.err('if 後面單獨一行不能宣告變數，要加大括號（variable declaration not allowed here）',s.line); if(s.a.k==='empty') this.warns.push({line:s.line,msg:'if 條件後面直接接了分號，條件成立時什麼都不會做'});
    return {c:`${this.ln(s)}if(${c.c}){${a.c}}${b?`else{${b.c}}`:''}`,n:a.n||!b||b.n}; }
  loop(s,f){ const L={brk:false}; if(this.lbl){ L.l=this.lbl; this.lbl=null; } this.loops.push(L); this.loopD++; const u=new Set(this.un); const r=f(); this.loopD--; this.loops.pop(); this.un=u; return {r,L}; }
  isT(e){ return !e||(e.k==='lit'&&e.v===true); }
  s_while(s){ const pre=this.lblP(); const c=this.bool(s.e); if(s.e.k==='lit'&&s.e.v===false) this.err('while (false) 的內容永遠不會執行（unreachable statement）',s.line); const {r,L}=this.loop(s,()=>{ this.push(); const b=this.s(s.b); this.pop(); return b; }); if(s.b.k==='empty') this.warns.push({line:s.line,msg:'while 條件後面直接接了分號，迴圈裡什麼都沒做'}); return {c:`${this.ln(s)}${pre}while(${c.c}){$.k();${r.c}${this.ln(s)}}`,n:!this.isT(s.e)||L.brk}; }
  s_do(s){ const pre=this.lblP(); const {r,L}=this.loop(s,()=>{ this.push(); const b=this.s(s.b); this.pop(); return b; }); const c=this.bool(s.e); return {c:`${pre}do{$.k();${r.c}}while(${c.c});`,n:!this.isT(s.e)||L.brk}; }
  s_for(s){ const pre=this.lblP(); this.push(); let i=this.ln(s); for(const x of s.init) i+=this.s(x).c; const c=s.e?this.bool(s.e).c:'true'; const {r,L}=this.loop(s,()=>{ this.push(); const b=this.s(s.b); this.pop(); const u=s.u.map(x=>this.x(x).c).join(','); return {b,u}; }); this.pop(); if(s.b.k==='empty') this.warns.push({line:s.line,msg:'for 的小括號後面直接接了分號，迴圈裡什麼都沒做'}); return {c:`{${i}${pre}for(;${c};${r.u}){$.k();${r.b.c}${this.ln(s)}}}`,n:!this.isT(s.e)||L.brk}; }
  s_foreach(s){ const pre=this.lblP(); const e=this.val(s.e); let et=ANY; if(e.t.d) et={...e.t,d:e.t.d-1}; else if(!any(e.t)){ const it=this.asSup(e.t,'Iterable'); if(!it) this.err(`for-each 只能走訪陣列或集合，不能用在 ${ts(e.t)}（for-each not applicable to expression type）`,s.line); else et=it.a&&it.a[0]||ANY; }
    let js; const {L}=this.loop(s,()=>{ this.push(); const t=s.t.n==='var'?et:er(this.rt(s.t,this.cls.tv,s.line)); if(!this.ok(et,t)) this.mis(et,t,s.line,'迴圈變數'); const v=this.vdecl(s.n,t,s.line,{init:true}); v.ld=this.loopD; const x='$e'+(++this.uid); this.push(); const b=this.s(s.b); this.pop(); this.pop(); js=`${this.ln(s)}${pre}for(const ${x} of R.iter(${e.c})){$.k();let ${v.js}=${this.co({c:x,t:et},t)};${b.c}${this.ln(s)}}`; }); return {c:js,n:true}; }
  s_label(s){ if(!/^(while|do|for|foreach)$/.test(s.b.k)){ const r=this.s(s.b); return r; } this.lbl=s.l; return this.s(s.b); }
  lblP(){ return this.lbl?`L_${this.lbl}:`:''; }
  jump(s){ const L=s.l?this.loops.find(x=>x.l===s.l):s.k==='break'?this.loops[this.loops.length-1]:[...this.loops].reverse().find(x=>!x.sw); if(!L){ this.err(s.l?`找不到標籤 ${s.l}`:`${s.k} 只能寫在迴圈${s.k==='break'?'或 switch ':''}裡面（${s.k} outside ${s.k==='break'?'switch or loop':'of loop'}）`,s.line); return {c:'',n:true}; } if(s.k==='break') L.brk=true; return {c:`${this.ln(s)}${s.k}${s.l?' L_'+s.l:''};`,n:false}; }
  s_break(s){ return this.jump(s); } s_continue(s){ return this.jump(s); }
  s_return(s){
    if(this.sy) this.err('switch 運算式裡不能用 return，要用 yield',s.line);
    if(this.lam){ if(s.e){ const r=this.val(s.e,this.ret&&this.ret.n!=='void'?this.ret:undefined); this.lam.rts.push(r.t); if(this.ret){ if(this.ret.n==='void') this.err('這個 lambda 不需要回傳值，不能 return 一個值（bad return type in lambda expression）',s.line); else return {c:`${this.ln(s)}return ${this.conv(r,this.ret,s.line,'lambda 回傳的')};`,n:false}; } return {c:`${this.ln(s)}return ${r.c};`,n:false}; } if(this.ret&&this.ret.n!=='void'&&!any(this.ret)) this.err('這個 lambda 需要 return 一個值（bad return type in lambda expression）',s.line); return {c:'return;',n:false}; }
    const R=this.ret||VOID;
    if(s.e){ const r=this.val(s.e,R.n==='void'?undefined:R); if(R.n==='void'){ this.err(this.inCtor?'建構子不能 return 值（unexpected return value）':'方法宣告成 void，不能 return 一個值；要回傳就把 void 改成回傳型別（incompatible types: unexpected return value）',s.line); return {c:'return;',n:false}; } return {c:`${this.ln(s)}return ${this.conv(r,R,s.line,'回傳的')};`,n:false}; }
    if(R.n!=='void') this.err(`這個方法要回傳 ${ts(R)}，return 後面要接值（incompatible types: missing return value）`,s.line); return {c:`${this.ln(s)}return;`,n:false};
  }
  s_yield(s){ if(!this.sy){ this.err('單獨的 yield 只能用在 switch 運算式。指令裡要暫停請寫 coroutine.yield();（yield outside of switch expression）',s.line); this.x(s.e); return {c:'',n:true}; } const r=this.val(s.e,this.sy.want); this.sy.ts.push(r.t); return {c:`${this.ln(s)}return ${r.c};`,n:false}; }
  s_throw(s){ const r=this.val(s.e); if(!any(r.t)){ if(!this.asSup(r.t,'Throwable')) this.err(`throw 後面要接例外物件，例如 throw new IllegalArgumentException("...")（incompatible types: ${ts(r.t)} cannot be converted to Throwable）`,s.line); else this.needCatch(r.t,s.line); } return {c:`${this.ln(s)}throw R.th(${r.c});`,n:false}; }
  s_try(s){ const u=new Set(this.un); const hs=s.cs.flatMap(c=>c.ts.map(t=>this.rt(t,null,c.line))); this.hs.push(hs); const b=this.block_(s.b); this.hs.pop(); let n=b.n; const us=b.n?[this.un]:[]; let c='';
    const x='$x'+(++this.uid); s.cs.forEach((k,i)=>{ this.un=new Set(u); this.push(); const t=k.ts.length===1?er(this.rt(k.ts[0],null,k.line)):T('Throwable'); if(!any(t)&&!this.asSup(t,'Throwable')) this.err(`catch 裡要放例外型別（${ts(t)} cannot be converted to Throwable）`,k.line); const v=this.vdecl(k.n,t,k.line,{init:true}); const r=this.block_(k.b); this.pop(); if(r.n){ n=true; us.push(this.un); } c+=`if(${k.ts.map(t=>`R.isA(${x}.o,${Q(t.n)},0)`).join('||')}){let ${v.js}=${x}.o;${r.c}}else `; });
    this.un=us.length?new Set(us.flatMap(x=>[...x])):u; let f=''; if(s.f){ const r=this.block_(s.f); if(!r.n) n=false; f=`finally{if(!$.dead)${r.c}}`; }
    return {c:`try${b.c}${s.cs.length?`catch(${x}$){const ${x}=R.jx(${x}$);${c}throw ${x}$;}`:''}${f}`,n}; }
  s_switch(s){ const js=this.switch_(s,null); return {c:`${this.ln(s)}${js}`,n:s.n_}; }

  /* ---- 類別輸出 ---- */
  fnBody(m,k,o){ // 產生一個方法
    const sv=this.ctx(); Object.assign(this,{cls:k,st:!!o.st,ret:o.ret,inCtor:!!o.ctor,inSI:false,sc:o.keep?sv.sc:[],dep:(o.keep?sv.dep:0)+(o.keep?1:0),tmps:[],hoist:[],hs:o.th&&o.th.length?[o.th]:[],loops:[],un:new Set(),lam:null,sy:null,loopD:0,lbl:null,mtv:m.tps&&m.tps.length?new Set([...(sv.mtv||[]),...m.tps]):o.keep?sv.mtv:null});
    this.push(); const ps=(m.ps||[]).map((p,i)=>{ const v=this.vdecl(p.n,er(o.ps[i]),p.line||m.line,{init:true,fin:p.fin}); return v.js; });
    const r=o.gen(ps); this.pop(); const t=this.tmps.concat(this.hoist); Object.assign(this,sv);
    return `function*($this${ps.map(p=>','+p).join('')}){${t.length?`let ${t.join(',')};`:''}${r}}`;
  }
  ctx(){ const {cls,st,ret,inCtor,inSI,sc,dep,tmps,hoist,hs,loops,un,lam,sy,loopD,lbl,mtv}=this; return {cls,st,ret,inCtor,inSI,sc,dep,tmps,hoist,hs,loops,un,lam,sy,loopD,lbl,mtv}; }
  klass(c,keep){
    const k=c.K, pn=t=>t.d||t.tv?'':t.n, ms=[], ct=[]; const sup=k.sup&&this.C[k.sup.n];
    const fieldInit=(st)=>this.fnBody({ps:[],line:c.line},k,{st,ret:VOID,ps:[],keep,gen:()=>{ this.inCtor=!st; this.inSI=st; let js=''; for(const m of c.mem){ if(m.k==='field'&&m.F.st===st&&m.init){ const t=er(m.F.t), r=m.init.k==='arrlit'?this.x_arrlit(m.init,t):this.val(m.init,t); js+=`$.l=${m.line};${st?`K[${Q(k.name)}].s`:'$this'}.f_${m.n}=${this.conv(r,t,m.line)};`; } else if(m.k==='init'&&m.st===st) js+=this.block_(m.b).c; } return js; }});
    for(const m of c.mem){
      if(m.k==='method'){ const S=m.S; let f='null';
        if(m.mods.ann.includes('Override')&&!k.lib){ const o=[k.sup,...k.ifs].some(t=>t&&this.methods(t,m.n).some(x=>x.m.ps.length===m.ps.length)); if(!o) this.err(`加了 @Override，但父類別沒有 ${m.n}(${S.ps.map(ts).join(', ')}) 可以覆寫，檢查名稱大小寫和參數${this.hint(m.n,k.sup&&this.C[k.sup.n]?Object.keys(this.C[k.sup.n].m):[])}（method does not override or implement a method from a supertype）`,m.line); }
        if(!k.lib&&!S.st) for(const t of [k.sup,...k.ifs]) if(t) for(const x of this.methods(t,m.n)) if(x.m.ps.length===S.ps.length&&x.m.ps.every((p,i)=>p.tv||p.n===S.ps[i].n)){ const a=er(subst(x.m.ret,x.env)); if((a.n==='void')!==(S.ret.n==='void')||!any(a)&&isP(a)&&a.n!==S.ret.n||!any(a)&&!isP(a)&&a.n!=='void'&&!this.ok(S.ret,a)) this.err(`${m.n}() 的回傳型別要和父類別的 ${ts(a)} 一樣（return type ${ts(S.ret)} is not compatible with ${ts(a)}）`,m.line); if(x.m.pub&&!S.pub&&k.kind!=='interface') this.err(`覆寫的 ${m.n}() 要加 public（attempting to assign weaker access privileges; was public）`,m.line); if(x.m.fin) this.err(`${m.n}() 在父類別是 final，不能覆寫`,m.line); break; }
        if(m.b) f=this.fnBody(m,k,{st:S.st,ret:er(S.ret),ps:S.ps,th:S.th,keep,gen:()=>{ const r=this.block_(m.b); if(r.n&&S.ret.n!=='void') this.err(`方法 ${m.n}() 有一條路徑沒有 return（missing return statement）`,m.b.end); return r.c; }});
        ms.push(`{n:${Q(m.n)},ps:${Q(S.ps.map(pn))},va:${!!S.va},st:${!!S.st},ab:${!!S.ab},ret:${Q(isP(S.ret)?S.ret.n:'')},nat:${m.mods.has('native')},f:${f}}`); }
      else if(m.k==='ctor'){
        const S=m.S; const f=this.fnBody(m,k,{ctor:true,ret:VOID,ps:S.ps,th:S.th,keep,gen:(ps)=>{ if(!m.b.b) return ''; let body=m.b.b, pre=''; const f0=body[0]; let cc=f0&&f0.k==='expr'&&f0.e.k==='ctorcall'?f0.e:null; if(!cc&&f0&&f0.k==='ctorcall') cc=f0;
          if(m.compact){ const r=this.stmts(body); return r.c+m.ps.map((p,i)=>`$this.f_${p.n}=${ps[i]};`).join(''); }
          if(cc){ body=body.slice(1); const tk=cc.w==='this'?k:sup; const env={}; const cs=tk.ct.length?tk.ct.map(x=>({m:x,env})):[{m:{ps:[],tps:new Set(),th:[],K:tk},env}]; const r=this.pick(cs,cc.args,cc.line,`${cc.w}()`); pre=`yield* R.ctor(${Q(tk.name)},$this,[${r.args}]);`; if(cc.w==='super') pre+=`yield* R.fi(${Q(k.name)},$this);`; else m.viaThis=true; }
          else pre=this.defSuper(k,sup,m.line)+`yield* R.fi(${Q(k.name)},$this);`;
          const r=this.stmts(body); return pre+r.c; }});
        ct.push(`{ps:${Q(S.ps.map(pn))},va:${!!S.va},nat:${m.mods.has('native')},f:${f}}`); }
    }
    const fi=fieldInit(false), si=fieldInit(true);
    if(c.kind==='record'){ const s=k.ct.length>c.mem.filter(m=>m.k==='ctor').length; if(s) ct.push(`{ps:${Q(c.comps.map(p=>pn(p.rt)))},f:function*($this${c.comps.map((p,i)=>',a'+i).join('')}){${c.comps.map((p,i)=>`$this.f_${p.n}=a${i};`).join('')}}}`); for(const p of c.comps) if(!c.mem.some(m=>m.k==='method'&&m.n===p.n&&!m.ps.length)) ms.push(`{n:${Q(p.n)},ps:[],ret:'',f:function*($this){return $this.f_${p.n};}}`); }
    if(!k.lib){
      if(!ct.length&&c.kind==='class'&&!c.anon) this.defSuper(k,sup,c.line);
      if(!k.ab&&c.kind!=='interface'){ const need=[]; const walk=(t,g)=>{ const K=this.C[t.n]; if(!K||g>30) return; if(K.ab) for(const n in K.m) for(const m of K.m[n]) if(m.ab&&!need.includes(m)) need.push(m); this.supers(t).forEach(s=>walk(s,g+1)); }; this.supers(T(k.name)).forEach(s=>walk(s,0)); for(const m of need){ const im=this.methods(T(k.name),m.n).some(x=>!x.m.ab&&x.m.ps.length===m.ps.length)||this.impld(k,m); if(!im) this.err(`${c.anon?'這個匿名類別':k.name} 還沒有實作 ${m.n}(${m.ps.map(p=>ts(er(p))).join(', ')})（is not abstract and does not override abstract method ${m.n}）`,c.line); } }
      for(const m of c.mem) if(m.k==='field'&&m.F.fin&&!m.init&&!m.F.set) this.err(`final 欄位 ${m.n} 沒有給值，要在宣告時或建構子裡指定（variable ${m.n} not initialized in the default constructor）`,m.line);
      const pub=c.mods.has('public');
    }
    const fl=[]; if(c.kind==='record') for(const p of c.comps) fl.push([p.n,p.rt.d?'':p.rt.n,false]); for(const m of c.mem) if(m.k==='field') fl.push([m.n,m.F.t.d||m.F.t.tv?'':m.F.t.n,m.F.st]);
    const ec=c.kind==='enum'?this.fnBody({ps:[],line:c.line},k,{st:true,ret:VOID,ps:[],gen:()=>c.consts.map((e,i)=>{ const cs=k.ct.length?k.ct.map(m=>({m,env:{}})):[{m:{ps:[],tps:new Set(),th:[],K:k},env:{}}]; const r=this.pick(cs,e.args,e.line,`${k.name}.${e.n}`); return `K[${Q(k.name)}].s.f_${e.n}=yield* R.en(${Q(k.name)},${Q(e.n)},${i},[${r.args}]);`; }).join('')}):'null';
    return `{n:${Q(k.name)},kind:${Q(c.kind)},sup:${Q(k.sup?k.sup.n:null)},ifs:${Q(k.ifs.map(t=>t.n))},ab:${k.ab},comps:${Q(c.comps?c.comps.map(p=>p.n):null)},fl:${Q(fl)},ms:[${ms.join(',\n')}],ct:[${ct.join(',\n')}],fi:${fi},si:${si},ec:${ec},lib:${k.lib}}`;
  }
  impld(k,m){ for(let x=k;x;x=x.sup&&this.C[x.sup.n]) if((x.m[m.n]||[]).some(y=>!y.ab&&y.ps.length===m.ps.length)) return true; return false; }
  defSuper(k,sup,line){ if(!sup||!sup.ct.length) return sup&&sup.name!=='Object'?`yield* R.ctor(${Q(sup.name)},$this,[]);`:''; if(!sup.ct.some(x=>!x.ps.length||x.va&&x.ps.length===1)) this.err(`父類別 ${sup.name} 的建構子需要參數，${k.name} 的建構子第一行要寫 super(...)（constructor ${sup.name} cannot be applied to given types）`,line); return `yield* R.ctor(${Q(sup.name)},$this,[]);`; }
  run(src,lib,testFrom){
    let nodes; try{ nodes=new Parser(src).unit(); }catch(e){ if(!(e instanceof CErr)) throw e; this.errs.push({msg:e.message,line:e.line}); return null; }
    if(testFrom) nodes.forEach(n=>{ if(n.line>=testFrom) n.test=true; });
    this.ctx0(); this.declare(nodes,null,lib); this.headers(nodes); let js='';
    const go=c=>{ js+=`R.def(${this.klass(c)});\n`; c.mem.filter(m=>m.k==='class').forEach(go); }; nodes.forEach(go);
    return js;
  }
  ctx0(){ Object.assign(this,{cls:null,st:false,sc:[],dep:0,tmps:[],hoist:[],hs:[],loops:[],un:new Set(),loopD:0,muted:0,mute:false,mtv:null}); }
}
function lev(a,b){ const d=[...Array(b.length+1).keys()]; for(let i=1;i<=a.length;i++){ let p=d[0]; d[0]=i; for(let j=1;j<=b.length;j++){ const t=d[j]; d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1)); p=t; } } return d[b.length]; }

return { Compiler, CErr, lex, half, fold };
})();
