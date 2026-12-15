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
  // NEW TRADE TYPES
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

  // NEW: ALL TRADE TYPES IN ONE BUY
  const buy = (type: string) => {
    if (accountType === "REAL" && derivBalance === null) return alert("REAL is $0.00 — Connect Deriv Real first. Tap REAL button to go back to DEMO.");
    const last = Math.floor(price) % 10;
    let win = false;
    let label = "";
    if (tradeType === "DIGITS") {
      win = type === "Matches" ? last === parseInt(digit) : last !== parseInt(digit);
      label = `${type} ${digit} • Digit ${last}`;
    } else if (tradeType === "RISEFALL") {
      win = type === "Rise" ? price > prevPrice : price < prevPrice;
      label = `${type} • $${prevPrice.toFixed(2)} → $${price.toFixed(2)}`;
    } else if (tradeType === "OVERUNDER") {
      win = type === "Over" ? last > parseInt(digit) : last < parseInt(digit);
      label = `${type} ${digit} • Digit ${last}`;
    } else if (tradeType === "EVENODD") {
      const isEven = last % 2 === 0;
      win = type === "Even" ? isEven : !isEven;
      label = `${type} • Digit ${last}`;
    }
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

  // ONE TOGGLE BUTTON - TAP TO SWITCH
  const AccountToggle = () => (
    <button onClick={toggleAccount} className={`shrink-0 px-4 py-2 rounded-full font-black text-sm shadow-lg whitespace-nowrap ${accountType === "DEMO" ? "bg-amber-400 text-black" : "bg-red-500 text-white"}`}>
      {accountType} ⇄ Tap to switch
    </button>
  );

  const Nav = ({ active }: any) => (
    <div className="hidden md:flex flex-col w-[240px] shrink-0 bg-[#0B0F1E] border-r border-white/10 min-h-screen p-5 sticky top-0 h-screen">
      <div className="flex items-center gap-2 mb-8"><div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center font-black text-black text-xl">K</div><div><p className="font-black tracking-tight leading-none">KIRIMI<span className="text-amber-400">TRADERS</span></p><p className="text-[10px] text-gray-500 tracking-widest mt-1">WEB APP • DERIV</p></div></div>
      {[["dashboard", "🏠 Dashboard"],["manual", "📈 Manual Trading"],["bot", "🤖 Bot Trading"],["speedbot", "⚡⚡ Super SpeedBot"]].map(([s, label]: any) => (
        <button key={s} onClick={() => setScreen(s)} className={`text-left p-3.5 rounded-xl mb-2 text-sm ${active === s ? "bg-amber-400 text-black font-black" : "hover:bg-white/5 text-gray-300"}`}>{label}</button>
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
    <div className="flex items-center justify-between gap-2 px-4 md:px-8 py-4 border-b border-white/10 bg-[#060913]/90 backdrop-blur sticky top-0 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <div className="md:hidden w-9 h-9 rounded-xl bg-amber-400 text-black font-black flex items-center justify-center shrink-0">K</div>
        <div className="min-w-0"><h1 className="font-black text-lg md:text-2xl leading-none truncate">{title}</h1><p className="text-[11px] text-gray-400 mt-1 hidden sm:block">XAU/USD ${price.toFixed(2)} • Last digit {Math.floor(price) % 10}</p></div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <div className="hidden sm:flex items-center gap-2 bg-white/[0.06] border border-white/10 rounded-full px-3 py-2"><span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /><span className="text-xs font-bold">${price.toFixed(2)}</span></div>
        <AccountToggle />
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
      <div className="max-w-[1200px] mx-auto px-5 md:px-8 py-5 flex justify-between items-center gap-3"><div className="flex items-center gap-2"><div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center font-black text-black text-xl">K</div><span className="font-black tracking-tight text-lg">KIRIMI<span className="text-amber-400">TRADERS</span></span></div><div className="flex gap-2 shrink-0"><button onClick={() => setScreen("manual")} className="hidden md:block px-4 py-2 rounded-full font-bold text-sm bg-white/10">Demo</button><button onClick={() => setScreen("auth")} className="px-4 py-2.5 rounded-full font-black text-sm bg-amber-400 text-black">Log in →</button></div></div>
      <div className="max-w-[1200px] mx-auto px-5 md:px-8 grid md:grid-cols-2 gap-8 items-center py-8 md:py-16">
        <div><span className="text-[11px] tracking-[0.25em] text-amber-400 font-bold">PREMIUM TRADING • DERIV • WEB APP</span><h1 className="text-[42px] md:text-[64px] leading-[0.95] font-black mt-4">Trade Smart.<br /><span className="bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent">Trade With Kirimi.</span></h1><p className="text-gray-400 mt-4 text-[15px] md:text-lg leading-relaxed">Rise/Fall • Over/Under • Even/Odd • Digits • Super SpeedBot. Real + Demo.</p><div className="flex gap-3 mt-6"><button onClick={() => setScreen("auth")} className="bg-amber-400 text-black px-6 py-3.5 rounded-full font-black">Start Trading →</button><button onClick={() => setScreen("manual")} className="bg-white/10 px-6 py-3.5 rounded-full font-bold">Try Demo</button></div></div>
        <div className="bg-white/[0.05] border border-white/10 rounded-[28px] p-5 md:p-6 shadow-2xl">
          <div className="flex justify-between"><span className="text-xs text-gray-400 font-bold tracking-widest">XAU / USD • LIVE</span><span className="text-xs text-emerald-400 font-bold">▲ +0.42%</span></div>
          <p className="text-5xl font-black mt-3 tracking-tight">${price.toFixed(2)}</p>
          <p className="text-xs font-bold text-gray-300 mt-5">Connect Deriv with API Token</p>
         
