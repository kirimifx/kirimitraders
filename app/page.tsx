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
    const id = setInterval(() => setPrice((p) => { setPrevPrice(p); return +(p + (Math.random() - 0.48) * 1.2).toFixed(2); }), 300);
    return () => clearInterval(id);
  }, []);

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
      setSpeedLog((l) => [`${win ? "✅ WIN" : "❌ LOSS"} Digit ${last} ${amt >= 0 ? "+" : ""}$${amt.toFixed(2)}`, ...l].slice(0, 10));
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

  // SCROLL EVERYWHERE WRAPPER - vertical + horizontal
  const ScrollWrap = ({ children }: any) => (
    <div className="flex-1 min-w-0 h-[100dvh] overflow-x-auto overflow-y-auto overscroll-contain touch-pan-x touch-pan-y pb-[150px] md:pb-8" style={{ WebkitOverflowScrolling: "touch" }}>
      <div className="min-w-[320px] w-full">{children}</div>
    </div>
  );

  const AccountToggle = () => (
    <button onClick={toggleAccount} className="shrink-0 px-3 py-2 rounded-full font-black text-xs shadow-lg whitespace-nowrap bg-amber-400 text-black" style={{ background: accountType === "DEMO" ? "#fbbf24" : "#ef4444", color: accountType === "DEMO" ? "#000" : "#fff" }}>
      {accountType} ⇄ Switch
    </button>
  );

  const Nav = ({ active }: any) => (
    <div className="hidden md:flex flex-col w-[240px] shrink-0 bg-[#0B0F1E] border-r border-white/10 p-5 h-[100dvh] overflow-y-auto overflow-x-auto sticky top-0">
      <div className="flex items-center gap-2 mb-8"><div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center font-black text-black text-xl">K</div><div><p className="font-black tracking-tight leading-none">KIRIMI<span className="text-amber-400">TRADERS</span></p><p className="text-[10px] text-gray-500 tracking-widest mt-1">WEB APP • DERIV</p></div></div>
      {[["dashboard", "🏠 Dashboard"],["manual", "📈 Manual Trading"],["bot", "🤖 Bot Trading"],["speedbot", "⚡⚡ Super SpeedBot"]].map(([s, label]: any) => (
        <button key={s} onClick={() => setScreen(s)} className={`text-left p-3.5 rounded-xl mb-2 text-sm whitespace-nowrap ${active === s ? "bg-amber-400 text-black font-black" : "hover:bg-white/5 text-gray-300"}`}>{label}</button>
      ))}
      <div className="mt-auto bg-white/[0.05] border border-white/10 rounded-2xl p-4">
        <p className="text-xs font-bold text-gray-300">Account — Tap to switch</p>
        <button onClick={toggleAccount} className={`w-full py-2.5 rounded-xl font-black text-sm mt-2 ${accountType === "DEMO" ? "bg-amber-400 text-black" : "bg-red-500 text-white"}`}>{accountType} ⇄ Switch</button>
        <p className="text-xl font-black mt-3">${showBalance.toFixed(2)} <span className="text-[10px] text-gray-400 font-bold">USD</span></p>
        <button onClick={logout} className="w-full bg-white/10 py-2 rounded-lg text-xs font-bold mt-3">Log Out</button>
      </div>
    </div>
  );

  const TopBar = ({ title }: any) => (
    <div className="px-4 md:px-8 py-3 border-b border-white/10 bg-[#060913]">
      <div className="flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-0">
          <div className="md:hidden w-8 h-8 rounded-lg bg-amber-400 text-black font-black flex items-center justify-center shrink-0 text-sm">K</div>
          <h1 className="font-black text-base md:text-2xl leading-none whitespace-nowrap">{title}</h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:block text-xs font-bold bg-white/[0.06] border border-white/10 rounded-full px-3 py-2 whitespace-nowrap">${price.toFixed(2)}</span>
          <AccountToggle />
        </div>
      </div>
      <p className="text-[11px] text-gray-400 mt-1.5 whitespace-nowrap overflow-x-auto">XAU/USD ${price.toFixed(2)} • Last digit {Math.floor(price) % 10} • Balance ${showBalance.toFixed(2)} • Scroll ↕ ↔</p>
    </div>
  );

  const MobileNav = () => (
    <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0B0F1E]/95 backdrop-blur border-t border-white/10 flex justify-around py-2.5 px-2 z-30 overflow-x-auto">
      {[["dashboard","🏠","Home"],["manual","📈","Manual"],["bot","🤖","Bot"],["speedbot","⚡","Speed"]].map(([s,icon,label]:any) => (
        <button key={s} onClick={() => setScreen(s)} className={`flex flex-col items-center gap-0.5 text-[11px] font-bold shrink-0 px-3 ${screen===s ? "text-amber-400" : "text-gray-400"}`}><span className="text-xl">{icon}</span>{label}</button>
      ))}
    </div>
  );

  const BottomSpacer = () => (
    <div className="h-[90px] flex items-center justify-center"><p className="text-xs text-gray-500 font-bold whitespace-nowrap">— End — Scroll up ↑ down ↓ left ← right → —</p></div>
  );

  if (screen === "home") return (
    <div className="min-h-[100dvh] h-[100dvh] overflow-x-auto overflow-y-auto bg-[#060913] text-white" style={{ WebkitOverflowScrolling: "touch" }}>
      <div className="min-w-[320px]">
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-5 flex justify-between items-center gap-3 overflow-x-auto"><div className="flex items-center gap-2 shrink-0"><div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center font-black text-black text-xl">K</div><span className="font-black tracking-tight text-lg whitespace-nowrap">KIRIMI<span className="text-amber-400">TRADERS</span></span></div><div className="flex gap-2 shrink-0"><button onClick={() => setScreen("manual")} className="hidden md:block px-4 py-2 rounded-full font-bold text-sm bg-white/10">Demo</button><button onClick={() => setScreen("auth")} className="px-4 py-2.5 rounded-full font-black text-sm bg-amber-400 text-black whitespace-nowrap">Log in →</button></div></div>
        <div className="max-w-[1200px] mx-auto px-5 md:px-8 grid md:grid-cols-2 gap-8 items-center py-8 md:py-16 pb-16 overflow-x-auto">
          <div><span className="text-[11px] tracking-[0.25em] text-amber-400 font-bold">PREMIUM TRADING • DERIV • WEB APP</span><h1 className="text-[42px] md:text-[64px] leading-[0.95] font-black mt-4">Trade Smart.<br /><span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent">Trade With Kirimi.</span></h1><p className="text-gray-400 mt-4 text-[15px] md:text-lg leading-relaxed">Rise/Fall • Over/Under • Even/Odd • Digits • Super SpeedBot. Real + Demo. Scroll in all directions.</p><div className="flex gap-3 mt-6 overflow-x-auto pb-1"><button onClick={() => setScreen("auth")} className="bg-amber-400 text-black px-6 py-3.5 rounded-full font-black whitespace-nowrap shrink-0">Start Trading →</button><button onClick={() => setScreen("manual")} className="bg-white/10 px-6 py-3.5 rounded-full font-bold whitespace-nowrap shrink-0">Try Demo</button></div></div>
          <div className="bg-white/[0.05] border border-white/10 rounded-[28px] p-5 md:p-6 shadow-2xl overflow-x-auto">
            <div className="flex justify-between gap-2"><span className="text-xs text-gray-400 font-bold tracking-widest whitespace-nowrap">XAU / USD • LIVE</span><span className="text-xs text-emerald-400 font-bold whitespace-nowrap">▲ +0.42%</span></div>
            <p className="text-5xl font-black mt-3 tracking-tight whitespace-nowrap overflow-x-auto">${price.toFixed(2)}</p>
            <p className="text-xs font-bold text-gray-300 mt-5">Connect Deriv with API Token</p>
            <input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="bg-black/40 border border-white/10 rounded-xl p-3.5 mt-2 w-full text-sm outline-none focus:border-amber-400" />
            <button onClick={loginWithToken} className="w-full mt-3 bg-[#FF444F] py-3.5 rounded-xl font-bold text-sm">🔗 Connect with Deriv Token</button>
            {connectMsg && <p className="text-xs font-bold mt-2 text-amber-300">{connectMsg}</p>}
          </div>
        </div>
        <BottomSpacer />
      </div>
    </div>
  );

  if (screen === "auth") return (
    <div className="min-h-[100dvh] h-[100dvh] overflow-x-auto overflow-y-auto bg-[#060913] text-white flex items-start md:items-center justify-center p-5" style={{ WebkitOverflowScrolling: "touch" }}>
      <div className="w-full max-w-[440px] min-w-[300px] bg-[#0B0F1E] border border-white/10 rounded-[28px] p-6 md:p-8 shadow-2xl my-4">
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
        <div className="h-6" />
      </div>
    </div>
  );

  if (screen === "dashboard") return (
    <div className="h-[100dvh] bg-[#060913] text-white flex overflow-hidden">
      <Nav active="dashboard" />
      <ScrollWrap>
        <TopBar title={`Good Evening, ${user?.email?.split("@")[0] || derivLogin || "Trader"}`} />
        <div className="p-4 md:p-8 max-w-[1100px] mx-auto overflow-x-auto">
          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2 rounded-[24px] bg-gradient-to-br from-[#1A2238] via-[#0F172A] to-black border border-white/10 p-5 md:p-6 overflow-x-auto">
              <div className="flex justify-between gap-2"><span className="text-[11px] tracking-widest text-gray-400 font-bold whitespace-nowrap">● {accountType} BALANCE {derivLogin ? `— ${derivLogin}` : ""}</span><span className="text-xs bg-white/10 px-2.5 py-1 rounded-full font-bold shrink-0">USD ▼</span></div>
              <p className="text-[42px] md:text-[56px] leading-none font-black mt-3 tracking-tight whitespace-nowrap overflow-x-auto">${showBalance.toFixed(2)}</p>
              {accountType === "REAL" && !isRealConnected && <p className="text-xs font-bold text-red-400 mt-2">⚠️ REAL Not Connected — Connect Deriv to see real balance.</p>}
              {accountType === "DEMO" && <p className="text-xs text-gray-400 mt-2">Demo — Fake money • Tap DEMO button to switch to REAL</p>}
              <p className="text-sm mt-1 text-emerald-400 font-bold whitespace-nowrap overflow-x-auto">▲ +${profit.toFixed(2)} today • SpeedBot +${speedProfit.toFixed(2)}</p>
              <div className="flex gap-2 mt-5 overflow-x-auto pb-1"><button onClick={() => setModal("deposit")} className="flex-1 min-w-[100px] bg-amber-400 text-black py-3 rounded-full font-black text-sm whitespace-nowrap">Deposit</button><button onClick={() => setModal("withdraw")} className="flex-1 min-w-[100px] bg-white/10 py-3 rounded-full font-bold text-sm whitespace-nowrap">Withdraw</button><button onClick={() => setModal("deposit")} className="flex-1 min-w-[100px] bg-white/10 py-3 rounded-full font-bold text-sm whitespace-nowrap">Transfer</button></div>
            </div>
            <div className="rounded-[24px] bg-white/[0.05] border border-white/10 p-5 overflow-x-auto"><p className="text-xs font-bold tracking-widest text-gray-400 whitespace-nowrap">XAU / USD • LIVE</p><p className="text-4xl font-black mt-2 whitespace-nowrap">${price.toFixed(2)}</p><p className="text-xs text-emerald-400 font-bold mt-1 whitespace-nowrap">Last digit {Math.floor(price) % 10} • {tradeType}</p><div className="grid grid-cols-3 gap-2 mt-4 text-center"><div className="bg-black/30 rounded-xl p-2"><p className="text-[10px] text-gray-400">TRADES</p><p className="font-black">{speedTrades}</p></div><div className="bg-black/30 rounded-xl p-2"><p className="text-[10px] text-gray-400">WINS</p><p className="font-black text-emerald-400">{speedWins}</p></div><div className="bg-black/30 rounded-xl p-2"><p className="text-[10px] text-gray-400">BOT</p><p className="font-black">${botProfit.toFixed(0)}</p></div></div></div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
            <button onClick={() => setScreen("manual")} className="bg-white/[0.05] border border-white/10 rounded-[24px] p-5 text-left"><span className="text-3xl">📈</span><p className="font-black mt-3 text-lg">Manual Trading</p><p className="text-sm text-gray-400">Rise/Fall • Over/Under • Even/Odd • Digits</p><p className="text-emerald-400 text-sm font-bold mt-2">Open →</p></button>
            <button onClick={() => setScreen("bot")} className="bg-white/[0.05] border border-white/10 rounded-[24px] p-5 text-left"><span className="text-3xl">🤖</span><p className="font-black mt-3 text-lg">Bot Trading</p><p className="text-sm text-gray-400">Auto bot, 1 trade / 3 sec</p><p className="text-red-400 text-sm font-bold mt-2">Open →</p></button>
            <button onClick={() => setScreen("speedbot")} className="bg-gradient-to-br from-violet-600 to-fuchsia-600 rounded-[24px] p-5 text-left shadow-xl"><span className="text-3xl">⚡⚡</span><p className="font-black mt-3 text-lg">Super SpeedBot</p><p className="text-sm opacity-80">5-10 trades / sec • {speedRunning ? "RUNNING" : "Stopped"}</p><p className="text-sm font-bold mt-2">Open → Profit ${speedProfit.toFixed(2)}</p></button>
          </div>
          <div className="mt-4 bg-gradient-to-r from-amber-400 to-yellow-500 text-black rounded-[24px] p-5 flex flex-col md:flex-row gap-4 md:items-center justify-between overflow-x-auto">
            <div className="shrink-0">{derivLogin ? <><p className="font-black text-lg whitespace-nowrap">✅ Connected to Deriv</p><p className="text-xs font-bold opacity-80">{derivLogin} — Balance ${derivBalance}</p></> : <><p className="font-black text-lg whitespace-nowrap">Connect Deriv with Token</p><p className="text-xs font-bold opacity-80">Paste your API Token from Deriv Settings.</p></>}</div>
            {!derivLogin && <div className="flex gap-2 w-full md:w-auto overflow-x-auto"><input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="flex-1 min-w-[180px] rounded-xl p-3 text-black bg-white text-sm outline-none" /><button onClick={loginWithToken} className="bg-[#FF444F] text-white px-5 py-3 rounded-xl font-bold text-sm whitespace-nowrap shrink-0">Connect →</button></div>}
            {derivLogin && <button onClick={disconnectDeriv} className="bg-black text-white px-5 py-3 rounded-xl font-bold text-sm shrink-0">Disconnect</button>}
          </div>
          {connectMsg && <p className="text-xs font-bold mt-2 text-amber-300">{connectMsg}</p>}
          <BottomSpacer />
        </div>
      </ScrollWrap>
      <MobileNav />
      {modal && <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-auto"><div className="bg-[#0F1526] text-white w-full max-w-[440px] rounded-[28px] p-6 border border-white/10"><h3 className="text-2xl font-black capitalize">{modal} — {accountType}</h3>{accountType === "REAL" ? <p className="text-sm mt-2 text-gray-300">Real money: Go to Deriv App {">"} Cashier {">"} {modal} via M-Pesa.</p> : <><input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" placeholder="Amount USD" className="bg-white/[0.06] border border-white/10 rounded-xl p-4 mt-4 w-full outline-none" /><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="M-Pesa Number" className="bg-white/[0.06] border border-white/10 rounded-xl p-4 mt-3 w-full outline-none" /><button onClick={modal === "deposit" ? doDeposit : doWithdraw} className="w-full bg-amber-400 text-black py-4 rounded-xl font-black mt-4 capitalize">Confirm {modal}</button></>}<button onClick={() => setModal("")} className="w-full py-3 font-bold mt-2 text-gray-300">Close</button></div></div>}
    </div>
  );

  if (screen === "speedbot") return (
    <div className="h-[100dvh] bg-[#060913] text-white flex overflow-hidden">
      <Nav active="speedbot" />
      <ScrollWrap><TopBar title="Super SpeedBot" />
        <div className="p-4 md:p-8 max-w-[900px] mx-auto grid md:grid-cols-2 gap-4 overflow-x-auto">
          <div><div className="rounded-[24px] bg-gradient-to-br from-violet-600/30 to-fuchsia-600/20 border border-violet-400/20 p-5 overflow-x-auto"><p className="text-xs text-gray-300 font-bold tracking-widest whitespace-nowrap">SUPER SPEEDBOT PROFIT • {speedMode}</p><p className={`text-5xl font-black mt-2 whitespace-nowrap ${speedProfit >= 0 ? "text-emerald-400" : "text-red-400"}`}>{speedProfit >= 0 ? "+" : ""}${speedProfit.toFixed(2)}</p><div className="flex gap-4 mt-3 text-sm overflow-x-auto"><span className="whitespace-nowrap">Trades: <b>{speedTrades}</b></span><span className="whitespace-nowrap">Wins: <b className="text-emerald-400">{speedWins}</b></span><span className="whitespace-nowrap">Balance: <b>${showBalance.toFixed(2)}</b></span></div></div>
          <div className="rounded-[24px] bg-white/[0.05] border border-white/10 p-5 mt-4"><p className="text-xs font-bold text-gray-400 tracking-widest">XAU / USD</p><p className="text-4xl font-black mt-1 whitespace-nowrap">${price.toFixed(2)}</p><p className="text-xs text-gray-400 mt-1">DIFFERS {digit} = WIN if digit ≠ {digit}</p></div></div>
          <div className="bg-white/[0.03] border border-white/10 rounded-[24px] p-5 overflow-x-auto">
            <p className="font-bold text-sm">⚡ SPEED:</p><div className="flex gap-2 mt-2 overflow-x-auto pb-1"><button onClick={() => setSpeedMode("SUPER")} className={`flex-1 min-w-[130px] py-3 rounded-full font-black text-sm whitespace-nowrap ${speedMode === "SUPER" ? "bg-violet-500 text-white" : "bg-white/10"}`}>⚡ SUPER • 5/sec</button><button onClick={() => setSpeedMode("TURBO")} className={`flex-1 min-w-[130px] py-3 rounded-full font-black text-sm whitespace-nowrap ${speedMode === "TURBO" ? "bg-fuchsia-500 text-white" : "bg-white/10"}`}>⚡⚡ TURBO • 10/sec</button></div>
            <p className="font-bold mt-4 text-sm">DIFFERS DIGIT:</p><div className="flex gap-2 mt-2 overflow-x-auto pb-1">{["0","1","2","3","4","5","6","7","8","9"].map((d) => <button key={d} onClick={() => setDigit(d)} className={`w-10 h-10 shrink-0 rounded-full font-bold ${digit === d ? "bg-violet-500 text-white" : "bg-white/10"}`}>{d}</button>)}</div>
            <p className="font-bold mt-4 text-sm">STAKE / TRADE:</p><div className="flex gap-2 mt-2 overflow-x-auto pb-1">{[0.35, 0.5, 1, 2].map((s) => <button key={s} onClick={() => setSpeedStake(s)} className={`px-4 py-2.5 shrink-0 rounded-full font-bold text-sm whitespace-nowrap ${speedStake === s ? "bg-white text-black" : "bg-white/10"}`}>${s}</button>)}</div>
            {accountType === "REAL" && !isRealConnected && <p className="text-xs font-bold text-red-400 mt-3 bg-red-500/10 p-3 rounded-xl">REAL is $0.00 — Connect Deriv or tap REAL to go back to DEMO.</p>}
            <div className="flex gap-2 mt-4 overflow-x-auto"><button onClick={() => { if (accountType === "REAL" && derivBalance === null) return alert("Connect Deriv Real first or tap REAL to go DEMO"); setSpeedRunning(!speedRunning); }} className={`flex-1 min-w-[160px] py-4 rounded-2xl font-black whitespace-nowrap ${speedRunning ? "bg-red-600" : "bg-gradient-to-r from-violet-500 to-fuchsia-500"}`}>{speedRunning ? "■ STOP" : "▶ START SUPER SPEED"}</button><button onClick={() => { setSpeedRunning(false); setSpeedProfit(0); setSpeedTrades(0); setSpeedWins(0); setSpeedLog([]); }} className="px-5 py-4 rounded-2xl font-bold bg-white/10 shrink-0">Reset</button></div>
          </div>
          <div className="md:col-span-2"><p className="font-bold text-sm mb-2">Live Log:</p><div className="grid sm:grid-cols-2 gap-2 overflow-x-auto">{speedLog.length === 0 ? <p className="text-xs text-gray-500 bg-white/[0.05] p-3 rounded-xl">No trades yet. Tap START.</p> : speedLog.map((l, i) => <p key={i} className="text-xs font-bold bg-white/[0.05] p-3 rounded-xl whitespace-nowrap overflow-x-auto">{l}</p>)}</div></div>
          <div className="md:col-span-2"><BottomSpacer /></div>
        </div>
      </ScrollWrap><MobileNav />
    </div>
  );

  if (screen === "manual") return (
    <div className="h-[100dvh] bg-[#060913] text-white flex overflow-hidden">
      <Nav active="manual" />
      <ScrollWrap>
        <TopBar title="Manual Trading" />
        <div className="p-4 md:p-8 max-w-[1000px] mx-auto overflow-x-auto">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="rounded-[24px] bg-white/[0.05] border border-white/10 p-5 overflow-x-auto">
              <p className="text-xs font-bold text-gray-400 tracking-widest whitespace-nowrap">XAU / USD • LIVE</p>
              <p className="text-5xl font-black mt-2 whitespace-nowrap overflow-x-auto">${price.toFixed(2)}</p>
              <p className="text-sm text-gray-400 mt-2 whitespace-nowrap overflow-x-auto">Balance ${showBalance.toFixed(2)} | Profit ${profit.toFixed(2)}</p>
              <p className="text-xs text-gray-400 mt-1 whitespace-nowrap overflow-x-auto">Last digit <b className="text-white text-base">{Math.floor(price) % 10}</b> • Prev ${prevPrice.toFixed(2)} • {price > prevPrice ? "📈 Rising" : price < prevPrice ? "📉 Falling" : "➡️ Flat"}</p>
              {accountType === "REAL" && !isRealConnected && <p className="text-xs font-bold text-red-400 mt-2">REAL is $0.00 — Connect Deriv or tap REAL to go DEMO</p>}
              {result && <p className="text-center font-bold mt-4 p-3 rounded-xl bg-white/10 text-sm overflow-x-auto">{result}</p>}
            </div>
            <div className="bg-white/[0.03] border border-white/10 rounded-[24px] p-5 overflow-x-auto">
              <p className="font-bold text-sm tracking-wide whitespace-nowrap">TRADE TYPE</p>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {[["DIGITS","🔢 Digits"],["RISEFALL","📈 Rise / Fall"],["OVERUNDER","⬆️ Over / Under"],["EVENODD","⚖️ Even / Odd"]].map(([t,label]:any) => (
                  <button key={t} onClick={() => setTradeType(t)} className={`py-3 px-2 rounded-xl font-bold text-sm whitespace-nowrap ${tradeType===t ? "bg-amber-400 text-black" : "bg-white/10"}`}>{label}</button>
                ))}
              </div>
              {(tradeType === "DIGITS" || tradeType === "OVERUNDER") && <>
                <p className="font-bold mt-4 text-sm">{tradeType === "DIGITS" ? "CHOOSE DIGIT" : "BARRIER — OVER / UNDER THIS DIGIT"}</p>
                <div className="flex gap-2 mt-2 overflow-x-auto pb-1">{["0","1","2","3","4","5","6","7","8","9"].map((d) => <button key={d} onClick={() => setDigit(d)} className={`w-11 h-11 shrink-0 rounded-full font-bold ${digit === d ? "bg-amber-400 text-black" : "bg-white/10"}`}>{d}</button>)}</div>
              </>}
              {tradeType === "RISEFALL" && <p className="text-xs text-gray-400 mt-4 bg-white/[0.05] p-3 rounded-xl">Rise = Price goes UP from ${prevPrice.toFixed(2)} • Fall = Price goes DOWN.</p>}
              {tradeType === "EVENODD" && <p className="text-xs text-gray-400 mt-4 bg-white/[0.05] p-3 rounded-xl">Even = 0,2,4,6,8 • Odd = 1,3,5,7,9 • Current: <b className="text-white">{Math.floor(price) % 10}</b></p>}
              <p className="font-bold mt-5 text-sm tracking-wide">STAKE</p>
              <div className="flex gap-2 mt-2 overflow-x-auto pb-1">{[0.35, 1, 5].map((s) => <button key={s} onClick={() => setStake(s)} className={`px-5 py-2.5 shrink-0 rounded-full font-bold text-sm whitespace-nowrap ${stake === s ? "bg-white text-black" : "bg-white/10"}`}>${s}</button>)}</div>
              <div className="flex gap-2 mt-6 overflow-x-auto pb-1">
                {tradeType === "DIGITS" && <><button onClick={() => buy("Matches")} className="flex-1 min-w-[130px] bg-emerald-500 py-4 rounded-2xl font-black text-sm whitespace-nowrap">MATCHES {digit}</button><button onClick={() => buy("Differs")} className="flex-1 min-w-[130px] bg-red-500 py-4 rounded-2xl font-black text-sm whitespace-nowrap">DIFFERS {digit}</button></>}
                {tradeType === "RISEFALL" && <><button onClick={() => buy("Rise")} className="flex-1 min-w-[130px] bg-emerald-500 py-4 rounded-2xl font-black text-sm whitespace-nowrap">📈 RISE</button><button onClick={() => buy("Fall")} className="flex-1 min-w-[130px] bg-red-500 py-4 rounded-2xl font-black text-sm whitespace-nowrap">📉 FALL</button></>}
                {tradeType === "OVERUNDER" && <><button onClick={() => buy("Over")} className="flex-1 min-w-[130px] bg-emerald-500 py-4 rounded-2xl font-black text-sm whitespace-nowrap">OVER {digit}</button><button onClick={() => buy("Under")} className="flex-1 min-w-[130px] bg-red-500 py-4 rounded-2xl font-black text-sm whitespace-nowrap">UNDER {digit}</button></>}
                {tradeType === "EVENODD" && <><button onClick={() => buy("Even")} className="flex-1 min-w-[130px] bg-emerald-500 py-4 rounded-2xl font-black text-sm whitespace-nowrap">EVEN</button><button onClick={() => buy("Odd")} className="flex-1 min-w-[130px] bg-red-500 py-4 rounded-2xl font-black text-sm whitespace-nowrap">ODD</button></>}
              </div>
            </div>
          </div>
          <BottomSpacer />
        </div>
      </ScrollWrap><MobileNav />
    </div>
  );

  return (
    <div className="h-[100dvh] bg-[#060913] text-white flex overflow-hidden">
      <Nav active="bot" />
      <ScrollWrap><TopBar title="Bot Trading" />
        <div className="p-4 md:p-8 max-w-[800px] mx-auto overflow-x-auto">
          <div className="rounded-[24px] bg-white/[0.05] border border-white/10 p-5 overflow-x-auto"><p className="text-4xl font-black whitespace-nowrap">${price.toFixed(2)}</p><p className="text-sm text-gray-400 mt-1 whitespace-nowrap overflow-x-auto">Balance ${showBalance.toFixed(2)} | Bot Profit ${botProfit.toFixed(2)}</p></div>
          <div className="flex border border-white/10 rounded-2xl overflow-hidden mt-4 bg-white/[0.05] overflow-x-auto"><button onClick={() => setRunning(!running)} className={`px-6 py-4 font-black text-white shrink-0 whitespace-nowrap ${running ? "bg-red-600" : "bg-red-400"}`}>{running ? "■ Stop" : "▶ Run"}</button><div className="flex-1 flex items-center justify-center font-bold text-sm whitespace-nowrap px-2">{running ? `Bot Running ${accountType}...` : "Bot Stopped"}</div></div>
          <BottomSpacer />
        </div>
      </ScrollWrap><MobileNav />
    </div>
  );
}
