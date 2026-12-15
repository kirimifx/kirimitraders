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
  const [connectMsg, setConnectMsg] = useState("Connecting to Deriv LIVE...");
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
  const [symbol, setSymbol] = useState("R_75");
  const [duration, setDuration] = useState(5);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [activeAccount, setActiveAccount] = useState<any>(null);
  const [tradeHistory, setTradeHistory] = useState<any[]>([]);
  const [tickCount, setTickCount] = useState(0);
  const [lastTickTime, setLastTickTime] = useState("");
  const wsDeriv = useRef<any>(null);

  const displayPrice = realPrice !== null ? realPrice : price;
  const isLive = realPrice !== null && tickCount > 0;
  const changeStake = (d: number) => { const n = Math.max(0.35, +(stake + d).toFixed(2)); setStake(n); setStakeInput(String(n)); };
  const changeSpeedStake = (d: number) => { const n = Math.max(0.35, +(speedStake + d).toFixed(2)); setSpeedStake(n); setSpeedStakeInput(String(n)); };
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
      if (st) { setDerivToken(st); }
    }
    const su = localStorage.getItem("kirimi_user");
    if (su) { setUser(JSON.parse(su)); setScreen("dashboard"); }
  }, []);

  useEffect(() => {
    if (isLive) return;
    const id = setInterval(() => setPrice((p) => { setPrevPrice(p); const np = +(p + (Math.random() - 0.48) * 1.2).toFixed(2); setPriceHist((h) => [...h.slice(-29), np]); return np; }), 1000);
    return () => clearInterval(id);
  }, [isLive]);

  useEffect(() => {
    const last = Math.floor(displayPrice) % 10;
    setDigitCounts((c) => { const n = [...c]; n[last] += 1; return n; });
    setPriceHist((h) => [...h.slice(-29), displayPrice]);
  }, [displayPrice]);

  const totalDigits = digitCounts.reduce((a,b) => a+b, 0);
  const digitPct = digitCounts.map((c) => Math.round((c/totalDigits)*100));
  const maxPct = Math.max(...digitPct);
  const minPct = Math.min(...digitPct);

  // LIVE SOCKET - single socket, reconnects if no tick in 5s
  useEffect(() => {
    let closed = false;
    let reconnectTimer: any = null;
    const connect = () => {
      if (closed) return;
      setConnectMsg(`Connecting LIVE ${symbol}...`);
      const socket = new WebSocket(`wss://ws.derivws.com/websockets/v3?app_id=${DERIV_APP_ID}`);
      wsDeriv.current = socket;
      socket.onopen = () => {
        setConnectMsg(`Connected - waiting for ${symbol} tick...`);
        socket.send(JSON.stringify({ ticks: symbol, subscribe: 1 }));
        const tok = localStorage.getItem("kirimi_deriv_token");
        const savedAcc = localStorage.getItem("deriv_accounts");
        if (tok) socket.send(JSON.stringify({ authorize: tok }));
        else if (savedAcc) { try { const p = JSON.parse(savedAcc); if (p[0]?.token) socket.send(JSON.stringify({ authorize: p[0].token })); } catch {} }
      };
      socket.onmessage = (e) => {
        const data = JSON.parse(e.data);
        if (data.error) { setConnectMsg("Deriv Error: " + data.error.message + " - code " + data.error.code); return; }
        if (data.msg_type === "authorize") { setIsAuthorized(true); setDerivBalance(data.authorize.balance); setDerivLogin(data.authorize.loginid); setAccountType(data.authorize.loginid.startsWith("VR") ? "DEMO" : "REAL"); setConnectMsg(`Logged in ${data.authorize.loginid} - LIVE`); socket.send(JSON.stringify({ balance: 1, subscribe: 1 })); }
        if (data.msg_type === "balance") setDerivBalance(data.balance.balance);
        if (data.msg_type === "tick") {
          setRealPrice(data.tick.quote);
          setPrevPrice((prev) => prev);
          setTickCount((c) => c + 1);
          setLastTickTime(new Date().toLocaleTimeString());
          setConnectMsg(`LIVE ${symbol} • ${data.tick.quote} • tick #${tickCount + 1}`);
        }
        if (data.msg_type === "buy") { setConnectMsg(`Trade Executed! ${data.buy.contract_id}`); setTradeHistory((prev) => [{ id: data.buy.contract_id, shortcode: data.buy.shortcode, price: data.buy.buy_price, time: new Date().toLocaleTimeString() }, ...prev]); }
      };
      socket.onerror = () => { setConnectMsg("WebSocket ERROR - Deriv blocked / no internet - retrying..."); };
      socket.onclose = () => { if (!closed) { setConnectMsg("Disconnected - reconnecting in 3s..."); reconnectTimer = setTimeout(connect, 3000); } };
    };
    connect();
    return () => { closed = true; if (reconnectTimer) clearTimeout(reconnectTimer); try { wsDeriv.current?.close(); } catch {} };
  }, [symbol]);

  const authorizeToken = (token: string) => {
    setConnectMsg("Authorizing token...");
    if (wsDeriv.current && wsDeriv.current.readyState === 1) wsDeriv.current.send(JSON.stringify({ authorize: token }));
    else setConnectMsg("Socket not ready, wait 2s and try again");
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
    if (!stake || stake <= 0) return alert("Pick a stake first");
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
      <div className="bg-black/30 rounded-2xl p-3 mt-3 w-full box-border overflow-hidden">
        <div className="flex justify-between"><p className="text-[11px] text-slate-400 font-bold">{symbol} • CHART • {isLive ? "LIVE DERIV" : "CONNECTING..."}</p><p className={`text-[11px] font-bold ${up ? "text-emerald-400" : "text-red-400"}`}>{up ? "▲ Rising" : "▼ Falling"}</p></div>
        <svg viewBox="0 0 300 70" className="w-full h-[80px] mt-1"><polyline fill="none" stroke={up ? "#10b981" : "#ef4444"} strokeWidth="2.5" points={points} /><circle cx="300" cy={60 - ((priceHist[priceHist.length-1]-min)/range)*50} r="4" fill={up ? "#10b981" : "#ef4444"} /></svg>
        <div className="flex justify-between text-[10px] text-slate-500"><span>Low ${min.toFixed(2)}</span><span>Now ${displayPrice.toFixed(2)} {isLive ? "• LIVE" : "• DEMO"}</span><span>High ${max.toFixed(2)}</span></div>
      </div>
    );
  };

  const Page = ({ children }: any) => (
    <div className="bg-[#070B14] text-white w-full box-border" style={{ minHeight: "100vh", overflowY: "auto", overflowX: "hidden", touchAction: "pan-y", maxWidth: "100vw", width: "100vw", marginLeft: "0", paddingLeft: "0" }}>
      <style>{`html,body{overflow-y:auto !important;overflow-x:hidden !important;height:auto !important;width:100vw !important;max-width:100vw !important;margin:0 !important;padding:0 !important;} *,*::before,*::after{box-sizing:border-box !important;max-width:100vw !important;} main,div[class*="Template"],div[class*="template"],aside,nav{margin-left:0 !important;padding-left:0 !important;max-width:100vw !important;}`}</style>
      <div className="w-full mx-auto px-2 pb-[180px] box-border" style={{ maxWidth: "100vw" }}>{children}</div>
    </div>
  );

  const LiveBanner = () => (
    <div className={`w-full rounded-2xl p-3 mt-2 box-border ${isLive ? "bg-emerald-500/15 border border-emerald-400/30" : "bg-red-500/15 border border-red-400/30"}`}>
      <p className={`text-xs font-bold ${isLive ? "text-emerald-300" : "text-red-300"}`}>{isLive ? `● LIVE • ${symbol} $${displayPrice.toFixed(2)}` : `○ NOT LIVE • Using demo price $${displayPrice.toFixed(2)}`}</p>
      <p className="text-[11px] text-slate-300 mt-1">Ticks received: <b className="text-white">{tickCount}</b> {lastTickTime ? `• Last tick ${lastTickTime}` : ""}</p>
      <p className="text-[11px] text-slate-400 mt-0.5 break-words">{connectMsg}</p>
      <p className="text-[11px] text-slate-400">Digits % is from {isLive ? "LIVE ticks" : "demo ticks"} — when ticks start, Digits % will move with live price.</p>
    </div>
  );

  const LoginBar = () => (
    <div className="w-full box-border mt-3">
      <LiveBanner />
      {isAuthorized || user ? (
        <div className="flex flex-wrap gap-2 w-full mt-2">
          <button onClick={() => setScreen("auth")} className="flex-1 min-w-[120px] bg-amber-400 text-black py-3 rounded-full font-bold text-sm">Login / Switch Account</button>
          <button onClick={() => setScreen("auth")} className="flex-1 min-w-[120px] bg-white/10 py-3 rounded-full font-semibold text-sm">Sign Up New</button>
          <button onClick={() => { logout(); setScreen("auth"); }} className="px-4 py-3 rounded-full font-semibold text-sm bg-white/5">Log Out</button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 w-full mt-2">
          <button onClick={() => setScreen("auth")} className="flex-1 min-w-[120px] bg-amber-400 text-black py-3 rounded-full font-bold text-sm">Log In</button>
          <button onClick={() => setScreen("auth")} className="flex-1 min-w-[120px] bg-white py-3 rounded-full font-bold text-sm text-black">Sign Up</button>
        </div>
      )}
      <div className="flex flex-wrap gap-2 w-full mt-2">
        <button onClick={handleDerivLogin} className="flex-1 min-w-[140px] bg-[#FF444F] py-3 rounded-full font-bold text-sm">Login with Deriv → Real</button>
        {!isAuthorized && <button onClick={() => setScreen("auth")} className="px-4 py-3 rounded-full font-semibold text-xs bg-white/10">Connect Token</button>}
      </div>
      {isAuthorized ? <p className="text-[11px] text-emerald-400 font-bold mt-1.5">● Logged in Deriv: {derivLogin}</p> : user ? <p className="text-[11px] text-slate-400 mt-1.5">Logged in Demo as: {user.email} • Price {isLive ? "LIVE" : "DEMO"}</p> : <p className="text-[11px] text-slate-400 mt-1.5">Not logged in — Price {isLive ? "LIVE" : "DEMO"}, trades are DEMO</p>}
    </div>
  );

  const AccountBar = () => (
    <div className="py-3 w-full box-border" style={{ minWidth: 0 }}>
      <div className="flex items-center gap-2 w-full">
        <div className="w-9 h-9 rounded-xl bg-amber-400 text-black font-black flex items-center justify-center shrink-0">K</div>
        <div className="min-w-0 flex-1"><p className="font-bold text-[15px] leading-tight truncate">KIRIMI TRADERS</p><p className="text-[11px] text-slate-400 truncate">{derivLogin || user?.email || "Demo • Real • Deriv"}</p></div>
        <button onClick={() => setScreen("auth")} className="shrink-0 bg-amber-400 text-black px-3 py-2 rounded-full text-xs font-bold">Log In</button>
      </div>
      <LoginBar />
      <div className="flex gap-2 mt-3 bg-white/5 border border-white/10 rounded-full p-1.5 w-full box-border">
        <button onClick={() => setAccountType("DEMO")} className={`flex-1 min-w-0 py-2.5 rounded-full text-sm font-bold ${accountType==="DEMO" ? "bg-amber-400 text-black" : "text-slate-300"}`}>DEMO • Practice</button>
        <button onClick={() => { setAccountType("REAL"); if (!isAuthorized) alert("REAL needs Deriv login. Tap Login with Deriv below."); }} className={`flex-1 min-w-0 py-2.5 rounded-full text-sm font-bold ${accountType==="REAL" ? "bg-red-500 text-white" : "text-slate-300"}`}>REAL • Live</button>
      </div>
      <div className="flex justify-between items-center mt-2 px-1"><span className="text-xs text-slate-400">Balance:</span><span className="text-sm font-bold">${showBalance.toFixed(2)} USD {isAuthorized ? "• LIVE" : "• DEMO"}</span></div>
      <p className="text-xs font-bold mt-3 mb-1.5">MARKETS TO TRADE — Tap one:</p>
      <div className="flex flex-wrap gap-1.5 w-full">
        {["R_10","R_25","R_50","R_75","R_100","1HZ100V"].map((s) => (
          <button key={s} onClick={() => setSymbol(s)} className={`px-2.5 py-2.5 rounded-full text-xs font-bold whitespace-nowrap ${symbol===s ? "bg-white text-black" : "bg-white/10 text-white"}`}>{s === "1HZ100V" ? "V100(1s)" : s}</button>
        ))}
      </div>
      <p className="text-[11px] text-slate-400 mt-1.5">Now trading: <b className="text-white">{symbol}</b> • Price ${displayPrice.toFixed(2)} • {isLive ? "LIVE DERIV ticks" : "Connecting..."}</p>
    </div>
  );

  const BottomNav = () => (
    <div className="fixed bottom-0 left-0 right-0 z-30 bg-[#0B101F] border-t border-white/10 w-full" style={{ maxWidth: "100vw" }}>
      <div className="w-full mx-auto flex justify-around py-2 px-1 box-border" style={{ maxWidth: "100vw" }}>
        {[["dashboard","Home","🏠"],["manual","Manual","📈"],["bot","Bot","🤖"],["speedbot","Speed","⚡"],["auth","Login","👤"]].map(([s,label,icon]:any) => (
          <button key={s} onClick={() => setScreen(s)} className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[11px] font-semibold min-w-0 ${screen===s ? "text-amber-400 bg-amber-400/10" : "text-slate-400"}`}><span className="text-lg">{icon}</span>{label}</button>
        ))}
      </div>
    </div>
  );

  const DigitGrid = () => (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-2 w-full box-border" style={{ minWidth: 0 }}>
      <div className="flex justify-between"><p className="text-sm font-bold">Digits • % {isLive ? "• LIVE" : "• DEMO"}</p><p className="text-[11px] text-slate-400">{totalDigits} ticks • Live ticks {tickCount}</p></div>
      <div className="grid grid-cols-5 gap-1 mt-2 w-full" style={{ minWidth: 0 }}>
        {["0","1","2","3","4","5","6","7","8","9"].map((d) => {
          const di = parseInt(d); const p = digitPct[di];
          return <button key={d} onClick={() => setDigit(d)} style={{ minWidth: 0 }} className={`rounded-lg py-2 px-0 text-center border overflow-hidden ${digit===d ? "border-amber-400 border-2" : "border-transparent"} ${p===maxPct ? "bg-emerald-500 text-white" : p===minPct ? "bg-red-500 text-white" : "bg-white/10"}`}><p className="font-bold leading-none text-sm">{d}</p><p className="text-[10px] font-bold mt-1">{p}%</p></button>;
        })}
      </div>
      <p className="text-xs text-slate-400 mt-2">Most: <b className="text-emerald-400">{digitPct.indexOf(maxPct)} • {maxPct}%</b> • Least: <b className="text-red-400">{digitPct.indexOf(minPct)} • {minPct}%</b> • {isLive ? "From LIVE price" : "From DEMO price"}</p>
    </div>
  );

  const TradeButtons = () => (
    <div className="grid grid-cols-2 gap-2 mt-3 w-full">
      {tradeType === "DIGITS" && <><button onClick={() => buy("Matches")} className="bg-emerald-500 py-4 rounded-2xl font-bold text-sm">MATCHES {digit} • ${stake}</button><button onClick={() => buy("Differs")} className="bg-red-500 py-4 rounded-2xl font-bold text-sm">DIFFERS {digit} • ${stake}</button></>}
      {tradeType === "RISEFALL" && <><button onClick={() => buy("Rise")} className="bg-emerald-500 py-4 rounded-2xl font-bold text-sm">↑ RISE • ${stake}</button><button onClick={() => buy("Fall")} className="bg-red-500 py-4 rounded-2xl font-bold text-sm">↓ FALL • ${stake}</button></>}
      {tradeType === "OVERUNDER" && <><button onClick={() => buy("Over")} className="bg-emerald-500 py-4 rounded-2xl font-bold text-sm">OVER {digit} • ${stake}</button><button onClick={() => buy("Under")} className="bg-red-500 py-4 rounded-2xl font-bold text-sm">UNDER {digit} • ${stake}</button></>}
      {tradeType === "EVENODD" && <><button onClick={() => buy("Even")} className="bg-emerald-500 py-4 rounded-2xl font-bold text-sm">EVEN • ${stake}</button><button onClick={() => buy("Odd")} className="bg-red-500 py-4 rounded-2xl font-bold text-sm">ODD • ${stake}</button></>}
    </div>
  );

  const ManualStakeBox = (
    <div className="bg-white/5 border border-white/10 rounded-3xl p-3 w-full box-border" style={{ minWidth: 0 }}>
      <p className="text-sm font-bold">Stake — Tap + / - , no typing needed</p>
      <div className="flex items-center gap-1.5 mt-3 w-full" style={{ minWidth: 0 }}>
        <button onClick={() => changeStake(-1)} className="w-11 h-12 rounded-xl bg-white/10 text-2xl font-black shrink-0">−</button>
        <div className="flex-1 min-w-0 bg-black/40 border-2 border-amber-400/50 rounded-xl px-1 py-2 text-center overflow-hidden"><p className="text-2xl font-bold text-white leading-none truncate">${stake.toFixed(2)}</p><p className="text-[10px] text-slate-400 mt-0.5">Tap + / -</p></div>
        <button onClick={() => changeStake(1)} className="w-11 h-12 rounded-xl bg-amber-400 text-black text-2xl font-black shrink-0">+</button>
      </div>
      <div className="flex gap-1.5 mt-2 w-full">
        <button onClick={() => changeStake(-0.5)} className="flex-1 min-w-0 py-2.5 rounded-full bg-white/10 font-bold text-xs">- $0.50</button>
        <button onClick={() => changeStake(0.5)} className="flex-1 min-w-0 py-2.5 rounded-full bg-white/10 font-bold text-xs">+ $0.50</button>
        <button onClick={() => changeStake(5)} className="flex-1 min-w-0 py-2.5 rounded-full bg-white/10 font-bold text-xs">+ $5</button>
        <button onClick={() => changeStake(-5)} className="flex-1 min-w-0 py-2.5 rounded-full bg-white/10 font-bold text-xs">- $5</button>
      </div>
      <p className="text-[11px] text-slate-400 mt-2">Stake: <b className="text-white">${stake.toFixed(2)}</b> • Win = +${(stake*0.85).toFixed(2)} • Loss = -${stake.toFixed(2)}</p>
      <p className="text-xs text-slate-400 mt-2">Quick pick:</p>
      <div className="flex flex-wrap gap-1.5 mt-1.5">{[0.35, 1, 2, 5, 10, 50].map((s) => <button key={s} onClick={() => pickStake(s)} className={`flex-1 min-w-[52px] py-2.5 rounded-full font-bold text-xs ${stake===s ? "bg-white text-black" : "bg-white/10"}`}>${s}</button>)}</div>
    </div>
  );
  const SpeedStakeBoxInline = (
    <div className="w-full box-border" style={{ minWidth: 0 }}>
      <p className="text-sm font-bold mb-2">Stake — Tap + / - , no typing needed</p>
      <div className="flex items-center gap-1.5 w-full" style={{ minWidth: 0 }}>
        <button onClick={() => changeSpeedStake(-1)} className="w-11 h-12 rounded-xl bg-white/10 text-2xl font-black shrink-0">−</button>
        <div className="flex-1 min-w-0 bg-black/40 border-2 border-violet-400/50 rounded-xl px-1 py-2 text-center overflow-hidden"><p className="text-2xl font-bold text-white leading-none truncate">${speedStake.toFixed(2)}</p><p className="text-[10px] text-slate-400 mt-0.5">Tap + / -</p></div>
        <button onClick={() => changeSpeedStake(1)} className="w-11 h-12 rounded-xl bg-violet-500 text-white text-2xl font-black shrink-0">+</button>
      </div>
      <div className="flex gap-1.5 mt-2 w-full">
        <button onClick={() => changeSpeedStake(-0.5)} className="flex-1 min-w-0 py-2.5 rounded-full bg-white/10 font-bold text-xs">- $0.50</button>
        <button onClick={() => changeSpeedStake(0.5)} className="flex-1 min-w-0 py-2.5 rounded-full bg-white/10 font-bold text-xs">+ $0.50</button>
        <button onClick={() => changeSpeedStake(5)} className="flex-1 min-w-0 py-2.5 rounded-full bg-white/10 font-bold text-xs">+ $5</button>
        <button onClick={() => changeSpeedStake(-5)} className="flex-1 min-w-0 py-2.5 rounded-full bg-white/10 font-bold text-xs">- $5</button>
      </div>
      <p className="text-[11px] text-slate-400 mt-1.5">SpeedBot stake: <b className="text-white">${speedStake.toFixed(2)}</b> • Win = +${(speedStake*0.85).toFixed(2)}</p>
      <div className="flex flex-wrap gap-1.5 mt-2">{[0.35, 0.5, 1, 2, 5, 10].map((s) => <button key={s} onClick={() => pickSpeedStake(s)} className={`flex-1 min-w-[52px] py-2.5 rounded-full font-bold text-xs ${speedStake===s ? "bg-white text-black" : "bg-white/10"}`}>${s}</button>)}</div>
    </div>
  );

  if (screen === "home") return (
    <Page>
      <AccountBar />
      <h1 className="text-[32px] leading-[1.05] font-bold mt-1">Trade Smart.<br /><span className="text-amber-400">Trade With Kirimi.</span></h1>
      <p className="text-slate-400 text-sm mt-2">Real Deriv + Demo. Tap DEMO/REAL above, tap a Market, then Trade.</p>
      <div className="bg-white/5 border border-white/10 rounded-3xl p-4 mt-4 w-full box-border">
        <p className="text-xs text-slate-400 font-bold">{symbol} • {isLive ? "LIVE DERIV" : "CONNECTING..."}</p>
        <p className="text-4xl font-bold mt-1">${displayPrice.toFixed(2)}</p>
        <Chart />
        <div className="mt-3"><DigitGrid /></div>
      </div>
      <button onClick={() => setScreen("manual")} className="w-full bg-amber-400 text-black py-4 rounded-2xl font-bold mt-4">Go to Manual Trading →</button>
      <button onClick={() => setScreen("auth")} className="w-full bg-white/10 py-4 rounded-2xl font-semibold mt-2 text-sm">Login / Sign Up</button>
      <BottomNav />
    </Page>
  );

  if (screen === "auth") return (
    <Page>
      <AccountBar />
      <h2 className="text-2xl font-bold mt-1">Login / Sign Up</h2><p className="text-slate-400 text-sm">Real = Deriv login. Demo = email + password.</p>
      <button onClick={handleDerivLogin} className="w-full bg-[#FF444F] py-4 rounded-2xl font-bold mt-4">Login with Deriv → Real</button>
      {isAuthorized && <p className="text-xs text-emerald-400 font-bold mt-2 text-center">Logged in Deriv: {derivLogin}</p>}
      <div className="bg-white/5 border border-white/10 rounded-3xl p-4 mt-3 space-y-3 w-full box-border">
        <p className="text-sm font-bold">Or connect with API Token (Real)</p>
        <input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} type="text" placeholder="Paste Deriv API Token" className="bg-black/30 border border-white/10 rounded-2xl p-4 w-full outline-none" />
        <button onClick={loginWithToken} className="w-full bg-white/10 py-4 rounded-2xl font-semibold text-sm">Connect with Token</button>
        {connectMsg && <p className="text-xs font-bold text-amber-300 text-center break-words">{connectMsg}</p>}
      </div>
      <div className="bg-white/5 border border-white/10 rounded-3xl p-4 mt-3 space-y-3 w-full box-border">
        <p className="text-sm font-bold">Demo Account — Email + Password</p>
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="text" placeholder="Email (Demo)" className="bg-black/30 border border-white/10 rounded-2xl p-4 w-full outline-none" />
        <input value={pass} onChange={(e) => setPass(e.target.value)} type="password" placeholder="Password" className="bg-black/30 border border-white/10 rounded-2xl p-4 w-full outline-none" />
        <button onClick={login} className="w-full bg-amber-400 text-black py-4 rounded-2xl font-bold">Log In</button>
        <button onClick={signup} className="w-full bg-white py-4 rounded-2xl font-bold text-sm text-black">Sign Up — Create Demo Account</button>
        <button onClick={() => setScreen("dashboard")} className="w-full bg-white/5 py-3 rounded-2xl font-semibold text-sm text-slate-300">← Back to Home</button>
      </div>
      <BottomNav />
    </Page>
  );

  if (screen === "dashboard") return (
    <Page>
      <AccountBar />
      <div className="bg-gradient-to-br from-slate-800 to-black border border-white/10 rounded-3xl p-4 w-full box-border">
        <p className="text-[11px] tracking-widest text-slate-400 font-bold">{accountType} BALANCE</p>
        <p className="text-[40px] leading-none font-bold mt-1">${showBalance.toFixed(2)}</p>
        <p className="text-sm text-emerald-400 font-semibold mt-1">Today +${profit.toFixed(2)} • SpeedBot +${speedProfit.toFixed(2)}</p>
        <div className="grid grid-cols-3 gap-2 mt-3 w-full"><button onClick={() => setModal("deposit")} className="bg-amber-400 text-black py-3 rounded-full font-bold text-sm min-w-0">Deposit</button><button onClick={() => setModal("withdraw")} className="bg-white/10 py-3 rounded-full font-semibold text-sm min-w-0">Withdraw</button><button onClick={() => setModal("deposit")} className="bg-white/10 py-3 rounded-full font-semibold text-sm min-w-0">Transfer</button></div>
      </div>
      <div className="grid grid-cols-2 gap-2 mt-3 w-full">
        <button onClick={() => setScreen("manual")} className="bg-white/5 border border-white/10 rounded-3xl p-4 text-left min-w-0"><span className="text-2xl">📈</span><p className="font-bold mt-1">Manual</p><p className="text-xs text-slate-400">Chart + Digits % + Type Stake</p></button>
        <button onClick={() => setScreen("bot")} className="bg-white/5 border border-white/10 rounded-3xl p-4 text-left min-w-0"><span className="text-2xl">🤖</span><p className="font-bold mt-1">Bot</p><p className="text-xs text-slate-400">Auto • 1 / 3s</p></button>
      </div>
      <button onClick={() => setScreen("speedbot")} className="w-full bg-violet-500 rounded-3xl p-4 text-left mt-2 flex justify-between items-center box-border"><div><p className="font-bold">⚡ Super SpeedBot</p><p className="text-xs opacity-80">Profit ${speedProfit.toFixed(2)} • {speedRunning ? "Running" : "Stopped"}</p></div><span>→</span></button>
      <div className="mt-3"><DigitGrid /></div>
      <Chart />
      {tradeHistory.length > 0 && <div className="bg-white/5 border border-white/10 rounded-3xl p-4 mt-3 w-full box-border"><p className="font-bold text-sm">Trade History</p>{tradeHistory.slice(0,5).map((t: any, i: number) => <p key={i} className="text-xs text-slate-300 mt-1">#{t.id} • {t.shortcode} • ${t.price}</p>)}</div>}
      <button onClick={() => { logout(); setScreen("auth"); }} className="w-full bg-white/5 py-3 rounded-2xl text-sm font-semibold mt-3 text-slate-300">Log Out → Go to Login / Sign Up</button>
      {modal && <div className="fixed inset-0 bg-black/70 flex items-end justify-center z-50 p-4"><div className="bg-[#12182E] w-full max-w-[480px] rounded-3xl p-5 border border-white/10 box-border"><h3 className="text-xl font-bold capitalize">{modal} — {accountType}</h3>{accountType === "REAL" ? <p className="text-sm mt-2 text-slate-300">Real: Deriv App → Cashier → {modal} via M-Pesa.</p> : <><input value={amount} onChange={(e) => setAmount(e.target.value)} type="text" inputMode="decimal" placeholder="Amount USD" className="bg-white/5 border border-white/10 rounded-xl p-4 mt-4 w-full outline-none" /><input value={phone} onChange={(e) => setPhone(e.target.value)} type="text" inputMode="tel" placeholder="M-Pesa Number" className="bg-white/5 border border-white/10 rounded-xl p-4 mt-3 w-full outline-none" /><button onClick={modal === "deposit" ? doDeposit : doWithdraw} className="w-full bg-amber-400 text-black py-4 rounded-xl font-bold mt-4 capitalize">Confirm {modal}</button></>}<button onClick={() => setModal("")} className="w-full py-3 font-semibold mt-1 text-slate-300">Close</button></div></div>}
      <BottomNav />
    </Page>
  );

  if (screen === "manual") return (
    <Page>
      <AccountBar />
      <h2 className="text-xl font-bold">Manual Trading</h2>
      <p className="text-xs text-slate-400">Market: <b className="text-white">{symbol}</b> • Duration {duration} ticks</p>
      <div className="bg-white/5 border border-white/10 rounded-3xl p-4 mt-3 w-full box-border">
        <div className="flex justify-between"><p className="text-xs text-slate-400 font-bold">{symbol} • {isLive ? "LIVE" : "CONNECTING"}</p><p className="text-xs text-emerald-400 font-bold">Last digit {Math.floor(displayPrice) % 10}</p></div>
        <p className="text-4xl font-bold mt-1">${displayPrice.toFixed(2)}</p>
        <Chart />
        <p className="text-sm text-slate-400 mt-2">Balance ${showBalance.toFixed(2)} • Profit <span className={profit>=0 ? "text-emerald-400" : "text-red-400"}>${profit.toFixed(2)}</span></p>
        {result && <p className={`text-center font-bold mt-2 p-3 rounded-xl text-sm ${result.startsWith("WIN") ? "bg-emerald-500/15 text-emerald-300" : result.startsWith("Placing") ? "bg-amber-500/15 text-amber-300" : "bg-red-500/15 text-red-300"}`}>{result}</p>}
      </div>
      <p className="text-sm font-bold mt-4 mb-2">1 • Trade Type</p>
      <div className="grid grid-cols-2 gap-2 w-full">
        {[["DIGITS","Digits"],["RISEFALL","Rise / Fall"],["OVERUNDER","Over / Under"],["EVENODD","Even / Odd"]].map(([t,label]:any) => (
          <button key={t} onClick={() => setTradeType(t)} className={`py-3.5 rounded-2xl font-bold text-sm min-w-0 ${tradeType===t ? "bg-amber-400 text-black" : "bg-white/10"}`}>{label}</button>
        ))}
      </div>
      <p className="text-sm font-bold mt-4 mb-2">2 • Digit % — Green Hot, Red Cold</p>
      <DigitGrid />
      <p className="text-sm font-bold mt-4 mb-2">3 • Stake — Tap + / -</p>
      {ManualStakeBox}
      <div className="flex gap-2 mt-3 w-full"><p className="text-xs text-slate-400 flex-1 pt-2">Duration:</p>{[5,10].map((d) => <button key={d} onClick={() => setDuration(d)} className={`px-4 py-2 rounded-full text-xs font-bold ${duration===d ? "bg-white text-black" : "bg-white/10"}`}>{d} ticks</button>)}</div>
      <TradeButtons />
      <p className="text-center text-[11px] text-slate-500 mt-2">{accountType} • {symbol} • {duration} ticks • Stake ${stake.toFixed(2)} • {isLive ? "LIVE" : "CONNECTING"}</p>
      <BottomNav />
    </Page>
  );

  if (screen === "speedbot") return (
    <Page>
      <AccountBar />
      <h2 className="text-xl font-bold">Super SpeedBot</h2><p className="text-xs text-slate-400">DEMO only • Market {symbol} • {isLive ? "LIVE PRICE" : "CONNECTING"}</p>
      <div className="bg-violet-500/15 border border-violet-400/20 rounded-3xl p-3 mt-3 w-full box-border" style={{ minWidth: 0 }}>
        <p className="text-xs text-slate-300 font-bold">PROFIT</p>
        <p className={`text-4xl font-bold mt-1 ${speedProfit>=0 ? "text-emerald-400" : "text-red-400"}`}>{speedProfit>=0 ? "+" : ""}${speedProfit.toFixed(2)}</p>
        <p className="text-sm text-slate-300 mt-1">Trades {speedTrades} • Wins {speedWins}</p>
        <div className="flex gap-2 mt-3 w-full">
          <button onClick={() => { if (accountType==="REAL") return alert("SpeedBot DEMO only. Tap DEMO."); setSpeedRunning(!speedRunning); }} className={`flex-1 min-w-0 py-4 rounded-2xl font-bold ${speedRunning ? "bg-red-600" : "bg-violet-500"}`}>{speedRunning ? "■ STOP" : `▶ START • $${speedStake.toFixed(2)}`}</button>
          <button onClick={() => { setSpeedRunning(false); setSpeedProfit(0); setSpeedTrades(0); setSpeedWins(0); setSpeedLog([]); }} className="px-4 py-4 rounded-2xl font-semibold bg-white/10 text-sm shrink-0">Reset</button>
        </div>
        <div className="mt-3">{SpeedStakeBoxInline}</div>
        <div className="flex gap-2 mt-3 w-full">
          <button onClick={() => setSpeedMode("SUPER")} className={`flex-1 min-w-0 py-3 rounded-2xl font-bold text-sm ${speedMode==="SUPER" ? "bg-violet-500 text-white" : "bg-white/10"}`}>SUPER • 5/sec</button>
          <button onClick={() => setSpeedMode("TURBO")} className={`flex-1 min-w-0 py-3 rounded-2xl font-bold text-sm ${speedMode==="TURBO" ? "bg-fuchsia-500 text-white" : "bg-white/10"}`}>TURBO • 10/sec</button>
        </div>
      </div>
      <div className="space-y-2 mt-3">{speedLog.map((l,i) => <p key={i} className="text-xs font-semibold bg-white/5 p-3 rounded-xl">{l}</p>)}</div>
      <div className="mt-3"><DigitGrid /></div>
      <Chart />
      <BottomNav />
    </Page>
  );

  return (
    <Page>
      <AccountBar />
      <h2 className="text-xl font-bold">Bot Trading</h2><p className="text-xs text-slate-400">Market {symbol} • DEMO</p>
      <div className="bg-white/5 border border-white/10 rounded-3xl p-4 mt-3 w-full box-border">
        <p className="text-4xl font-bold">${displayPrice.toFixed(2)}</p>
        <Chart />
        <p className="text-sm text-slate-400 mt-2">Balance ${showBalance.toFixed(2)} • Bot Profit ${botProfit.toFixed(2)}</p>
      </div>
      <div className="mt-4">{ManualStakeBox}</div>
      <button onClick={() => setRunning(!running)} className={`w-full py-4 rounded-2xl font-bold mt-3 ${running ? "bg-red-600" : "bg-emerald-500"}`}>{running ? "■ STOP BOT" : `▶ START BOT • $${stake.toFixed(2)}`}</button>
      <div className="mt-4"><DigitGrid /></div>
      <BottomNav />
    </Page>
  );
}
