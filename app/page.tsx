"use client";
import { useState, useEffect, useRef } from "react";
const DERIV_APP_ID = "35eLUjSU3AvowooChKmRv";

export default function App() {
  const [screen, setScreen] = useState("hub");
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
  const [accountType, setAccountType] = useState("DEMO");
  const [derivBalance, setDerivBalance] = useState<number | null>(null);
  const [derivLogin, setDerivLogin] = useState("");
  const [connectMsg, setConnectMsg] = useState("Connecting...");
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
  const [tickCount, setTickCount] = useState(0);
  const [botXml, setBotXml] = useState("");
  const [botName, setBotName] = useState("No bot loaded");
  const [botMarket, setBotMarket] = useState("R_100");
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
  const showBalance = accountType === "REAL" ? (derivBalance ?? 0) : balance;
  const changeStake = (d: number) => setStake(Math.max(0.35, +(stake + d).toFixed(2)));
  const changeSpeedStake = (d: number) => setSpeedStake(Math.max(0.35, +(speedStake + d).toFixed(2)));

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const parsed: any[] = []; let i = 1;
    while (params.has(`acct${i}`) && params.has(`token${i}`)) { parsed.push({ acct: params.get(`acct${i}`) || "", token: params.get(`token${i}`) || "", cur: params.get(`cur${i}`) || "USD" }); i++; }
    if (parsed.length > 0) { setActiveAccount(parsed[0]); localStorage.setItem("deriv_accounts", JSON.stringify(parsed)); window.history.replaceState({}, document.title, window.location.pathname); }
    else { const saved = localStorage.getItem("deriv_accounts"); if (saved) setActiveAccount(JSON.parse(saved)[0]); const st = localStorage.getItem("kirimi_deriv_token"); if (st) { /* token loaded on connect */ } }
  }, []);

  useEffect(() => { if (isLive) return; const id = setInterval(() => setPrice((p) => { setPrevPrice(p); const np = +(p + (Math.random() - 0.48) * 1.2).toFixed(2); setPriceHist((h) => [...h.slice(-29), np]); return np; }), 1000); return () => clearInterval(id); }, [isLive]);
  useEffect(() => { const last = Math.floor(displayPrice) % 10; setDigitCounts((c) => { const n = [...c]; n[last] += 1; return n; }); setPriceHist((h) => [...h.slice(-29), displayPrice]); }, [displayPrice]);
  const totalDigits = digitCounts.reduce((a,b) => a+b, 0);
  const digitPct = digitCounts.map((c) => Math.round((c/totalDigits)*100));
  const maxPct = Math.max(...digitPct); const minPct = Math.min(...digitPct);

  useEffect(() => {
    let closed = false; let rt: any = null;
    const connect = () => {
      if (closed) return; setConnectMsg(`Connecting ${symbol}...`);
      const socket = new WebSocket(`wss://ws.derivws.com/websockets/v3?app_id=${DERIV_APP_ID}`);
      wsDeriv.current = socket;
      socket.onopen = () => { socket.send(JSON.stringify({ ticks: symbol, subscribe: 1 })); const tok = localStorage.getItem("kirimi_deriv_token"); if (tok) socket.send(JSON.stringify({ authorize: tok })); };
      socket.onmessage = (e) => {
        const data = JSON.parse(e.data);
        if (data.error) { setConnectMsg(data.error.message); return; }
        if (data.msg_type === "authorize") { setIsAuthorized(true); setDerivBalance(data.authorize.balance); setDerivLogin(data.authorize.loginid); setAccountType(data.authorize.loginid.startsWith("VR") ? "DEMO" : "REAL"); setConnectMsg(`Logged in ${data.authorize.loginid}`); socket.send(JSON.stringify({ balance: 1, subscribe: 1 })); }
        if (data.msg_type === "balance") setDerivBalance(data.balance.balance);
        if (data.msg_type === "tick") { setRealPrice(data.tick.quote); setTickCount((c) => c+1); setConnectMsg(`LIVE ${symbol}`); }
        if (data.msg_type === "buy") setConnectMsg(`Trade executed ${data.buy.contract_id}`);
      };
      socket.onerror = () => setConnectMsg("Connection error - retrying...");
      socket.onclose = () => { if (!closed) { setConnectMsg("Disconnected - reconnecting..."); rt = setTimeout(connect, 3000); } };
    };
    connect(); return () => { closed = true; if (rt) clearTimeout(rt); try { wsDeriv.current?.close(); } catch {} };
  }, [symbol]);

  useEffect(() => { setSymbol(botMarket); }, [botMarket]);

  const loadXmlFile = (e: any) => {
    const f = e.target.files?.[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const txt = String(r.result || ""); setBotXml(txt); setBotName(f.name);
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
      alert(`Loaded ${f.name}`);
    };
    r.readAsText(f);
  };

  useEffect(() => {
    if (!botRunning) return;
    const id = setInterval(() => {
      const last = Math.floor(displayPrice) % 10; let win = false;
      if (botContract === "Differs") win = last !== parseInt(botPrediction);
      if (botContract === "Matches") win = last === parseInt(botPrediction);
      if (botContract === "Over") win = last > parseInt(botPrediction);
      if (botContract === "Under") win = last < parseInt(botPrediction);
      if (botContract === "Even") win = last % 2 === 0;
      if (botContract === "Odd") win = last % 2 !== 0;
      const amt = win ? +(botStake * 0.85).toFixed(2) : -botStake;
      setBotProfit2((p) => +(p + amt).toFixed(2)); setBotTrades((t) => t + 1);
      if (accountType === "DEMO") setBalance((b) => +(b + amt).toFixed(2));
      setBotLog((l) => [`${win ? "WIN" : "LOSS"} ${botContract} ${botPrediction} • Digit ${last} • ${amt >= 0 ? "+" : ""}$${amt.toFixed(2)}`, ...l].slice(0, 6));
    }, 1000); return () => clearInterval(id);
  }, [botRunning, botStake, botPrediction, botContract, botMarket, accountType]);

  const loginWithToken = () => { const t = tokenInput.trim(); if (!t) return alert("Paste Deriv API Token"); localStorage.setItem("kirimi_deriv_token", t); if (wsDeriv.current?.readyState === 1) wsDeriv.current.send(JSON.stringify({ authorize: t })); setScreen("hub"); };
  const handleDerivLogin = () => { window.location.href = `https://oauth.deriv.com/oauth2/authorize?app_id=${DERIV_APP_ID}&l=EN&brand=deriv`; };
  const loginDemo = () => { if (!email || !pass) return alert("Enter email + password"); localStorage.setItem("kirimi_user", JSON.stringify({ email })); setScreen("hub"); };
  const signupDemo = () => { if (!email || !pass) return alert("Enter email + password"); localStorage.setItem("kirimi_user", JSON.stringify({ email })); localStorage.setItem("kirimi_"+email, pass); alert("Welcome " + email); setScreen("hub"); };

  useEffect(() => { if (!running) return; const id = setInterval(() => { const win = Math.random() > 0.45; const amt = win ? stake*0.85 : -stake; setBotProfit((p) => +(p+amt).toFixed(2)); if (accountType === "DEMO") setBalance((b) => +(b+amt).toFixed(2)); }, 3000); return () => clearInterval(id); }, [running, stake, accountType]);
  useEffect(() => { if (!speedRunning) return; const delay = speedMode === "TURBO" ? 100 : 200; const id = setInterval(() => { const last = Math.floor(Math.random()*10); const win = last !== parseInt(digit); const amt = win ? +(speedStake*0.85).toFixed(2) : -speedStake; setSpeedProfit((p) => +(p+amt).toFixed(2)); setSpeedTrades((t) => t+1); if (win) setSpeedWins((w) => w+1); if (accountType === "DEMO") setBalance((b) => +(b+amt).toFixed(2)); setSpeedLog((l) => [`${win ? "WIN" : "LOSS"} Digit ${last} ${amt>=0 ? "+" : ""}$${amt.toFixed(2)}`, ...l].slice(0,5)); }, delay); return () => clearInterval(id); }, [speedRunning, speedStake, digit, accountType, speedMode]);

  const buy = (type: string) => {
    if (accountType === "REAL" && isAuthorized && wsDeriv.current) {
      let contract_type = "CALL"; let barrier: any = undefined;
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
    const amt = win ? stake*0.85 : -stake; setProfit((p) => +(p+amt).toFixed(2)); if (accountType === "DEMO") setBalance((b) => +(b+amt).toFixed(2)); setResult(win ? `WIN • ${label} +$${(stake*0.85).toFixed(2)}` : `LOSS • ${label} -$${stake.toFixed(2)}`);
  };

  // ---- DERIV STYLE SHARED ----
  const Page = ({ children }: any) => (
    <div className="bg-[#F2F3F5] text-[#333333] w-full" style={{ minHeight: "100vh", overflowY: "auto", overflowX: "hidden", width: "100vw", maxWidth: "100vw" }}>
      <style>{`html,body{overflow-y:auto !important;overflow-x:hidden !important;height:auto !important;width:100vw !important;max-width:100vw !important;margin:0 !important;padding:0 !important;background:#F2F3F5 !important;} *,*::before,*::after{box-sizing:border-box !important;max-width:100vw !important;}`}</style>
      <div className="w-full mx-auto px-3 pb-[90px]" style={{ maxWidth: "480px" }}>{children}</div>
    </div>
  );
  const Header = () => (
    <div className="bg-white -mx-3 px-3 pt-3 pb-3 sticky top-0 z-20 border-b border-black/5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2"><div className="w-8 h-8 rounded-lg bg-[#FF444F] text-white font-black flex items-center justify-center">K</div><p className="font-black text-[16px] tracking-tight">KIRIMI <span className="text-[#FF444F]">TRADERS</span></p></div>
        <button onClick={() => setScreen("auth")} className="bg-[#FF444F] text-white px-4 py-2 rounded-full text-xs font-bold">Log In</button>
      </div>
      <div className="flex items-center justify-between mt-3 bg-[#F2F3F5] rounded-full p-1">
        <button onClick={() => setAccountType("DEMO")} className={`flex-1 py-2 rounded-full text-xs font-bold ${accountType==="DEMO" ? "bg-white shadow" : "text-slate-500"}`}>DEMO</button>
        <button onClick={() => { setAccountType("REAL"); if (!isAuthorized) alert("Login with Deriv for REAL."); }} className={`flex-1 py-2 rounded-full text-xs font-bold ${accountType==="REAL" ? "bg-[#FF444F] text-white shadow" : "text-slate-500"}`}>REAL</button>
      </div>
      <div className="flex justify-between mt-2 px-1"><span className="text-xs text-slate-500">Balance • {accountType}</span><span className="text-sm font-black">${showBalance.toFixed(2)} USD</span></div>
      {isAuthorized && <p className="text-[11px] text-emerald-600 font-bold px-1">● {derivLogin} • {connectMsg}</p>}
    </div>
  );
  const Tabs = () => (
    <div className="flex gap-1 mt-3 bg-white rounded-full p-1 border border-black/5">
      {[["hub","Dashboard"],["builder","Bot Builder"],["manual","Chart"],["speedbot","Speedbot"]].map(([s,l]:any) => <button key={s} onClick={() => setScreen(s)} className={`flex-1 py-2.5 rounded-full text-xs font-bold whitespace-nowrap ${screen===s ? "bg-[#0F4C6B] text-white" : "text-slate-500"}`}>{l}</button>)}
    </div>
  );
  const BottomNav = () => (
    <div className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-black/10">
      <div className="mx-auto flex justify-around py-2" style={{ maxWidth: "480px" }}>
        {[["hub","Dashboard","🏠"],["builder","Builder","🧩"],["manual","Chart","📈"],["speedbot","Speed","⚡"],["auth","Login","👤"]].map(([s,l,ic]:any) => <button key={s} onClick={() => setScreen(s)} className={`flex flex-col items-center px-2 py-1 rounded-xl text-[11px] font-semibold ${screen===s ? "text-[#FF444F]" : "text-slate-400"}`}><span className="text-lg">{ic}</span>{l}</button>)}
      </div>
    </div>
  );
  const ChartCard = () => {
    const min = Math.min(...priceHist); const max = Math.max(...priceHist); const range = max - min || 1;
    const points = priceHist.map((p,i) => `${(i/(priceHist.length-1))*300},${60-((p-min)/range)*50}`).join(" ");
    const up = priceHist[priceHist.length-1] >= priceHist[0];
    return (
      <div className="bg-white rounded-2xl p-4 mt-3 border border-black/5">
        <div className="flex justify-between"><p className="text-xs font-bold text-slate-500">{symbol}</p><p className={`text-xs font-bold ${isLive ? "text-emerald-600" : "text-amber-600"}`}>{isLive ? "● LIVE" : "○ CONNECTING"}</p></div>
        <p className="text-[32px] font-black leading-none mt-1">${displayPrice.toFixed(2)}</p>
        <p className="text-[11px] text-slate-400 mt-1">Ticks {tickCount} • {connectMsg}</p>
        <svg viewBox="0 0 300 70" className="w-full h-[80px] mt-2"><polyline fill="none" stroke={up ? "#00A86B" : "#FF444F"} strokeWidth="2.5" points={points} /></svg>
        <div className="flex justify-between text-[11px] text-slate-400"><span>Low ${min.toFixed(2)}</span><span>High ${max.toFixed(2)}</span></div>
        <div className="flex flex-wrap gap-1.5 mt-3">{["R_10","R_25","R_50","R_75","R_100","1HZ100V"].map((s) => <button key={s} onClick={() => setSymbol(s)} className={`px-3 py-2 rounded-full text-xs font-bold ${symbol===s ? "bg-[#0F4C6B] text-white" : "bg-[#F2F3F5]"}`}>{s==="1HZ100V" ? "V100 (1s)" : s}</button>)}</div>
      </div>
    );
  };
  const DigitCard = () => (
    <div className="bg-white rounded-2xl p-4 mt-3 border border-black/5">
      <div className="flex justify-between"><p className="text-sm font-bold">Digits • %</p><p className="text-xs text-slate-400">{totalDigits} ticks</p></div>
      <div className="grid grid-cols-5 gap-2 mt-3">
        {["0","1","2","3","4","5","6","7","8","9"].map((d) => { const p = digitPct[parseInt(d)]; return <button key={d} onClick={() => setDigit(d)} className={`rounded-xl py-2.5 text-center border ${digit===d ? "border-[#FF444F] border-2 bg-red-50" : "border-black/5 bg-[#F2F3F5]"} ${p===maxPct ? "bg-emerald-50" : p===minPct ? "bg-red-50" : ""}`}><p className="font-black text-sm">{d}</p><p className="text-[11px] font-bold text-slate-500">{p}%</p></button>; })}
      </div>
      <p className="text-xs text-slate-500 mt-2">Most: <b className="text-emerald-600">{digitPct.indexOf(maxPct)} • {maxPct}%</b> • Least: <b className="text-red-500">{digitPct.indexOf(minPct)} • {minPct}%</b></p>
    </div>
  );
  const Tool = ({ icon, title, desc, go }: any) => (
    <button onClick={() => setScreen(go)} className="bg-white rounded-2xl p-4 text-left border border-black/5 w-full">
      <div className="text-2xl">{icon}</div><p className="font-bold mt-2 text-[15px]">{title}</p><p className="text-xs text-slate-500 mt-1">{desc}</p><p className="text-xs font-bold text-[#FF444F] mt-2">Open →</p>
    </button>
  );

  if (screen === "hub") return (
    <Page><Header /><Tabs />
      <button onClick={handleDerivLogin} className="w-full bg-[#FF444F] text-white py-3.5 rounded-full font-bold text-sm mt-3">Login with Deriv → Real Account</button>
      <ChartCard /><DigitCard />
      <h2 className="text-[15px] font-bold mt-4 mb-2 px-1">Tools</h2>
      <div className="grid grid-cols-2 gap-3">
        <Tool icon="🧩" title="Bot Builder" desc="Load XML bot, Quick strategy" go="builder" />
        <Tool icon="📈" title="Manual Trader" desc="Place single contracts" go="manual" />
        <Tool icon="⚡" title="Speedbot" desc="Fast auto trading" go="speedbot" />
        <Tool icon="🤖" title="Free Bots" desc="Ready-made bots" go="bot" />
      </div>
      <p className="text-[11px] text-slate-400 text-center mt-4 leading-relaxed">Trading carries risk. You may lose some or all of your money.<br />Accounts are provided by Deriv.</p>
      <BottomNav />
    </Page>
  );

  if (screen === "builder") return (
    <Page><Header /><Tabs />
      <div className="bg-white rounded-2xl p-4 mt-3 border border-black/5">
        <div className="flex gap-2">
          <label className="flex-1 bg-[#FF444F] text-white py-3 rounded-xl font-bold text-center text-sm cursor-pointer">📁 Load XML Bot<input type="file" accept=".xml,.txt" onChange={loadXmlFile} className="hidden" /></label>
          <button onClick={() => { if (!botXml) return alert("Load an XML bot first"); const b = new Blob([botXml], { type: "text/xml" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = botName; a.click(); }} className="flex-1 bg-[#F2F3F5] py-3 rounded-xl font-bold text-sm">💾 Save XML</button>
        </div>
        <p className="text-xs font-bold mt-2 text-slate-600">Loaded: {botName}</p>
        <button className="w-full bg-[#FF444F] text-white py-3 rounded-xl font-bold mt-3 text-sm">Quick strategy</button>
        <div className="bg-[#0F4C6B] text-white rounded-2xl p-4 mt-3">
          <p className="font-bold text-sm">1. Trade parameters</p>
          <div className="flex flex-wrap gap-2 mt-3 text-black text-xs">
            <span className="bg-white rounded-full px-3 py-2">Market: <select value={botMarket} onChange={(e) => setBotMarket(e.target.value)} className="bg-transparent font-bold outline-none"><option>R_10</option><option>R_25</option><option>R_50</option><option>R_75</option><option>R_100</option><option>1HZ100V</option></select></span>
            <span className="bg-white rounded-full px-3 py-2">Contract: <select value={botContract} onChange={(e) => setBotContract(e.target.value)} className="bg-transparent font-bold outline-none"><option>Differs</option><option>Matches</option><option>Over</option><option>Under</option><option>Even</option><option>Odd</option></select></span>
          </div>
          <p className="font-bold text-sm mt-4">Trade options:</p>
          <div className="flex flex-wrap gap-2 mt-2 text-black text-xs">
            <span className="bg-white rounded-full px-3 py-2">Duration: <input value={botDuration} onChange={(e) => setBotDuration(parseInt(e.target.value) || 1)} type="number" className="w-10 bg-transparent font-bold outline-none text-center" /> Ticks</span>
            <span className="bg-white rounded-full px-3 py-2">Stake: USD <input value={botStake} onChange={(e) => setBotStake(parseFloat(e.target.value) || 0.35)} type="number" step="0.01" className="w-14 bg-transparent font-bold outline-none text-center" /></span>
            <span className="bg-white rounded-full px-3 py-2">Prediction: <input value={botPrediction} onChange={(e) => setBotPrediction(e.target.value)} type="number" className="w-10 bg-transparent font-bold outline-none text-center" /></span>
          </div>
        </div>
        <div className="bg-[#0F4C6B] text-white rounded-2xl p-4 mt-3">
          <p className="font-bold text-sm">2. Purchase conditions</p>
          <p className="text-xs mt-2 leading-relaxed">Purchase <b>{botContract} {botPrediction}</b> on {botMarket} • {isLive ? "LIVE" : "DEMO"} ${displayPrice.toFixed(2)}</p>
          <p className="text-xs mt-1 opacity-80">Profit ${botProfit2.toFixed(2)} • Trades {botTrades} • {botRunning ? "RUNNING" : "STOPPED"}</p>
        </div>
        <div className="space-y-1 mt-3">{botLog.map((l,i) => <p key={i} className="text-xs font-semibold bg-[#F2F3F5] p-3 rounded-xl">{l}</p>)}</div>
        <div className="flex gap-2 mt-3">
          <button onClick={() => { if (accountType==="REAL" && !isAuthorized) return alert("Login with Deriv for REAL."); setBotRunning(!botRunning); }} className={`flex-1 py-4 rounded-full font-bold text-white text-sm ${botRunning ? "bg-red-600" : "bg-[#00A86B]"}`}>{botRunning ? "■ STOP BOT" : `▶ Run • $${botStake} ${botContract} ${botPrediction}`}</button>
          <button onClick={() => { setBotRunning(false); setBotProfit2(0); setBotTrades(0); setBotLog([]); }} className="px-5 py-4 rounded-full font-bold bg-[#F2F3F5] text-sm">Reset</button>
        </div>
      </div>
      <BottomNav />
    </Page>
  );

  if (screen === "auth") return (
    <Page><Header /><Tabs />
      <div className="bg-white rounded-2xl p-4 mt-3 border border-black/5">
        <h2 className="text-xl font-black">Login / Sign Up</h2><p className="text-xs text-slate-500 mt-1">Real = Deriv login. Demo = email + password.</p>
        <button onClick={handleDerivLogin} className="w-full bg-[#FF444F] text-white py-4 rounded-full font-bold mt-4 text-sm">Login with Deriv → Real</button>
        {isAuthorized && <p className="text-xs text-emerald-600 font-bold mt-2 text-center">Logged in: {derivLogin}</p>}
        <p className="text-sm font-bold mt-5">Or connect with API Token</p>
        <input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="bg-[#F2F3F5] rounded-2xl p-4 w-full outline-none mt-2 text-sm" />
        <button onClick={loginWithToken} className="w-full bg-black text-white py-4 rounded-full font-bold mt-2 text-sm">Connect with Token</button>
        <p className="text-[11px] text-slate-400 text-center mt-2">{connectMsg}</p>
        <p className="text-sm font-bold mt-5">Demo Account</p>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (Demo)" className="bg-[#F2F3F5] rounded-2xl p-4 w-full outline-none mt-2 text-sm" />
        <input value={pass} onChange={(e) => setPass(e.target.value)} type="password" placeholder="Password" className="bg-[#F2F3F5] rounded-2xl p-4 w-full outline-none mt-2 text-sm" />
        <button onClick={loginDemo} className="w-full bg-[#FF444F] text-white py-4 rounded-full font-bold mt-3 text-sm">Log In</button>
        <button onClick={signupDemo} className="w-full bg-black text-white py-4 rounded-full font-bold mt-2 text-sm">Sign Up — Create Demo Account</button>
      </div>
      <BottomNav />
    </Page>
  );

  if (screen === "manual") return (
    <Page><Header /><Tabs />
      <ChartCard />
      <div className="bg-white rounded-2xl p-4 mt-3 border border-black/5">
        <p className="text-sm text-slate-500">Balance ${showBalance.toFixed(2)} • Profit <span className={profit>=0 ? "text-emerald-600 font-bold" : "text-red-500 font-bold"}>${profit.toFixed(2)}</span></p>
        {result && <p className={`text-center font-bold mt-2 p-3 rounded-xl text-sm ${result.startsWith("WIN") ? "bg-emerald-50 text-emerald-700" : result.startsWith("Placing") ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-600"}`}>{result}</p>}
        <p className="text-sm font-bold mt-4">Trade Type</p>
        <div className="grid grid-cols-2 gap-2 mt-2">{[["DIGITS","Digits"],["RISEFALL","Rise / Fall"],["OVERUNDER","Over / Under"],["EVENODD","Even / Odd"]].map(([t,l]:any) => <button key={t} onClick={() => setTradeType(t)} className={`py-3 rounded-full font-bold text-xs ${tradeType===t ? "bg-[#0F4C6B] text-white" : "bg-[#F2F3F5]"}`}>{l}</button>)}</div>
        <p className="text-sm font-bold mt-4">Stake</p>
        <div className="flex items-center gap-2 mt-2"><button onClick={() => changeStake(-1)} className="w-11 h-12 rounded-full bg-[#F2F3F5] text-2xl font-black shrink-0">−</button><div className="flex-1 bg-[#F2F3F5] rounded-full py-3 text-center"><p className="text-xl font-black">${stake.toFixed(2)}</p></div><button onClick={() => changeStake(1)} className="w-11 h-12 rounded-full bg-[#FF444F] text-white text-2xl font-black shrink-0">+</button></div>
        <div className="flex flex-wrap gap-1.5 mt-2">{[0.35,1,2,5,10,50].map((s) => <button key={s} onClick={() => setStake(s)} className={`flex-1 min-w-[52px] py-2.5 rounded-full font-bold text-xs ${stake===s ? "bg-black text-white" : "bg-[#F2F3F5]"}`}>${s}</button>)}</div>
        <div className="flex gap-2 mt-3 items-center"><p className="text-xs text-slate-500 flex-1">Duration:</p>{[5,10].map((d) => <button key={d} onClick={() => setDuration(d)} className={`px-4 py-2 rounded-full text-xs font-bold ${duration===d ? "bg-black text-white" : "bg-[#F2F3F5]"}`}>{d} ticks</button>)}</div>
        <div className="grid grid-cols-2 gap-2 mt-3">
          {tradeType === "DIGITS" && <><button onClick={() => buy("Matches")} className="bg-[#00A86B] text-white py-4 rounded-full font-bold text-sm">MATCHES {digit}</button><button onClick={() => buy("Differs")} className="bg-[#FF444F] text-white py-4 rounded-full font-bold text-sm">DIFFERS {digit}</button></>}
          {tradeType === "RISEFALL" && <><button onClick={() => buy("Rise")} className="bg-[#00A86B] text-white py-4 rounded-full font-bold text-sm">↑ RISE</button><button onClick={() => buy("Fall")} className="bg-[#FF444F] text-white py-4 rounded-full font-bold text-sm">↓ FALL</button></>}
          {tradeType === "OVERUNDER" && <><button onClick={() => buy("Over")} className="bg-[#00A86B] text-white py-4 rounded-full font-bold text-sm">OVER {digit}</button><button onClick={() => buy("Under")} className="bg-[#FF444F] text-white py-4 rounded-full font-bold text-sm">UNDER {digit}</button></>}
          {tradeType === "EVENODD" && <><button onClick={() => buy("Even")} className="bg-[#00A86B] text-white py-4 rounded-full font-bold text-sm">EVEN</button><button onClick={() => buy("Odd")} className="bg-[#FF444F] text-white py-4 rounded-full font-bold text-sm">ODD</button></>}
        </div>
      </div>
      <DigitCard />
      <BottomNav />
    </Page>
  );

  if (screen === "speedbot") return (
    <Page><Header /><Tabs />
      <div className="bg-white rounded-2xl p-4 mt-3 border border-black/5">
        <p className="text-xs font-bold text-slate-500">PROFIT • DEMO ONLY</p>
        <p className={`text-[32px] font-black mt-1 ${speedProfit>=0 ? "text-emerald-600" : "text-red-500"}`}>{speedProfit>=0 ? "+" : ""}${speedProfit.toFixed(2)}</p>
        <p className="text-sm text-slate-500">Trades {speedTrades} • Wins {speedWins}</p>
        <div className="flex gap-2 mt-3"><button onClick={() => { if (accountType==="REAL") return alert("SpeedBot DEMO only."); setSpeedRunning(!speedRunning); }} className={`flex-1 py-4 rounded-full font-bold text-white text-sm ${speedRunning ? "bg-red-600" : "bg-[#7C3AED]"}`}>{speedRunning ? "■ STOP" : `▶ START • $${speedStake.toFixed(2)}`}</button><button onClick={() => { setSpeedRunning(false); setSpeedProfit(0); setSpeedTrades(0); setSpeedWins(0); setSpeedLog([]); }} className="px-5 py-4 rounded-full font-bold bg-[#F2F3F5] text-sm">Reset</button></div>
        <div className="flex items-center gap-2 mt-3"><button onClick={() => changeSpeedStake(-1)} className="w-11 h-12 rounded-full bg-[#F2F3F5] text-2xl font-black shrink-0">−</button><div className="flex-1 bg-[#F2F3F5] rounded-full py-3 text-center"><p className="text-xl font-black">${speedStake.toFixed(2)}</p></div><button onClick={() => changeSpeedStake(1)} className="w-11 h-12 rounded-full bg-[#7C3AED] text-white text-2xl font-black shrink-0">+</button></div>
        <div className="flex gap-2 mt-3"><button onClick={() => setSpeedMode("SUPER")} className={`flex-1 py-3 rounded-full font-bold text-xs ${speedMode==="SUPER" ? "bg-[#7C3AED] text-white" : "bg-[#F2F3F5]"}`}>SUPER • 5/sec</button><button onClick={() => setSpeedMode("TURBO")} className={`flex-1 py-3 rounded-full font-bold text-xs ${speedMode==="TURBO" ? "bg-[#D946EF] text-white" : "bg-[#F2F3F5]"}`}>TURBO • 10/sec</button></div>
      </div>
      <div className="space-y-2 mt-3">{speedLog.map((l,i) => <p key={i} className="text-xs font-semibold bg-white p-3 rounded-xl border border-black/5">{l}</p>)}</div>
      <DigitCard /><ChartCard />
      <BottomNav />
    </Page>
  );

  return (
    <Page><Header /><Tabs />
      <ChartCard />
      <div className="bg-white rounded-2xl p-4 mt-3 border border-black/5">
        <p className="text-sm text-slate-500">Balance ${showBalance.toFixed(2)} • Bot Profit ${botProfit.toFixed(2)}</p>
        <div className="flex items-center gap-2 mt-3"><button onClick={() => changeStake(-1)} className="w-11 h-12 rounded-full bg-[#F2F3F5] text-2xl font-black shrink-0">−</button><div className="flex-1 bg-[#F2F3F5] rounded-full py-3 text-center"><p className="text-xl font-black">${stake.toFixed(2)}</p></div><button onClick={() => changeStake(1)} className="w-11 h-12 rounded-full bg-[#FF444F] text-white text-2xl font-black shrink-0">+</button></div>
        <button onClick={() => setRunning(!running)} className={`w-full py-4 rounded-full font-bold mt-3 text-white text-sm ${running ? "bg-red-600" : "bg-[#00A86B]"}`}>{running ? "■ STOP BOT" : `▶ START BOT • $${stake.toFixed(2)}`}</button>
      </div>
      <DigitCard />
      <BottomNav />
    </Page>
  );
}
