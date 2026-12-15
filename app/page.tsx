"use client";
import { useState, useEffect, useRef } from "react";
const DERIV_APP_ID = "35eLUjSU3AvowooChKmRv";

export default function App() {
  const [screen, setScreen] = useState("hub");
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [price, setPrice] = useState(2132.36);
  const [realPrice, setRealPrice] = useState<number | null>(null);
  const [priceHist, setPriceHist] = useState<number[]>([2132,2132.4,2132.1,2132.6,2132.3,2132.8,2132.5,2132.9,2132.4,2132.7,2133,2132.6,2133.1,2132.8,2133.3,2132.9,2133.4,2133,2133.5,2133.2]);
  const [digit, setDigit] = useState("5");
  const [stake, setStake] = useState(1);
  const [speedStake, setSpeedStake] = useState(0.35);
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
  const [speedLog, setSpeedLog] = useState<string[]>([]);
  const [speedMode, setSpeedMode] = useState("SUPER");
  const [tradeType, setTradeType] = useState("DIGITS");
  const [prevPrice, setPrevPrice] = useState(2132.36);
  const [digitCounts, setDigitCounts] = useState<number[]>([10,10,10,10,10,10,10,10,10,10]);
  const [symbol, setSymbol] = useState("R_75");
  const [duration, setDuration] = useState(5);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [activeAccount, setActiveAccount] = useState<any>(null);
  const [tradeHistory, setTradeHistory] = useState<any[]>([]);
  const [tickCount, setTickCount] = useState(0);
  const [botXml, setBotXml] = useState("");
  const [botName, setBotName] = useState("No bot loaded");
  const [botMarket, setBotMarket] = useState("R_100");
  const [botTradeType, setBotTradeType] = useState("Matches/Differs");
  const [botContract, setBotContract] = useState("Differs");
  const [botStake, setBotStake] = useState(1);
  const [botDuration, setBotDuration] = useState(1);
  const [botPrediction, setBotPrediction] = useState("1");
  const [botRunning, setBotRunning] = useState(false);
  const [botLog, setBotLog] = useState<string[]>([]);
  const [botProfit2, setBotProfit2] = useState(0);
  const [botTrades, setBotTrades] = useState(0);
  const wsDeriv = useRef<any>(null);

  const displayPrice = realPrice !== null ? realPrice : price;
  const isLive = realPrice !== null && tickCount > 0;
  const changeStake = (d: number) => { const n = Math.max(0.35, +(stake + d).toFixed(2)); setStake(n); };
  const changeSpeedStake = (d: number) => { const n = Math.max(0.35, +(speedStake + d).toFixed(2)); setSpeedStake(n); };
  const pickStake = (s: number) => setStake(s);
  const pickSpeedStake = (s: number) => setSpeedStake(s);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const parsed: any[] = []; let i = 1;
    while (params.has(`acct${i}`) && params.has(`token${i}`)) { parsed.push({ acct: params.get(`acct${i}`) || "", token: params.get(`token${i}`) || "", cur: params.get(`cur${i}`) || "USD" }); i++; }
    if (parsed.length > 0) { setActiveAccount(parsed[0]); localStorage.setItem("deriv_accounts", JSON.stringify(parsed)); window.history.replaceState({}, document.title, window.location.pathname); }
    else { const saved = localStorage.getItem("deriv_accounts"); if (saved) { const p = JSON.parse(saved); setActiveAccount(p[0]); } const st = localStorage.getItem("kirimi_deriv_token"); if (st) setDerivToken(st); }
    const su = localStorage.getItem("kirimi_user"); if (su) { setUser(JSON.parse(su)); setScreen("hub"); }
  }, []);

  useEffect(() => { if (isLive) return; const id = setInterval(() => setPrice((p) => { setPrevPrice(p); const np = +(p + (Math.random() - 0.48) * 1.2).toFixed(2); setPriceHist((h) => [...h.slice(-29), np]); return np; }), 1000); return () => clearInterval(id); }, [isLive]);

  useEffect(() => { const last = Math.floor(displayPrice) % 10; setDigitCounts((c) => { const n = [...c]; n[last] += 1; return n; }); setPriceHist((h) => [...h.slice(-29), displayPrice]); }, [displayPrice]);

  const totalDigits = digitCounts.reduce((a,b) => a+b, 0);
  const digitPct = digitCounts.map((c) => Math.round((c/totalDigits)*100));
  const maxPct = Math.max(...digitPct); const minPct = Math.min(...digitPct);

  useEffect(() => {
    let closed = false; let rt: any = null;
    const connect = () => {
      if (closed) return;
      setConnectMsg(`Connecting LIVE ${symbol}...`);
      const socket = new WebSocket(`wss://ws.derivws.com/websockets/v3?app_id=${DERIV_APP_ID}`);
      wsDeriv.current = socket;
      socket.onopen = () => { setConnectMsg(`Connected - waiting for ${symbol} tick...`); socket.send(JSON.stringify({ ticks: symbol, subscribe: 1 })); const tok = localStorage.getItem("kirimi_deriv_token"); if (tok) socket.send(JSON.stringify({ authorize: tok })); };
      socket.onmessage = (e) => {
        const data = JSON.parse(e.data);
        if (data.error) { setConnectMsg("Deriv Error: " + data.error.message); return; }
        if (data.msg_type === "authorize") { setIsAuthorized(true); setDerivBalance(data.authorize.balance); setDerivLogin(data.authorize.loginid); setAccountType(data.authorize.loginid.startsWith("VR") ? "DEMO" : "REAL"); setConnectMsg(`Logged in ${data.authorize.loginid} - LIVE`); socket.send(JSON.stringify({ balance: 1, subscribe: 1 })); }
        if (data.msg_type === "balance") setDerivBalance(data.balance.balance);
        if (data.msg_type === "tick") { setRealPrice(data.tick.quote); setTickCount((c) => c+1); setConnectMsg(`LIVE ${symbol} • ${data.tick.quote}`); }
        if (data.msg_type === "buy") { setConnectMsg(`Trade Executed! ${data.buy.contract_id}`); setTradeHistory((prev) => [{ id: data.buy.contract_id, shortcode: data.buy.shortcode, price: data.buy.buy_price, time: new Date().toLocaleTimeString() }, ...prev]); }
      };
      socket.onerror = () => setConnectMsg("WebSocket ERROR - retrying...");
      socket.onclose = () => { if (!closed) { setConnectMsg("Disconnected - reconnecting..."); rt = setTimeout(connect, 3000); } };
    };
    connect();
    return () => { closed = true; if (rt) clearTimeout(rt); try { wsDeriv.current?.close(); } catch {} };
  }, [symbol]);

  const loadXmlFile = (e: any) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const txt = String(r.result || "");
      setBotXml(txt); setBotName(f.name);
      const stakeM = txt.match(/stake[^0-9]*([0-9.]+)/i) || txt.match(/amount[^0-9]*([0-9.]+)/i);
      const durM = txt.match(/duration[^0-9]*([0-9]+)/i);
      const predM = txt.match(/prediction[^0-9]*([0-9]+)/i);
      const symM = txt.match(/R_\d+|1HZ\d+V/i);
      if (stakeM) setBotStake(parseFloat(stakeM[1]));
      if (durM) setBotDuration(parseInt(durM[1]));
      if (predM) setBotPrediction(predM[1]);
      if (symM) setBotMarket(symM[0].toUpperCase());
      if (/DIGITDIFFER|Differs/i.test(txt)) setBotContract("Differs");
      if (/DIGITMATCH|Matches/i.test(txt)) setBotContract("Matches");
      if (/DIGITOVER|Over/i.test(txt)) setBotContract("Over");
      if (/DIGITUNDER|Under/i.test(txt)) setBotContract("Under");
      alert(`Loaded ${f.name} • Stake $${stakeM ? stakeM[1] : botStake} • Market ${symM ? symM[0] : botMarket}`);
    };
    r.readAsText(f);
  };

  useEffect(() => {
    if (!botRunning) return;
    const id = setInterval(() => {
      const last = Math.floor(displayPrice) % 10;
      let win = false;
      if (botContract === "Differs") win = last !== parseInt(botPrediction);
      if (botContract === "Matches") win = last === parseInt(botPrediction);
      if (botContract === "Over") win = last > parseInt(botPrediction);
      if (botContract === "Under") win = last < parseInt(botPrediction);
      if (botContract === "Even") win = last % 2 === 0;
      if (botContract === "Odd") win = last % 2 !== 0;
      const amt = win ? +(botStake * 0.85).toFixed(2) : -botStake;
      setBotProfit2((p) => +(p + amt).toFixed(2)); setBotTrades((t) => t + 1);
      if (accountType === "DEMO") setBalance((b) => +(b + amt).toFixed(2));
      setBotLog((l) => [`${win ? "WIN" : "LOSS"} ${botContract} ${botPrediction} • Digit ${last} • ${amt >= 0 ? "+" : ""}$${amt.toFixed(2)} • ${botMarket} $${displayPrice.toFixed(2)}`, ...l].slice(0, 8));
    }, 1000);
    return () => clearInterval(id);
  }, [botRunning, botStake, botPrediction, botContract, botMarket, displayPrice, accountType]);

  const loginWithToken = () => { const t = tokenInput.trim(); if (!t) return alert("Paste Deriv API Token"); localStorage.setItem("kirimi_deriv_token", t); setDerivToken(t); if (wsDeriv.current?.readyState === 1) wsDeriv.current.send(JSON.stringify({ authorize: t })); setScreen("hub"); };
  const handleDerivLogin = () => { window.location.href = `https://oauth.deriv.com/oauth2/authorize?app_id=${DERIV_APP_ID}&l=EN&brand=deriv`; };
  const signup = () => { if (!email || !pass) return alert("Enter email + password"); const u = { email, balance: 1000 }; localStorage.setItem("kirimi_user", JSON.stringify(u)); localStorage.setItem("kirimi_"+email, pass); setUser(u); alert("Welcome " + email); setScreen("hub"); };
  const login = () => { if (!email || !pass) return alert("Enter email + password"); const sp = localStorage.getItem("kirimi_"+email); if (sp === pass) { setUser({ email, balance: 1000 }); setScreen("hub"); } else alert("Wrong email or password. Try Sign Up."); };
  const logout = () => { localStorage.removeItem("kirimi_user"); setUser(null); setScreen("hub"); };
  const showBalance = accountType === "REAL" ? (derivBalance ?? 0) : balance;

  useEffect(() => { if (!running) return; const id = setInterval(() => { const win = Math.random() > 0.45; const amt = win ? stake*0.85 : -stake; setBotProfit((p) => +(p+amt).toFixed(2)); if (accountType === "DEMO") setBalance((b) => +(b+amt).toFixed(2)); }, 3000); return () => clearInterval(id); }, [running, stake, accountType]);
  useEffect(() => { if (!speedRunning) return; const delay = speedMode === "TURBO" ? 100 : 200; const id = setInterval(() => { const last = Math.floor(Math.random()*10); const win = last !== parseInt(digit); const amt = win ? +(speedStake*0.85).toFixed(2) : -speedStake; setSpeedProfit((p) => +(p+amt).toFixed(2)); setSpeedTrades((t) => t+1); if (win) setSpeedWins((w) => w+1); if (accountType === "DEMO") setBalance((b) => +(b+amt).toFixed(2)); setSpeedLog((l) => [`${win ? "WIN" : "LOSS"} Digit ${last} ${amt>=0 ? "+" : ""}$${amt.toFixed(2)}`, ...l].slice(0,5)); }, delay); return () => clearInterval(id); }, [speedRunning, speedStake, digit, accountType, speedMode]);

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
    if (accountType === "REAL" && !isAuthorized) return alert("Login with Deriv first for REAL.");
    const last = Math.floor(displayPrice) % 10; let win = false; let label = "";
    if (tradeType === "DIGITS") { win = type === "Matches" ? last === parseInt(digit) : last !== parseInt(digit); label = `${type} ${digit} • Digit ${last}`; }
    else if (tradeType === "RISEFALL") { win = type === "Rise" ? displayPrice > prevPrice : displayPrice < prevPrice; label = `${type} • $${prevPrice.toFixed(2)} → $${displayPrice.toFixed(2)}`; }
    else if (tradeType === "OVERUNDER") { win = type === "Over" ? last > parseInt(digit) : last < parseInt(digit); label = `${type} ${digit} • Digit ${last}`; }
    else if (tradeType === "EVENODD") { const isEven = last % 2 === 0; win = type === "Even" ? isEven : !isEven; label = `${type} • Digit ${last}`; }
    const amt = win ? stake*0.85 : -stake; setProfit((p) => +(p+amt).toFixed(2)); if (accountType === "DEMO") setBalance((b) => +(b+amt).toFixed(2)); setResult(win ? `WIN DEMO • ${label} +$${(stake*0.85).toFixed(2)}` : `LOSS DEMO • ${label} -$${stake.toFixed(2)}`);
  };
  const doDeposit = () => { const a = parseFloat(amount); if (!a || a <= 0) return alert("Enter amount"); if (accountType === "REAL") return alert("REAL: Deriv > Cashier > Deposit via M-Pesa."); if (!phone) return alert("Enter M-Pesa number"); setBalance((b) => b+a); alert(`Demo Deposit $${a}`); setModal(""); setAmount(""); setPhone(""); };
  const doWithdraw = () => { const a = parseFloat(amount); if (!a || a <= 0) return alert("Enter amount"); if (accountType === "REAL") return alert("REAL: Deriv > Cashier > Withdraw."); if (a > balance) return alert("Not enough balance"); if (!phone) return alert("Enter M-Pesa number"); setBalance((b) => b-a); alert(`Demo Withdraw $${a}`); setModal(""); setAmount(""); setPhone(""); };

  const Chart = () => {
    const min = Math.min(...priceHist); const max = Math.max(...priceHist); const range = max - min || 1;
    const points = priceHist.map((p, i) => `${(i / (priceHist.length - 1)) * 300},${60 - ((p - min) / range) * 50}`).join(" ");
    const up = priceHist[priceHist.length - 1] >= priceHist[0];
    return (
      <div className="bg-black/30 rounded-2xl p-3 mt-3 w-full box-border overflow-hidden">
        <div className="flex justify-between"><p className="text-[11px] text-slate-400 font-bold">{symbol} • {isLive ? "LIVE DERIV" : "CONNECTING..."}</p><p className={`text-[11px] font-bold ${up ? "text-emerald-400" : "text-red-400"}`}>{up ? "▲ Rising" : "▼ Falling"}</p></div>
        <svg viewBox="0 0 300 70" className="w-full h-[80px] mt-1"><polyline fill="none" stroke={up ? "#10b981" : "#ef4444"} strokeWidth="2.5" points={points} /><circle cx="300" cy={60 - ((priceHist[priceHist.length-1]-min)/range)*50} r="4" fill={up ? "#10b981" : "#ef4444"} /></svg>
        <div className="flex justify-between text-[10px] text-slate-500"><span>Low ${min.toFixed(2)}</span><span>Now ${displayPrice.toFixed(2)} {isLive ? "• LIVE" : "• DEMO"}</span><span>High ${max.toFixed(2)}</span></div>
      </div>
    );
  };

  const Page = ({ children }: any) => (
    <div className="bg-[#070B14] text-white w-full box-border" style={{ minHeight: "100vh", overflowY: "auto", overflowX: "hidden", maxWidth: "100vw", width: "100vw" }}>
      <style>{`html,body{overflow-y:auto !important;overflow-x:hidden !important;height:auto !important;width:100vw !important;max-width:100vw !important;margin:0 !important;padding:0 !important;} *,*::before,*::after{box-sizing:border-box !important;max-width:100vw !important;}`}</style>
      <div className="w-full mx-auto px-2 pb-[180px] box-border" style={{ maxWidth: "100vw" }}>{children}</div>
    </div>
  );

  const TopBar = () => (
    <div className="w-full box-border pt-3">
      <div className="flex items-center gap-2 w-full">
        <div className="w-10 h-10 rounded-xl bg-amber-400 text-black font-black flex items-center justify-center shrink-0 text-xl">K</div>
        <div className="min-w-0 flex-1"><p className="font-black text-[17px] leading-tight tracking-tight">KIRIMI TRADERS</p><p className="text-[11px] text-slate-400">TRADING HUB • LIVE</p></div>
        <button onClick={() => setScreen("auth")} className="shrink-0 bg-amber-400 text-black px-3 py-2 rounded-full text-xs font-bold">Log In</button>
      </div>
      <div className={`w-full rounded-2xl p-3 mt-3 box-border ${isLive ? "bg-emerald-500/15 border border-emerald-400/30" : "bg-red-500/15 border border-red-400/30"}`}>
        <p className={`text-xs font-bold ${isLive ? "text-emerald-300" : "text-red-300"}`}>{isLive ? `● LIVE • ${symbol} $${displayPrice.toFixed(2)}` : `○ NOT LIVE • $${displayPrice.toFixed(2)}`}</p>
        <p className="text-[11px] text-slate-300 mt-1">Ticks: <b className="text-white">{tickCount}</b> • {connectMsg}</p>
      </div>
      <div className="flex flex-wrap gap-2 mt-3 w-full">
        <button onClick={handleDerivLogin} className="flex-1 min-w-[140px] bg-[#FF444F] py-3 rounded-full font-bold text-sm">Login with Deriv → Real</button>
        <button onClick={() => setScreen("auth")} className="px-4 py-3 rounded-full font-semibold text-xs bg-white/10">Demo Login</button>
      </div>
      <div className="flex gap-2 mt-3 bg-white/5 border border-white/10 rounded-full p-1.5 w-full box-border">
        <button onClick={() => setAccountType("DEMO")} className={`flex-1 min-w-0 py-2.5 rounded-full text-sm font-bold ${accountType==="DEMO" ? "bg-amber-400 text-black" : "text-slate-300"}`}>DEMO</button>
        <button onClick={() => { setAccountType("REAL"); if (!isAuthorized) alert("REAL needs Deriv login."); }} className={`flex-1 min-w-0 py-2.5 rounded-full text-sm font-bold ${accountType==="REAL" ? "bg-red-500 text-white" : "text-slate-300"}`}>REAL</button>
      </div>
      <div className="flex justify-between mt-2 px-1"><span className="text-xs text-slate-400">Balance:</span><span className="text-sm font-bold">${showBalance.toFixed(2)} USD • {accountType}</span></div>
      <div className="flex flex-wrap gap-1.5 mt-2 w-full">{["R_10","R_25","R_50","R_75","R_100","1HZ100V"].map((s) => <button key={s} onClick={() => setSymbol(s)} className={`px-2.5 py-2 rounded-full text-xs font-bold ${symbol===s ? "bg-white text-black" : "bg-white/10"}`}>{s === "1HZ100V" ? "V100(1s)" : s}</button>)}</div>
    </div>
  );

  const BottomNav = () => (
    <div className="fixed bottom-0 left-0 right-0 z-30 bg-[#0B101F] border-t border-white/10 w-full" style={{ maxWidth: "100vw" }}>
      <div className="w-full mx-auto flex justify-around py-2 px-1 box-border">
        {[["hub","Hub","🏠"],["manual","Manual","📈"],["bot","Bot","🤖"],["speedbot","Speed","⚡"],["auth","Login","👤"]].map(([s,label,icon]:any) => (
          <button key={s} onClick={() => setScreen(s)} className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-xl text-[11px] font-semibold min-w-0 ${screen===s ? "text-amber-400 bg-amber-400/10" : "text-slate-400"}`}><span className="text-lg">{icon}</span>{label}</button>
        ))}
      </div>
    </div>
  );

  const DigitGrid = () => (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-2 w-full box-border" style={{ minWidth: 0 }}>
      <div className="flex justify-between"><p className="text-sm font-bold">Digits • % {isLive ? "• LIVE" : "• DEMO"}</p><p className="text-[11px] text-slate-400">{totalDigits} ticks</p></div>
      <div className="grid grid-cols-5 gap-1 mt-2 w-full" style={{ minWidth: 0 }}>
        {["0","1","2","3","4","5","6","7","8","9"].map((d) => { const di = parseInt(d); const p = digitPct[di]; return <button key={d} onClick={() => setDigit(d)} style={{ minWidth: 0 }} className={`rounded-lg py-2 px-0 text-center border overflow-hidden ${digit===d ? "border-amber-400 border-2" : "border-transparent"} ${p===maxPct ? "bg-emerald-500 text-white" : p===minPct ? "bg-red-500 text-white" : "bg-white/10"}`}><p className="font-bold leading-none text-sm">{d}</p><p className="text-[10px] font-bold mt-1">{p}%</p></button>; })}
      </div>
      <p className="text-xs text-slate-400 mt-2">Most: <b className="text-emerald-400">{digitPct.indexOf(maxPct)} • {maxPct}%</b> • Least: <b className="text-red-400">{digitPct.indexOf(minPct)} • {minPct}%</b></p>
    </div>
  );

  const ToolCard = ({ icon, title, desc, onClick, color }: any) => (
    <button onClick={onClick} className="bg-white/5 border border-white/10 rounded-3xl p-4 text-left w-full box-border" style={{ minWidth: 0 }}>
      <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-xl ${color}`}>{icon}</div>
      <p className="font-bold mt-2 text-[15px] leading-tight">{title}</p>
      <p className="text-xs text-slate-400 mt-1 leading-snug">{desc}</p>
      <p className="text-xs font-bold text-amber-400 mt-2">Open →</p>
    </button>
  );

  if (screen === "hub") return (
    <Page>
      <TopBar />
      <div className="bg-gradient-to-br from-amber-400/20 to-black border border-amber-400/20 rounded-3xl p-4 mt-4 w-full box-border">
        <p className="text-[11px] tracking-widest text-amber-300 font-bold">KIRIMI TRADERS • TRADING HUB LIVE</p>
        <h1 className="text-[28px] leading-[1.05] font-black mt-1">Welcome to<br />Kirimi Traders</h1>
        <p className="text-sm text-slate-300 mt-2">Free bots, live scanner, manual trading and speedbot — all in one place. Log in with Deriv to use your real account, or try demo first.</p>
        <div className="flex gap-2 mt-3 w-full"><button onClick={() => setScreen("manual")} className="flex-1 bg-amber-400 text-black py-3.5 rounded-full font-bold text-sm min-w-0">Start Trading →</button><button onClick={() => setScreen("speedbot")} className="flex-1 bg-white/10 py-3.5 rounded-full font-semibold text-sm min-w-0">Speedbot ⚡</button></div>
        <p className="text-[11px] text-slate-400 mt-2">{accountType} Balance ${showBalance.toFixed(2)} • Today +${profit.toFixed(2)} • SpeedBot +${speedProfit.toFixed(2)}</p>
      </div>
      <div className="bg-white/5 border border-white/10 rounded-3xl p-4 mt-3 w-full box-border">
        <p className="text-xs text-slate-400 font-bold">{symbol} • {isLive ? "LIVE" : "CONNECTING"}</p>
        <p className="text-4xl font-bold mt-1">${displayPrice.toFixed(2)}</p>
        <Chart />
        <div className="mt-3"><DigitGrid /></div>
      </div>
      <h2 className="text-lg font-bold mt-4 mb-2">All Tools</h2>
      <div className="grid grid-cols-2 gap-2 w-full">
        <ToolCard icon="🤖" title="Free Bots" desc="Ready-made bots. Pick, review stake & run." onClick={() => setScreen("bot")} color="bg-violet-500/20" />
        <ToolCard icon="🧩" title="Bot Builder" desc="Build your own strategy, load XML bot." onClick={() => setScreen("builder")} color="bg-blue-500/20" />
        <ToolCard icon="📊" title="Strategy Pro" desc="Test digit & rise/fall strategies." onClick={() => setScreen("manual")} color="bg-emerald-500/20" />
        <ToolCard icon="⚡" title="Speedbot" desc="Fast auto trading, 5-10/sec." onClick={() => setScreen("speedbot")} color="bg-fuchsia-500/20" />
        <ToolCard icon="🧠" title="AI Software" desc="Auto digit patterns Over/Under, Even/Odd." onClick={() => setScreen("speedbot")} color="bg-amber-500/20" />
        <ToolCard icon="🔄" title="Auto Trader" desc="Run your strategy automatically." onClick={() => setScreen("bot")} color="bg-cyan-500/20" />
        <ToolCard icon="📈" title="Manual Trader" desc="Place single contracts live." onClick={() => setScreen("manual")} color="bg-green-500/20" />
        <ToolCard icon="📦" title="Bulk Trader" desc="Place multiple contracts at once." onClick={() => setScreen("manual")} color="bg-orange-500/20" />
        <ToolCard icon="🔍" title="Pro Scanner" desc="Scan markets for setups." onClick={() => setScreen("manual")} color="bg-purple-500/20" />
        <ToolCard icon="🧮" title="Risk Calculator" desc="Size stakes, plan stop loss." onClick={() => setScreen("manual")} color="bg-pink-500/20" />
        <ToolCard icon="📚" title="Trade Academy" desc="Learn digits, volatility & risk." onClick={() => setScreen("manual")} color="bg-teal-500/20" />
        <ToolCard icon="👥" title="Copy Trader" desc="Follow top traders." onClick={() => setScreen("bot")} color="bg-lime-500/20" />
      </div>
      <div className="bg-white/5 border border-white/10 rounded-3xl p-4 mt-3 w-full box-border">
        <p className="font-bold">About Kirimi Traders</p>
        <p className="text-xs text-slate-400 mt-1 leading-relaxed">Kirimi Traders is a free workspace for Deriv traders. Sign in with your Deriv account — there is no separate Kirimi account to create — and every tool works on demo and real. Trading carries risk. You may lose some or all of your money. Kirimi Traders is a third-party app; accounts are provided by Deriv.</p>
      </div>
      <BottomNav />
    </Page>
  );

  if (screen === "builder") return (
    <Page>
      <TopBar />
      <div className="flex items-center gap-2 mt-2 w-full overflow-x-auto">
        <button onClick={() => setScreen("hub")} className="px-4 py-2.5 rounded-t-2xl font-bold text-sm bg-white/5 whitespace-nowrap">Dashboard</button>
        <button className="px-4 py-2.5 rounded-t-2xl font-bold text-sm bg-white text-black whitespace-nowrap">🧩 Bot Builder</button>
        <button onClick={() => setScreen("manual")} className="px-4 py-2.5 rounded-t-2xl font-bold text-sm bg-white/5 whitespace-nowrap">📈 Chart</button>
      </div>
      <div className="bg-white rounded-3xl p-3 mt-1 w-full box-border text-black" style={{ minWidth: 0 }}>
        <div className="flex gap-2 w-full">
          <label className="flex-1 bg-red-600 text-white py-3 rounded-xl font-bold text-center text-sm cursor-pointer">📁 Load XML Bot<input type="file" accept=".xml,.txt" onChange={loadXmlFile} className="hidden" /></label>
          <button onClick={() => { if (!botXml) return alert("Load an XML bot first"); const b = new Blob([botXml], { type: "text/xml" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = botName; a.click(); }} className="flex-1 bg-black/5 py-3 rounded-xl font-bold text-sm">💾 Save XML</button>
        </div>
        <p className="text-xs font-bold mt-2">Loaded: {botName} • {botXml ? `${botXml.length} chars` : "No bot yet - tap Load XML"}</p>
        <button className="w-full bg-red-600 text-white py-3 rounded-xl font-bold mt-3">Quick strategy</button>
        <div className="bg-[#0F4C6B] text-white rounded-2xl p-3 mt-3">
          <p className="font-bold">📋 1. Trade parameters</p>
          <div className="flex flex-wrap gap-2 mt-2 text-black text-sm">
            <span className="bg-white/90 rounded-full px-2 py-1">Market: <select value={botMarket} onChange={(e) => setBotMarket(e.target.value)} className="bg-transparent font-bold outline-none"><option>R_10</option><option>R_25</option><option>R_50</option><option>R_75</option><option>R_100</option><option>1HZ100V</option></select></span>
            <span className="bg-white/90 rounded-full px-2 py-1">Trade Type: <select value={botTradeType} onChange={(e) => setBotTradeType(e.target.value)} className="bg-transparent font-bold outline-none"><option>Matches/Differs</option><option>Over/Under</option><option>Even/Odd</option></select></span>
            <span className="bg-white/90 rounded-full px-2 py-1">Contract: <select value={botContract} onChange={(e) => setBotContract(e.target.value)} className="bg-transparent font-bold outline-none"><option>Differs</option><option>Matches</option><option>Over</option><option>Under</option><option>Even</option><option>Odd</option></select></span>
          </div>
          <p className="font-bold mt-3">Trade options:</p>
          <div className="flex flex-wrap gap-2 mt-2 text-black text-sm">
            <span className="bg-white/90 rounded-full px-2 py-1">Duration: Ticks <input value={botDuration} onChange={(e) => setBotDuration(parseInt(e.target.value) || 1)} type="number" className="w-12 bg-transparent font-bold outline-none text-center" /></span>
            <span className="bg-white/90 rounded-full px-2 py-1">Stake: USD <input value={botStake} onChange={(e) => setBotStake(parseFloat(e.target.value) || 0.35)} type="number" step="0.01" className="w-16 bg-transparent font-bold outline-none text-center" /></span>
            <span className="bg-white/90 rounded-full px-2 py-1">Prediction: <input value={botPrediction} onChange={(e) => setBotPrediction(e.target.value)} type="number" className="w-10 bg-transparent font-bold outline-none text-center" /></span>
          </div>
        </div>
        <div className="bg-[#0F4C6B] text-white rounded-2xl p-3 mt-3">
          <p className="font-bold">🧺 2. Purchase conditions</p>
          <p className="text-sm mt-2">Purchase <b>{botContract} {botPrediction}</b> when last digit is live. Bot uses <b>{isLive ? "LIVE" : "DEMO"}</b> price ${displayPrice.toFixed(2)} • Market {botMarket}</p>
          <p className="text-xs mt-1 opacity-80">Profit ${botProfit2.toFixed(2)} • Trades {botTrades} • {botRunning ? "RUNNING" : "STOPPED"}</p>
        </div>
        <div className="space-y-1 mt-3">{botLog.map((l, i) => <p key={i} className="text-xs font-semibold bg-black/5 p-2 rounded-lg">{l}</p>)}</div>
        <div className="flex gap-2 mt-3 w-full">
          <button onClick={() => { if (accountType === "REAL" && !isAuthorized) return alert("Login with Deriv for REAL."); setBotRunning(!botRunning); }} className={`flex-1 py-4 rounded-2xl font-bold text-white ${botRunning ? "bg-red-600" : "bg-emerald-600"}`}>{botRunning ? "■ STOP BOT" : `▶ Run • $${botStake} ${botContract} ${botPrediction}`}</button>
          <button onClick={() => { setBotRunning(false); setBotProfit2(0); setBotTrades(0); setBotLog([]); }} className="px-4 py-4 rounded-2xl font-bold bg-black/5 text-sm">Reset</button>
        </div>
        <p className="text-[11px] text-slate-500 mt-2 text-center">Tip: Export your bot from Deriv Bot Builder as .xml, then Load XML here. It will auto-fill Stake / Duration / Prediction / Market.</p>
      </div>
      <BottomNav />
    </Page>
  );

  if (screen === "auth") return (
    <Page>
      <TopBar />
      <h2 className="text-2xl font-bold mt-3">Login / Sign Up</h2><p className="text-slate-400 text-sm">Real = Deriv login. Demo = email + password.</p>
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
        <button onClick={() => setScreen("hub")} className="w-full bg-white/5 py-3 rounded-2xl font-semibold text-sm text-slate-300">← Back to Hub</button>
      </div>
      <BottomNav />
    </Page>
  );

  if (screen === "manual") return (
    <Page>
      <TopBar />
      <h2 className="text-xl font-bold mt-2">Manual Trader</h2>
      <p className="text-xs text-slate-400">Market: <b className="text-white">{symbol}</b> • Duration {duration} ticks</p>
      <div className="bg-white/5 border border-white/10 rounded-3xl p-4 mt-3 w-full box-border">
        <div className="flex justify-between"><p className="text-xs text-slate-400 font-bold">{symbol} • {isLive ? "LIVE" : "CONNECTING"}</p><p className="text-xs text-emerald-400 font-bold">Last digit {Math.floor(displayPrice) % 10}</p></div>
        <p className="text-4xl font-bold mt-1">${displayPrice.toFixed(2)}</p>
        <Chart />
        <p className="text-sm text-slate-400 mt-2">Balance ${showBalance.toFixed(2)} • Profit <span className={profit>=0 ? "text-emerald-400" : "text-red-400"}>${profit.toFixed(2)}</span></p>
        {result && <p className={`text-center font-bold mt-2 p-3 rounded-xl text-sm ${result.startsWith("WIN") ? "bg-emerald-500/15 text-emerald-300" : result.startsWith("Placing") ? "bg-amber-500/15 text-amber-300" : "bg-red-500/15 text-red-300"}`}>{result}</p>}
      </div>
      <p className="text-sm font-bold mt-4 mb-2">1 • Trade Type</p>
      <div className="grid grid-cols-2 gap-2 w-full">{[["DIGITS","Digits"],["RISEFALL","Rise / Fall"],["OVERUNDER","Over / Under"],["EVENODD","Even / Odd"]].map(([t,label]:any) => <button key={t} onClick={() => setTradeType(t)} className={`py-3.5 rounded-2xl font-bold text-sm min-w-0 ${tradeType===t ? "bg-amber-400 text-black" : "bg-white/10"}`}>{label}</button>)}</div>
      <p className="text-sm font-bold mt-4 mb-2">2 • Digit %</p>
      <DigitGrid />
      <p className="text-sm font-bold mt-4 mb-2">3 • Stake — Tap + / -</p>
      <div className="bg-white/5 border border-white/10 rounded-3xl p-3 w-full box-border" style={{ minWidth: 0 }}>
        <div className="flex items-center gap-1.5 w-full" style={{ minWidth: 0 }}>
          <button onClick={() => changeStake(-1)} className="w-11 h-12 rounded-xl bg-white/10 text-2xl font-black shrink-0">−</button>
          <div className="flex-1 min-w-0 bg-black/40 border-2 border-amber-400/50 rounded-xl px-1 py-2 text-center overflow-hidden"><p className="text-2xl font-bold text-white leading-none truncate">${stake.toFixed(2)}</p></div>
          <button onClick={() => changeStake(1)} className="w-11 h-12 rounded-xl bg-amber-400 text-black text-2xl font-black shrink-0">+</button>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2">{[0.35,1,2,5,10,50].map((s) => <button key={s} onClick={() => pickStake(s)} className={`flex-1 min-w-[52px] py-2.5 rounded-full font-bold text-xs ${stake===s ? "bg-white text-black" : "bg-white/10"}`}>${s}</button>)}</div>
      </div>
      <div className="flex gap-2 mt-3 w-full"><p className="text-xs text-slate-400 flex-1 pt-2">Duration:</p>{[5,10].map((d) => <button key={d} onClick={() => setDuration(d)} className={`px-4 py-2 rounded-full text-xs font-bold ${duration===d ? "bg-white text-black" : "bg-white/10"}`}>{d} ticks</button>)}</div>
      <div className="grid grid-cols-2 gap-2 mt-3 w-full">
        {tradeType === "DIGITS" && <><button onClick={() => buy("Matches")} className="bg-emerald-500 py-4 rounded-2xl font-bold text-sm">MATCHES {digit} • ${stake}</button><button onClick={() => buy("Differs")} className="bg-red-500 py-4 rounded-2xl font-bold text-sm">DIFFERS {digit} • ${stake}</button></>}
        {tradeType === "RISEFALL" && <><button onClick={() => buy("Rise")} className="bg-emerald-500 py-4 rounded-2xl font-bold text-sm">↑ RISE • ${stake}</button><button onClick={() => buy("Fall")} className="bg-red-500 py-4 rounded-2xl font-bold text-sm">↓ FALL • ${stake}</button></>}
        {tradeType === "OVERUNDER" && <><button onClick={() => buy("Over")} className="bg-emerald-500 py-4 rounded-2xl font-bold text-sm">OVER {digit} • ${stake}</button><button onClick={() => buy("Under")} className="bg-red-500 py-4 rounded-2xl font-bold text-sm">UNDER {digit} • ${stake}</button></>}
        {tradeType === "EVENODD" && <><button onClick={() => buy("Even")} className="bg-emerald-500 py-4 rounded-2xl font-bold text-sm">EVEN • ${stake}</button><button onClick={() => buy("Odd")} className="bg-red-500 py-4 rounded-2xl font-bold text-sm">ODD • ${stake}</button></>}
      </div>
      <BottomNav />
    </Page>
  );

  if (screen === "speedbot") return (
    <Page>
      <TopBar />
      <h2 className="text-xl font-bold mt-2">Speedbot</h2><p className="text-xs text-slate-400">DEMO only • Market {symbol} • {isLive ? "LIVE PRICE" : "CONNECTING"}</p>
      <div className="bg-violet-500/15 border border-violet-400/20 rounded-3xl p-3 mt-3 w-full box-border" style={{ minWidth: 0 }}>
        <p className="text-xs text-slate-300 font-bold">PROFIT</p>
        <p className={`text-4xl font-bold mt-1 ${speedProfit>=0 ? "text-emerald-400" : "text-red-400"}`}>{speedProfit>=0 ? "+" : ""}${speedProfit.toFixed(2)}</p>
        <p className="text-sm text-slate-300 mt-1">Trades {speedTrades} • Wins {speedWins}</p>
        <div className="flex gap-2 mt-3 w-full">
          <button onClick={() => { if (accountType==="REAL") return alert("SpeedBot DEMO only."); setSpeedRunning(!speedRunning); }} className={`flex-1 min-w-0 py-4 rounded-2xl font-bold ${speedRunning ? "bg-red-600" : "bg-violet-500"}`}>{speedRunning ? "■ STOP" : `▶ START • $${speedStake.toFixed(2)}`}</button>
          <button onClick={() => { setSpeedRunning(false); setSpeedProfit(0); setSpeedTrades(0); setSpeedWins(0); setSpeedLog([]); }} className="px-4 py-4 rounded-2xl font-semibold bg-white/10 text-sm shrink-0">Reset</button>
        </div>
        <div className="flex items-center gap-1.5 mt-3 w-full" style={{ minWidth: 0 }}>
          <button onClick={() => changeSpeedStake(-1)} className="w-11 h-12 rounded-xl bg-white/10 text-2xl font-black shrink-0">−</button>
          <div className="flex-1 min-w-0 bg-black/40 border-2 border-violet-400/50 rounded-xl px-1 py-2 text-center overflow-hidden"><p className="text-2xl font-bold text-white leading-none truncate">${speedStake.toFixed(2)}</p></div>
          <button onClick={() => changeSpeedStake(1)} className="w-11 h-12 rounded-xl bg-violet-500 text-white text-2xl font-black shrink-0">+</button>
        </div>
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
      <TopBar />
      <h2 className="text-xl font-bold mt-2">Bot Trading</h2><p className="text-xs text-slate-400">Market {symbol} • DEMO</p>
      <div className="bg-white/5 border border-white/10 rounded-3xl p-4 mt-3 w-full box-border">
        <p className="text-4xl font-bold">${displayPrice.toFixed(2)}</p>
        <Chart />
        <p className="text-sm text-slate-400 mt-2">Balance ${showBalance.toFixed(2)} • Bot Profit ${botProfit.toFixed(2)}</p>
      </div>
      <div className="bg-white/5 border border-white/10 rounded-3xl p-3 mt-3 w-full box-border">
        <div className="flex items-center gap-1.5 w-full"><button onClick={() => changeStake(-1)} className="w-11 h-12 rounded-xl bg-white/10 text-2xl font-black shrink-0">−</button><div className="flex-1 min-w-0 bg-black/40 border-2 border-amber-400/50 rounded-xl px-1 py-2 text-center"><p className="text-2xl font-bold">${stake.toFixed(2)}</p></div><button onClick={() => changeStake(1)} className="w-11 h-12 rounded-xl bg-amber-400 text-black text-2xl font-black shrink-0">+</button></div>
      </div>
      <button onClick={() => setRunning(!running)} className={`w-full py-4 rounded-2xl font-bold mt-3 ${running ? "bg-red-600" : "bg-emerald-500"}`}>{running ? "■ STOP BOT" : `▶ START BOT • $${stake.toFixed(2)}`}</button>
      <div className="mt-4"><DigitGrid /></div>
      {modal && <div className="fixed inset-0 bg-black/70 flex items-end justify-center z-50 p-4"><div className="bg-[#12182E] w-full max-w-[480px] rounded-3xl p-5 border border-white/10 box-border"><h3 className="text-xl font-bold capitalize">{modal} — {accountType}</h3>{accountType === "REAL" ? <p className="text-sm mt-2 text-slate-300">Real: Deriv App → Cashier → {modal} via M-Pesa.</p> : <><input value={amount} onChange={(e) => setAmount(e.target.value)} type="text" inputMode="decimal" placeholder="Amount USD" className="bg-white/5 border border-white/10 rounded-xl p-4 mt-4 w-full outline-none" /><input value={phone} onChange={(e) => setPhone(e.target.value)} type="text" inputMode="tel" placeholder="M-Pesa Number" className="bg-white/5 border border-white/10 rounded-xl p-4 mt-3 w-full outline-none" /><button onClick={modal === "deposit" ? doDeposit : doWithdraw} className="w-full bg-amber-400 text-black py-4 rounded-xl font-bold mt-4 capitalize">Confirm {modal}</button></>}<button onClick={() => setModal("")} className="w-full py-3 font-semibold mt-1 text-slate-300">Close</button></div></div>}
      <BottomNav />
    </Page>
  );
}
