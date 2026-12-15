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
  const wsRef = useRef<any>(null);

  useEffect(() => {
    const saved = localStorage.getItem("kirimi_user");
    if (saved) { setUser(JSON.parse(saved)); setScreen("dashboard"); }
    const savedToken = localStorage.getItem("kirimi_deriv_token");
    if (savedToken) { setDerivToken(savedToken); authorizeToken(savedToken); }
    const id = setInterval(() => setPrice((p) => +(p + (Math.random() - 0.48) * 1.2).toFixed(2)), 300);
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
    if (accountType === "REAL" && derivBalance === null) return alert("REAL is $0.00 — Connect Deriv Real first.");
    const last = Math.floor(price) % 10;
    const win = type === "Matches" ? last === parseInt(digit) : last !== parseInt(digit);
    const amt = win ? stake * 0.85 : -stake;
    setProfit((p) => +(p + amt).toFixed(2));
    if (accountType === "DEMO") setBalance((b) => +(b + amt).toFixed(2));
    setResult(win ? `WIN! Digit ${last} +$${(stake * 0.85).toFixed(2)} ${accountType}` : `LOSS! Digit ${last} -$${stake.toFixed(2)} ${accountType}`);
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

  const Nav = ({ active }: any) => (
    <div className="hidden md:flex flex-col w-[240px] shrink-0 bg-[#0B0F1E] border-r border-white/10 min-h-screen p-5 sticky top-0 h-screen">
      <div className="flex items-center gap-2 mb-8"><div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center font-black text-black text-xl">K</div><div><p className="font-black tracking-tight leading-none">KIRIMI<span className="text-amber-400">TRADERS</span></p><p className="text-[10px] text-gray-500 tracking-widest mt-1">WEB APP • DERIV</p></div></div>
      {[
        ["dashboard", "🏠 Dashboard", "Overview"],
        ["manual", "📈 Manual Trading", "Digits"],
        ["bot", "🤖 Bot Trading", "Auto"],
        ["speedbot", "⚡⚡ Super SpeedBot", "5-10 / sec"],
      ].map(([s, label, sub]: any) => (
        <button key={s} onClick={() => setScreen(s)} className={`text-left p-3.5 rounded-xl mb-2 flex justify-between items-center ${active === s ? "bg-amber-400 text-black font-black" : "hover:bg-white/5 text-gray-300"}`}>
          <span className="text-sm">{label}</span><span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${active === s ? "bg-black/20" : "bg-white/10"}`}>{sub}</span>
        </button>
      ))}
      <div className="mt-auto bg-white/[0.05] border border-white/10 rounded-2xl p-4">
        <p className="text-xs font-bold text-gray-300">Account</p>
        <p className="text-sm font-black mt-1 truncate">{user?.email || derivLogin || "Guest"}</p>
        <div className="flex bg-black/40 rounded-full p-1 mt-3">
          <button onClick={() => setAccountType("DEMO")} className={`flex-1 py-1.5 rounded-full text-xs font-bold ${accountType === "DEMO" ? "bg-amber-400 text-black" : "text-gray-400"}`}>DEMO</button>
          <button onClick={() => setAccountType("REAL")} className={`flex-1 py-1.5 rounded-full text-xs font-bold ${accountType === "REAL" ? "bg-red-500 text-white" : "text-gray-400"}`}>REAL</button>
        </div>
        <p className="text-xl font-black mt-3">${showBalance.toFixed(2)} <span className="text-[10px] text-gray-400 font-bold">USD</span></p>
        <button onClick={logout} className="w-full bg-white/10 py-2 rounded-lg text-xs font-bold mt-3">Log Out</button>
      </div>
    </div>
  );

  const TopBar = ({ title }: any) => (
    <div className="flex items-center justify-between gap-3 px-4 md:px-8 py-4 border-b border-white/10 bg-[#060913]/80 backdrop-blur sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <div className="md:hidden w-9 h-9 rounded-xl bg-amber-400 text-black font-black flex items-center justify-center">K</div>
        <div><h1 className="font-black text-lg md:text-2xl leading-none">{title}</h1><p className="text-[11px] text-gray-400 mt-1 hidden sm:block">Kirimitraders Web App • XAU/USD ${price.toFixed(2)}</p></div>
      </div>
      <div className="flex items-center gap-2">
        <div className="hidden sm:flex items-center gap-2 bg-white/[0.06] border border-white/10 rounded-full px-3 py-2"><span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /><span className="text-xs font-bold">LIVE ${price.toFixed(2)}</span></div>
        <div className="flex bg-white/[0.07] rounded-full p-1"><button onClick={() => setAccountType("DEMO")} className={`px-3 py-1.5 rounded-full text-xs font-bold ${accountType === "DEMO" ? "bg-amber-400 text-black" : "text-gray-300"}`}>DEMO</button><button onClick={() => setAccountType("REAL")} className={`px-3 py-1.5 rounded-full text-xs font-bold ${accountType === "REAL" ? "bg-red-500 text-white" : "text-gray-300"}`}>REAL</button></div>
        <div className="bg-white/[0.06] border border-white/10 rounded-full px-3 py-2 text-xs font-black hidden md:block">${showBalance.toFixed(2)}</div>
        <button onClick={() => setScreen("dashboard")} className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-300 to-yellow-600 text-black font-black flex items-center justify-center">{user?.email?.[0]?.toUpperCase() || "K"}</button>
      </div>
    </div>
  );

  const MobileNav = () => (
    <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0B0F1E]/95 backdrop-blur border-t border-white/10 flex justify-around py-3 px-2 z-30">
      {[["dashboard","🏠","Home"],["manual","📈","Manual"],["bot","🤖","Bot"],["speedbot","⚡","Speed"]].map(([s,icon,label]:any) => (
        <button key={s} onClick={() => setScreen(s)} className={`flex flex-col items-center gap-0.5 text-[11px] font-bold ${screen===s ? "text-amber-400" : "text-gray-400"}`}><span className="text-xl">{icon}</span>{label}</button>
      ))}
    </div>
  );

  if (screen === "home") return (
    <div className="min-h-screen bg-[#060913] text-white">
      <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-5 flex justify-between items-center"><div className="flex items-center gap-2"><div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center font-black text-black text-xl">K</div><span className="font-black tracking-tight text-lg">KIRIMI<span className="text-amber-400">TRADERS</span></span><span className="hidden md:inline text-[10px] bg-white/10 px-2 py-1 rounded-full font-bold ml-2">WEB APP</span></div><div className="flex gap-2"><button onClick={() => setScreen("manual")} className="hidden md:block px-4 py-2 rounded-full font-bold text-sm bg-white/10">Demo</button><button onClick={() => setScreen("auth")} className="px-5 py-2.5 rounded-full font-black text-sm bg-amber-400 text-black">Log in / Sign up →</button></div></div>
      <div className="max-w-[1200px] mx-auto px-5 md:px-8 grid md:grid-cols-2 gap-8 items-center py-8 md:py-16">
        <div><span className="text-[11px] tracking-[0.25em] text-amber-400 font-bold">PREMIUM TRADING • DERIV • WEB APP</span><h1 className="text-[42px] md:text-[64px] leading-[0.95] font-black mt-4">Trade Smart.<br /><span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent">Trade With Kirimi.</span></h1><p className="text-gray-400 mt-4 text-[15px] md:text-lg leading-relaxed max-w-[480px]">Manual + Bot + Super SpeedBot. Real + Demo. Built for fast, clean execution — now as a full web app.</p><div className="flex gap-3 mt-6"><button onClick={() => setScreen("auth")} className="bg-amber-400 text-black px-6 py-3.5 rounded-full font-black">Start Trading →</button><button onClick={() => setScreen("manual")} className="bg-white/10 px-6 py-3.5 rounded-full font-bold">Try Demo</button></div><div className="flex gap-2 mt-6 flex-wrap"><span className="text-xs bg-emerald-500/15 text-emerald-300 px-3 py-1.5 rounded-full font-bold">● Bot Ready</span><span className="text-xs bg-violet-500/15 text-violet-300 px-3 py-1.5 rounded-full font-bold">● Super SpeedBot</span><span className="text-xs bg-white/10 px-3 py-1.5 rounded-full font-bold">● M-Pesa</span></div></div>
        <div className="bg-white/[0.05] border border-white/10 rounded-[28px] p-5 md:p-6 shadow-2xl">
          <div className="flex justify-between"><span className="text-xs text-gray-400 font-bold tracking-widest">XAU / USD • LIVE CHART</span><span className="text-xs text-emerald-400 font-bold">▲ +0.42%</span></div>
          <p className="text-5xl font-black mt-3 tracking-tight">${price.toFixed(2)}</p>
          <div className="flex gap-2 mt-4"><div className="flex-1 bg-white/[0.05] rounded-2xl p-3"><p className="text-[10px] text-gray-400 font-bold">BALANCE DEMO</p><p className="font-black text-lg mt-1">$1,000.00</p></div><div className="flex-1 bg-white/[0.05] rounded-2xl p-3"><p className="text-[10px] text-gray-400 font-bold">BALANCE REAL</p><p className="font-black text-lg mt-1 text-red-400">${(derivBalance ?? 0).toFixed(2)}</p></div></div>
          <p className="text-xs font-bold text-gray-300 mt-5">Connect Deriv with API Token</p>
          <input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="bg-black/40 border border-white/10 rounded-xl p-3.5 mt-2 w-full text-sm outline-none focus:border-amber-400" />
          <button onClick={loginWithToken} className="w-full mt-3 bg-[#FF444F] py-3.5 rounded-xl font-bold text-sm">🔗 Connect with Deriv Token</button>
          {connectMsg && <p className="text-xs font-bold mt-2 text-amber-300">{connectMsg}</p>}
          <p className="text-center text-[11px] text-gray-500 mt-4">Trusted • Fast • Secure — Kirimitraders</p>
        </div>
      </div>
    </div>
  );

  if (screen === "auth") return (
    <div className="min-h-screen bg-[#060913] text-white flex items-center justify-center p-5">
      <div className="w-full max-w-[440px] bg-[#0B0F1E] border border-white/10 rounded-[28px] p-6 md:p-8 shadow-2xl">
        <button onClick={() => setScreen("home")} className="font-bold text-gray-300 text-sm">← Back to Home</button>
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center font-black text-black text-xl mt-6">K</div>
        <h2 className="text-3xl font-black mt-4 leading-tight">Welcome back</h2><p className="text-gray-400 text-sm mt-1">Log in to Kirimitraders Web App.</p>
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
    <div className="min-h-screen bg-[#060913] text-white flex">
      <Nav active="dashboard" />
      <div className="flex-1 min-w-0 pb-24 md:pb-0">
        <TopBar title={`Good Evening, ${user?.email?.split("@")[0] || derivLogin || "Trader"}`} />
        <div className="p-4 md:p-8 max-w-[1100px] mx-auto">
          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2 rounded-[24px] bg-gradient-to-br from-[#1A2238] via-[#0F172A] to-black border border-white/10 p-5 md:p-6">
              <div className="flex justify-between"><span className="text-[11px] tracking-widest text-gray-400 font-bold">● {accountType} BALANCE {derivLogin ? `— ${derivLogin}` : ""}</span><span className="text-xs bg-white/10 px-2.5 py-1 rounded-full font-bold">USD ▼</span></div>
              <p className="text-[42px] md:text-[56px] leading-none font-black mt-3 tracking-tight">${showBalance.toFixed(2)}</p>
              {accountType === "REAL" && !isRealConnected && <p className="text-xs font-bold text-red-400 mt-2">⚠️ REAL Not Connected — Connect Deriv to see real balance</p>}
              {accountType === "DEMO" && <p className="text-xs text-gray-400 mt-2">Demo — Fake money for practice</p>}
              <p className="text-sm mt-1 text-emerald-400 font-bold">▲ +${profit.toFixed(2)} today • SpeedBot +${speedProfit.toFixed(2)}</p>
              <div className="flex gap-2 mt-5"><button onClick={() => setModal("deposit")} className="flex-1 bg-amber-400 text-black py-3 rounded-full font-black text-sm">Deposit</button><button onClick={() => setModal("withdraw")} className="flex-1 bg-white/10 py-3 rounded-full font-bold text-sm">Withdraw</button><button onClick={() => setModal("deposit")} className="flex-1 bg-white/10 py-3 rounded-full font-bold text-sm">Transfer</button></div>
            </div>
            <div className="rounded-[24px] bg-white/[0.05] border border-white/10 p-5"><p className="text-xs font-bold tracking-widest text-gray-400">XAU / USD • LIVE</p><p className="text-4xl font-black mt-2">${price.toFixed(2)}</p><p className="text-xs text-emerald-400 font-bold mt-1">▲ +0.42% • Last digit {Math.floor(price) % 10}</p><div className="grid grid-cols-3 gap-2 mt-4 text-center"><div className="bg-black/30 rounded-xl p-2"><p className="text-[10px] text-gray-400">TRADES</p><p className="font-black">{speedTrades}</p></div><div className="bg-black/30 rounded-xl p-2"><p className="text-[10px] text-gray-400">WINS</p><p className="font-black text-emerald-400">{speedWins}</p></div><div className="bg-black/30 rounded-xl p-2"><p className="text-[10px] text-gray-400">BOT</p><p className="font-black">${botProfit.toFixed(0)}</p></div></div></div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
            <button onClick={() => setScreen("manual")} className="bg-white/[0.05] border border-white/10 rounded-[24px] p-5 text-left hover:bg-white/[0.08]"><span className="text-3xl">📈</span><p className="font-black mt-3 text-lg">Manual Trading</p><p className="text-sm text-gray-400">Pick digit, stake, MATCHES / DIFFERS</p><p className="text-emerald-400 text-sm font-bold mt-2">Open →</p></button>
            <button onClick={() => setScreen("bot")} className="bg-white/[0.05] border border-white/10 rounded-[24px] p-5 text-left hover:bg-white/[0.08]"><span className="text-3xl">🤖</span><p className="font-black mt-3 text-lg">Bot Trading</p><p className="text-sm text-gray-400">Auto bot, 1 trade / 3 sec</p><p className="text-red-400 text-sm font-bold mt-2">Open →</p></button>
            <button onClick={() => setScreen("speedbot")} className="bg-gradient-to-br from-violet-600 to-fuchsia-600 rounded-[24px] p-5 text-left shadow-xl"><span className="text-3xl">⚡⚡</span><p className="font-black mt-3 text-lg">Super SpeedBot</p><p className="text-sm opacity-80">5-10 trades / sec • {speedRunning ? "RUNNING" : "Stopped"}</p><p className="text-sm font-bold mt-2">Open → Profit ${speedProfit.toFixed(2)}</p></button>
          </div>
          <div className="mt-4 bg-gradient-to-r from-amber-400 to-yellow-500 text-black rounded-[24px] p-5 flex flex-col md:flex-row gap-4 md:items-center justify-between">
            <div>{derivLogin ? <><p className="font-black text-lg">✅ Connected to Deriv</p><p className="text-xs font-bold opacity-80">{derivLogin} — Balance ${derivBalance}</p></> : <><p className="font-black text-lg">Connect Deriv with Token</p><p className="text-xs font-bold opacity-80">Paste your API Token from Deriv Settings.</p></>}</div>
            {!derivLogin && <div className="flex gap-2 w-full md:w-auto"><input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="flex-1 md:w-[280px] rounded-xl p-3 text-black bg-white text-sm outline-none" /><button onClick={loginWithToken} className="bg-[#FF444F] text-white px-5 py-3 rounded-xl font-bold text-sm whitespace-nowrap">Connect →</button></div>}
            {derivLogin && <button onClick={disconnectDeriv} className="bg-black text-white px-5 py-3 rounded-xl font-bold text-sm">Disconnect</button>}
          </div>
          {connectMsg && <p className="text-xs font-bold mt-2 text-amber-300">{connectMsg}</p>}
        </div>
      </div>
      <MobileNav />
      {modal && <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"><div className="bg-[#0F1526] text-white w-full max-w-[440px] rounded-[28px] p-6 border border-white/10"><h3 className="text-2xl font-black capitalize">{modal} — {accountType}</h3>{accountType === "REAL" ? <p className="text-sm mt-2 text-gray-300">Real money: Go to Deriv App {">"} Cashier {">"} {modal} via M-Pesa.</p> : <><input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" placeholder="Amount USD" className="bg-white/[0.06] border border-white/10 rounded-xl p-4 mt-4 w-full outline-none" /><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="M-Pesa Number" className="bg-white/[0.06] border border-white/10 rounded-xl p-4 mt-3 w-full outline-none" /><button onClick={modal === "deposit" ? doDeposit : doWithdraw} className="w-full bg-amber-400 text-black py-4 rounded-xl font-black mt-4 capitalize">Confirm {modal}</button></>}<button onClick={() => setModal("")} className="w-full py-3 font-bold mt-2 text-gray-300">Close</button></div></div>}
    </div>
  );

  if (screen === "speedbot") return (
    <div className="min-h-screen bg-[#060913] text-white flex">
      <Nav active="speedbot" />
      <div className="flex-1 min-w-0 pb-24 md:pb-0"><TopBar title="Super SpeedBot" />
        <div className="p-4 md:p-8 max-w-[900px] mx-auto grid md:grid-cols-2 gap-4">
          <div><div className="rounded-[24px] bg-gradient-to-br from-violet-600/30 to-fuchsia-600/20 border border-violet-400/20 p-5"><p className="text-xs text-gray-300 font-bold tracking-widest">SUPER SPEEDBOT PROFIT • {speedMode}</p><p className={`text-5xl font-black mt-2 ${speedProfit >= 0 ? "text-emerald-400" : "text-red-400"}`}>{speedProfit >= 0 ? "+" : ""}${speedProfit.toFixed(2)}</p><div className="flex gap-4 mt-3 text-sm"><span>Trades: <b>{speedTrades}</b></span><span>Wins: <b className="text-emerald-400">{speedWins}</b></span><span>Balance: <b>${showBalance.toFixed(2)}</b></span></div></div>
          <div className="rounded-[24px] bg-white/[0.05] border border-white/10 p-5 mt-4"><p className="text-xs font-bold text-gray-400 tracking-widest">XAU / USD</p><p className="text-4xl font-black mt-1">${price.toFixed(2)}</p><p className="text-xs text-gray-400 mt-1">DIFFERS {digit} = WIN if digit ≠ {digit}</p></div></div>
          <div className="bg-white/[0.03] border border-white/10 rounded-[24px] p-5">
            <p className="font-bold text-sm">⚡ SPEED:</p><div className="flex gap-2 mt-2"><button onClick={() => setSpeedMode("SUPER")} className={`flex-1 py-3 rounded-full font-black text-sm ${speedMode === "SUPER" ? "bg-violet-500 text-white" : "bg-white/10"}`}>⚡ SUPER • 5/sec</button><button onClick={() => setSpeedMode("TURBO")} className={`flex-1 py-3 rounded-full font-black text-sm ${speedMode === "TURBO" ? "bg-fuchsia-500 text-white" : "bg-white/10"}`}>⚡⚡ TURBO • 10/sec</button></div>
            <p className="font-bold mt-4 text-sm">DIFFERS DIGIT:</p><div className="flex flex-wrap gap-2 mt-2">{["0","1","2","3","4","5","6","7","8","9"].map((d) => <button key={d} onClick={() => setDigit(d)} className={`w-10 h-10 rounded-full font-bold ${digit === d ? "bg-violet-500 text-white" : "bg-white/10"}`}>{d}</button>)}</div>
            <p className="font-bold mt-4 text-sm">STAKE / TRADE:</p><div className="flex gap-2 mt-2">{[0.35, 0.5, 1, 2].map((s) => <button key={s} onClick={() => setSpeedStake(s)} className={`px-4 py-2.5 rounded-full font-bold text-sm ${speedStake === s ? "bg-white text-black" : "bg-white/10"}`}>${s}</button>)}</div>
            {accountType === "REAL" && !isRealConnected && <p className="text-xs font-bold text-red-400 mt-3 bg-red-500/10 p-3 rounded-xl">REAL is $0.00 — Connect Deriv or switch to DEMO.</p>}
            <div className="flex gap-2 mt-4"><button onClick={() => { if (accountType === "REAL" && derivBalance === null) return alert("Connect Deriv Real first or switch to DEMO"); setSpeedRunning(!speedRunning); }} className={`flex-1 py-4 rounded-2xl font-black ${speedRunning ? "bg-red-600" : "bg-gradient-to-r from-violet-500 to-fuchsia-500"}`}>{speedRunning ? "■ STOP" : "▶ START SUPER SPEED"}</button><button onClick={() => { setSpeedRunning(false); setSpeedProfit(0); setSpeedTrades(0); setSpeedWins(0); setSpeedLog([]); }} className="px-5 py-4 rounded-2xl font-bold bg-white/10">Reset</button></div>
          </div>
          <div className="md:col-span-2"><p className="font-bold text-sm mb-2">Live Log:</p><div className="grid sm:grid-cols-2 gap-2">{speedLog.length === 0 ? <p className="text-xs text-gray-500 bg-white/[0.05] p-3 rounded-xl">No trades yet. Tap START.</p> : speedLog.map((l, i) => <p key={i} className="text-xs font-bold bg-white/[0.05] p-3 rounded-xl">{l}</p>)}</div><p className="text-center text-[11px] text-gray-500 mt-4">⚠️ Super Speed burns balance fast — start $0.35 on DEMO.</p></div>
        </div>
      </div><MobileNav />
    </div>
  );

  if (screen === "manual") return (
    <div className="min-h-screen bg-[#060913] text-white flex">
      <Nav active="manual" />
      <div className="flex-1 min-w-0 pb-24 md:pb-0"><TopBar title="Manual Trading" />
        <div className="p-4 md:p-8 max-w-[900px] mx-auto grid md:grid-cols-2 gap-4">
          <div className="rounded-[24px] bg-white/[0.05] border border-white/10 p-5"><p className="text-xs font-bold text-gray-400 tracking-widest">XAU / USD • LIVE</p><p className="text-5xl font-black mt-2">${price.toFixed(2)}</p><p className="text-sm text-gray-400 mt-2">Balance ${showBalance.toFixed(2)} | Profit ${profit.toFixed(2)}</p>{accountType === "REAL" && !isRealConnected && <p className="text-xs font-bold text-red-400 mt-2">REAL is $0.00 — Connect Deriv first</p>}{result && <p className="text-center font-bold mt-4 p-3 rounded-xl bg-white/10">{result}</p>}</div>
          <div className="bg-white/[0.03] border border-white/10 rounded-[24px] p-5"><p className="font-bold text-sm tracking-wide">CHOOSE DIGIT</p><div className="flex flex-wrap gap-2 mt-2">{["0","1","2","3","4","5","6","7","8","9"].map((d) => <button key={d} onClick={() => setDigit(d)} className={`w-11 h-11 rounded-full font-bold ${digit === d ? "bg-amber-400 text-black" : "bg-white/10"}`}>{d}</button>)}</div><p className="font-bold mt-5 text-sm tracking-wide">STAKE</p><div className="flex gap-2 mt-2">{[0.35, 1, 5].map((s) => <button key={s} onClick={() => setStake(s)} className={`px-5 py-2.5 rounded-full font-bold text-sm ${stake === s ? "bg-white text-black" : "bg-white/10"}`}>${s}</button>)}</div><div className="flex gap-2 mt-6"><button onClick={() => buy("Matches")} className="flex-1 bg-emerald-500 py-4 rounded-2xl font-black">MATCHES {digit}</button><button onClick={() => buy("Differs")} className="flex-1 bg-red-500 py-4 rounded-2xl font-black">DIFFERS {digit}</button></div></div>
        </div>
      </div><MobileNav />
    </div>
  );

  return (
    <div className="min-h-screen bg-[#060913] text-white flex">
      <Nav active="bot" />
      <div className="flex-1 min-w-0 pb-24 md:pb-0"><TopBar title="Bot Trading" />
        <div className="p-4 md:p-8 max-w-[800px] mx-auto">
          <div className="rounded-[24px] bg-white/[0.05] border border-white/10 p-5"><p className="text-4xl font-black">${price.toFixed(2)}</p><p className="text-sm text-gray-400 mt-1">Balance ${showBalance.toFixed(2)} | Bot Profit ${botProfit.toFixed(2)}</p></div>
          <div className="flex border border-white/10 rounded-2xl overflow-hidden mt-4 bg-white/[0.05]"><button onClick={() => setRunning(!running)} className={`px-6 py-4 font-black text-white ${running ? "bg-red-600" : "bg-red-400"}`}>{running ? "■ Stop" : "▶ Run"}</button><div className="flex-1 flex items-center justify-center font-bold text-sm">{running ? `Bot Running ${accountType}...` : "Bot Stopped"}</div></div>
        </div>
      </div><MobileNav />
    </div>
  );
}
