"use client";
export const dynamic = "force-dynamic";
import { useState, useEffect, useRef } from "react";
const DERIV_APP_ID = "1089";

export default function App() {
  const [price, setPrice] = useState(2132.36);
  const [realPrice, setRealPrice] = useState<number | null>(null);
  const [priceHist, setPriceHist] = useState<number[]>([2132,2132.4,2132.1,2132.6,2132.3,2132.8,2132.5,2132.9,2132.4,2132.7,2133,2132.6,2133.1,2132.8,2133.3,2132.9,2133.4,2133,2133.5,2133.2]);
  const [symbol, setSymbol] = useState("R_75");
  const [tickCount, setTickCount] = useState(0);
  const [connectMsg, setConnectMsg] = useState("Connecting to Deriv...");
  const [balance] = useState(1000);
  const [tvPair, setTvPair] = useState("OANDA:EURUSD");
  const wsDeriv = useRef<any>(null);
  const tvRef = useRef<any>(null);

  const displayPrice = realPrice !== null ? realPrice : price;
  const isLive = realPrice !== null && tickCount > 0;
  const change = displayPrice - priceHist[0];
  const changePct = (change / priceHist[0]) * 100;
  const isUp = change >= 0;

  // SIM price while not live
  useEffect(() => { if (isLive) return; const id = setInterval(() => setPrice((p) => { const np = +(p + (Math.random() - 0.48) * 1.2).toFixed(2); setPriceHist((h) => [...h.slice(-59), np]); return np; }), 800); return () => clearInterval(id); }, [isLive]);
  useEffect(() => { setPriceHist((h) => [...h.slice(-59), displayPrice]); }, [displayPrice]);

  // DERIV LIVE TICKS
  useEffect(() => {
    let closed = false; let rt: any = null;
    const connect = () => {
      if (closed) return; setConnectMsg(`Connecting ${symbol}...`);
      const socket = new WebSocket(`wss://ws.derivws.com/websockets/v3?app_id=${DERIV_APP_ID}`);
      wsDeriv.current = socket;
      socket.onopen = () => { socket.send(JSON.stringify({ ticks: symbol, subscribe: 1 })); };
      socket.onmessage = (e) => {
        const data = JSON.parse(e.data);
        if (data.error) { setConnectMsg(data.error.message); return; }
        if (data.msg_type === "tick") { setRealPrice(Number(data.tick.quote)); setTickCount((c) => c+1); setConnectMsg(`LIVE ${symbol}`); }
      };
      socket.onerror = () => setConnectMsg("Connection error - retrying...");
      socket.onclose = () => { if (!closed) { setConnectMsg("Disconnected - reconnecting..."); rt = setTimeout(connect, 3000); } };
    };
    connect(); return () => { closed = true; if (rt) clearTimeout(rt); try { wsDeriv.current?.close(); } catch {} };
  }, [symbol]);

  // TRADINGVIEW WIDGET
  useEffect(() => {
    const loadTV = () => {
      const el = document.getElementById("tradingview_chart");
      if (!el || !(window as any).TradingView) return;
      el.innerHTML = "";
      tvRef.current = new (window as any).TradingView.widget({
        autosize: true,
        symbol: tvPair,
        interval: "1",
        timezone: "Africa/Nairobi",
        theme: "dark",
        style: "1",
        locale: "en",
        toolbar_bg: "#0B0E11",
        enable_publishing: false,
        hide_top_toolbar: false,
        hide_legend: false,
        save_image: false,
        container_id: "tradingview_chart",
        backgroundColor: "#12161C",
        gridColor: "rgba(255,255,255,0.06)",
      });
    };
    if ((window as any).TradingView) { loadTV(); return; }
    const s = document.createElement("script");
    s.src = "https://s3.tradingview.com/tv.js";
    s.async = true;
    s.onload = loadTV;
    document.head.appendChild(s);
  }, [tvPair]);

  const min = Math.min(...priceHist); const max = Math.max(...priceHist); const range = max - min || 1;
  const points = priceHist.map((p,i) => `${(i/(priceHist.length-1))*320},${70-((p-min)/range)*60}`).join(" ");
  const areaPoints = `0,80 ${points} 320,80`;
  const lastY = 70-((displayPrice-min)/range)*60;

  return (
    <div className="bg-[#0B0E11] text-white w-full flex flex-col" style={{ minHeight: "100dvh", height: "100dvh", width: "100vw", maxWidth: "100vw", overflow: "hidden" }}>
      <style>{`html,body{margin:0 !important;padding:0 !important;background:#0B0E11 !important;width:100vw !important;overflow-x:hidden !important;} *,*::before,*::after{box-sizing:border-box !important;} .no-scrollbar::-webkit-scrollbar{display:none} .no-scrollbar{scrollbar-width:none} @keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}} .live-dot{animation:pulse 1.2s infinite}`}</style>

      {/* HEADER */}
      <div className="px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3 shrink-0 bg-[#0B0E11] border-b border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-[#FF444F] to-[#FF7A4D] flex items-center justify-center text-[20px] font-black shadow-[0_8px_20px_rgba(255,68,79,0.4)]">K</div>
            <div><p className="font-black text-[17px] leading-none tracking-tight">KIRIMI <span className="text-[#FF444F]">TRADERS</span></p><p className="text-[10px] text-zinc-400 font-medium mt-1 flex items-center gap-1"><span className={`w-1.5 h-1.5 rounded-full ${isLive ? "bg-emerald-400 live-dot" : "bg-amber-400"}`}></span>{isLive ? "LIVE • DERIV" : "CONNECTING..."}</p></div>
          </div>
          <div className="bg-white/[0.06] border border-white/10 rounded-[14px] px-3.5 py-2 text-right"><p className="text-[9px] text-zinc-400 font-bold tracking-wider">BALANCE • DEMO</p><p className="text-[16px] font-black leading-none mt-0.5">${balance.toFixed(2)}</p></div>
        </div>
        <div className="flex gap-2 mt-3.5 overflow-x-auto no-scrollbar -mx-4 px-4">
          {["R_10","R_25","R_50","R_75","R_100","1HZ100V"].map((s) => (
            <button key={s} onClick={() => { setSymbol(s); setTickCount(0); setRealPrice(null); setPriceHist([2132,2132.4,2132.1,2132.6,2132.3]); }} className={`shrink-0 px-3.5 py-2 rounded-full text-[12px] font-bold whitespace-nowrap active:scale-95 ${symbol===s ? "bg-white text-black" : "bg-white/[0.07] text-zinc-300 border border-white/10"}`}>{s==="1HZ100V" ? "V100 (1s)" : s}</button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pt-3 pb-5" style={{ WebkitOverflowScrolling: "touch" }}>
        {/* DERIV PRICE CARD */}
        <div className="bg-[#12161C] rounded-[24px] border border-white/10 overflow-hidden shadow-[0_20px_40px_rgba(0,0,0,0.4)]">
          <div className="p-4 pb-1 flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2"><p className="text-[12px] font-bold text-zinc-400">{symbol} • Volatility Index</p><span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isLive ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-400"}`}>{isLive ? "● LIVE" : "○ SIM"}</span></div>
              <p className="text-[36px] font-black leading-none mt-2 tracking-tight">${displayPrice.toFixed(2)}</p>
              <p className={`text-[12px] font-bold mt-1.5 ${isUp ? "text-emerald-400" : "text-red-400"}`}>{isUp ? "▲" : "▼"} {change >= 0 ? "+" : ""}{change.toFixed(2)} ({changePct >= 0 ? "+" : ""}{changePct.toFixed(2)}%) <span className="text-zinc-500 font-medium">• Ticks {tickCount}</span></p>
            </div>
            <div className="text-right"><p className="text-[10px] text-zinc-500 font-bold">HIGH</p><p className="text-[12px] font-bold text-emerald-400">${max.toFixed(2)}</p><p className="text-[10px] text-zinc-500 font-bold mt-1.5">LOW</p><p className="text-[12px] font-bold text-red-400">${min.toFixed(2)}</p></div>
          </div>
          <div className="px-1">
            <svg viewBox="0 0 320 80" className="w-full h-[90px]" preserveAspectRatio="none">
              <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={isUp ? "#00C07A" : "#FF444F"} stopOpacity="0.35" /><stop offset="100%" stopColor={isUp ? "#00C07A" : "#FF444F"} stopOpacity="0" /></linearGradient></defs>
              <polygon fill="url(#g)" points={areaPoints} />
              <polyline fill="none" stroke={isUp ? "#00E08A" : "#FF444F"} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={points} />
              <circle cx="320" cy={lastY} r="4" fill={isUp ? "#00E08A" : "#FF444F"} stroke="#0B0E11" strokeWidth="2" />
            </svg>
          </div>
          <div className="px-4 py-2.5 bg-white/[0.03] border-t border-white/[0.06] flex justify-between text-[10px] text-zinc-500 font-medium"><span>{connectMsg}</span><span>Deriv • Real-time ticks</span></div>
        </div>

        {/* TRADINGVIEW CHART - REPLACES DIGITS */}
        <div className="bg-[#12161C] rounded-[24px] border border-white/10 overflow-hidden mt-3 shadow-[0_20px_40px_rgba(0,0,0,0.4)]">
          <div className="p-3.5 pb-2 flex justify-between items-center">
            <div><p className="text-[15px] font-black">TradingView Chart</p><p className="text-[11px] text-zinc-400 mt-0.5">Real market • Powered by TradingView</p></div>
            <span className="bg-[#2962FF] text-white text-[10px] font-black px-2.5 py-1 rounded-full">LIVE</span>
          </div>
          <div className="flex gap-2 px-3.5 pb-2.5 overflow-x-auto no-scrollbar">
            {[
              ["OANDA:EURUSD","EUR/USD"],
              ["OANDA:GBPUSD","GBP/USD"],
              ["OANDA:USDJPY","USD/JPY"],
              ["OANDA:XAUUSD","GOLD"],
              ["BINANCE:BTCUSDT","BTC/USD"],
              ["OANDA:US30","US30"],
            ].map(([v,l]) => (
              <button key={v} onClick={() => setTvPair(v)} className={`shrink-0 px-3.5 py-2 rounded-full text-[12px] font-bold whitespace-nowrap active:scale-95 ${tvPair===v ? "bg-white text-black" : "bg-white/[0.07] text-zinc-300 border border-white/10"}`}>{l}</button>
            ))}
          </div>
          <div id="tradingview_chart" className="w-full h-[420px] bg-[#12161C]" />
          <div className="px-4 py-2.5 bg-white/[0.03] border-t border-white/[0.06] flex justify-between text-[10px] text-zinc-500 font-medium"><span>TradingView • Advanced Chart</span><span>{tvPair}</span></div>
        </div>

        <div className="flex justify-center gap-4 mt-4 text-[10px] font-bold text-zinc-500"><span>✓ SECURE</span><span>✓ REAL-TIME</span><span>✓ TRADINGVIEW</span></div>
        <p className="text-[10px] text-zinc-600 text-center mt-2 leading-relaxed">Trading carries risk. You may lose some or all of your money.<br />Charts by TradingView • Data by Deriv.</p>
      </div>
    </div>
  );
}