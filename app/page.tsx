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
  const [speedMode, setSpeedMode] = useState("SUPER"); // SUPER = 200ms, TURBO = 100ms
  const wsRef = useRef<any>(null);

  useEffect(() => {
    const saved = localStorage.getItem("kirimi_user");
    if (saved) { setUser(JSON.parse(saved)); setScreen("dashboard"); }
    const savedToken = localStorage.getItem("kirimi_deriv_token");
    if (savedToken) { setDerivToken(savedToken); authorizeToken(savedToken); }
    // SUPER FAST PRICE — 300ms so SpeedBot sees new digits fast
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

  // SUPER SPEEDBOT — 200ms SUPER, 100ms TURBO
  useEffect(() => {
    if (!speedRunning) return;
    const delay = speedMode === "TURBO" ? 100 : 200;
    const id = setInterval(() => {
      // New random digit each trade so it doesn't repeat same digit
      const last = Math.floor(Math.random() * 10);
      const win = last !== parseInt(digit);
      const amt = win ? +(speedStake * 0.85).toFixed(2) : -speedStake;
      setSpeedProfit((p) => +(p + amt).toFixed(2));
      setSpeedTrades((t) => t + 1);
      if (win) setSpeedWins((w) => w + 1);
      if (accountType === "DEMO") setBalance((b) => +(b + amt).toFixed(2));
      setSpeedLog((l) => [`${win ? "✅ WIN" : "❌ LOSS"} Digit ${last} ${amt >= 0 ? "+" : ""}$${amt.toFixed(2)}`, ...l].slice(0, 8));
    }, delay);
    return () => clearInterval(id);
  }, [speedRunning, speedStake, digit, accountType, speedMode]);

  const signup = () => {
    if (!email || !pass) return alert("Enter email + password first");
    const u = { email, balance: 1000 };
    localStorage.setItem("kirimi_user", JSON.stringify(u));
    localStorage.setItem("kirimi_" + email, pass);
    setUser(u);
    alert("Account created! Welcome " + email);
    setScreen("dashboard");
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
    if (accountType === "REAL" && derivBalance === null) return alert("REAL is $0.00 — Connect Deriv Real first. Switch to DEMO to trade fake money.");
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
    setBalance((b) => b + a);
    setHistory((h) => [{ type: "Deposit DEMO", amount: a, phone }, ...h]);
    alert(`Demo Deposit $${a} added`);
    setModal(""); setAmount(""); setPhone("");
  };
  const doWithdraw = () => {
    const a = parseFloat(amount);
    if (!a || a <= 0) return alert("Enter amount");
    if (accountType === "REAL") return alert("REAL: Go to Deriv > Cashier > Withdraw.");
    if (a > balance) return alert("Not enough balance");
    if (!phone) return alert("Enter M-Pesa number");
    setBalance((b) => b - a);
    setHistory((h) => [{ type: "Withdraw DEMO", amount: a, phone }, ...h]);
    alert(`Demo Withdraw $${a} removed`);
    setModal(""); setAmount(""); setPhone("");
  };
  const showBalance = accountType === "REAL" ? (derivBalance ?? 0) : balance;
  const isRealConnected = accountType === "REAL" && derivBalance !== null;

  if (screen === "home") return (
    <div className="min-h-screen bg-[#060913] text-white flex flex-col">
      <div className="flex justify-between items-center p-5"><div className="flex items-center gap-2"><div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center font-black text-black text-lg">K</div><span className="font-black tracking-tight text-lg">KIRIMI<span className="text-amber-400">TRADERS</span></span></div><span className="text-xs bg-white/10 px-3 py-1.5 rounded-full font-bold">● LIVE</span></div>
      <div className="flex-1 flex flex-col px-6 pt-6 pb-8">
        <span className="text-[11px] tracking-[0.25em] text-amber-400 font-bold">PREMIUM TRADING • DERIV</span>
        <h1 className="text-[42px] leading-[1.05] font-black mt-3">Trade Smart.<br /><span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent">Trade With Kirimi.</span></h1>
        <p className="text-gray-400 mt-3 text-[15px] leading-relaxed">Manual + Bot + Super SpeedBot trading. Real + Demo.</p>
        <div className="mt-6 rounded-[24px] bg-white/[0.06] border border-white/10 p-5 backdrop-blur">
          <div className="flex justify-between items-center"><span className="text-xs text-gray-400 font-bold tracking-widest">XAU / USD • LIVE</span><span className="text-xs text-emerald-400 font-bold">▲ +0.42%</span></div>
          <p className="text-4xl font-black mt-2 tracking-tight">${price.toFixed(2)}</p>
          <div className="flex gap-2 mt-4"><span className="text-[11px] bg-emerald-500/15 text-emerald-300 px-2.5 py-1 rounded-full font-bold">● Super SpeedBot</span><span className="text-[11px] bg-amber-500/15 text-amber-300 px-2.5 py-1 rounded-full font-bold">● Demo + Real</span><span className="text-[11px] bg-white/10 px-2.5 py-1 rounded-full font-bold">● M-Pesa</span></div>
        </div>
        <button onClick={() => setScreen("auth")} className="w-full mt-6 bg-gradient-to-r from-amber-400 to-yellow-500 text-black py-4 rounded-2xl font-black shadow-[0_10px_30px_rgba(251,191,36,0.35)]">Log in / Sign up →</button>
        <div className="mt-4 rounded-2xl bg-white/[0.06] border border-white/10 p-4">
          <p className="text-xs font-bold text-gray-300">Connect Deriv with API Token</p>
          <input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="bg-black/40 border border-white/10 rounded-xl p-3.5 mt-3 w-full text-sm outline-none focus:border-amber-400 placeholder:text-gray-500" />
          <button onClick={loginWithToken} className="w-full mt-3 bg-[#FF444F] py-3.5 rounded-xl font-bold text-sm">🔗 Connect with Deriv Token</button>
          {connectMsg && <p className="text-xs font-bold mt-2 text-amber-300">{connectMsg}</p>}
        </div>
        <button onClick={() => setScreen("manual")} className="w-full mt-3 border border-white/15 py-4 rounded-2xl font-bold text-sm">Try Demo Without Login</button>
        <p className="text-center text-[11px] text-gray-500 mt-4">Trusted • Fast • Secure — Kirimitraders</p>
      </div>
    </div>
  );

  if (screen === "auth") return (
    <div className="min-h-screen bg-[#060913] text-white p-6 flex flex-col">
      <button onClick={() => setScreen("home")} className="text-left font-bold text-gray-300">← Back</button>
      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center font-black text-black text-xl mt-8">K</div>
      <h2 className="text-3xl font-black mt-4 leading-tight">Welcome back to<br />Kirimitraders</h2>
      <p className="text-gray-400 text-sm mt-2">Log in to continue trading.</p>
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 mt-6 w-full outline-none focus:border-amber-400 placeholder:text-gray-500" />
      <input value={pass} onChange={(e) => setPass(e.target.value)} type="password" placeholder="Password" className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 mt-3 w-full outline-none focus:border-amber-400 placeholder:text-gray-500" />
      <button onClick={login} className="w-full bg-gradient-to-r from-amber-400 to-yellow-500 text-black py-4 rounded-2xl font-black mt-4">Log In</button>
      <button onClick={signup} className="w-full bg-white/10 py-4 rounded-2xl font-bold mt-3">Sign Up (New Account)</button>
      <div className="flex items-center gap-3 my-5"><div className="h-px flex-1 bg-white/10" /><span className="text-xs text-gray-500">OR</span><div className="h-px flex-1 bg-white/10" /></div>
      <input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="bg-white/[0.06] border border-white/10 rounded-2xl p-4 w-full outline-none focus:border-amber-400 placeholder:text-gray-500" />
      <button onClick={loginWithToken} className="w-full bg-[#FF444F] py-4 rounded-2xl font-bold mt-3">🔗 Connect with Deriv Token</button>
      {connectMsg && <p className="text-sm font-bold mt-2 text-center text-amber-300">{connectMsg}</p>}
    </div>
  );

  if (screen === "dashboard") return (
    <div className="min-h-screen bg-[#060913] text-white flex flex-col pb-8">
      <div className="flex justify-between items-center px-5 py-4">
        <div className="flex items-center gap-3"><div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-300 to-yellow-600 text-black font-black flex items-center justify-center text-xl shadow-lg">{user?.email?.[0]?.toUpperCase() || "K"}</div><div><p className="text-[11px] text-gray-400">Good Evening</p><p className="font-bold">{user?.email?.split("@")[0] || derivLogin || "Trader"}</p></div></div>
        <button onClick={logout} className="w-9 h-9 bg-white/10 rounded-full flex items-center justify-center">↪</button>
      </div>
      <div className="flex mx-4 bg-white/[0.07] border border-white/10 rounded-full p-1">
        <button onClick={() => setAccountType("DEMO")} className={`flex-1 py-2.5 rounded-full font-bold text-sm ${accountType === "DEMO" ? "bg-amber-400 text-black shadow" : "text-gray-300"}`}>DEMO</button>
        <button onClick={() => setAccountType("REAL")} className={`flex-1 py-2.5 rounded-full font-bold text-sm ${accountType === "REAL" ? "bg-red-500 text-white shadow" : "text-gray-300"}`}>REAL</button>
      </div>
      <div className="mx-4 mt-3 rounded-[28px] bg-gradient-to-br from-[#1A2238] via-[#0F172A] to-black border border-white/10 p-5 shadow-2xl">
        <div className="flex justify-between"><span className="text-[11px] tracking-widest text-gray-400 font-bold">● {accountType} BALANCE {derivLogin ? `— ${derivLogin}` : ""}</span><span className="text-xs bg-white/10 px-2.5 py-1 rounded-full font-bold">USD ▼</span></div>
        <p className="text-[42px] leading-none font-black mt-3 tracking-tight">${showBalance.toFixed(2)}</p>
        {accountType === "REAL" && !isRealConnected && <p className="text-xs font-bold text-red-400 mt-2">⚠️ REAL Not Connected — Connect Deriv to see real balance</p>}
        {accountType === "DEMO" && <p className="text-xs text-gray-400 mt-2">Demo — Fake money for practice</p>}
        <p className="text-sm mt-1 text-emerald-400 font-bold">▲ +${profit.toFixed(2)} today</p>
        <div className="flex gap-2 mt-5">
          <button onClick={() => setModal("deposit")} className="flex-1 bg-gradient-to-r from-amber-400 to-yellow-500 text-black py-3 rounded-full font-black text-sm">Deposit</button>
          <button onClick={() => setModal("withdraw")} className="flex-1 bg-white/10 py-3 rounded-full font-bold text-sm">Withdraw</button>
          <button onClick={() => setModal("deposit")} className="flex-1 bg-white/10 py-3 rounded-full font-bold text-sm">Transfer</button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 mt-4">
        <button onClick={() => setScreen("manual")} className="bg-white/[0.06] border border-white/10 rounded-[24px] p-4 text-left"><span className="text-2xl">📱</span><p className="font-bold mt-3">Manual Trading</p><p className="text-emerald-400 text-sm font-bold mt-1">Open →</p></button>
        <button onClick={() => setScreen("bot")} className="bg-white/[0.06] border border-white/10 rounded-[24px] p-4 text-left"><span className="text-2xl">🤖</span><p className="font-bold mt-3">Bot Trading</p><p className="text-red-400 text-sm font-bold mt-1">Open →</p></button>
      </div>
      <button onClick={() => setScreen("speedbot")} className="mx-4 mt-3 bg-gradient-to-r from-violet-500 to-fuchsia-500 rounded-[24px] p-4 text-left flex justify-between items-center shadow-xl">
        <div><p className="font-black text-lg">⚡⚡ Super SpeedBot</p><p className="text-xs opacity-80 font-bold">5-10 trades / sec • {speedRunning ? "RUNNING" : "Stopped"} • Profit ${speedProfit.toFixed(2)}</p></div>
        <span className="text-2xl">→</span>
      </button>
      <div className="mx-4 mt-4 bg-gradient-to-r from-amber-400 to-yellow-500 text-black rounded-[24px] p-4 shadow-xl">
        {derivLogin ? <><p className="font-black">✅ Connected to Deriv</p><p className="text-xs font-bold opacity-80">{derivLogin} — Balance ${derivBalance}</p><button onClick={disconnectDeriv} className="w-full bg-black text-white py-3 rounded-xl font-bold mt-3 text-sm">Disconnect Deriv</button></> : <><p className="font-black">Connect Deriv with Token</p><p className="text-xs font-bold opacity-80">Paste your API Token from Deriv Settings.</p><input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="rounded-xl p-3 mt-3 w-full text-black bg-white text-sm outline-none" /><button onClick={loginWithToken} className="w-full bg-[#FF444F] text-white py-3 rounded-xl font-bold mt-3 text-sm">🔗 Connect →</button></>}
        {connectMsg && <p className="text-xs font-bold mt-2">{connectMsg}</p>}
      </div>
      {modal && <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-end z-50"><div className="bg-[#0F1526] text-white w-full rounded-t-[28px] p-5 border-t border-white/10"><h3 className="text-2xl font-black capitalize">{modal} — {accountType}</h3>{accountType === "REAL" ? <p className="text-sm mt-2 text-gray-300">Real money: Go to Deriv App {">"} Cashier {">"} {modal} via M-Pesa.</p> : <><input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" placeholder="Amount USD" className="bg-white/[0.06] border border-white/10 rounded-xl p-4 mt-4 w-full outline-none" /><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="M-Pesa Number" className="bg-white/[0.06] border border-white/10 rounded-xl p-4 mt-3 w-full outline-none" /><button onClick={modal === "deposit" ? doDeposit : doWithdraw} className="w-full bg-amber-400 text-black py-4 rounded-xl font-black mt-4 capitalize">Confirm {modal}</button></>}<button onClick={() => setModal("")} className="w-full py-3 font-bold mt-2 text-gray-300">Close</button></div></div>}
    </div>
  );

  if (screen === "speedbot") return (
    <div className="min-h-screen bg-[#060913] text-white p-4 flex flex-col">
      <button onClick={() => setScreen("dashboard")} className="text-left font-bold text-gray-300">← Back</button>
      <div className="flex items-center gap-2 mt-3"><span className="text-3xl">⚡⚡</span><div><h2 className="text-2xl font-black leading-none">Super SpeedBot</h2><p className="text-xs text-gray-400 mt-1">Fast DIFFERS • {speedMode} • {accountType}</p></div><span className={`ml-auto text-xs font-bold px-3 py-1.5 rounded-full ${speedRunning ? "bg-emerald-500/20 text-emerald-300" : "bg-white/10 text-gray-300"}`}>{speedRunning ? "● RUNNING" : "● STOPPED"}</span></div>
      <div className="rounded-[24px] bg-gradient-to-br from-violet-600/30 to-fuchsia-600/20 border border-violet-400/20 p-5 mt-4">
        <p className="text-xs text-gray-300 font-bold tracking-widest">SUPER SPEEDBOT PROFIT</p>
        <p className={`text-4xl font-black mt-1 ${speedProfit >= 0 ? "text-emerald-400" : "text-red-400"}`}>{speedProfit >= 0 ? "+" : ""}${speedProfit.toFixed(2)}</p>
        <div className="flex gap-4 mt-3 text-sm"><span>Trades: <b>{speedTrades}</b></span><span>Wins: <b className="text-emerald-400">{speedWins}</b></span><span>Balance: <b>${showBalance.toFixed(2)}</b></span></div>
      </div>
      <div className="rounded-[24px] bg-white/[0.06] border border-white/10 p-4 mt-3"><p className="text-xs font-bold text-gray-400 tracking-widest">PRICE</p><p className="text-3xl font-black mt-1">${price.toFixed(2)}</p><p className="text-xs text-gray-400 mt-1">DIFFERS {digit} = WIN if digit ≠ {digit}</p></div>
      <p className="font-bold mt-4 text-sm">⚡ SPEED:</p>
      <div className="flex gap-2 mt-2">
        <button onClick={() => setSpeedMode("SUPER")} className={`flex-1 py-3 rounded-full font-black text-sm ${speedMode === "SUPER" ? "bg-violet-500 text-white" : "bg-white/10"}`}>⚡ SUPER • 5/sec</button>
        <button onClick={() => setSpeedMode("TURBO")} className={`flex-1 py-3 rounded-full font-black text-sm ${speedMode === "TURBO" ? "bg-fuchsia-500 text-white" : "bg-white/10"}`}>⚡⚡ TURBO • 10/sec</button>
      </div>
      <p className="font-bold mt-4 text-sm">DIFFERS DIGIT:</p>
      <div className="flex flex-wrap gap-2 mt-2">{["0","1","2","3","4","5","6","7","8","9"].map((d) => <button key={d} onClick={() => setDigit(d)} className={`w-10 h-10 rounded-full font-bold ${digit === d ? "bg-violet-500 text-white shadow-lg" : "bg-white/10"}`}>{d}</button>)}</div>
      <p className="font-bold mt-4 text-sm">STAKE / TRADE:</p>
      <div className="flex gap-2 mt-2">{[0.35, 0.5, 1, 2].map((s) => <button key={s} onClick={() => setSpeedStake(s)} className={`px-4 py-2.5 rounded-full font-bold text-sm ${speedStake === s ? "bg-white text-black" : "bg-white/10"}`}>${s}</button>)}</div>
      {accountType === "REAL" && !isRealConnected && <p className="text-xs font-bold text-red-400 mt-3 bg-red-500/10 p-3 rounded-xl">REAL is $0.00 — Connect Deriv or switch to DEMO.</p>}
      <div className="flex gap-2 mt-4">
        <button onClick={() => { if (accountType === "REAL" && derivBalance === null) return alert("Connect Deriv Real first or switch to DEMO"); setSpeedRunning(!speedRunning); }} className={`flex-1 py-4 rounded-2xl font-black ${speedRunning ? "bg-red-600" : "bg-gradient-to-r from-violet-500 to-fuchsia-500"}`}>{speedRunning ? "■ STOP" : "▶ START SUPER SPEED"}</button>
        <button onClick={() => { setSpeedRunning(false); setSpeedProfit(0); setSpeedTrades(0); setSpeedWins(0); setSpeedLog([]); }} className="px-5 py-4 rounded-2xl font-bold bg-white/10">Reset</button>
      </div>
      <div className="mt-4"><p className="font-bold text-sm mb-2">Live Log:</p>{speedLog.length === 0 ? <p className="text-xs text-gray-500 bg-white/[0.05] p-3 rounded-xl">No trades yet. Tap START.</p> : speedLog.map((l, i) => <p key={i} className="text-xs font-bold bg-white/[0.05] p-2.5 rounded-xl mb-1.5">{l}</p>)}</div>
      <p className="text-center text-[11px] text-gray-500 mt-4">⚠️ Super Speed burns balance fast — start $0.35 on DEMO.</p>
    </div>
  );

  if (screen === "manual") return (
    <div className="min-h-screen bg-[#060913] text-white p-4 flex flex-col">
      <button onClick={() => setScreen(user ? "dashboard" : "home")} className="text-left font-bold text-gray-300">← Back</button>
      <h2 className="text-2xl font-black mt-2">Manual Trading — {accountType}</h2>
      <div className="rounded-[24px] bg-white/[0.06] border border-white/10 p-5 mt-4"><p className="text-3xl font-black">${price.toFixed(2)}</p><p className="text-sm text-gray-400 mt-1">Balance ${showBalance.toFixed(2)} | Profit ${profit.toFixed(2)}</p>{accountType === "REAL" && !isRealConnected && <p className="text-xs font-bold text-red-400 mt-2">REAL is $0.00 — Connect Deriv first</p>}</div>
      <p className="font-bold mt-5 text-sm tracking-wide">CHOOSE DIGIT</p>
      <div className="flex flex-wrap gap-2 mt-2">{["0","1","2","3","4","5","6","7","8","9"].map((d) => <button key={d} onClick={() => setDigit(d)} className={`w-11 h-11 rounded-full font-bold ${digit === d ? "bg-amber-400 text-black shadow-lg" : "bg-white/10"}`}>{d}</button>)}</div>
      <p className="font-bold mt-5 text-sm tracking-wide">STAKE</p>
      <div className="flex gap-2 mt-2">{[0.35, 1, 5].map((s) => <button key={s} onClick={() => setStake(s)} className={`px-5 py-2.5 rounded-full font-bold text-sm ${stake === s ? "bg-white text-black" : "bg-white/10"}`}>${s}</button>)}</div>
      {result && <p className="text-center font-bold mt-4 p-3 rounded-xl bg-white/10">{result}</p>}
      <div className="flex gap-2 mt-auto pt-4"><button onClick={() => buy("Matches")} className="flex-1 bg-emerald-500 py-4 rounded-2xl font-black">MATCHES {digit}</button><button onClick={() => buy("Differs")} className="flex-1 bg-red-500 py-4 rounded-2xl font-black">DIFFERS {digit}</button></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#060913] text-white p-4 flex flex-col">
      <button onClick={() => setScreen("dashboard")} className="text-left font-bold text-gray-300">← Back</button>
      <h2 className="text-2xl font-black mt-2">Bot Trading — {accountType}</h2>
      <div className="rounded-[24px] bg-white/[0.06] border border-white/10 p-5 mt-4"><p className="text-3xl font-black">${price.toFixed(2)}</p><p className="text-sm text-gray-400 mt-1">Balance ${showBalance.toFixed(2)} | Bot Profit ${botProfit.toFixed(2)}</p></div>
      <div className="flex border border-white/10 rounded-2xl overflow-hidden mt-6 bg-white/[0.06]">
        <button onClick={() => setRunning(!running)} className={`px-6 py-4 font-black text-white ${running ? "bg-red-600" : "bg-red-400"}`}>{running ? "■ Stop" : "▶ Run"}</button>
        <div className="flex-1 flex items-center justify-center font-bold text-sm">{running ? `Bot Running ${accountType}...` : "Bot Stopped"}</div>
      </div>
    </div>
  );
}
