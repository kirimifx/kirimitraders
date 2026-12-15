"use client";
import { useState, useEffect, useRef } from "react";

export default function App() {
  const [screen, setScreen] = useState("home");
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [price, setPrice] = useState(2132.36);
  const [digit, setDigit] = useState("5");
  const [stake, setStake] = useState(1);
  const [balance, setBalance] = useState(1000);
  const [profit, setProfit] = useState(0);
  const [result, setResult] = useState("");
  const [running, setRunning] = useState(false);
  const [botProfit, setBotProfit] = useState(0);
  const [modal, setModal] = useState("");
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [accountType, setAccountType] = useState("DEMO");
  const [derivToken, setDerivToken] = useState("");
  const [derivBalance, setDerivBalance] = useState<number | null>(null);
  const [derivLogin, setDerivLogin] = useState("");
  const [connectMsg, setConnectMsg] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [speedRunning, setSpeedRunning] = useState(false);
  const [speedProfit, setSpeedProfit] = useState(0);
  const [speedTrades, setSpeedTrades] = useState(0);
  const [speedWins, setSpeedWins] = useState(0);
  const [speedStake, setSpeedStake] = useState(0.35);
  const [speedLog, setSpeedLog] = useState<string[]>([]);
  const [speedMode, setSpeedMode] = useState("SUPER");
  const [tradeType, setTradeType] = useState("DIGITS");
  const [prevPrice, setPrevPrice] = useState(2132.36);
  const [digitCounts, setDigitCounts] = useState<number[]>([10,10,10,10,10,10,10,10,10,10]);
  const wsRef = useRef<any>(null);

  const toggleAccount = () => {
    const next = accountType === "DEMO" ? "REAL" : "DEMO";
    setAccountType(next);
    if (next === "REAL" && derivBalance === null) alert("Switched to REAL — $0.00. Connect Deriv to see real balance.");
  };

  useEffect(() => {
    const saved = localStorage.getItem("kirimi_user");
    if (saved) { setUser(JSON.parse(saved)); setScreen("dashboard"); }
    const savedToken = localStorage.getItem("kirimi_deriv_token");
    if (savedToken) { setDerivToken(savedToken); authorizeToken(savedToken); }
    const id = setInterval(() => setPrice((p) => { setPrevPrice(p); return +(p + (Math.random() - 0.48) * 1.2).toFixed(2); }), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const last = Math.floor(price) % 10;
    setDigitCounts((c) => { const n = [...c]; n[last] += 1; return n; });
  }, [price]);

  const totalDigits = digitCounts.reduce((a,b) => a+b, 0);
  const digitPct = digitCounts.map((c) => Math.round((c/totalDigits)*100));
  const maxPct = Math.max(...digitPct);
  const minPct = Math.min(...digitPct);

  const authorizeToken = (token: string) => {
    setConnectMsg("Connecting...");
    const ws = new WebSocket("wss://ws.derivws.com/websockets/v3?app_id=35eLUjSU3AvowooChKmRv");
    wsRef.current = ws;
    ws.onopen = () => ws.send(JSON.stringify({ authorize: token }));
    ws.onerror = () => setConnectMsg("Failed to connect. Check token / internet.");
    ws.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.error) { setConnectMsg("Failed: " + data.error.message); return; }
      if (data.authorize) {
        setDerivLogin(data.authorize.loginid);
        setDerivBalance(data.authorize.balance);
        setAccountType(data.authorize.loginid.startsWith("VR") ? "DEMO" : "REAL");
        setConnectMsg(`Connected! ${data.authorize.loginid} — $${data.authorize.balance}`);
        ws.send(JSON.stringify({ balance: 1, subscribe: 1 }));
      }
      if (data.balance) setDerivBalance(data.balance.balance);
    };
  };
  const loginWithToken = () => {
    const t = tokenInput.trim();
    if (!t) return alert("Paste your Deriv API Token first");
    localStorage.setItem("kirimi_deriv_token", t);
    setDerivToken(t); authorizeToken(t); setScreen("dashboard");
  };
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const win = Math.random() > 0.45;
      const amt = win ? stake*0.85 : -stake;
      setBotProfit((p) => +(p+amt).toFixed(2));
      if (accountType === "DEMO") setBalance((b) => +(b+amt).toFixed(2));
    }, 3000);
    return () => clearInterval(id);
  }, [running, stake, accountType]);

  useEffect(() => {
    if (!speedRunning) return;
    const delay = speedMode === "TURBO" ? 100 : 200;
    const id = setInterval(() => {
      const last = Math.floor(Math.random()*10);
      const win = last !== parseInt(digit);
      const amt = win ? +(speedStake*0.85).toFixed(2) : -speedStake;
      setSpeedProfit((p) => +(p+amt).toFixed(2));
      setSpeedTrades((t) => t+1);
      if (win) setSpeedWins((w) => w+1);
      if (accountType === "DEMO") setBalance((b) => +(b+amt).toFixed(2));
      setSpeedLog((l) => [`${win ? "WIN" : "LOSS"}  Digit ${last}  ${amt>=0 ? "+" : ""}$${amt.toFixed(2)}`, ...l].slice(0,5));
    }, delay);
    return () => clearInterval(id);
  }, [speedRunning, speedStake, digit, accountType, speedMode]);

  const signup = () => {
    if (!email || !pass) return alert("Enter email + password");
    const u = { email, balance: 1000 };
    localStorage.setItem("kirimi_user", JSON.stringify(u));
    localStorage.setItem("kirimi_"+email, pass);
    setUser(u); alert("Welcome " + email); setScreen("dashboard");
  };
  const login = () => {
    if (!email || !pass) return alert("Enter email + password");
    const savedPass = localStorage.getItem("kirimi_"+email);
    if (savedPass === pass) { setUser({ email, balance: 1000 }); setScreen("dashboard"); }
    else alert("Wrong email or password. Try Sign Up first.");
  };
  const logout = () => { localStorage.removeItem("kirimi_user"); setUser(null); setScreen("home"); };
  const disconnectDeriv = () => { localStorage.removeItem("kirimi_deriv_token"); setDerivToken(""); setDerivBalance(null); setDerivLogin(""); setConnectMsg(""); setAccountType("DEMO"); };

  const buy = (type: string) => {
    if (accountType === "REAL" && derivBalance === null) return alert("REAL is $0.00 — Connect Deriv or tap to go back to DEMO.");
    const last = Math.floor(price) % 10;
    let win = false; let label = "";
    if (tradeType === "DIGITS") { win = type === "Matches" ? last === parseInt(digit) : last !== parseInt(digit); label = `${type} ${digit} • Digit ${last}`; }
    else if (tradeType === "RISEFALL") { win = type === "Rise" ? price > prevPrice : price < prevPrice; label = `${type} • $${prevPrice.toFixed(2)} → $${price.toFixed(2)}`; }
    else if (tradeType === "OVERUNDER") { win = type === "Over" ? last > parseInt(digit) : last < parseInt(digit); label = `${type} ${digit} • Digit ${last}`; }
    else if (tradeType === "EVENODD") { const isEven = last % 2 === 0; win = type === "Even" ? isEven : !isEven; label = `${type} • Digit ${last}`; }
    const amt = win ? stake*0.85 : -stake;
    setProfit((p) => +(p+amt).toFixed(2));
    if (accountType === "DEMO") setBalance((b) => +(b+amt).toFixed(2));
    setResult(win ? `WIN • ${label}  +$${(stake*0.85).toFixed(2)}` : `LOSS • ${label}  -$${stake.toFixed(2)}`);
  };
  const doDeposit = () => {
    const a = parseFloat(amount);
    if (!a || a <= 0) return alert("Enter amount");
    if (accountType === "REAL") return alert("REAL: Go to Deriv > Cashier > Deposit via M-Pesa.");
    if (!phone) return alert("Enter M-Pesa number");
    setBalance((b) => b+a); alert(`Demo Deposit $${a} added`); setModal(""); setAmount(""); setPhone("");
  };
  const doWithdraw = () => {
    const a = parseFloat(amount);
    if (!a || a <= 0) return alert("Enter amount");
    if (accountType === "REAL") return alert("REAL: Go to Deriv > Cashier > Withdraw.");
    if (a > balance) return alert("Not enough balance");
    if (!phone) return alert("Enter M-Pesa number");
    setBalance((b) => b-a); alert(`Demo Withdraw $${a} removed`); setModal(""); setAmount(""); setPhone("");
  };
  const showBalance = accountType === "REAL" ? (derivBalance ?? 0) : balance;
  const isRealConnected = accountType === "REAL" && derivBalance !== null;

  // SCROLL FIX - Page scrolls with body, touch pan-y, extra bottom space
  const Page = ({ children }: any) => (
    <div className="bg-[#070B14] text-white w-full" style={{ minHeight: "100vh", overflowY: "visible", touchAction: "pan-y" }}>
      <div className="max-w-[720px] mx-auto px-4 pt-1 pb-[180px]">{children}</div>
      <div className="text-center text-[11px] text-slate-600 pb-6">— End of page — Scroll up ↑ —</div>
    </div>
  );
  const Header = ({ title, sub }: any) => (
    <div className="py-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-amber-400 text-black font-black flex items-center justify-center text-lg shrink-0">K</div>
          <div className="min-w-0"><h1 className="font-bold text-lg leading-tight truncate">{title}</h1><p className="text-xs text-slate-400 truncate">{sub || "Kirimitraders • Deriv"}</p></div>
        </div>
        <button onClick={toggleAccount} className={`shrink-0 px-4 py-2.5 rounded-full text-xs font-bold ${accountType === "DEMO" ? "bg-amber-400 text-black" : "bg-red-500 text-white"}`}>{accountType} ⇄</button>
      </div>
      <div className="flex items-center gap-2 mt-3 bg-white/5 border border-white/10 rounded-full px-3 py-2">
        <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
        <span className="text-xs font-semibold">XAU/USD ${price.toFixed(2)}</span>
        <span className="text-xs text-slate-400 ml-auto">Balance <b className="text-white">${showBalance.toFixed(2)}</b></span>
      </div>
    </div>
  );
  const BottomNav = () => (
    <div className="fixed bottom-0 left-0 right-0 z-30 bg-[#0B101F]/95 backdrop-blur border-t border-white/10">
      <div className="max-w-[720px] mx-auto flex justify-around py-2 px-2">
        {[["dashboard","Home","🏠"],["manual","Trade","📈"],["bot","Bot","🤖"],["speedbot","Speed","⚡"]].map(([s,label,icon]:any) => (
          <button key={s} onClick={() => setScreen(s)} className={`flex flex-col items-center gap-0.5 px-4 py-1 rounded-xl text-[11px] font-semibold ${screen===s ? "text-amber-400 bg-amber-400/10" : "text-slate-400"}`}><span className="text-lg">{icon}</span>{label}</button>
        ))}
      </div>
    </div>
  );
  const DigitGrid = () => (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-3">
      <div className="flex justify-between items-center"><p className="text-sm font-bold">Digits • % Appearing</p><p className="text-[11px] text-slate-400">{totalDigits} ticks</p></div>
      <div className="grid grid-cols-5 gap-2 mt-3">
        {["0","1","2","3","4","5","6","7","8","9"].map((d) => {
          const di = parseInt(d); const p = digitPct[di];
          const isMax = p === maxPct; const isMin = p === minPct;
          return (
            <button key={d} onClick={() => setDigit(d)} className={`rounded-xl py-2.5 px-1 text-center border ${digit===d ? "border-amber-400 border-2" : "border-transparent"} ${isMax ? "bg-emerald-500 text-white" : isMin ? "bg-red-500 text-white" : "bg-white/10 text-white"}`}>
              <p className="font-bold text-base leading-none">{d}</p>
              <p className="text-[11px] font-bold mt-1">{p}%</p>
              <div className="h-1 rounded-full bg-black/25 mt-1.5 overflow-hidden"><div className="h-full bg-white/90" style={{ width: `${Math.min(100, p*7)}%` }} /></div>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-slate-400 mt-2.5">Most: <b className="text-emerald-400">Digit {digitPct.indexOf(maxPct)} • {maxPct}%</b> &nbsp;•&nbsp; Least: <b className="text-red-400">Digit {digitPct.indexOf(minPct)} • {minPct}%</b></p>
      <p className="text-[11px] text-slate-500 mt-1">Tip: For MATCHES pick green. For DIFFERS avoid green.</p>
    </div>
  );
  const TradeButtons = () => (
    <div className="grid grid-cols-2 gap-2">
      {tradeType === "DIGITS" && <><button onClick={() => buy("Matches")} className="bg-emerald-500 py-4 rounded-2xl font-bold text-sm">MATCHES {digit}</button><button onClick={() => buy("Differs")} className="bg-red-500 py-4 rounded-2xl font-bold text-sm">DIFFERS {digit}</button></>}
      {tradeType === "RISEFALL" && <><button onClick={() => buy("Rise")} className="bg-emerald-500 py-4 rounded-2xl font-bold text-sm">↑ RISE</button><button onClick={() => buy("Fall")} className="bg-red-500 py-4 rounded-2xl font-bold text-sm">↓ FALL</button></>}
      {tradeType === "OVERUNDER" && <><button onClick={() => buy("Over")} className="bg-emerald-500 py-4 rounded-2xl font-bold text-sm">OVER {digit}</button><button onClick={() => buy("Under")} className="bg-red-500 py-4 rounded-2xl font-bold text-sm">UNDER {digit}</button></>}
      {tradeType === "EVENODD" && <><button onClick={() => buy("Even")} className="bg-emerald-500 py-4 rounded-2xl font-bold text-sm">EVEN</button><button onClick={() => buy("Odd")} className="bg-red-500 py-4 rounded-2xl font-bold text-sm">ODD</button></>}
    </div>
  );

  if (screen === "home") return (
    <Page>
      <div className="flex justify-between items-center py-5"><div className="flex items-center gap-2"><div className="w-10 h-10 rounded-xl bg-amber-400 text-black font-black flex items-center justify-center text-lg">K</div><span className="font-bold">KIRIMI<span className="text-amber-400">TRADERS</span></span></div><button onClick={() => setScreen("auth")} className="bg-amber-400 text-black px-4 py-2.5 rounded-full text-sm font-bold">Log in →</button></div>
      <h1 className="text-[38px] leading-[1.05] font-bold mt-2">Trade Smart.<br /><span className="text-amber-400">Trade With Kirimi.</span></h1>
      <p className="text-slate-400 text-[15px] mt-3">Manual, Bot & SpeedBot. Demo + Real. Simple, fast, clean.</p>
      <div className="bg-white/5 border border-white/10 rounded-3xl p-4 mt-6">
        <p className="text-xs text-slate-400 font-semibold">XAU / USD • LIVE</p>
        <p className="text-4xl font-bold mt-1">${price.toFixed(2)}</p>
        <div className="mt-4"><DigitGrid /></div>
      </div>
      <button onClick={() => setScreen("auth")} className="w-full bg-amber-400 text-black py-4 rounded-2xl font-bold mt-5">Start Trading →</button>
      <button onClick={() => setScreen("manual")} className="w-full bg-white/10 py-4 rounded-2xl font-semibold mt-2 text-sm">Try Demo Without Login</button>
      <div className="bg-white/5 border border-white/10 rounded-2xl p-4 mt-4">
        <p className="text-sm font-bold">Connect Deriv with API Token</p>
        <input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="bg-black/40 border border-white/10 rounded-xl p-3.5 mt-3 w-full text-sm outline-none" />
        <button onClick={loginWithToken} className="w-full mt-3 bg-[#FF444F] py-3.5 rounded-xl font-bold text-sm">Connect with Deriv Token</button>
        {connectMsg && <p className="text-xs font-bold mt-2 text-amber-300">{connectMsg}</p>}
      </div>
      <BottomNav />
    </Page>
  );

  if (screen === "auth") return (
    <Page>
      <div className="pt-10 pb-6"><button onClick={() => setScreen("home")} className="text-sm font-semibold text-slate-300">← Back</button><h2 className="text-3xl font-bold mt-5">Welcome back</h2><p className="text-slate-400 text-sm mt-1">Log in to continue.</p></div>
      <div className="bg-white/5 border border-white/10 rounded-3xl p-4 space-y-3">
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="bg-black/30 border border-white/10 rounded-2xl p-4 w-full outline-none" />
        <input value={pass} onChange={(e) => setPass(e.target.value)} type="password" placeholder="Password" className="bg-black/30 border border-white/10 rounded-2xl p-4 w-full outline-none" />
        <button onClick={login} className="w-full bg-amber-400 text-black py-4 rounded-2xl font-bold">Log In</button>
        <button onClick={signup} className="w-full bg-white/10 py-4 rounded-2xl font-semibold text-sm">Create New Account</button>
      </div>
      <div className="bg-white/5 border border-white/10 rounded-3xl p-4 mt-3">
        <p className="text-sm font-bold">Or connect with Deriv Token</p>
        <input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="bg-black/30 border border-white/10 rounded-2xl p-4 mt-3 w-full outline-none" />
        <button onClick={loginWithToken} className="w-full bg-[#FF444F] py-4 rounded-2xl font-bold text-sm mt-3">Connect with Deriv Token</button>
        {connectMsg && <p className="text-xs font-bold mt-2 text-amber-300 text-center">{connectMsg}</p>}
      </div>
      <BottomNav />
    </Page>
  );

  if (screen === "dashboard") return (
    <Page>
      <Header title={`Hello, ${user?.email?.split("@")[0] || derivLogin || "Trader"}`} sub={derivLogin ? `Connected • ${derivLogin}` : "Kirimitraders Web App"} />
      <div className="bg-gradient-to-br from-slate-800 to-black border border-white/10 rounded-3xl p-5">
        <p className="text-[11px] tracking-widest text-slate-400 font-bold">{accountType} BALANCE</p>
        <p className="text-[44px] leading-none font-bold mt-2">${showBalance.toFixed(2)}</p>
        {accountType === "REAL" && !isRealConnected && <p className="text-xs font-bold text-red-400 mt-2">Not connected — tap REAL ⇄ to go back to DEMO, or connect Deriv below.</p>}
        {accountType === "DEMO" && <p className="text-xs text-slate-400 mt-2">Practice money • Tap DEMO ⇄ to switch to REAL</p>}
        <p className="text-sm text-emerald-400 font-semibold mt-1">Today +${profit.toFixed(2)} • SpeedBot +${speedProfit.toFixed(2)}</p>
        <div className="grid grid-cols-3 gap-2 mt-4"><button onClick={() => setModal("deposit")} className="bg-amber-400 text-black py-3 rounded-full font-bold text-sm">Deposit</button><button onClick={() => setModal("withdraw")} className="bg-white/10 py-3 rounded-full font-semibold text-sm">Withdraw</button><button onClick={() => setModal("deposit")} className="bg-white/10 py-3 rounded-full font-semibold text-sm">Transfer</button></div>
      </div>
      <div className="grid grid-cols-2 gap-3 mt-3">
        <button onClick={() => setScreen("manual")} className="bg-white/5 border border-white/10 rounded-3xl p-4 text-left"><span className="text-2xl">📈</span><p className="font-bold mt-2">Manual</p><p className="text-xs text-slate-400 mt-0.5">Rise / Fall • Digits • %</p></button>
        <button onClick={() => setScreen("bot")} className="bg-white/5 border border-white/10 rounded-3xl p-4 text-left"><span className="text-2xl">🤖</span><p className="font-bold mt-2">Bot</p><p className="text-xs text-slate-400 mt-0.5">Auto • 1 trade / 3s</p></button>
      </div>
      <button onClick={() => setScreen("speedbot")} className="w-full bg-violet-500 rounded-3xl p-4 text-left mt-3 flex justify-between items-center"><div><p className="font-bold">⚡ Super SpeedBot</p><p className="text-xs opacity-80 mt-0.5">5-10 trades / sec • {speedRunning ? "Running" : "Stopped"} • Profit ${speedProfit.toFixed(2)}</p></div><span>→</span></button>
      <div className="mt-3"><DigitGrid /></div>
      <div className="bg-amber-400 text-black rounded-3xl p-4 mt-3">
        {derivLogin ? <><p className="font-bold">Connected to Deriv</p><p className="text-xs font-semibold opacity-80 mt-0.5">{derivLogin} — ${derivBalance}</p><button onClick={disconnectDeriv} className="w-full bg-black text-white py-3 rounded-xl font-bold text-sm mt-3">Disconnect</button></> : <><p className="font-bold">Connect Deriv</p><p className="text-xs font-semibold opacity-80 mt-0.5">Paste API Token from Deriv Settings.</p><input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="bg-white rounded-xl p-3 mt-3 w-full text-black text-sm outline-none" /><button onClick={loginWithToken} className="w-full bg-[#FF444F] text-white py-3 rounded-xl font-bold text-sm mt-2">Connect →</button></>}
        {connectMsg && <p className="text-xs font-bold mt-2">{connectMsg}</p>}
      </div>
      <button onClick={logout} className="w-full bg-white/5 py-3 rounded-2xl text-sm font-semibold mt-3 text-slate-300">Log Out</button>
      {modal && <div className="fixed inset-0 bg-black/70 flex items-end md:items-center justify-center z-50 p-4"><div className="bg-[#12182E] w-full max-w-[480px] rounded-3xl p-5 border border-white/10"><h3 className="text-xl font-bold capitalize">{modal} — {accountType}</h3>{accountType === "REAL" ? <p className="text-sm mt-2 text-slate-300">Real money: Go to Deriv App → Cashier → {modal} via M-Pesa.</p> : <><input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" placeholder="Amount USD" className="bg-white/5 border border-white/10 rounded-xl p-4 mt-4 w-full outline-none" /><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="M-Pesa Number" className="bg-white/5 border border-white/10 rounded-xl p-4 mt-3 w-full outline-none" /><button onClick={modal === "deposit" ? doDeposit : doWithdraw} className="w-full bg-amber-400 text-black py-4 rounded-xl font-bold mt-4 capitalize">Confirm {modal}</button></>}<button onClick={() => setModal("")} className="w-full py-3 font-semibold mt-1 text-slate-300">Close</button></div></div>}
      <BottomNav />
    </Page>
  );

  if (screen === "manual") return (
    <Page>
      <Header title="Manual Trading" sub={`${tradeType} • Last digit ${Math.floor(price) % 10}`} />
      <div className="bg-white/5 border border-white/10 rounded-3xl p-4">
        <p className="text-xs text-slate-400 font-semibold">XAU / USD • LIVE</p>
        <p className="text-4xl font-bold mt-1">${price.toFixed(2)}</p>
        <p className="text-sm text-slate-400 mt-1">Balance ${showBalance.toFixed(2)} • Profit <span className={profit>=0 ? "text-emerald-400" : "text-red-400"}>${profit.toFixed(2)}</span></p>
        {result && <p className={`text-center font-bold mt-3 p-3 rounded-xl text-sm ${result.startsWith("WIN") ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-300"}`}>{result}</p>}
      </div>
      <p className="text-sm font-bold mt-4 mb-2">1 • Choose Trade Type</p>
      <div className="grid grid-cols-2 gap-2">
        {[["DIGITS","Digits"],["RISEFALL","Rise / Fall"],["OVERUNDER","Over / Under"],["EVENODD","Even / Odd"]].map(([t,label]:any) => (
          <button key={t} onClick={() => setTradeType(t)} className={`py-3.5 rounded-2xl font-bold text-sm ${tradeType===t ? "bg-amber-400 text-black" : "bg-white/10"}`}>{label}</button>
        ))}
      </div>
      <p className="text-sm font-bold mt-4 mb-2">2 • Choose Digit — Green = Hot, Red = Cold</p>
      <DigitGrid />
      {tradeType === "RISEFALL" && <p className="text-xs text-slate-400 mt-3 bg-white/5 p-3 rounded-xl">Rise = Price goes UP from ${prevPrice.toFixed(2)} • Fall = Price goes DOWN.</p>}
      {tradeType === "EVENODD" && <p className="text-xs text-slate-400 mt-3 bg-white/5 p-3 rounded-xl">Even = 0,2,4,6,8 • Odd = 1,3,5,7,9 • Now: {Math.floor(price) % 10}</p>}
      <p className="text-sm font-bold mt-4 mb-2">3 • Choose Stake & Trade</p>
      <div className="bg-white/5 border border-white/10 rounded-3xl p-4">
        <div className="flex gap-2">{[0.35, 1, 5].map((s) => <button key={s} onClick={() => setStake(s)} className={`flex-1 py-3 rounded-full font-bold text-sm ${stake===s ? "bg-white text-black" : "bg-white/10"}`}>${s}</button>)}</div>
        <div className="mt-3"><TradeButtons /></div>
        <p className="text-center text-[11px] text-slate-500 mt-3">Win = +${(stake*0.85).toFixed(2)} • Loss = -${stake.toFixed(2)} • {accountType}</p>
      </div>
      <BottomNav />
    </Page>
  );

  if (screen === "speedbot") return (
    <Page>
      <Header title="Super SpeedBot" sub={`${speedMode} • ${speedRunning ? "Running" : "Stopped"}`} />
      <div className="bg-violet-500/15 border border-violet-400/20 rounded-3xl p-4">
        <p className="text-xs text-slate-300 font-bold">SPEEDBOT PROFIT</p>
        <p className={`text-4xl font-bold mt-1 ${speedProfit>=0 ? "text-emerald-400" : "text-red-400"}`}>{speedProfit>=0 ? "+" : ""}${speedProfit.toFixed(2)}</p>
        <p className="text-sm text-slate-300 mt-1">Trades {speedTrades} • Wins {speedWins} • Balance ${showBalance.toFixed(2)}</p>
      </div>
      <p className="text-sm font-bold mt-4 mb-2">Speed</p>
      <div className="grid grid-cols-2 gap-2"><button onClick={() => setSpeedMode("SUPER")} className={`py-3.5 rounded-2xl font-bold text-sm ${speedMode==="SUPER" ? "bg-violet-500 text-white" : "bg-white/10"}`}>SUPER • 5/sec</button><button onClick={() => setSpeedMode("TURBO")} className={`py-3.5 rounded-2xl font-bold text-sm ${speedMode==="TURBO" ? "bg-fuchsia-500 text-white" : "bg-white/10"}`}>TURBO • 10/sec</button></div>
      <p className="text-sm font-bold mt-4 mb-2">Avoid Green Digit — It appears most</p>
      <DigitGrid />
      <p className="text-sm font-bold mt-4 mb-2">Stake</p>
      <div className="flex gap-2">{[0.35, 0.5, 1, 2].map((s) => <button key={s} onClick={() => setSpeedStake(s)} className={`flex-1 py-3 rounded-full font-bold text-sm ${speedStake===s ? "bg-white text-black" : "bg-white/10"}`}>${s}</button>)}</div>
      <div className="flex gap-2 mt-4"><button onClick={() => { if (accountType==="REAL" && derivBalance===null) return alert("Connect Deriv Real or switch to DEMO"); setSpeedRunning(!speedRunning); }} className={`flex-1 py-4 rounded-2xl font-bold ${speedRunning ? "bg-red-600" : "bg-violet-500"}`}>{speedRunning ? "■ STOP" : "▶ START SPEEDBOT"}</button><button onClick={() => { setSpeedRunning(false); setSpeedProfit(0); setSpeedTrades(0); setSpeedWins(0); setSpeedLog([]); }} className="px-5 py-4 rounded-2xl font-semibold bg-white/10 text-sm">Reset</button></div>
      {accountType==="REAL" && !isRealConnected && <p className="text-xs font-bold text-red-400 mt-3 bg-red-500/10 p-3 rounded-xl">REAL $0.00 — Connect Deriv or tap REAL ⇄ to go DEMO.</p>}
      <p className="text-sm font-bold mt-4 mb-2">Live Log</p>
      <div className="space-y-2">{speedLog.length===0 ? <p className="text-xs text-slate-500 bg-white/5 p-3 rounded-xl">No trades yet. Tap START.</p> : speedLog.map((l,i) => <p key={i} className="text-xs font-semibold bg-white/5 p-3 rounded-xl">{l}</p>)}</div>
      <BottomNav />
    </Page>
  );

  return (
    <Page>
      <Header title="Bot Trading" sub={running ? "Running..." : "Stopped"} />
      <div className="bg-white/5 border border-white/10 rounded-3xl p-4">
        <p className="text-4xl font-bold">${price.toFixed(2)}</p>
        <p className="text-sm text-slate-400 mt-1">Balance ${showBalance.toFixed(2)} • Bot Profit ${botProfit.toFixed(2)}</p>
      </div>
      <div className="flex gap-2 mt-4"><button onClick={() => setRunning(!running)} className={`flex-1 py-4 rounded-2xl font-bold ${running ? "bg-red-600" : "bg-emerald-500"}`}>{running ? "■ STOP BOT" : "▶ START BOT"}</button></div>
      <p className="text-center text-xs text-slate-500 mt-3">Bot trades 1 time every 3 seconds. Start on DEMO.</p>
      <div className="mt-4"><DigitGrid /></div>
      <BottomNav />
    </Page>
  );
}
