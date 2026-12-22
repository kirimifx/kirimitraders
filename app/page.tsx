"use client";
export const dynamic = "force-dynamic";
import { useState, useEffect, useRef } from "react";
const DERIV_APP_ID = "1089";

export default function App() {
  const [price, setPrice] = useState(2132.36);
  const [realPrice, setRealPrice] = useState<number | null>(null);
  const [priceHist, setPriceHist] = useState<number[]>([2132,2132.4,2132.1,2132.6,2132.3,2132.8,2132.5,2132.9,2132.4,2132.7,2133,2132.6,2133.1,2132.8,2133.3,2132.9,2133.4,2133,2133.5,2133.2]);
  const [digit, setDigit] = useState("5");
  const [balance] = useState(1000);
  const [connectMsg, setConnectMsg] = useState("Connecting to Deriv...");
  const [digitCounts, setDigitCounts] = useState<number[]>([10,10,10,10,10,10,10,10,10,10]);
  const [symbol, setSymbol] = useState("R_75");
  const [tickCount, setTickCount] = useState(0);
  const wsDeriv = useRef<any>(null);

  const displayPrice = realPrice !== null ? realPrice : price;
  const isLive = realPrice !== null && tickCount > 0;
  const prev = priceHist[priceHist.length - 2] ?? displayPrice;
  const change = displayPrice - priceHist[0];
  const changePct = (change / priceHist[0]) * 100;
  const isUp = change >= 0;

  useEffect(() => { if (isLive) return; const id = setInterval(() => setPrice((p) => { const np = +(p + (Math.random() - 0.48) * 1.2).toFixed(2); setPriceHist((h) => [...h.slice(-59), np]); return np; }), 800); return () => clearInterval(id); }, [isLive]);
  useEffect(() => { const last = Math.floor(displayPrice) % 10; setDigitCounts((c) => { const n = [...c]; n[last] += 1; return n; }); setPriceHist((h) => [...h.slice(-59), displayPrice]); }, [displayPrice]);
  const totalDigits = digitCounts.reduce((a,b) => a+b, 0);
  const digitPct = digitCounts.map((c) => Math.round((c/totalDigits)*100));
  const maxPct = Math.max(...digitPct); const minPct = Math.min(...digitPct);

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

  const min = Math.min(...priceHist); const max = Math.max(...priceHist); const range = max - min || 1;
  const points = priceHist.map((p,i) => `${(i/(priceHist.length-1))*320},${70-((p-min)/range)*60}`).join(" ");
  const areaPoints = `0,80 ${points} 320,80`;
  const lastX = 320; const lastY = 70-((displayPrice-min)/range)*60;

  return (
    <div className="bg-[#0B0E11] text-white w-full flex flex-col" style={{ minHeight: "100dvh", height: "100dvh", width: "100vw", maxWidth: "100vw", overflow: "hidden" }}>
      <style>{`html,body{margin:0 !important;padding:0 !important;background:#0B0E11 !important;width:100vw !important;overflow-x:hidden !important;} *,*::before,*::after{box-sizing:border-box !important;} .no-scrollbar::-webkit-scrollbar{display:none} .no-scrollbar{scrollbar-width:none} @keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.5;transform:scale(.8)}} .live-dot{animation:pulse 1.2s infinite} @keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}} .fade-up{animation:fadeUp .4s ease}`}</style>

      {/* PREMIUM HEADER */}
      <div className="px-4 pt-[max(12px,env(safe-area-inset-top))] pb-3 shrink-0 bg-[#0B0E11] border-b border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-[#FF444F] to-[#FF7A4D] flex items-center justify-center text-[20px] font-black shadow-[0_8px_20px_rgba(255,68,79,0.4)]">K</div>
            <div>
              <p className="font-black text-[17px] leading-none tracking-tight">KIRIMI <span className="text-[#FF444F]">TRADERS</span></p>
              <p className="text-[10px] text-zinc-400 font-medium mt-1 flex items-center gap-1"><span className={`w-1.5 h-1.5 rounded-full ${isLive ? "bg-emerald-400 live-dot" : "bg-amber-400"}`}></span>{isLive ? "LIVE • DERIV" : "CONNECTING..."}</p>
            </div>
          </div>
          <div className="bg-white/[0.06] border border-white/10 rounded-[14px] px-3.5 py-2 text-right backdrop-blur">
            <p className="text-[9px] text-zinc-400 font-bold tracking-wider">BALANCE • DEMO</p>
            <p className="text-[16px] font-black leading-none mt-0.5">${balance.toFixed(2)}</p>
          </div>
        </div>
        {/* SYMBOLS */}
        <div className="flex gap-2 mt-3.5 overflow-x-auto no-scrollbar pb-0.5 -mx-4 px-4">
          {["R_10","R_25","R_50","R_75","R_100","1HZ100V"].map((s) => (
            <button key={s} onClick={() => { setSymbol(s); setTickCount(0); setRealPrice(null); setPriceHist([2132,2132.4,2132.1,2132.6,2132.3]); }} className={`shrink-0 px-3.5 py-2 rounded-full text-[12px] font-bold whitespace-nowrap transition active:scale-95 ${symbol===s ? "bg-white text-black shadow" : "bg-white/[0.07] text-zinc-300 border border-white/10"}`}>{s==="1HZ100V" ? "V100 (1s)" : s}</button>
          ))}
        </div>
      </div>

      {/* CONTENT */}
      <div className="flex-1 overflow-y-auto px-3 pt-3 pb-5" style={{ WebkitOverflowScrolling: "touch" }}>
        {/* PREMIUM CHART CARD */}
        <div className="fade-up bg-[#12161C] rounded-[24px] border border-white/10 overflow-hidden shadow-[0_20px_40px_rgba(0,0,0,0.4)]">
          <div className="p-4 pb-1 flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2"><p className="text-[12px] font-bold text-zinc-400">{symbol} • Volatility Index</p><span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isLive ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-400"}`}>{isLive ? "● LIVE" : "○ SIM"}</span></div>
              <p className="text-[36px] font-black leading-none mt-2 tracking-tight">${displayPrice.toFixed(2)}</p>
              <p className={`text-[12px] font-bold mt-1.5 ${isUp ? "text-emerald-400" : "text-red-400"}`}>{isUp ? "▲" : "▼"} {change >= 0 ? "+" : ""}{change.toFixed(2)} ({changePct >= 0 ? "+" : ""}{changePct.toFixed(2)}%) <span className="text-zinc-500 font-medium">• Ticks {tickCount}</span></p>
            </div>
            <div className="text-right"><p className="text-[10px] text-zinc-500 font-bold">HIGH</p><p className="text-[12px] font-bold text-emerald-400">${max.toFixed(2)}</p><p className="text-[10px] text-zinc-500 font-bold mt-1.5">LOW</p><p className="text-[12px] font-bold text-red-400">${min.toFixed(2)}</p></div>
          </div>
          <div className="px-1">
            <svg viewBox="0 0 320 80" className="w-full h-[130px]" preserveAspectRatio="none">
              <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={isUp ? "#00C07A" : "#FF444F"} stopOpacity="0.35" /><stop offset="100%" stopColor={isUp ? "#00C07A" : "#FF444F"} stopOpacity="0" /></linearGradient></defs>
              {[20,40,60].map((y) => <line key={y} x1="0" y1={y} x2="320" y2={y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />)}
              <polygon fill="url(#g)" points={areaPoints} />
              <polyline fill="none" stroke={isUp ? "#00E08A" : "#FF444F"} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={points} />
              <circle cx={lastX} cy={lastY} r="4" fill={isUp ? "#00E08A" : "#FF444F"} stroke="#0B0E11" strokeWidth="2" />
            </svg>
          </div>
          <div className="px-4 py-2.5 bg-white/[0.03] border-t border-white/[0.06] flex justify-between text-[10px] text-zinc-500 font-medium"><span>{connectMsg}</span><span>Deriv • Real-time ticks</span></div>
        </div>

        {/* DIGITS PREMIUM */}
        <div className="fade-up bg-white rounded-[24px] p-4 mt-3 text-black shadow-[0_10px_30px_rgba(0,0,0,0.3)]">
          <div className="flex justify-between items-center"><div><p className="text-[15px] font-black">Last Digit Analysis</p><p className="text-[11px] text-zinc-500 mt-0.5">Live distribution • {totalDigits} ticks</p></div><span className="bg-black text-white text-[10px] font-bold px-2.5 py-1 rounded-full">ANALYSIS</span></div>
          <div className="grid grid-cols-5 gap-2 mt-3.5">
            {["0","1","2","3","4","5","6","7","8","9"].map((d) => {
              const p = digitPct[parseInt(d)];
              const isMax = p === maxPct && p > 0;
              const isMin = p === minPct;
              return (
                <button key={d} onClick={() => setDigit(d)} className={`rounded-[16px] py-3 text-center border-2 transition active:scale-95 ${digit===d ? "border-[#FF444F] bg-red-50 shadow-[0_4px_12px_rgba(255,68,79,0.15)]" : isMax ? "border-emerald-200 bg-emerald-50" : "border-zinc-100 bg-[#F6F7F9]"}`}>
                  <p className="font-black text-[17px] leading-none">{d}</p>
                  <p className={`text-[11px] font-black mt-1.5 ${isMax ? "text-emerald-600" : "text-zinc-500"}`}>{p}%</p>
                  <div className="h-1 rounded-full bg-zinc-200 mt-2 mx-2 overflow-hidden"><div className={`h-full rounded-full ${isMax ? "bg-emerald-500" : digit===d ? "bg-[#FF444F]" : "bg-zinc-400"}`} style={{ width: `${Math.min(100, p*5)}%` }} /></div>
                </button>
              );
            })}
          </div>
          <div className="flex gap-2 mt-3.5">
            <div className="flex-1 bg-emerald-50 rounded-[14px] px-3 py-2.5 flex justify-between items-center"><span className="text-[11px] font-bold text-emerald-700">🔥 HOTTEST</span><span className="text-[13px] font-black text-emerald-700">{digitPct.indexOf(maxPct)} • {maxPct}%</span></div>
            <div className="flex-1 bg-red-50 rounded-[14px] px-3 py-2.5 flex justify-between items-center"><span className="text-[11px] font-bold text-red-600">❄️ COLDEST</span><span className="text-[13px] font-black text-red-600">{digitPct.indexOf(minPct)} • {minPct}%</span></div>
          </div>
          <p className="text-[11px] text-zinc-400 text-center mt-3">Tap a digit to select it • Selected: <b className="text-black">{digit}</b></p>
        </div>

        {/* TRUST BAR */}
        <div className="flex justify-center gap-4 mt-4 text-[10px] font-bold text-zinc-500"><span>✓ SECURE</span><span>✓ REAL-TIME</span><span>✓ DERIV POWERED</span></div>
        <p className="text-[10px] text-zinc-600 text-center mt-2 leading-relaxed">Trading carries risk. You may lose some or all of your money.<br />Accounts are provided by Deriv.</p>
      </div>
    </div>
  );
}