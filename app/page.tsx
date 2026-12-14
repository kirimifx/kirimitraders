"use client";
import { useEffect, useRef, useState } from "react";
type Candle = { open: number; high: number; low: number; close: number };
export default function App() {
  const [screen, setScreen] = useState<"home" | "manual" | "bot" | "premium" | "speed" | "load">("home");
  const [price, setPrice] = useState(2132.36);
  const [candles, setCandles] = useState<Candle[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [manualDigit, setManualDigit] = useState("5");
  const [manualStake, setManualStake] = useState(1);
  const [manualBalance, setManualBalance] = useState(3.06);
  const [manualProfit, setManualProfit] = useState(0);
  const [manualResult, setManualResult] = useState("");
  const [mode, setMode] = useState<"demo" | "real">("demo");
  const [botTab, setBotTab] = useState("charts");
  const [botBalance, setBotBalance] = useState(1000);
  const [realBalance, setRealBalance] = useState<number | null>(null);
  const [apiToken, setApiToken] = useState("");
  const [connected, setConnected] = useState(false);
  const [running, setRunning] = useState(false);
  const [botProfit, setBotProfit] = useState(0);
  const [botTrades, setBotTrades] = useState(0);
  const [botDigit, setBotDigit] = useState("0");
  const [botStake, setBotStake] = useState(1);
  const [log, setLog] = useState<string[]>(["Bot ready."]);
  const wsRef = useRef<WebSocket | null>(null);
  const addLog = (m: string) => setLog((p) => [new Date().toLocaleTimeString() + " - " + m, ...p].slice(0, 20));
  useEffect(() => {
    let p = 2120; const arr: Candle[] = [];
    for (let i = 0; i < 40; i++) {
      const open = p; const close = p + (Math.random() - 0.45) * 4;
      const high = Math.max(open, close) + Math.random() * 1.5;
      const low = Math.min(open, close) - Math.random() * 1.5;
      arr.push({ open, high, low, close }); p = close;
    }
    setCandles(arr); setPrice(p);
  }, []);
  useEffect(() => {
    const id = setInterval(() => {
      setPrice((p) => +(p + (Math.random() - 0.48) * 1.2).toFixed(2));
      setCandles((prev) => {
        if (!prev.length) return prev;
        const last = { ...prev[prev.length - 1] };
        const nc = last.close + (Math.random() - 0.48) * 1.2;
        last.close = nc; last.high = Math.max(last.high, nc); last.low = Math.min(last.low, nc);
        const next = [...prev.slice(-39), last];
        if (Math.random() > 0.82) next.push({ open: nc, high: nc + 0.5, low: nc - 0.5, close: nc });
        return next.slice(-40);
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);
  const manualBuy = (type: string) => {
    const lastDigit = Math.floor(price) % 10;
    const win = type === "Matches" ? lastDigit === parseInt(manualDigit) : lastDigit !== parseInt(manualDigit);
    const amt = win ? manualStake * 0.85 : -manualStake;
    setManualProfit((p) => +(p + amt).toFixed(2)); setManualBalance((b) => +(b + amt).toFixed(2));
    setManualResult(win ? `WIN! Digit ${lastDigit} +$${(manualStake*0.85).toFixed(2)}` : `LOSS! Digit ${lastDigit} -$${manualStake.toFixed(2)}`);
  };
  const connectReal = () => {
    if (!apiToken) { alert("Paste Deriv API Token"); return; }
    const ws = new WebSocket("wss://ws.derivws.com/websockets/v3?app_id=1089");
    wsRef.current = ws;
    ws.onopen = () => { ws.send(JSON.stringify({ authorize: apiToken })); addLog("Connecting..."); };
    ws.onmessage = (e) => {
      const d = JSON.parse(e.data);
      if (d.msg_type === "authorize" && !d.error) { setConnected(true); setRealBalance(d.authorize.balance); addLog(`Connected $${d.authorize.balance}`); ws.send(JSON.stringify({ ticks: "R_100", subscribe: 1 })); ws.send(JSON.stringify({ balance: 1, subscribe: 1 })); }
      if (d.msg_type === "tick") setPrice(d.tick.quote);
      if (d.msg_type === "balance") setRealBalance(d.balance.balance);
      if (d.msg_type === "buy" && !d.error) { addLog(`Trade ${d.buy.contract_id}`); setBotTrades((t) => t + 1); }
      if (d.error) addLog("Error: " + d.error.message);
    };
  };
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      if (mode === "demo") {
        const win = Math.random() > 0.45; const amt = win ? botStake * 0.85 : -botStake;
        setBotProfit((p) => +(p + amt).toFixed(2)); setBotBalance((b) => +(b + amt).toFixed(2)); setBotTrades((t) => t + 1);
        addLog(win ? `DEMO WIN +$${(botStake*0.85).toFixed(2)}` : `DEMO LOSS -$${botStake.toFixed(2)}`);
      } else {
        if (!connected || !wsRef.current) return;
        wsRef.current.send(JSON.stringify({ buy: 1, price: botStake, parameters: { amount: botStake, basis: "stake", contract_type: "DIGITMATCH", barrier: botDigit, currency: "USD", duration: 5, duration_unit: "t", symbol: "R_100" } }));
        addLog(`REAL $${botStake} Matches ${botDigit}`);
      }
    }, 6000);
    return () => clearInterval(id);
  }, [running, mode, connected, botStake, botDigit]);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas || !candles.length) return;
    const ctx = canvas.getContext("2d"); if (!ctx) return;
    const W = canvas.width = canvas.offsetWidth * 2; const H = canvas.height = canvas.offsetHeight * 2;
    ctx.clearRect(0, 0, W, H);
    let min = Infinity, max = -Infinity;
    candles.forEach(c => { min = Math.min(min, c.low); max = Math.max(max, c.high); });
    const pad = (max - min) * 0.1; min -= pad; max += pad;
    const y = (v: number) => H - ((v - min) / (max - min)) * H;
    const cw = W / candles.length;
    candles.forEach((c, i) => {
      const x = i * cw + cw / 2; const up = c.close >= c.open;
      ctx.strokeStyle = up ? "#00e676" : "#ff1744"; ctx.fillStyle = up ? "#00e676" : "#ff1744"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y(c.high)); ctx.lineTo(x, y(c.low)); ctx.stroke();
      ctx.fillRect(x - cw * 0.3, y(Math.max(c.open, c.close)), cw * 0.6, Math.max(4, Math.abs(y(c.open) - y(c.close))));
    });
  }, [candles, price, screen]);
  const bal = screen === "bot" && mode === "real" ? (realBalance ?? 3.06) : screen === "manual" ? manualBalance : mode === "real" ? (realBalance ?? 3.06) : botBalance;

  // TOP BAR - SAME ON ALL SCREENS
  const TopBar = () => (
    <div className="flex items-center justify-between px-3 py-2 bg-white border-b sticky top-0 z-20">
      <div className="flex items-center gap-2">
        <button className="text-2xl" onClick={() => setScreen("home")}>☰</button>
        <button onClick={() => setScreen("home")} className="w-10 h-10 bg-[#0a1628] text-white rounded-full font-black flex items-center justify-center">TS</button>
        <span className="text-teal-400 text-2xl">↻</span>
      </div>
      <div className="flex items-center gap-2 border rounded px-2 py-1"><span className="font-bold text-sm">USD</span><span>▼</span></div>
      <div className="flex items-center gap-1"><span className="text-xl">🇺🇸</span><span className="font-bold text-teal-600">{bal.toFixed(2)} USD</span><span>⌄</span></div>
    </div>
  );

  // HOME - TRADERSCHEME STYLE
  if (screen === "home") return (
    <div className="min-h-screen bg-[#020617] text-white font-sans pb-10">
      <TopBar />
      <div className="flex gap-6 px-3 py-3 overflow-x-auto whitespace-nowrap text-sm font-bold">
        <span className="text-teal-300">⚙️ Bot Builder</span><span>🛡️ Hedging Tool</span><span>🔍 Analysis</span><span>📊 Charts</span>
      </div>
      <div className="relative px-4 pt-2">
        <div className="absolute right-4 -top-2 w-16 h-16 rounded-full bg-gradient-to-br from-purple-400 to-purple-700 flex items-center justify-center font-black text-2xl border-4 border-[#020617] shadow-lg">AI<span className="absolute top-1 right-1 w-2 h-2 bg-green-400 rounded-full"></span></div>
        <p className="text-center text-[11px] tracking-[0.25em] text-teal-300 mt-4">● KIRIMITRADERS &nbsp;/&nbsp; YOUR TRADING WORKSPACE</p>
        <h1 className="text-center text-4xl font-black text-teal-300 mt-6 leading-tight">Good morning,<br /><span className="text-white">Trader</span></h1>
        <div className="flex items-center justify-center gap-3 my-6"><div className="h-px w-24 bg-teal-300/50" /><span className="text-teal-300">◇</span><div className="h-px w-24 bg-teal-300/50" /></div>
        <p className="text-center italic text-gray-300 text-lg">"The market rewards<br />discipline, not luck."</p>
      </div>
      <div className="grid grid-cols-2 gap-3 px-3 mt-8">
        <button onClick={() => setScreen("load")} className="text-left bg-[#0a1628] border border-teal-400/30 rounded-2xl p-4 shadow-[0_0_20px_rgba(0,200,255,0.15)]">
          <div className="flex justify-between"><span className="border rounded-lg px-2 py-1 text-sm text-gray-300">01</span><span className="w-14 h-14 rounded-full border-2 border-teal-400/40 flex items-center justify-center text-2xl bg-teal-400/10">📄</span></div>
          <h3 className="font-black text-xl mt-4">Load Bot</h3><p className="text-gray-400 text-sm mt-1">Open your trading<br />strategy</p>
          <div className="flex justify-between items-center mt-4 border-t border-white/10 pt-3"><span className="text-teal-400 font-bold text-sm">Choose a bot</span><span className="w-8 h-8 rounded-full border border-teal-400 flex items-center justify-center">↗</span></div>
        </button>
        <button onClick={() => setScreen("premium")} className="text-left bg-[#0a1628] border border-yellow-400/40 rounded-2xl p-4 shadow-[0_0_20px_rgba(255,215,0,0.15)]">
          <div className="flex justify-between"><span className="border rounded-lg px-2 py-1 text-sm text-gray-300">02</span><span className="w-14 h-14 rounded-full border-2 border-yellow-400/50 flex items-center justify-center text-2xl bg-yellow-400/10">💎</span></div>
          <h3 className="font-black text-xl mt-4">Premium Bots</h3><p className="text-gray-400 text-sm mt-1">Exclusive automated<br />strategies</p>
          <div className="flex justify-between items-center mt-4 border-t border-white/10 pt-3"><span className="text-yellow-400 font-bold text-sm">Explore premium bots</span><span className="w-8 h-8 rounded-full border border-yellow-400 flex items-center justify-center">↗</span></div>
        </button>
        <button onClick={() => setScreen("speed")} className="text-left bg-[#0a1628] border border-teal-400/30 rounded-2xl p-4">
          <div className="flex justify-between"><span className="border rounded-lg px-2 py-1 text-sm text-gray-300">03</span><span className="w-14 h-14 rounded-full border-2 border-teal-400/40 flex items-center justify-center text-2xl bg-teal-400/10">⏱️</span></div>
          <h3 className="font-black text-xl mt-4">Speed Bot</h3><p className="text-gray-400 text-sm mt-1">One-click automated<br />trading</p>
          <div className="flex justify-between items-center mt-4 border-t border-white/10 pt-3"><span className="text-teal-400 font-bold text-sm">Start speed bot</span><span className="w-8 h-8 rounded-full border border-teal-400 flex items-center justify-center">↗</span></div>
        </button>
        <button onClick={() => setScreen("manual")} className="text-left bg-[#0a1628] border border-purple-400/40 rounded-2xl p-4">
          <div className="flex justify-between"><span className="border rounded-lg px-2 py-1 text-sm text-gray-300">04</span><span className="w-14 h-14 rounded-full border-2 border-purple-400/50 flex items-center justify-center text-2xl bg-purple-400/10">🎛️</span></div>
          <h3 className="font-black text-xl mt-4">Manual Trading</h3><p className="text-gray-400 text-sm mt-1">Full control, trade your<br />way</p>
          <div className="flex justify-between items-center mt-4 border-t border-white/10 pt-3"><span className="text-purple-400 font-bold text-sm">Trade manually</span><span className="w-8 h-8 rounded-full border border-purple-400 flex items-center justify-center">↗</span></div>
        </button>
      </div>
      <button onClick={() => setScreen("bot")} className="mx-3 mt-4 w-[calc(100%-24px)] bg-gradient-to-r from-red-600 to-red-500 py-4 rounded-2xl font-black text-lg">🤖 OPEN BOT PLATFORM →</button>
      <p className="text-center text-xs text-gray-500 mt-3">Volatility 100 (1s): {price.toFixed(2)} • Live</p>
    </div>
  );

  // OTHER SCREENS - LOAD / PREMIUM / SPEED
  if (screen === "load" || screen === "premium" || screen === "speed") return (
    <div className="min-h-screen bg-[#020617] text-white">
      <TopBar />
      <div className="p-4">
        <button onClick={() => setScreen("home")} className="text-teal-300 mb-4">← Back Home</button>
        <h2 className="text-2xl font-black">{screen === "load" ? "Load Bot" : screen === "premium" ? "Premium Bots" : "Speed Bot"}</h2>
        <p className="text-gray-400 text-sm mt-1">{screen === "load" ? "Choose a strategy to load" : screen === "premium" ? "Exclusive strategies — unlock with subscription" : "One-click bot — fastest setup"}</p>
        {["Matches / Differs Bot — Digit 0","Over / Under Bot — Digit 7","Even / Odd Bot","Martingale Pro Bot"].map((b, i) => (
          <button key={b} onClick={() => setScreen("bot")} className="w-full text-left mt-3 bg-[#0a1628] border border-white/10 rounded-2xl p-4 flex justify-between items-center">
            <div><p className="font-bold">{b}</p><p className="text-xs text-gray-400">{i === 3 ? "🔥 Most Popular • Win rate 62%" : "Stake $1 • 5 Ticks • R_100"}</p></div>
            <span className="bg-teal-400 text-black px-3 py-1 rounded-full text-xs font-bold">LOAD →</span>
          </button>
        ))}
      </div>
    </div>
  );

  // MANUAL
  if (screen === "manual") return (
    <div className="min-h-screen bg-[#020617] text-white flex flex-col">
      <TopBar />
      <div className="p-3 flex-1 flex flex-col">
        <button onClick={() => setScreen("home")} className="text-teal-300 text-sm mb-2">← Back Home</button>
        <div className="bg-[#0a1628] border border-white/10 rounded-2xl p-4"><div className="flex justify-between"><span className="font-bold">Volatility 100 (1s) Index</span><span className="text-gray-400">R_100</span></div><div className="text-3xl font-black mt-1">{price.toFixed(2)}</div><div className="text-sm text-gray-400">Last digit: <span className="text-white font-bold text-lg">{Math.floor(price) % 10}</span> | Profit: <span className={manualProfit >= 0 ? "text-green-400 font-bold" : "text-red-400 font-bold"}>${manualProfit.toFixed(2)}</span></div></div>
        <p className="font-bold mt-4 mb-2">Choose Digit:</p>
        <div className="flex flex-wrap gap-2">{["0","1","2","3","4","5","6","7","8","9"].map(d => <button key={d} onClick={() => setManualDigit(d)} className={`w-10 h-10 rounded-full font-bold ${manualDigit === d ? "bg-teal-400 text-black" : "bg-white/10"}`}>{d}</button>)}</div>
        <p className="font-bold mt-4 mb-2">Stake:</p>
        <div className="flex gap-2">{[0.35,1,5,10].map(s => <button key={s} onClick={() => setManualStake(s)} className={`px-4 py-2 rounded-full ${manualStake === s ? "bg-teal-400 text-black" : "bg-white/10"}`}>${s}</button>)}</div>
        {manualResult && <div className={`p-3 rounded-xl mt-4 text-center font-bold ${manualResult.includes("WIN") ? "bg-green-500/20 text-green-300" : "bg-red-500/20 text-red-300"}`}>{manualResult}</div>}
        <div className="flex gap-2 mt-auto pt-4"><button onClick={() => manualBuy("Matches")} className="flex-1 bg-green-500 text-white py-4 rounded-xl font-black">MATCHES {manualDigit}</button><button onClick={() => manualBuy("Differs")} className="flex-1 bg-red-500 text-white py-4 rounded-xl font-black">DIFFERS {manualDigit}</button></div>
      </div>
    </div>
  );

  // BOT PLATFORM
  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      <TopBar />
      <div className="flex p-2 gap-2 bg-gray-100"><button onClick={() => setScreen("home")} className="px-3 py-2 bg-white rounded-full border text-sm">← Home</button><button onClick={() => { setMode("demo"); setRunning(false); }} className={`flex-1 py-2 rounded-full font-bold text-sm ${mode === "demo" ? "bg-blue-600 text-white" : "bg-white border"}`}>🎮 Demo Bot</button><button onClick={() => setMode("real")} className={`flex-1 py-2 rounded-full font-bold text-sm ${mode === "real" ? "bg-red-600 text-white" : "bg-white border"}`}>💰 Real Bot</button></div>
      {mode === "real" && (<div className="mx-2 mt-2 p-3 bg-red-50 border rounded-xl"><p className="text-sm font-bold">Connect Deriv Real</p><div className="flex gap-2 mt-1"><input value={apiToken} onChange={e => setApiToken(e.target.value)} placeholder="Paste API Token" className="flex-1 border rounded px-2 py-2 text-sm" type="password" /><button onClick={connectReal} className={`px-4 rounded font-bold text-white ${connected ? "bg-green-600" : "bg-black"}`}>{connected ? "✓ Connected" : "Connect"}</button></div></div>)}
      <div className="flex bg-gray-100 mt-2"><button onClick={() => setBotTab("builder")} className={`flex-1 py-3 ${botTab === "builder" ? "bg-white rounded-t-xl font-bold" : "text-gray-600"}`}>🤖 Bot Builder</button><button onClick={() => setBotTab("charts")} className={`flex-1 py-3 ${botTab === "charts" ? "bg-white rounded-t-xl font-bold" : "text-gray-600"}`}>📈 Charts</button><button onClick={() => setBotTab("logs")} className={`flex-1 py-3 ${botTab === "logs" ? "bg-white rounded-t-xl font-bold" : "text-gray-600"}`}>📋 Logs</button></div>
      {botTab === "builder" && (<div className="p-3 space-y-3 flex-1"><div className="border rounded-xl p-3"><p className="text-xs text-gray-500">Bot Digit</p><div className="flex gap-1 mt-1 flex-wrap">{["0","1","2","3","4","5","6","7","8","9"].map(d => <button key={d} onClick={() => setBotDigit(d)} className={`w-8 h-8 rounded-full ${botDigit === d ? "bg-black text-white" : "bg-gray-100"}`}>{d}</button>)}</div></div><div className="border rounded-xl p-3 flex justify-between"><span className="font-bold">Bot Stake</span><div className="flex gap-2">{[0.35,1,5].map(s => <button key={s} onClick={() => setBotStake(s)} className={`px-3 py-1 rounded-full ${botStake === s ? "bg-black text-white" : "bg-gray-100"}`}>${s}</button>)}</div></div><div className="border rounded-xl p-3 flex justify-between"><span>Bot Profit</span><span className={`font-bold ${botProfit >= 0 ? "text-green-600" : "text-red-600"}`}>${botProfit.toFixed(2)}</span></div><div className="border rounded-xl p-3 flex justify-between"><span>Bot Trades</span><span className="font-bold">{botTrades}</span></div></div>)}
      {botTab === "charts" && (<><div className="p-3"><div className="border rounded-lg p-3 flex justify-between"><div><div className="font-bold">Volatility 100 (1s) Index</div><div className="text-gray-500 text-sm">{price.toFixed(2)}</div></div><span>⌄</span></div><div className="flex gap-2 mt-2 text-xs"><span className="bg-gray-100 px-2 py-1 rounded">Stake ${botStake}</span><span className="bg-gray-100 px-2 py-1 rounded">Profit ${botProfit.toFixed(2)}</span><span className="bg-gray-100 px-2 py-1 rounded">Trades {botTrades}</span></div></div><div className="relative flex-1 px-2" style={{ height: 300 }}><canvas ref={canvasRef} className="w-full h-full" /><div className="absolute right-2 top-4 bg-black text-white text-sm px-2 py-1 rounded">{price.toFixed(2)}</div></div></>)}
      {botTab === "logs" && (<div className="p-3 flex-1 overflow-auto">{log.map((l, i) => <p key={i} className="text-xs border-b py-1 font-mono">{l}</p>)}</div>)}
      <div className="border-t p-3"><div className="flex border rounded-lg overflow-hidden"><button onClick={() => { if (mode === "real" && !connected) { alert("Connect Deriv first!"); return; } setRunning(!running); }} className={`px-6 py-3 font-bold text-white ${running ? "bg-red-600" : "bg-red-300"}`}>{running ? "■ Stop" : "▶ Run"}</button><div className="flex-1 flex flex-col items-center justify-center"><span className="font-bold text-sm">{running ? `${mode.toUpperCase()} Bot Running $${botProfit.toFixed(2)}` : "Bot is not running"}</span><div className="w-3/4 h-1 bg-gray-300 rounded mt-1"><div className="h-full bg-green-500 rounded" style={{ width: running ? "60%" : "10%" }} /></div></div></div><p className="text-center text-[11px] text-gray-400 mt-2">{mode === "real" ? "LIVE Real money" : "DEMO Bot"}</p></div>
    </div>
  );

}
