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
  const [history, setHistory] = useState<any[]>([]);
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
    if (next === "REAL" && derivBalance === null) alert("Switched to REAL — Balance $0.00. Connect Deriv to see real balance.");
  };

  useEffect(() => {
    const saved = localStorage.getItem("kirimi_user");
    if (saved) { setUser(JSON.parse(saved)); setScreen("dashboard"); }
    const savedToken = localStorage.getItem("kirimi_deriv_token");
    if (savedToken) { setDerivToken(savedToken); authorizeToken(savedToken); }
    const id = setInterval(() => setPrice((p) => { setPrevPrice(p); return +(p + (Math.random() - 0.48) * 1.2).toFixed(2); }), 1000);
    return () => clearInterval(id);
  }, []);

  // DIGIT % TRACKER - count last digit every price tick
  useEffect(() => {
    const last = Math.floor(price) % 10;
    setDigitCounts((c) => {
      const n = [...c];
      n[last] += 1;
      return n;
    });
  }, [price]);

  const totalDigits = digitCounts.reduce((a, b) => a + b, 0);
  const digitPct = digitCounts.map((c) => Math.round((c / totalDigits) * 100));
  const maxPct = Math.max(...digitPct);
  const minPct = Math.min(...digitPct);
  const getDigitColor = (d: number) => {
    const p = digitPct[d];
    if (p === maxPct) return "bg-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.6)]";
    if (p === minPct) return "bg-red-500 text-white shadow-[0_0_15px_rgba(239,68,68,0.6)]";
    if (p >= 12) return "bg-emerald-500/30 text-emerald-300 border border-emerald-500/40";
    if (p <= 8) return "bg-red-500/20 text-red-300 border border-red-500/40";
    return "bg-white/10 text-white";
  };

  const authorizeToken = (token: string) => {
    setConnectMsg("Connecting...");
    const ws = new WebSocket("wss://ws.derivws.com/websockets/v3?app_id=35eLUjSU3AvowooChKmRv");
    wsRef.current = ws;
    ws.onopen = () => ws.send(JSON.stringify({ authorize: token }));
    ws.onerror = () => setConnectMsg("Failed: Could not connect. Check token / internet.");
    ws.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.error) { setConnectMsg("Failed: " + data.error.message); return; }
      if (data.authorize) {
        setDerivLogin(data.authorize.loginid);
        setDerivBalance(data.authorize.balance);
        setAccountType(data.authorize.loginid.startsWith("VR") ? "DEMO" : "REAL");
        setConnectMsg(`Connected! ${data.authorize.loginid} — Balance $${data.authorize.balance}`);
        ws.send(JSON.stringify({ balance: 1, subscribe: 1 }));
      }
      if (data.balance) setDerivBalance(data.balance.balance);
    };
  };
  const loginWithToken = () => {
    const token = tokenInput.trim();
    if (!token) return alert("Paste your Deriv API Token first");
    localStorage.setItem("kirimi_deriv_token", token);
    setDerivToken(token);
    authorizeToken(token);
    setScreen("dashboard");
  };
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const win = Math.random() > 0.45;
      const amt = win ? stake * 0.85 : -stake;
      setBotProfit((p) => +(p + amt).toFixed(2));
      if (accountType === "DEMO") setBalance((b) => +(b + amt).toFixed(2));
    }, 3000);
    return () => clearInterval(id);
  }, [running, stake, accountType]);

  useEffect(() => {
    if (!speedRunning) return;
    const delay = speedMode === "TURBO" ? 100 : 200;
    const id = setInterval(() => {
      const last = Math.floor(Math.random() * 10);
      const win = last !== parseInt(digit);
      const amt = win ? +(speedStake * 0.85).toFixed(2) : -speedStake;
      setSpeedProfit((p) => +(p + amt).toFixed(2));
      setSpeedTrades((t) => t + 1);
      if (win) setSpeedWins((w) => w + 1);
      if (accountType === "DEMO") setBalance((b) => +(b + amt).toFixed(2));
      setSpeedLog((l) => [`${win ? "✅ WIN" : "❌ LOSS"} Digit ${last} ${amt >= 0 ? "+" : ""}$${amt.toFixed(2)}`, ...l].slice(0, 6));
    }, delay);
    return () => clearInterval(id);
  }, [speedRunning, speedStake, digit, accountType, speedMode]);

  const signup = () => {
    if (!email || !pass) return alert("Enter email + password first");
    const u = { email, balance: 1000 };
    localStorage.setItem("kirimi_user", JSON.stringify(u));
    localStorage.setItem("kirimi_" + email, pass);
    setUser(u); alert("Account created! Welcome " + email); setScreen("dashboard");
  };
  const login = () => {
    if (!email || !pass) return alert("Enter email + password");
    const savedPass = localStorage.getItem("kirimi_" + email);
    if (savedPass === pass) { setUser({ email, balance: 1000 }); setScreen("dashboard"); }
    else alert("Wrong email or password. Try Sign Up first.");
  };
  const logout = () => { localStorage.removeItem("kirimi_user"); setUser(null); setScreen("home"); };
  const disconnectDeriv = () => { localStorage.removeItem("kirimi_deriv_token"); setDerivToken(""); setDerivBalance(null); setDerivLogin(""); setConnectMsg(""); setAccountType("DEMO"); };

  const buy = (type: string) => {
    if (accountType === "REAL" && derivBalance === null) return alert("REAL is $0.00 — Connect Deriv Real first. Tap REAL button to go back to DEMO.");
    const last = Math.floor(price) % 10;
    let win = false; let label = "";
    if (tradeType === "DIGITS") { win = type === "Matches" ? last === parseInt(digit) : last !== parseInt(digit); label = `${type} ${digit} • Digit ${last}`; }
    else if (tradeType === "RISEFALL") { win = type === "Rise" ? price > prevPrice : price < prevPrice; label = `${type} • $${prevPrice.toFixed(2)} → $${price.toFixed(2)}`; }
    else if (tradeType === "OVERUNDER") { win = type === "Over" ? last > parseInt(digit) : last < parseInt(digit); label = `${type} ${digit} • Digit ${last}`; }
    else if (tradeType === "EVENODD") { const isEven = last % 2 === 0; win = type === "Even" ? isEven : !isEven; label = `${type} • Digit ${last}`; }
    const amt = win ? stake * 0.85 : -stake;
    setProfit((p) => +(p + amt).toFixed(2));
    if (accountType === "DEMO") setBalance((b) => +(b + amt).toFixed(2));
    setResult(win ? `WIN! ${label} +$${(stake * 0.85).toFixed(2)} ${accountType}` : `LOSS! ${label} -$${stake.toFixed(2)} ${accountType}`);
  };
  const doDeposit = () => {
    const a = parseFloat(amount);
    if (!a || a <= 0) return alert("Enter amount");
    if (accountType === "REAL") return alert("REAL: Go to Deriv > Cashier > Deposit via M-Pesa.");
    if (!phone) return alert("Enter M-Pesa number");
    setBalance((b) => b + a); setHistory((h) => [{ type: "Deposit DEMO", amount: a, phone }, ...h]);
    alert(`Demo Deposit $${a} added`); setModal(""); setAmount(""); setPhone("");
  };
  const doWithdraw = () => {
    const a = parseFloat(amount);
    if (!a || a <= 0) return alert("Enter amount");
    if (accountType === "REAL") return alert("REAL: Go to Deriv > Cashier > Withdraw.");
    if (a > balance) return alert("Not enough balance");
    if (!phone) return alert("Enter M-Pesa number");
    setBalance((b) => b - a); setHistory((h) => [{ type: "Withdraw DEMO", amount: a, phone }, ...h]);
    alert(`Demo Withdraw $${a} removed`); setModal(""); setAmount(""); setPhone("");
  };
  const showBalance = accountType === "REAL" ? (derivBalance ?? 0) : balance;
  const isRealConnected = accountType === "REAL" && derivBalance !== null;

  // DIGIT % GRID - reuse in Manual + SpeedBot
  const DigitGrid = ({ compact }: any) => (
    <div>
      <div className="flex justify-between items-center"><p className="font-bold text-sm">DIGITS % <span className="text-[10px] font-bold text-gray-400">• Last {totalDigits} ticks</span></p><span className="text-[10px] font-bold"><span className="text-emerald-400">● Most</span> <span className="text-red-400">● Least</span></span></div>
      <div className="grid grid-cols-5 gap-2 mt-2">
        {["0","1","2","3","4","5","6","7","8","9"].map((d) => {
          const di = parseInt(d);
          return (
            <button key={d} onClick={() => setDigit(d)} className={`rounded-xl p-2 text-center ${digit === d ? "ring-2 ring-amber-400 " : ""} ${getDigitColor(di)}`}>
              <p className="font-black text-lg leading-none">{d}</p>
              <p className="text-[11px] font-black mt-1">{digitPct[di]}%</p>
              <div className="h-1.5 bg-black/30 rounded-full mt-1.5 overflow-hidden"><div className="h-full bg-white/80 rounded-full" style={{ width: `${Math.min(100, digitPct[di] * 6)}%` }} /></div>
            </button>
          );
        })}
      </div>
      <p className="text-[11px] text-gray-400 mt-2">🟢 Most appearing: <b className="text-emerald-400">Digit {digitPct.indexOf(maxPct)} — {maxPct}%</b> • 🔴 Least: <b className="text-red-400">Digit {digitPct.indexOf(minPct)} — {minPct}%</b></p>
    </div>
  );

  const AccountToggle = () => (
    <button onClick={toggleAccount} className={`shrink-0 px-2.5 py-2 rounded-full font-black text-[11px] shadow-lg whitespace-nowrap ${accountType === "DEMO" ? "bg-amber-400 text-black" : "bg-red-500 text-white"}`}>
      {accountType} ⇄
    </button>
  );

  const Nav = ({ active }: any) => (
    <div className="hidden md:flex flex-col w-[240px] shrink-0 bg-[#0B0F1E] border-r border-white/10 p-5 sticky top-0 h-screen">
      <div className="flex items-center gap-2 mb-8"><div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center font-black text-black text-xl">K</div><div><p className="font-black tracking-tight leading-none">KIRIMI<span className="text-amber-400">TRADERS</span></p><p className="text-[10px] text-gray-500 tracking-widest mt-1">WEB APP • DERIV</p></div></div>
      {[["dashboard", "🏠 Dashboard"],["manual", "📈 Manual Trading"],["bot", "🤖 Bot Trading"],["speedbot", "⚡⚡ Super SpeedBot"]].map(([s, label]: any) => (
        <button key={s} onClick={() => setScreen(s)} className={`text-left p-3.5 rounded-xl mb-2 text-sm ${active === s ? "bg-amber-400 text-black font-black" : "hover:bg-white/5 text-gray-300"}`}>{label}</button>
      ))}
      <div className="mt-auto bg-white/[0.05] border border-white/10 rounded-2xl p-4">
        <p className="text-xs font-bold text-gray-300">Account — Tap to switch</p>
        <button onClick={toggleAccount} className={`w-full py-2.5 rounded-xl font-black text-sm mt-2 ${accountType === "DEMO" ? "bg-amber-400 text-black" : "bg-red-500 text-white"}`}>{accountType} ⇄</button>
        <p className="text-xl font-black mt-3">${showBalance.toFixed(2)} <span className="text-[10px] text-gray-400 font-bold">USD</span></p>
        <button onClick={logout} className="w-full bg-white/10 py-2 rounded-lg text-xs font-bold mt-3">Log Out</button>
      </div>
    </div>
  );

  const TopBar = ({ title }: any) => (
    <div className="px-3 md:px-8 py-3 border-b border-white/10 bg-[#060913] w-full max-w-full overflow-hidden">
      <div className="flex items-center justify-between gap-2 w-full max-w-full">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="md:hidden w-8 h-8 rounded-lg bg-amber-400 text-black font-black flex items-center justify-center shrink-0 text-sm">K</div>
          <h1 className="font-black text-[15px] md:text-2xl leading-none truncate">{title}</h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:block text-xs font-bold bg-white/[0.06] border border-white/10 rounded-full px-3 py-2">${price.toFixed(2)}</span>
          <AccountToggle />
        </div>
      </div>
      <p className="text-[11px] text-gray-400 mt-1.5 truncate">XAU/USD ${price.toFixed(2)} • Last digit {Math.floor(price) % 10} • Balance ${showBalance.toFixed(2)}</p>
    </div>
  );

  const MobileNav = () => (
    <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0B0F1E]/95 backdrop-blur border-t border-white/10 flex justify-around py-2.5 px-2 z-30 w-full max-w-full">
      {[["dashboard","🏠","Home"],["manual","📈","Manual"],["bot","🤖","Bot"],["speedbot","⚡","Speed"]].map(([s,icon,label]:any) => (
        <button key={s} onClick={() => setScreen(s)} className={`flex flex-col items-center gap-0.5 text-[11px] font-bold px-2 ${screen===s ? "text-amber-400" : "text-gray-400"}`}><span className="text-xl">{icon}</span>{label}</button>
      ))}
    </div>
  );

  if (screen === "home") return (
    <div className="min-h-screen bg-[#060913] text-white w-full max-w-full overflow-x-hidden">
      <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-5 flex justify-between items-center gap-2 w-full"><div className="flex items-center gap-2 min-w-0"><div className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center font-black text-black text-lg">K</div><span className="font-black tracking-tight text-base truncate">KIRIMI<span className="text-amber-400">TRADERS</span></span></div><div className="flex gap-2 shrink-0"><button onClick={() => setScreen("manual")} className="hidden md:block px-4 py-2 rounded-full font-bold text-sm bg-white/10">Demo</button><button onClick={() => setScreen("auth")} className="px-3 py-2.5 rounded-full font-black text-sm bg-amber-400 text-black whitespace-nowrap">Log in →</button></div></div>
      <div className="max-w-[1200px] mx-auto px-4 md:px-8 grid md:grid-cols-2 gap-6 items-center py-8 md:py-16 pb-20 w-full">
        <div className="min-w-0"><span className="text-[11px] tracking-[0.25em] text-amber-400 font-bold">PREMIUM TRADING • DERIV • WEB APP</span><h1 className="text-[38px] md:text-[64px] leading-[0.95] font-black mt-4">Trade Smart.<br /><span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent">Trade With Kirimi.</span></h1><p className="text-gray-400 mt-4 text-[15px] md:text-lg leading-relaxed">Rise/Fall • Over/Under • Even/Odd • Digits % • Super SpeedBot. Real + Demo.</p><div className="flex gap-2 mt-6"><button onClick={() => setScreen("auth")} className="bg-amber-400 text-black px-5 py-3.5 rounded-full font-black text-sm whitespace-nowrap">Start Trading →</button><button onClick={() => setScreen("manual")} className="bg-white/10 px-5 py-3.5 rounded-full font-bold text-sm whitespace-nowrap">Try Demo</button></div></div>
        <div className="bg-white/[0.05] border border-white/10 rounded-[28px] p-4 md:p-6 shadow-2xl w-full min-w-0">
          <div className="flex justify-between gap-2"><span className="text-xs text-gray-400 font-bold tracking-widest">XAU / USD • LIVE</span><span className="text-xs text-emerald-400 font-bold">▲ +0.42%</span></div>
          <p className="text-4xl md:text-5xl font-black mt-3 tracking-tight">${price.toFixed(2)}</p>
          <div className="mt-4 bg-black/20 rounded-2xl p-3"><DigitGrid compact /></div>
          <p className="text-xs font-bold text-gray-300 mt-4">Connect Deriv with API Token</p>
          <input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="bg-black/40 border border-white/10 rounded-xl p-3.5 mt-2 w-full text-sm outline-none focus:border-amber-400" />
          <button onClick={loginWithToken} className="w-full mt-3 bg-[#FF444F] py-3.5 rounded-xl font-bold text-sm">🔗 Connect with Deriv Token</button>
          {connectMsg && <p className="text-xs font-bold mt-2 text-amber-300">{connectMsg}</p>}
        </div>
      </div>
    </div>
  );

  if (screen === "auth") return (
    <div className="min-h-screen bg-[#060913] text-white flex items-start md:items-center justify-center p-4 w-full max-w-full overflow-x-hidden">
      <div className="w-full max-w-[440px] bg-[#0B0F1E] border border-white/10 rounded-[28px] p-5 md:p-8 shadow-2xl my-4">
        <button onClick={() => setScreen("home")} className="font-bold text-gray-300 text-sm">← Back to Home</button>
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center font-black text-black text-xl mt-6">K</div>
        <h2 className="text-3xl font-black mt-4">Welcome back</h2><p className="text-gray-400 text-sm mt-1">Log in to Kirimitraders Web App.</p>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 mt-6 w-full outline-none focus:border-amber-400" />
        <input value={pass} onChange={(e) => setPass(e.target.value)} type="password" placeholder="Password" className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 mt-3 w-full outline-none focus:border-amber-400" />
        <button onClick={login} className="w-full bg-amber-400 text-black py-4 rounded-2xl font-black mt-4">Log In</button>
        <button onClick={signup} className="w-full bg-white/10 py-4 rounded-2xl font-bold mt-3">Sign Up (New Account)</button>
        <div className="flex items-center gap-3 my-5"><div className="h-px flex-1 bg-white/10" /><span className="text-xs text-gray-500">OR</span><div className="h-px flex-1 bg-white/10" /></div>
        <input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 w-full outline-none focus:border-amber-400" />
        <button onClick={loginWithToken} className="w-full bg-[#FF444F] py-4 rounded-2xl font-bold mt-3">🔗 Connect with Deriv Token</button>
        {connectMsg && <p className="text-sm font-bold mt-2 text-center text-amber-300">{connectMsg}</p>}
      </div>
    </div>
  );

  if (screen === "dashboard") return (
    <div className="min-h-screen bg-[#060913] text-white flex flex-col md:flex-row w-full max-w-full overflow-x-hidden">
      <Nav active="dashboard" />
      <div className="flex-1 w-full max-w-full min-w-0 pb-[110px] md:pb-8 overflow-x-hidden">
        <TopBar title={`Good Evening, ${user?.email?.split("@")[0] || derivLogin || "Trader"}`} />
        <div className="p-3 md:p-8 max-w-[1100px] mx-auto w-full">
          <div className="grid md:grid-cols-3 gap-3 md:gap-4">
            <div className="md:col-span-2 rounded-[24px] bg-gradient-to-br from-[#1A2238] via-[#0F172A] to-black border border-white/10 p-4 md:p-6 w-full min-w-0">
              <div className="flex justify-between gap-2"><span className="text-[11px] tracking-widest text-gray-400 font-bold truncate">● {accountType} BALANCE {derivLogin ? `— ${derivLogin}` : ""}</span><span className="text-xs bg-white/10 px-2 py-1 rounded-full font-bold shrink-0">USD ▼</span></div>
              <p className="text-[38px] md:text-[56px] leading-none font-black mt-3 tracking-tight">${showBalance.toFixed(2)}</p>
              {accountType === "REAL" && !isRealConnected && <p className="text-xs font-bold text-red-400 mt-2">⚠️ REAL Not Connected — Connect Deriv to see real balance.</p>}
              {accountType === "DEMO" && <p className="text-xs text-gray-400 mt-2">Demo — Fake money • Tap DEMO button to switch to REAL</p>}
              <p className="text-sm mt-1 text-emerald-400 font-bold">▲ +${profit.toFixed(2)} today • SpeedBot +${speedProfit.toFixed(2)}</p>
              <div className="flex gap-2 mt-5"><button onClick={() => setModal("deposit")} className="flex-1 bg-amber-400 text-black py-3 rounded-full font-black text-sm">Deposit</button><button onClick={() => setModal("withdraw")} className="flex-1 bg-white/10 py-3 rounded-full font-bold text-sm">Withdraw</button><button onClick={() => setModal("deposit")} className="flex-1 bg-white/10 py-3 rounded-full font-bold text-sm">Transfer</button></div>
            </div>
            <div className="rounded-[24px] bg-white/[0.05] border border-white/10 p-4 md:p-5 w-full min-w-0"><p className="text-xs font-bold tracking-widest text-gray-400">XAU / USD • LIVE</p><p className="text-3xl md:text-4xl font-black mt-2">${price.toFixed(2)}</p><p className="text-xs text-emerald-400 font-bold mt-1">Most: Digit {digitPct.indexOf(maxPct)} {maxPct}% • Least: Digit {digitPct.indexOf(minPct)} {minPct}%</p><div className="grid grid-cols-3 gap-2 mt-4 text-center"><div className="bg-black/30 rounded-xl p-2"><p className="text-[10px] text-gray-400">TRADES</p><p className="font-black">{speedTrades}</p></div><div className="bg-black/30 rounded-xl p-2"><p className="text-[10px] text-gray-400">WINS</p><p className="font-black text-emerald-400">{speedWins}</p></div><div className="bg-black/30 rounded-xl p-2"><p className="text-[10px] text-gray-400">BOT</p><p className="font-black">${botProfit.toFixed(0)}</p></div></div></div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 mt-3 md:mt-4">
            <button onClick={() => setScreen("manual")} className="bg-white/[0.05] border border-white/10 rounded-[24px] p-4 md:p-5 text-left w-full"><span className="text-3xl">📈</span><p className="font-black mt-3 text-lg">Manual Trading</p><p className="text-sm text-gray-400">Rise/Fall • Over/Under • Even/Odd • Digits %</p><p className="text-emerald-400 text-sm font-bold mt-2">Open →</p></button>
            <button onClick={() => setScreen("bot")} className="bg-white/[0.05] border border-white/10 rounded-[24px] p-4 md:p-5 text-left w-full"><span className="text-3xl">🤖</span><p className="font-black mt-3 text-lg">Bot Trading</p><p className="text-sm text-gray-400">Auto bot, 1 trade / 3 sec</p><p className="text-red-400 text-sm font-bold mt-2">Open →</p></button>
            <button onClick={() => setScreen("speedbot")} className="bg-gradient-to-br from-violet-600 to-fuchsia-600 rounded-[24px] p-4 md:p-5 text-left shadow-xl w-full"><span className="text-3xl">⚡⚡</span><p className="font-black mt-3 text-lg">Super SpeedBot</p><p className="text-sm opacity-80">5-10 trades / sec • {speedRunning ? "RUNNING" : "Stopped"}</p><p className="text-sm font-bold mt-2">Open → Profit ${speedProfit.toFixed(2)}</p></button>
          </div>
          <div className="mt-3 md:mt-4 bg-gradient-to-r from-amber-400 to-yellow-500 text-black rounded-[24px] p-4 md:p-5 flex flex-col md:flex-row gap-3 md:items-center justify-between w-full">
            <div className="min-w-0">{derivLogin ? <><p className="font-black text-lg">✅ Connected to Deriv</p><p className="text-xs font-bold opacity-80 truncate">{derivLogin} — Balance ${derivBalance}</p></> : <><p className="font-black text-lg">Connect Deriv with Token</p><p className="text-xs font-bold opacity-80">Paste your API Token from Deriv Settings.</p></>}</div>
            {!derivLogin && <div className="flex gap-2 w-full md:w-auto"><input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="flex-1 min-w-0 md:w-[280px] rounded-xl p-3 text-black bg-white text-sm outline-none" /><button onClick={loginWithToken} className="bg-[#FF444F] text-white px-4 py-3 rounded-xl font-bold text-sm whitespace-nowrap shrink-0">Connect →</button></div>}
            {derivLogin && <button onClick={disconnectDeriv} className="bg-black text-white px-5 py-3 rounded-xl font-bold text-sm shrink-0">Disconnect</button>}
          </div>
          {connectMsg && <p className="text-xs font-bold mt-2 text-amber-300">{connectMsg}</p>}
        </div>
      </div>
      <MobileNav />
      {modal && <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"><div className="bg-[#0F1526] text-white w-full max-w-[440px] rounded-[28px] p-5 md:p-6 border border-white/10"><h3 className="text-2xl font-black capitalize">{modal} — {accountType}</h3>{accountType === "REAL" ? <p className="text-sm mt-2 text-gray-300">Real money: Go to Deriv App {">"} Cashier {">"} {modal} via M-Pesa.</p> : <><input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" placeholder="Amount USD" className="bg-white/[0.06] border border-white/10 rounded-xl p-4 mt-4 w-full outline-none" /><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="M-Pesa Number" className="bg-white/[0.06] border border-white/10 rounded-xl p-4 mt-3 w-full outline-none" /><button onClick={modal === "deposit" ? doDeposit : doWithdraw} className="w-full bg-amber-400 text-black py-4 rounded-xl font-black mt-4 capitalize">Confirm {modal}</button></>}<button onClick={() => setModal("")} className="w-full py-3 font-bold mt-2 text-gray-300">Close</button></div></div>}
    </div>
  );

  if (screen === "speedbot") return (
    <div className="min-h-screen bg-[#060913] text-white flex flex-col md:flex-row w-full max-w-full overflow-x-hidden">
      <Nav active="speedbot" />
      <div className="flex-1 w-full max-w-full min-w-0 pb-[110px] md:pb-8 overflow-x-hidden"><TopBar title="Super SpeedBot" />
        <div className="p-3 md:p-8 max-w-[900px] mx-auto grid md:grid-cols-2 gap-3 md:gap-4 w-full">
          <div className="min-w-0"><div className="rounded-[24px] bg-gradient-to-br from-violet-600/30 to-fuchsia-600/20 border border-violet-400/20 p-4 md:p-5 w-full"><p className="text-xs text-gray-300 font-bold tracking-widest">SUPER SPEEDBOT PROFIT • {speedMode}</p><p className={`text-4xl md:text-5xl font-black mt-2 ${speedProfit >= 0 ? "text-emerald-400" : "text-red-400"}`}>{speedProfit >= 0 ? "+" : ""}${speedProfit.toFixed(2)}</p><div className="flex gap-3 mt-3 text-sm"><span>Trades: <b>{speedTrades}</b></span><span>Wins: <b className="text-emerald-400">{speedWins}</b></span><span>Balance: <b>${showBalance.toFixed(2)}</b></span></div></div>
          <div className="rounded-[24px] bg-white/[0.05] border border-white/10 p-4 md:p-5 mt-3 md:mt-4 w-full"><p className="text-xs font-bold text-gray-400 tracking-widest">XAU / USD</p><p className="text-3xl md:text-4xl font-black mt-1">${price.toFixed(2)}</p><p className="text-xs text-gray-400 mt-1">DIFFERS {digit} = WIN if digit ≠ {digit}</p></div></div>
          <div className="bg-white/[0.03] border border-white/10 rounded-[24px] p-4 md:p-5 w-full min-w-0">
            <p className="font-bold text-sm">⚡ SPEED:</p><div className="flex gap-2 mt-2"><button onClick={() => setSpeedMode("SUPER")} className={`flex-1 py-3 rounded-full font-black text-sm ${speedMode === "SUPER" ? "bg-violet-500 text-white" : "bg-white/10"}`}>⚡ SUPER • 5/sec</button><button onClick={() => setSpeedMode("TURBO")} className={`flex-1 py-3 rounded-full font-black text-sm ${speedMode === "TURBO" ? "bg-fuchsia-500 text-white" : "bg-white/10"}`}>⚡⚡ TURBO • 10/sec</button></div>
            <div className="mt-4"><DigitGrid compact /></div>
            <p className="font-bold mt-4 text-sm">STAKE / TRADE:</p><div className="flex gap-2 mt-2">{[0.35, 0.5, 1, 2].map((s) => <button key={s} onClick={() => setSpeedStake(s)} className={`px-4 py-2.5 rounded-full font-bold text-sm ${speedStake === s ? "bg-white text-black" : "bg-white/10"}`}>${s}</button>)}</div>
            {accountType === "REAL" && !isRealConnected && <p className="text-xs font-bold text-red-400 mt-3 bg-red-500/10 p-3 rounded-xl">REAL is $0.00 — Connect Deriv or tap REAL to go back to DEMO.</p>}
            <div className="flex gap-2 mt-4"><button onClick={() => { if (accountType === "REAL" && derivBalance === null) return alert("Connect Deriv Real first or tap REAL to go DEMO"); setSpeedRunning(!speedRunning); }} className={`flex-1 py-4 rounded-2xl font-black text-sm ${speedRunning ? "bg-red-600" : "bg-gradient-to-r from-violet-500 to-fuchsia-500"}`}>{speedRunning ? "■ STOP" : "▶ START SUPER SPEED"}</button><button onClick={() => { setSpeedRunning(false); setSpeedProfit(0); setSpeedTrades(0); setSpeedWins(0); setSpeedLog([]); }} className="px-4 py-4 rounded-2xl font-bold bg-white/10 text-sm shrink-0">Reset</button></div>
          </div>
          <div className="md:col-span-2"><p className="font-bold text-sm mb-2">Live Log:</p><div className="grid sm:grid-cols-2 gap-2">{speedLog.length === 0 ? <p className="text-xs text-gray-500 bg-white/[0.05] p-3 rounded-xl">No trades yet. Tap START.</p> : speedLog.map((l, i) => <p key={i} className="text-xs font-bold bg-white/[0.05] p-3 rounded-xl">{l}</p>)}</div></div>
        </div>
      </div><MobileNav />
    </div>
  );

  if (screen === "manual") return (
    <div className="min-h-screen bg-[#060913] text-white flex flex-col md:flex-row w-full max-w-full overflow-x-hidden">
      <Nav active="manual" />
      <div className="flex-1 w-full max-w-full min-w-0 pb-[110px] md:pb-8 overflow-x-hidden">
        <TopBar title="Manual Trading" />
        <div className="p-3 md:p-8 max-w-[1000px] mx-auto w-full">
          <div className="grid md:grid-cols-2 gap-3 md:gap-4">
            <div className="rounded-[24px] bg-white/[0.05] border border-white/10 p-4 md:p-5 w-full min-w-0">
              <p className="text-xs font-bold text-gray-400 tracking-widest">XAU / USD • LIVE</p>
              <p className="text-4xl md:text-5xl font-black mt-2">${price.toFixed(2)}</p>
              <p className="text-sm text-gray-400 mt-2">Balance ${showBalance.toFixed(2)} | Profit ${profit.toFixed(2)}</p>
              <p className="text-xs text-gray-400 mt-1">Last digit <b className="text-white text-base">{Math.floor(price) % 10}</b> • Prev ${prevPrice.toFixed(2)} • {price > prevPrice ? "📈 Rising" : price < prevPrice ? "📉 Falling" : "➡️ Flat"}</p>
              {accountType === "REAL" && !isRealConnected && <p className="text-xs font-bold text-red-400 mt-2">REAL is $0.00 — Connect Deriv or tap REAL to go DEMO</p>}
              {result && <p className="text-center font-bold mt-4 p-3 rounded-xl bg-white/10 text-sm">{result}</p>}
            </div>
            <div className="bg-white/[0.03] border border-white/10 rounded-[24px] p-4 md:p-5 w-full min-w-0">
              <p className="font-bold text-sm tracking-wide">TRADE TYPE</p>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {[["DIGITS","🔢 Digits"],["RISEFALL","📈 Rise / Fall"],["OVERUNDER","⬆️ Over / Under"],["EVENODD","⚖️ Even / Odd"]].map(([t,label]:any) => (
                  <button key={t} onClick={() => setTradeType(t)} className={`py-3 px-2 rounded-xl font-bold text-sm ${tradeType===t ? "bg-amber-400 text-black" : "bg-white/10"}`}>{label}</button>
                ))}
              </div>
              {(tradeType === "DIGITS" || tradeType === "OVERUNDER") && <div className="mt-4"><DigitGrid compact /></div>}
              {tradeType === "RISEFALL" && <p className="text-xs text-gray-400 mt-4 bg-white/[0.05] p-3 rounded-xl">Rise = Price goes UP from ${prevPrice.toFixed(2)} • Fall = Price goes DOWN.</p>}
              {tradeType === "EVENODD" && <p className="text-xs text-gray-400 mt-4 bg-white/[0.05] p-3 rounded-xl">Even = 0,2,4,6,8 • Odd = 1,3,5,7,9 • Current: <b className="text-white">{Math.floor(price) % 10}</b></p>}
              {tradeType !== "DIGITS" && tradeType !== "OVERUNDER" && <div className="mt-4"><DigitGrid compact /></div>}
              <p className="font-bold mt-5 text-sm tracking-wide">STAKE</p>
              <div className="flex gap-2 mt-2">{[0.35, 1, 5].map((s) => <button key={s} onClick={() => setStake(s)} className={`px-5 py-2.5 rounded-full font-bold text-sm ${stake === s ? "bg-white text-black" : "bg-white/10"}`}>${s}</button>)}</div>
              <div className="flex gap-2 mt-6">
                {tradeType === "DIGITS" && <><button onClick={() => buy("Matches")} className="flex-1 bg-emerald-500 py-4 rounded-2xl font-black text-sm">MATCHES {digit}</button><button onClick={() => buy("Differs")} className="flex-1 bg-red-500 py-4 rounded-2xl font-black text-sm">DIFFERS {digit}</button></>}
                {tradeType === "RISEFALL" && <><button onClick={() => buy("Rise")} className="flex-1 bg-emerald-500 py-4 rounded-2xl font-black text-sm">📈 RISE</button><button onClick={() => buy("Fall")} className="flex-1 bg-red-500 py-4 rounded-2xl font-black text-sm">📉 FALL</button></>}
                {tradeType === "OVERUNDER" && <><button onClick={() => buy("Over")} className="flex-1 bg-emerald-500 py-4 rounded-2xl font-black text-sm">OVER {digit}</button><button onClick={() => buy("Under")} className="flex-1 bg-red-500 py-4 rounded-2xl font-black text-sm">UNDER {digit}</button></>}
                {tradeType === "EVENODD" && <><button onClick={() => buy("Even")} className="flex-1 bg-emerald-500 py-4 rounded-2xl font-black text-sm">EVEN</button><button onClick={() => buy("Odd")} className="flex-1 bg-red-500 py-4 rounded-2xl font-black text-sm">ODD</button></>}
              </div>
            </div>
          </div>
        </div>
      </div><MobileNav />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#060913] text-white flex flex-col md:flex-row w-full max-w-full overflow-x-hidden">
      <Nav active="bot" />
      <div className="flex-1 w-full max-w-full min-w-0 pb-[110px] md:pb-8 overflow-x-hidden"><TopBar title="Bot Trading" />
        <div className="p-3 md:p-8 max-w-[800px] mx-auto w-full">
          <div className="rounded-[24px] bg-white/[0.05] border border-white/10 p-4 md:p-5 w-full"><p className="text-3xl md:text-4xl font-black">${price.toFixed(2)}</p><p className="text-sm text-gray-400 mt-1">Balance ${showBalance.toFixed(2)} | Bot Profit ${botProfit.toFixed(2)}</p></div>
          <div className="flex border border-white/10 rounded-2xl overflow-hidden mt-4 bg-white/[0.05] w-full"><button onClick={() => setRunning(!running)} className={`px-5 py-4 font-black text-white shrink-0 text-sm ${running ? "bg-red-600" : "bg-red-400"}`}>{running ? "■ Stop" : "▶ Run"}</button><div className="flex-1 flex items-center justify-center font-bold text-sm px-2">{running ? `Bot Running ${accountType}...` : "Bot Stopped"}</div></div>
          <div className="mt-4"><DigitGrid compact /></div>
        </div>
      </div><MobileNav />
    </div>
  );
}
