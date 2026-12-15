"use client";
import { useState, useEffect, useRef } from "react";
const DERIV_APP_ID = "1089";

export default function App() {
  const [screen, setScreen] = useState("home");
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [price, setPrice] = useState(2132.36);
  const [realPrice, setRealPrice] = useState<number | null>(null);
  const [priceHist, setPriceHist] = useState<number[]>([2132,2132.4,2132.1,2132.6,2132.3,2132.8,2132.5,2132.9,2132.4,2132.7,2133,2132.6,2133.1,2132.8,2133.3,2132.9,2133.4,2133,2133.5,2133.2]);
  const [digit, setDigit] = useState("5");
  const [stake, setStake] = useState(1);
  const [stakeInput, setStakeInput] = useState("1");
  const [speedStake, setSpeedStake] = useState(0.35);
  const [speedStakeInput, setSpeedStakeInput] = useState("0.35");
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
  const [speedLog, setSpeedLog] = useState<string[]>([]);
  const [speedMode, setSpeedMode] = useState("SUPER");
  const [tradeType, setTradeType] = useState("DIGITS");
  const [prevPrice, setPrevPrice] = useState(2132.36);
  const [digitCounts, setDigitCounts] = useState<number[]>([10,10,10,10,10,10,10,10,10,10]);
  const [symbol, setSymbol] = useState("R_75");
  const [duration, setDuration] = useState(5);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [activeAccount, setActiveAccount] = useState<any>(null);
  const [tradeHistory, setTradeHistory] = useState<any[]>([]);
  const wsDeriv = useRef<any>(null);

  const displayPrice = realPrice !== null && isAuthorized ? realPrice : price;

  // TYPE STAKE - sync input <-> stake
  const setCustomStake = (v: string) => {
    setStakeInput(v);
    const n = parseFloat(v);
    if (!isNaN(n) && n > 0) setStake(n);
  };
  const setCustomSpeedStake = (v: string) => {
    setSpeedStakeInput(v);
    const n = parseFloat(v);
    if (!isNaN(n) && n > 0) setSpeedStake(n);
  };
  const pickStake = (s: number) => { setStake(s); setStakeInput(String(s)); };
  const pickSpeedStake = (s: number) => { setSpeedStake(s); setSpeedStakeInput(String(s)); };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const parsed: any[] = []; let i = 1;
    while (params.has(`acct${i}`) && params.has(`token${i}`)) { parsed.push({ acct: params.get(`acct${i}`) || "", token: params.get(`token${i}`) || "", cur: params.get(`cur${i}`) || "USD" }); i++; }
    if (parsed.length > 0) { setAccounts(parsed); setActiveAccount(parsed[0]); localStorage.setItem("deriv_accounts", JSON.stringify(parsed)); window.history.replaceState({}, document.title, window.location.pathname); }
    else {
      const saved = localStorage.getItem("deriv_accounts");
      if (saved) { const p = JSON.parse(saved); setAccounts(p); setActiveAccount(p[0]); }
      const st = localStorage.getItem("kirimi_deriv_token");
      if (st) { setDerivToken(st); authorizeToken(st); }
    }
    const su = localStorage.getItem("kirimi_user");
    if (su) { setUser(JSON.parse(su)); setScreen("dashboard"); }
  }, []);

  useEffect(() => {
    if (isAuthorized) return;
    const id = setInterval(() => setPrice((p) => { setPrevPrice(p); const np = +(p + (Math.random() - 0.48) * 1.2).toFixed(2); setPriceHist((h) => [...h.slice(-29), np]); return np; }), 1000);
    return () => clearInterval(id);
  }, [isAuthorized]);

  useEffect(() => {
    const last = Math.floor(displayPrice) % 10;
    setDigitCounts((c) => { const n = [...c]; n[last] += 1; return n; });
    if (isAuthorized) setPriceHist((h) => [...h.slice(-29), displayPrice]);
  }, [displayPrice]);

  const totalDigits = digitCounts.reduce((a,b) => a+b, 0);
  const digitPct = digitCounts.map((c) => Math.round((c/totalDigits)*100));
  const maxPct = Math.max(...digitPct);
  const minPct = Math.min(...digitPct);

  useEffect(() => {
    const socket = new WebSocket(`wss://ws.derivws.com/websockets/v3?app_id=${DERIV_APP_ID}`);
    wsDeriv.current = socket;
    socket.onopen = () => { setConnectMsg("Connected to Deriv API"); socket.send(JSON.stringify({ ticks: symbol, subscribe: 1 })); const tok = activeAccount?.token || derivToken; if (tok) socket.send(JSON.stringify({ authorize: tok })); };
    socket.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.error) { setConnectMsg("Error: " + data.error.message); return; }
      if (data.msg_type === "authorize") { setIsAuthorized(true); setDerivBalance(data.authorize.balance); setDerivLogin(data.authorize.loginid); setAccountType(data.authorize.loginid.startsWith("VR") ? "DEMO" : "REAL"); setConnectMsg(`Logged in as ${data.authorize.loginid}`); socket.send(JSON.stringify({ balance: 1, subscribe: 1 })); }
      if (data.msg_type === "balance") setDerivBalance(data.balance.balance);
      if (data.msg_type === "tick") { setRealPrice(data.tick.quote); setPrevPrice(displayPrice); }
      if (data.msg_type === "buy") { setConnectMsg(`Trade Executed! ${data.buy.contract_id}`); setTradeHistory((prev) => [{ id: data.buy.contract_id, shortcode: data.buy.shortcode, price: data.buy.buy_price, time: new Date().toLocaleTimeString() }, ...prev]); }
    };
    socket.onclose = () => setIsAuthorized(false);
    return () => socket.close();
  }, [activeAccount, symbol]);

  const authorizeToken = (token: string) => {
    setConnectMsg("Connecting...");
    if (wsDeriv.current && wsDeriv.current.readyState === 1) wsDeriv.current.send(JSON.stringify({ authorize: token }));
    else { const s = new WebSocket(`wss://ws.derivws.com/websockets/v3?app_id=${DERIV_APP_ID}`); wsDeriv.current = s; s.onopen = () => { s.send(JSON.stringify({ authorize: token })); s.send(JSON.stringify({ ticks: symbol, subscribe: 1 })); }; s.onmessage = (e) => { const data = JSON.parse(e.data); if (data.msg_type === "authorize") { setIsAuthorized(true); setDerivBalance(data.authorize.balance); setDerivLogin(data.authorize.loginid); setAccountType(data.authorize.loginid.startsWith("VR") ? "DEMO" : "REAL"); setConnectMsg(`Connected! ${data.authorize.loginid}`); s.send(JSON.stringify({ balance: 1, subscribe: 1 })); } if (data.msg_type === "balance") setDerivBalance(data.balance.balance); if (data.msg_type === "tick") setRealPrice(data.tick.quote); }; }
  };
  const loginWithToken = () => { const t = tokenInput.trim(); if (!t) return alert("Paste Deriv API Token"); localStorage.setItem("kirimi_deriv_token", t); setDerivToken(t); authorizeToken(t); setScreen("dashboard"); };
  const handleDerivLogin = () => { window.location.href = `https://oauth.deriv.com/oauth2/authorize?app_id=${DERIV_APP_ID}&l=EN&brand=deriv`; };
  const handleLogout = () => { localStorage.removeItem("deriv_accounts"); localStorage.removeItem("kirimi_deriv_token"); setAccounts([]); setActiveAccount(null); setIsAuthorized(false); setDerivBalance(null); setDerivLogin(""); setDerivToken(""); setConnectMsg("Logged out"); };

  useEffect(() => { if (!running) return; const id = setInterval(() => { const win = Math.random() > 0.45; const amt = win ? stake*0.85 : -stake; setBotProfit((p) => +(p+amt).toFixed(2)); if (accountType === "DEMO") setBalance((b) => +(b+amt).toFixed(2)); }, 3000); return () => clearInterval(id); }, [running, stake, accountType]);
  useEffect(() => { if (!speedRunning) return; const delay = speedMode === "TURBO" ? 100 : 200; const id = setInterval(() => { const last = Math.floor(Math.random()*10); const win = last !== parseInt(digit); const amt = win ? +(speedStake*0.85).toFixed(2) : -speedStake; setSpeedProfit((p) => +(p+amt).toFixed(2)); setSpeedTrades((t) => t+1); if (win) setSpeedWins((w) => w+1); if (accountType === "DEMO") setBalance((b) => +(b+amt).toFixed(2)); setSpeedLog((l) => [`${win ? "WIN" : "LOSS"} Digit ${last} ${amt>=0 ? "+" : ""}$${amt.toFixed(2)}`, ...l].slice(0,5)); }, delay); return () => clearInterval(id); }, [speedRunning, speedStake, digit, accountType, speedMode]);

  const signup = () => { if (!email || !pass) return alert("Enter email + password"); const u = { email, balance: 1000 }; localStorage.setItem("kirimi_user", JSON.stringify(u)); localStorage.setItem("kirimi_"+email, pass); setUser(u); alert("Welcome " + email); setScreen("dashboard"); };
  const login = () => { if (!email || !pass) return alert("Enter email + password"); const sp = localStorage.getItem("kirimi_"+email); if (sp === pass) { setUser({ email, balance: 1000 }); setScreen("dashboard"); } else alert("Wrong email or password. Try Sign Up."); };
  const logout = () => { localStorage.removeItem("kirimi_user"); setUser(null); setScreen("home"); };

  const buy = (type: string) => {
    if (!stake || stake <= 0) return alert("Type a stake first — e.g. 1, 2.50, 10");
    if (accountType === "REAL" && isAuthorized && wsDeriv.current) {
      let contract_type = "CALL"; let barrier = undefined;
      if (tradeType === "DIGITS") { contract_type = type === "Matches" ? "DIGITMATCH" : "DIGITDIFFER"; barrier = digit; }
      else if (tradeType === "RISEFALL") { contract_type = type === "Rise" ? "CALL" : "PUT"; }
      else if (tradeType === "OVERUNDER") { contract_type = type === "Over" ? "DIGITOVER" : "DIGITUNDER"; barrier = digit; }
      else if (tradeType === "EVENODD") { contract_type = type === "Even" ? "DIGITEVEN" : "DIGITODD"; }
      const req: any = { buy: 1, price: stake, parameters: { amount: stake, basis: "stake", contract_type, currency: activeAccount?.cur || "USD", duration, duration_unit: "t", symbol, barrier } };
      if (!barrier) delete req.parameters.barrier;
      wsDeriv.current.send(JSON.stringify(req)); setResult(`Placing REAL ${type} • $${stake} on ${symbol}...`); return;
    }
    if (accountType === "REAL" && !isAuthorized) return alert("Login with Deriv first for REAL. Tap DEMO pill to go DEMO.");
    const last = Math.floor(displayPrice) % 10; let win = false; let label = "";
    if (tradeType === "DIGITS") { win = type === "Matches" ? last === parseInt(digit) : last !== parseInt(digit); label = `${type} ${digit} • Digit ${last}`; }
    else if (tradeType === "RISEFALL") { win = type === "Rise" ? displayPrice > prevPrice : displayPrice < prevPrice; label = `${type} • $${prevPrice.toFixed(2)} → $${displayPrice.toFixed(2)}`; }
    else if (tradeType === "OVERUNDER") { win = type === "Over" ? last > parseInt(digit) : last < parseInt(digit); label = `${type} ${digit} • Digit ${last}`; }
    else if (tradeType === "EVENODD") { const isEven = last % 2 === 0; win = type === "Even" ? isEven : !isEven; label = `${type} • Digit ${last}`; }
    const amt = win ? stake*0.85 : -stake; setProfit((p) => +(p+amt).toFixed(2)); if (accountType === "DEMO") setBalance((b) => +(b+amt).toFixed(2)); setResult(win ? `WIN DEMO • ${label} +$${(stake*0.85).toFixed(2)}` : `LOSS DEMO • ${label} -$${stake.toFixed(2)}`);
  };
  const doDeposit = () => { const a = parseFloat(amount); if (!a || a <= 0) return alert("Enter amount"); if (accountType === "REAL") return alert("REAL: Deriv > Cashier > Deposit via M-Pesa."); if (!phone) return alert("Enter M-Pesa number"); setBalance((b) => b+a); alert(`Demo Deposit $${a}`); setModal(""); setAmount(""); setPhone(""); };
  const doWithdraw = () => { const a = parseFloat(amount); if (!a || a <= 0) return alert("Enter amount"); if (accountType === "REAL") return alert("REAL: Deriv > Cashier > Withdraw."); if (a > balance) return alert("Not enough balance"); if (!phone) return alert("Enter M-Pesa number"); setBalance((b) => b-a); alert(`Demo Withdraw $${a}`); setModal(""); setAmount(""); setPhone(""); };
  const showBalance = accountType === "REAL" ? (derivBalance ?? 0) : balance;

  const Chart = () => {
    const min = Math.min(...priceHist); const max = Math.max(...priceHist); const range = max - min || 1;
    const points = priceHist.map((p, i) => `${(i / (priceHist.length - 1)) * 300},${60 - ((p - min) / range) * 50}`).join(" ");
    const up = priceHist[priceHist.length - 1] >= priceHist[0];
    return (
      <div className="bg-black/30 rounded-2xl p-3 mt-3">
        <div className="flex justify-between"><p className="text-[11px] text-slate-400 font-bold">{symbol} • CHART • LIVE</p><p className={`text-[11px] font-bold ${up ? "text-emerald-400" : "text-red-400"}`}>{up ? "▲ Rising" : "▼ Falling"}</p></div>
        <svg viewBox="0 0 300 70" className="w-full h-[80px] mt-1"><polyline fill="none" stroke={up ? "#10b981" : "#ef4444"} strokeWidth="2.5" points={points} /><circle cx="300" cy={60 - ((priceHist[priceHist.length-1]-min)/range)*50} r="4" fill={up ? "#10b981" : "#ef4444"} /></svg>
        <div className="flex justify-between text-[10px] text-slate-500"><span>Low ${min.toFixed(2)}</span><span>Now ${displayPrice.toFixed(2)}</span><span>High ${max.toFixed(2)}</span></div>
      </div>
    );
  };

  const Page = ({ children }: any) => (
    <div className="bg-[#070B14] text-white w-full" style={{ minHeight: "100vh", touchAction: "pan-y" }}>
      <div className="max-w-[680px] mx-auto px-3 pb-[170px]">{children}</div>
    </div>
  );

  const AccountBar = () => (
    <div className="py-3">
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-xl bg-amber-400 text-black font-black flex items-center justify-center shrink-0">K</div>
        <div className="min-w-0 flex-1"><p className="font-bold text-[15px] leading-tight truncate">KIRIMI TRADERS</p><p className="text-[11px] text-slate-400 truncate">{derivLogin || "Demo • Real • Deriv"}</p></div>
      </div>
      <div className="flex gap-2 mt-3 bg-white/5 border border-white/10 rounded-full p-1.5">
        <button onClick={() => setAccountType("DEMO")} className={`flex-1 py-2.5 rounded-full text-sm font-bold ${accountType==="DEMO" ? "bg-amber-400 text-black" : "text-slate-300"}`}>DEMO • Practice</button>
        <button onClick={() => { setAccountType("REAL"); if (!isAuthorized) alert("REAL needs Deriv login."); }} className={`flex-1 py-2.5 rounded-full text-sm font-bold ${accountType==="REAL" ? "bg-red-500 text-white" : "text-slate-300"}`}>REAL • Live</button>
      </div>
      <div className="flex justify-between items-center mt-2 px-1"><span className="text-xs text-slate-400">Balance:</span><span className="text-sm font-bold">${showBalance.toFixed(2)} USD • {accountType}</span></div>
      <p className="text-xs font-bold mt-3 mb-1.5">MARKETS TO TRADE — Tap one:</p>
      <div className="flex gap-2">
        {["R_10","R_25","R_50","R_75","R_100","1HZ100V"].map((s) => (
          <button key={s} onClick={() => setSymbol(s)} className={`px-3 py-2.5 rounded-full text-xs font-bold whitespace-nowrap ${symbol===s ? "bg-white text-black" : "bg-white/10 text-white"}`}>{s === "1HZ100V" ? "V100(1s)" : s}</button>
        ))}
      </div>
      <p className="text-[11px] text-slate-400 mt-1.5">Now: <b className="text-white">{symbol}</b> • ${displayPrice.toFixed(2)} • {isAuthorized ? "REAL LIVE" : "DEMO"}</p>
    </div>
  );

  const BottomNav = () => (
    <div className="fixed bottom-0 left-0 right-0 z-30 bg-[#0B101F] border-t border-white/10">
      <div className="max-w-[680px] mx-auto flex justify-around py-2 px-1">
        {[["dashboard","Home","🏠"],["manual","Manual","📈"],["bot","Bot","🤖"],["speedbot","Speed","⚡"]].map(([s,label,icon]:any) => (
          <button key={s} onClick={() => setScreen(s)} className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold ${screen===s ? "text-amber-400 bg-amber-400/10" : "text-slate-400"}`}><span className="text-lg">{icon}</span>{label}</button>
        ))}
      </div>
    </div>
  );

  const DigitGrid = () => (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-3">
      <div className="flex justify-between"><p className="text-sm font-bold">Digits • %</p><p className="text-[11px] text-slate-400">{totalDigits} ticks</p></div>
      <div className="grid grid-cols-5 gap-1.5 mt-2">
        {["0","1","2","3","4","5","6","7","8","9"].map((d) => {
          const di = parseInt(d); const p = digitPct[di];
          return <button key={d} onClick={() => setDigit(d)} className={`rounded-xl py-2 px-1 text-center border ${digit===d ? "border-amber-400 border-2" : "border-transparent"} ${p===maxPct ? "bg-emerald-500 text-white" : p===minPct ? "bg-red-500 text-white" : "bg-white/10"}`}><p className="font-bold leading-none">{d}</p><p className="text-[11px] font-bold mt-1">{p}%</p></button>;
        })}
      </div>
      <p className="text-xs text-slate-400 mt-2">Most: <b className="text-emerald-400">{digitPct.indexOf(maxPct)} • {maxPct}%</b> • Least: <b className="text-red-400">{digitPct.indexOf(minPct)} • {minPct}%</b></p>
    </div>
  );

  // CUSTOM STAKE INPUT - Manual
  const StakeBox = () => (
    <div className="bg-white/5 border border-white/10 rounded-3xl p-4">
      <p className="text-sm font-bold">Stake — Type any amount you want</p>
      <div className="flex items-center gap-2 mt-3">
        <span className="text-2xl font-bold text-amber-400">$</span>
        <input value={stakeInput} onChange={(e) => setCustomStake(e.target.value)} inputMode="decimal" type="number" step="0.01" min="0.35" placeholder="Type stake e.g. 2.50" className="flex-1 bg-black/40 border-2 border-amber-400/50 rounded-2xl px-4 py-3.5 text-2xl font-bold text-white outline-none w-full" />
      </div>
      <p className="text-[11px] text-slate-400 mt-1.5">You typed: <b className="text-white">${stake.toFixed(2)}</b> • Win = +${(stake*0.85).toFixed(2)} • Loss = -${stake.toFixed(2)} • Min $0.35</p>
      <p className="text-xs text-slate-400 mt-2">Quick pick:</p>
      <div className="flex gap-2 mt-1.5">{[0.35, 1, 2, 5, 10, 50].map((s) => <button key={s} onClick={() => pickStake(s)} className={`flex-1 py-2.5 rounded-full font-bold text-xs ${stake===s ? "bg-white text-black" : "bg-white/10"}`}>${s}</button>)}</div>
    </div>
  );

  // CUSTOM STAKE INPUT - SpeedBot
  const SpeedStakeBox = () => (
    <div>
      <p className="text-sm font-bold mb-2">Stake — Type any amount</p>
      <div className="flex items-center gap-2">
        <span className="text-2xl font-bold text-violet-400">$</span>
        <input value={speedStakeInput} onChange={(e) => setCustomSpeedStake(e.target.value)} inputMode="decimal" type="number" step="0.01" min="0.35" placeholder="Type stake e.g. 3.50" className="flex-1 bg-black/40 border-2 border-violet-400/50 rounded-2xl px-4 py-3.5 text-2xl font-bold text-white outline-none w-full" />
      </div>
      <p className="text-[11px] text-slate-400 mt-1.5">SpeedBot stake: <b className="text-white">${speedStake.toFixed(2)}</b> • Win = +${(speedStake*0.85).toFixed(2)}</p>
      <div className="flex gap-2 mt-2">{[0.35, 0.5, 1, 2, 5, 10].map((s) => <button key={s} onClick={() => pickSpeedStake(s)} className={`flex-1 py-2.5 rounded-full font-bold text-xs ${speedStake===s ? "bg-white text-black" : "bg-white/10"}`}>${s}</button>)}</div>
    </div>
  );

  const TradeButtons = () => (
    <div className="grid grid-cols-2 gap-2 mt-3">
      {tradeType === "DIGITS" && <><button onClick={() => buy("Matches")} className="bg-emerald-500 py-4 rounded-2xl font-bold text-sm">MATCHES {digit} • ${stake}</button><button onClick={() => buy("Differs
