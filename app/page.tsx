"use client";
import { useEffect, useRef, useState } from "react";

type Candle = { open: number; high: number; low: number; close: number };

export default function BotPlatform() {
  const [tab, setTab] = useState("charts");
  const [balance, setBalance] = useState(3.06);
  const [symbol, setSymbol] = useState("Volatility 100 (1s) Index");
  const [price, setPrice] = useState(2132.36);
  const [running, setRunning] = useState(false);
  const [profit, setProfit] = useState(0);
  const [trades, setTrades] = useState(0);
  const [candles, setCandles] = useState<Candle[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Generate initial candles
  useEffect(() => {
    let p = 2120;
    const arr: Candle[] = [];
    for (let i = 0; i < 40; i++) {
      const open = p;
      const close = p + (Math.random() - 0.45) * 4;
      const high = Math.max(open, close) + Math.random() * 1.5;
      const low = Math.min(open, close) - Math.random() * 1.5;
      arr.push({ open, high, low, close });
      p = close;
    }
    setCandles(arr);
    setPrice(p);
  }, []);

  // Live tick every 1s like Volatility 100 (1s)
  useEffect(() => {
    const id = setInterval(() => {
      setCandles((prev) => {
        if (prev.length === 0) return prev;
        const last = { ...prev[prev.length - 1] };
        const move = (Math.random() - 0.48) * 1.2;
        const newClose = last.close + move;
        last.close = newClose;
        last.high = Math.max(last.high, newClose);
        last.low = Math.min(last.low, newClose);
        const next = [...prev.slice(-39), last];
        // Every ~8 ticks, start new candle
        if (Math.random() > 0.82) {
          next.push({ open: newClose, high: newClose + 0.5, low: newClose - 0.5, close: newClose });
        }
        return next.slice(-40);
      });
      setPrice((p) => +(p + (Math.random() - 0.48) * 1.2).toFixed(2));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Bot simulation
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const win = Math.random() > 0.45;
      const amt = win ? 0.85 : -1;
      setProfit((p) => +(p + amt).toFixed(2));
      setBalance((b) => +(b + amt).toFixed(2));
      setTrades((t) => t + 1);
    }, 3000);
    return () => clearInterval(id);
  }, [running]);

  // Draw candles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || candles.length === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width = canvas.offsetWidth * 2;
    const H = canvas.height = canvas.offsetHeight * 2;
    ctx.clearRect(0, 0, W, H);
    let min = Infinity, max = -Infinity;
    candles.forEach(c => { min = Math.min(min, c.low); max = Math.max(max, c.high); });
    const pad = (max - min) * 0.1; min -= pad; max += pad;
    const y = (v: number) => H - ((v - min) / (max - min)) * H;
    const cw = W / candles.length;
    candles.forEach((c, i) => {
      const x = i * cw + cw / 2;
      const up = c.close >= c.open;
      ctx.strokeStyle = up ? "#00a651" : "#e31e24";
      ctx.fillStyle = up ? "#00a651" : "#e31e24";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, y(c.high)); ctx.lineTo(x, y(c.low)); ctx.stroke();
      const top = y(Math.max(c.open, c.close));
      const h = Math.max(4, Math.abs(y(c.open) - y(c.close)));
      ctx.fillRect(x - cw * 0.3, top, cw * 0.6, h);
    });
    // Last price line
    ctx.strokeStyle = "#000"; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.moveTo(0, y(price)); ctx.lineTo(W, y(price)); ctx.stroke();
  }, [candles, price]);

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans">
      {/* TOP BAR */}
      <div className="flex items-center justify-between px-3 py-2 border-b">
        <div className="flex items-center gap-3">
          <button className="text-2xl">☰</button>
          <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center text-red-600 font-black text-xl">K</div>
        </div>
        <div>
          <div className="text-teal-600 text-sm flex items-center gap-1">Real account ⌄</div>
          <div className="font-bold text-lg leading-none">{balance.toFixed(2)} USD</div>
        </div>
        <button className="bg-red-600 text-white font-bold px-5 py-2 rounded-full">Transfer</button>
      </div>

      {/* TABS */}
      <div className="flex bg-gray-100">
        <button onClick={() => setTab("builder")} className={`flex-1 py-3 flex items-center justify-center gap-1 ${tab === "builder" ? "bg-white rounded-t-xl font-bold" : "text-gray-600"}`}>🤖 Bot Builder</button>
        <button onClick={() => setTab("charts")} className={`flex-1 py-3 flex items-center justify-center gap-1 ${tab === "charts" ? "bg-white rounded-t-xl font-bold" : "text-gray-600"}`}>📈 Charts</button>
        <button onClick={() => setTab("tutorials")} className={`flex-1 py-3 flex items-center justify-center gap-1 ${tab === "tutorials" ? "bg-white rounded-t-xl font-bold" : "text-gray-600"}`}>▶️ Tutorials</button>
      </div>

      {tab === "charts" && (
        <>
          {/* SYMBOL */}
          <div className="p-3">
            <div className="border rounded-lg p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="text-2xl">📊</div>
                <div>
                  <div className="font-bold">{symbol}</div>
                  <div className="text-gray-500 text-sm">{price.toFixed(2)} -0.38 (0.02%) <span className="text-red-600">▼</span></div>
                </div>
              </div>
              <span>⌄</span>
            </div>
            <div className="flex gap-2 mt-2">
              <select value={symbol} onChange={e => setSymbol(e.target.value)} className="border rounded px-2 py-1 text-sm">
                <option>Volatility 100 (1s) Index</option>
                <option>Volatility 75 Index</option>
                <option>Volatility 50 Index</option>
                <option>Volatility 25 Index</option>
              </select>
              <span className="text-xs bg-gray-100 px-2 py-1 rounded">Stake: $1</span>
              <span className="text-xs bg-gray-100 px-2 py-1 rounded">Profit: ${profit.toFixed(2)}</span>
              <span className="text-xs bg-gray-100 px-2 py-1 rounded">Trades: {trades}</span>
            </div>
          </div>

          {/* CHART */}
          <div className="relative flex-1 px-2" style={{ height: 420 }}>
            <canvas ref={canvasRef} className="w-full h-full" />
            <div className="absolute right-2 top-10 bg-black text-white text-sm px-2 py-1 rounded">{price.toFixed(2)}</div>
            <div className="absolute right-2 top-16 bg-black text-white text-sm px-2 py-1 font-bold">00:44</div>
            <div className="absolute left-4 bottom-2 bg-black text-white text-xs px-1 rounded">1m</div>
          </div>
        </>
      )}

      {tab === "builder" && (
        <div className="p-4 space-y-3 flex-1">
          <h2 className="font-bold text-lg">Bot Builder</h2>
          <div className="border rounded-xl p-3"><p className="text-sm text-gray-500">Strategy</p><p className="font-bold">Matches / Differs — Digit 0</p></div>
          <div className="border rounded-xl p-3"><p className="text-sm text-gray-500">Stake</p><p className="font-bold">$1.00</p></div>
          <div className="border rounded-xl p-3"><p className="text-sm text-gray-500">Martingale</p><p className="font-bold">On — x2.1 on loss</p></div>
          <div className="border rounded-xl p-3"><p className="text-sm text-gray-500">Take Profit / Stop Loss</p><p className="font-bold">$20 / $10</p></div>
        </div>
      )}

      {tab === "tutorials" && (
        <div className="p-4 flex-1"><h2 className="font-bold text-lg mb-2">Tutorials</h2><div className="border rounded-xl p-4">▶️ How to run your first bot<br/><span className="text-sm text-gray-500">3 min — Learn how to start, stop and set stake</span></div></div>
      )}

      {/* BOTTOM RUN BAR */}
      <div className="border-t p-3">
        <div className="flex border rounded-lg overflow-hidden">
          <button onClick={() => setRunning(!running)} className={`px-6 py-3 font-bold text-white flex items-center gap-2 ${running ? "bg-red-600" : "bg-red-300"}`}>
            {running ? "■ Stop" : "▶ Run"}
          </button>
          <div className="flex-1 flex flex-col items-center justify-center">
            <span className="font-bold text-sm">{running ? `Bot is running — Profit $${profit.toFixed(2)}` : "Bot is not running"}</span>
            <div className="w-3/4 h-1 bg-gray-300 rounded mt-1"><div className="h-full bg-green-500 rounded" style={{ width: running ? "60%" : "10%" }} /></div>
          </div>
        </div>
        <p className="text-center text-[11px] text-gray-400 mt-2">Demo bot — connect Deriv API token for real trading</p>
      </div>
    </div>
  );
}
