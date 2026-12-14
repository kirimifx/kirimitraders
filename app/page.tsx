"use client";
import { useEffect, useRef, useState } from "react";

type Candle = { open: number; high: number; low: number; close: number };

export default function App() {
  const [platform, setPlatform] = useState<"manual" | "bot">("bot");

  // SHARED
  const [price, setPrice] = useState(2132.36);
  const [candles, setCandles] = useState<Candle[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // MANUAL STATE
  const [manualDigit, setManualDigit] = useState("5");
  const [manualStake, setManualStake] = useState(1);
  const [manualBalance, setManualBalance] = useState(1000);
  const [manualProfit, setManualProfit] = useState(0);
  const [manualResult, setManualResult] = useState("");

  // BOT STATE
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

  // Candles init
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

  // Live ticks (demo)
  useEffect(() => {
    if (mode !== "demo" || platform !== "bot") return;
    const id = setInterval(() => {
      setCandles((prev) => {
        if (!prev.length) return prev;
        const last = { ...prev[prev.length - 1] };
        const nc = last.close + (Math.random() - 0.48) * 1.2;
        last.close = nc; last.high = Math.max(last.high, nc); last.low = Math.min(last.low, nc);
        const next = [...prev.slice(-39), last];
        if (Math.random() > 0.82) next.push({ open: nc, high: nc + 0.5, low: nc - 0.5, close: nc });
        return next.slice(-40);
      });
      setPrice((p) => +(p + (Math.random() - 0.48) * 1.2).toFixed(2));
    }, 1000);
    return () => clearInterval(id);
  }, [mode, platform]);

  // Manual ticks
  useEffect(() => {
    if (platform !== "manual") return;
    const id = setInterval(() => setPrice((p) => +(p + (Math.random() - 0.48) * 1.2).toFixed(2)), 1000);
    return () => clearInterval(id);
  }, [platform]);

  // MANUAL BUY
  const manualBuy = (type: string) => {
    const lastDigit = Math.floor(price) % 10;
    const win = type === "Matches" ? lastDigit === parseInt(manualDigit) : lastDigit !== parseInt(manualDigit);
    const amt = win ? manualStake * 0.85 : -manualStake;
    setManualProfit((p) => +(p + amt).toFixed(2));
    setManualBalance((b) => +(b + amt).toFixed(2));
    setManualResult(win ? `WIN! Last digit ${lastDigit} — +$${(manualStake*0.85).toFixed(2)}` : `LOSS! Last digit ${lastDigit} — -$${manualStake.toFixed(2)}`);
  };

  // REAL CONNECT
  const connectReal = () => {
    if (!apiToken) { alert("Paste Deriv API Token"); return; }
    const ws = new WebSocket("wss://ws.derivws.com/websockets/v3?app_id=1089");
    wsRef.current = ws;
    ws.onopen = () => { ws.send(JSON.stringify({ authorize: apiToken })); addLog("Connecting to Deriv..."); };
    ws.onmessage = (e) => {
      const d = JSON.parse(e.data);
      if (d.msg_type === "authorize" && !d.error) {
        setConnected(true); setRealBalance(d.authorize.balance); addLog(`Connected! Balance $${d.authorize.balance}`);
        ws.send(JSON.stringify({ ticks: "R_100", subscribe: 1 }));
        ws.send(JSON.stringify({ balance: 1, subscribe: 1 }));
      }
      if (d.msg_type === "tick") setPrice(d.tick.quote);
      if (d.msg_type === "balance") setRealBalance(d.balance.balance);
      if (d.msg_type === "buy" && !d.error) { addLog(`Real Trade Bought! ID ${d.buy.contract_id}`); setBotTrades((t) => t + 1); }
      if (d.error) addLog("Error: " + d.error.message);
    };
  };

  // BOT LOOP
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      if (mode === "demo") {
        const win = Math.random() > 0.45; const amt = win ? botStake * 0.85 : -botStake;
        setBotProfit((p) => +(p + amt).toFixed(2)); setBotBalance((b) => +(b + amt).toFixed(2)); setBotTrades((t) => t + 1);
        addLog(win ? `DEMO WIN +$${(botStake*0.85).toFixed(2)}` : `DEMO LOSS -$${botStake.toFixed(2)}`);
      } else {
        if (!connected || !wsRef.current) { addLog("Not connected!"); return; }
        wsRef.current.send(JSON.stringify({ buy: 1, price: botStake, parameters: { amount: botStake, basis: "stake", contract_type: "DIGITMATCH", barrier: botDigit, currency: "USD", duration: 5, duration_unit: "t", symbol: "R_100" } }));
        addLog(`REAL TRADE: $${botStake} Matches ${botDigit}`);
      }
    }, 6000);
    return () => clearInterval(id);
  }, [running, mode, connected, botStake, botDigit]);

  // Draw candles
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
      ctx.strokeStyle = up ? "#00a651" : "#e31e24"; ctx.fillStyle = up ? "#00a651" : "#e31e24"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y(c.high)); ctx.lineTo(x, y(c.low)); ctx.stroke();
      ctx.fillRect(x - cw * 0.3, y(Math.max(c.open, c.close)), cw * 0.6, Math.max(4, Math.abs(y(c.open) - y(c.close))));
    });
  }, [candles, price, platform]);

  const displayBotBalance = mode === "real" ? (realBalance ?? 0) : botBalance;

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      {/* TOP BAR */}
      <div className="flex items-center justify-between px-3 py-2 border-b">
        <div className="flex items-center gap-2"><button className="text-2xl">☰</button><div className="w-9 h-9 bg-red-100 rounded-lg flex items-center justify-center text-red-600 font-black">K</div></div>
        <div className="text-center"><div className="text-teal-600 text-xs">{platform === "bot" ? (mode === "real" ? "Real account" : "Demo account") : "Demo account"} ⌄</div><div className="font-bold">{platform === "bot" ? displayBotBalance.toFixed(2) : manualBalance.toFixed(2)} USD</div></div>
        <button className="bg-red-600 text-white font-bold px-4 py-2 rounded-full text-sm">Transfer</button>
      </div>

      {/* PLATFORM SWITCH - MANUAL / BOT */}
      <div className="flex p-2 gap-2 bg-gray-100">
        <button onClick={() => setPlatform("manual")} className={`flex-1 py-2.5 rounded-full font-bold ${platform === "manual" ? "bg-black text-white" : "bg-white border"}`}>📱 Manual Platform</button>
        <button onClick={() => setPlatform("bot")} className={`flex-1 py-2.5 rounded-full font-bold ${platform === "bot" ? "bg-red-600 text-white" : "bg-white border"}`}>🤖 Bot Platform</button>
      </div>

      {/* ================= MANUAL PLATFORM ================= */}
      {platform === "manual" && (
        <div className="flex-1 flex flex-col p-3">
          <div className="border rounded-xl p-3 mb-3">
            <div className="flex justify-between"><span className="font-bold">Volatility 100 (1s) Index</span><span className="text-gray-500">R_100</span></div>
            <div className="text-3xl font-bold mt-1">{price.toFixed(2)}</div>
            <div className="text-sm text-gray-500">Last digit: <span className="font-bold text-black text-lg">{Math.floor(price) % 10}</span> | Profit: <span className={manualProfit >= 0 ? "text-green-600 font-bold" : "text-red-600 font-bold"}>${manualProfit.toFixed(2)}</span></div>
          </div>

          <p className="font-bold mb-2">Choose Digit:</p>
          <div className="flex flex-wrap gap-2 mb-4">{["0","1","2","3","4","5","6","7","8","9"].map(d => <button key={d} onClick={() => setManualDigit(d)} className={`w-10 h-10 rounded-full font-bold ${manualDigit === d ? "bg-black text-white" : "bg-gray-100"}`}>{d}</button>)}</div>

          <p className="font-bold mb-2">Stake:</p>
          <div className="flex gap-2 mb-4">{[0.35,1,5,10].map(s => <button key={s} onClick={() => setManualStake(s)} className={`px-4 py-2 rounded-full ${manualStake === s ? "bg-black text-white" : "bg-gray-100"}`}>${s}</button>)}</div>

          {manualResult && <div className={`p-3 rounded-xl mb-3 text-center font-bold ${manualResult.includes("WIN") ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>{manualResult}</div>}

          <div className="flex gap-2 mt-auto">
            <button onClick={() => manualBuy("Matches")} className="flex-1 bg-green-600 text-white py-4 rounded-xl font-bold text-lg">MATCHES {manualDigit}</button>
            <button onClick={() => manualBuy("Differs")} className="flex-1 bg-red-600 text-white py-4 rounded-xl font-bold text-lg">DIFFERS {manualDigit}</button>
          </div>
          <p className="text-center text-xs text-gray-400 mt-2">Manual Trading — You click Buy yourself</p>
        </div>
      )}

      {/* ================= BOT PLATFORM ================= */}
      {platform === "bot" && (
        <>
          <div className="flex px-2 gap-2">
            <button onClick={() => { setMode("demo"); setRunning(false); }} className={`flex-1 py-2 rounded-full font-bold text-sm ${mode === "demo" ? "bg-blue-600 text-white" : "bg-white border"}`}>🎮 Demo Bot</button>
            <button onClick={() => setMode("real")} className={`flex-1 py-2 rounded-full font-bold text-sm ${mode === "real" ? "bg-red-600 text-white" : "bg-white border"}`}>💰 Real Bot</button>
          </div>

          {mode === "real" && (
            <div className="mx-2 mt-2 p-3 bg-red-50 border border-red-200 rounded-xl">
              <p className="text-sm font-bold">Connect Deriv Real</p>
              <p className="text-xs text-gray-500 mb-2">Deriv.com → Settings → API Token → Trade scope</p>
              <div className="flex gap-2"><input value={apiToken} onChange={e => setApiToken(e.target.value)} placeholder="Paste API Token" className="flex-1 border rounded px-2 py-2 text-sm" type="password" /><button onClick={connectReal} className={`px-4 rounded font-bold text-white ${connected ? "bg-green-600" : "bg-black"}`}>{connected ? "✓ Connected" : "Connect"}</button></div>
            </div>
          )}

          <div className="flex bg-gray-100 mt-2">
            <button onClick={() => setBotTab("builder")} className={`flex-1 py-3 ${botTab === "builder" ? "bg-white rounded-t-xl font-bold" : "text-gray-600"}`}>🤖 Bot Builder</button>
            <button onClick={() => setBotTab("charts")} className={`flex-1 py-3 ${botTab === "charts" ? "bg-white rounded-t-xl font-bold" : "text-gray-600"}`}>📈 Charts</button>
            <button onClick={() => setBotTab("logs")} className={`flex-1 py-3 ${botTab === "logs" ? "bg-white rounded-t-xl font-bold" : "text-gray-600"}`}>📋 Logs</button>
          </div>

          {botTab === "builder" && (
            <div className="p-3 space-y-3 flex-1">
              <div className="border rounded-xl p-3"><p className="text-xs text-gray-500">Bot Digit</p><div className="flex gap-1 mt-1 flex-wrap">{["0","1","2","3","4","5","6","7","8","9"].map(d => <button key={d} onClick={() => setBotDigit(d)} className={`w-8 h-8 rounded-full ${botDigit === d ? "bg-black text-white" : "bg-gray-100"}`}>{d}</button>)}</div></div>
              <div className="border rounded-xl p-3 flex justify-between"><span className="font-bold">Bot Stake</span><div className="flex gap-2">{[0.35,1,5].map(s => <button key={s} onClick={() => setBotStake(s)} className={`px-3 py-1 rounded-full ${botStake === s ? "bg-black text-white" : "bg-gray-100"}`}>${s}</button>)}</div></div>
              <div className="border rounded-xl p-3 flex justify-between"><span>Bot Profit</span><span className={`font-bold ${botProfit >= 0 ? "text-green-600" : "text-red-600"}`}>${botProfit.toFixed(2)}</span></div>
              <div className="border rounded-xl p-3 flex justify-between"><span>Bot Trades</span><span className="font-bold">{botTrades}</span></div>
            </div>
          )}

          {botTab === "charts" && (
            <>
              <div className="p-3"><div className="border rounded-lg p-3 flex justify-between"><div><div className="font-bold">Volatility 100 (1s) Index</div><div className="text-gray-500 text-sm">{price.toFixed(2)}</div></div><span>⌄</span></div>
              <div className="flex gap-2 mt-2 text-xs"><span className="bg-gray-100 px-2 py-1 rounded">Stake ${botStake}</span><span className="bg-gray-100 px-2 py-1 rounded">Profit ${botProfit.toFixed(2)}</span><span className="bg-gray-100 px-2 py-1 rounded">Trades {botTrades}</span><span className={`px-2 py-1 rounded font-bold ${mode === "real" ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"}`}>{mode.toUpperCase()}</span></div></div>
              <div className="relative flex-1 px-2" style={{ height: 300 }}><canvas ref={canvasRef} className="w-full h-full" /><div className="absolute right-2 top-4 bg-black text-white text-sm px-2 py-1 rounded">{price.toFixed(2)}</div></div>
            </>
          )}

          {botTab === "logs" && (<div className="p-3 flex-1 overflow-auto">{log.map((l, i) => <p key={i} className="text-xs border-b py-1 font-mono">{l}</p>)}</div>)}

          <div className="border-t p-3">
            <div className="flex border rounded-lg overflow-hidden">
              <button onClick={() => { if (mode === "real" && !connected) { alert("Connect Deriv first!"); return; } setRunning(!running); }} className={`px-6 py-3 font-bold text-white ${running ? "bg-red-600" : "bg-red-300"}`}>{running ? "■ Stop" : "▶ Run"}</button>
              <div className="flex-1 flex flex-col items-center justify-center"><span className="font-bold text-sm">{running ? `${mode.toUpperCase()} Bot Running — $${botProfit.toFixed(2)}` : "Bot is not running"}</span><div className="w-3/4 h-1 bg-gray-300 rounded mt-1"><div className="h-full bg-green-500 rounded" style={{ width: running ? "60%" : "10%" }} /></div></div>
            </div>
            <p className="text-center text-[11px] text-gray-400 mt-2">{mode === "real" ? "LIVE: Real money on Deriv" : "DEMO Bot: No real money"}</p>
          </div>
        </>
      )}
    </div>
  );
}
