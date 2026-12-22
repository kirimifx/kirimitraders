"use client";
export const dynamic = "force-dynamic";
import { useState, useEffect, useRef } from "react";
const DERIV_APP_ID = "35eLUjSU3AvowooChKmRv";

export default function App() {
  const [price, setPrice] = useState(2132.36);
  const [realPrice, setRealPrice] = useState<number | null>(null);
  const [priceHist, setPriceHist] = useState<number[]>([2132,2132.4,2132.1,2132.6,2132.3,2132.8,2132.5,2132.9,2132.4,2132.7,2133,2132.6,2133.1,2132.8,2133.3,2132.9,2133.4,2133,2133.5,2133.2]);
  const [digit, setDigit] = useState("5");
  const [balance] = useState(1000);
  const [connectMsg, setConnectMsg] = useState("Connecting...");
  const [digitCounts, setDigitCounts] = useState<number[]>([10,10,10,10,10,10,10,10,10,10]);
  const [symbol, setSymbol] = useState("R_75");
  const [tickCount, setTickCount] = useState(0);
  const wsDeriv = useRef<any>(null);

  const displayPrice = realPrice !== null ? realPrice : price;
  const isLive = realPrice !== null && tickCount > 0;

  useEffect(() => { if (isLive) return; const id = setInterval(() => setPrice((p) => { const np = +(p + (Math.random() - 0.48) * 1.2).toFixed(2); setPriceHist((h) => [...h.slice(-29), np]); return np; }), 1000); return () => clearInterval(id); }, [isLive]);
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
      socket.onopen = () => { socket.send(JSON.stringify({ ticks: symbol, subscribe: 1 })); };
      socket.onmessage = (e) => {
        const data = JSON.parse(e.data);
        if (data.error) { setConnectMsg(data.error.message); return; }
        if (data.msg_type === "tick") { setRealPrice(data.tick.quote); setTickCount((c) => c+1); setConnectMsg(`LIVE ${symbol}`); }
      };
      socket.onerror = () => setConnectMsg("Connection error - retrying...");
      socket.onclose = () => { if (!closed) { setConnectMsg("Disconnected - reconnecting..."); rt = setTimeout(connect, 3000); } };
    };
    connect(); return () => { closed = true; if (rt) clearTimeout(rt); try { wsDeriv.current?.close(); } catch {} };
  }, [symbol]);

  const Card = ({ children }: any) => <div className="bg-white rounded-[20px] p-4 border border-black/5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] w-full">{children}</div>;
  const ChartCard = () => {
    const min = Math.min(...priceHist); const max = Math.max(...priceHist); const range = max - min || 1;
    const points = priceHist.map((p,i) => `${(i/(priceHist.length-1))*300},${60-((p-min)/range)*50}`).join(" ");
    const up = priceHist[priceHist.length-1] >= priceHist[0];
    return (
      <Card>
        <div className="flex justify-between"><p className="text-xs font-bold text-slate-500">{symbol}</p><p className={`text-xs font-bold ${isLive ? "text-emerald-600" : "text-amber-600"}`}>{isLive ? "● LIVE" : "○ CONNECTING"}</p></div>
        <p className="text-[34px] font-black leading-none mt-1">${displayPrice.toFixed(2)}</p>
        <p className="text-[11px] text-slate-400 mt-1">Ticks {tickCount} • {connectMsg}</p>
        <svg viewBox="0 0 300 70" className="w-full h-[84px] mt-2"><polyline fill="none" stroke={up ? "#00A86B" : "#FF444F"} strokeWidth="2.5" strokeLinecap="round" points={points} /></svg>
        <div className="flex justify-between text-[11px] text-slate-400"><span>Low ${min.toFixed(2)}</span><span>High ${max.toFixed(2)}</span></div>
        <div className="flex gap-1.5 mt-3 overflow-x-auto no-scrollbar pb-1">{["R_10","R_25","R_50","R_75","R_100","1HZ100V"].map((s) => <button key={s} onClick={() => setSymbol(s)} className={`shrink-0 px-3 py-2 rounded-full text-xs font-bold active:scale-95 ${symbol===s ? "bg-[#0F4C6B] text-white" : "bg-[#F2F3F5]"}`}>{s==="1HZ100V" ? "V100 (1s)" : s}</button>)}</div>
      </Card>
    );
  };
  const DigitCard = () => (
    <Card>
      <div className="flex justify-between"><p className="text-sm font-bold">Digits • %</p><p className="text-xs text-slate-400">{totalDigits} ticks</p></div>
      <div className="grid grid-cols-5 gap-2 mt-3">
        {["0","1","2","3","4","5","6","7","8","9"].map((d) => { const p = digitPct[parseInt(d)]; return <button key={d} onClick={() => setDigit(d)} className={`rounded-2xl py-3 text-center border active:scale-95 ${digit===d ? "border-[#FF444F] border-2 bg-red-50" : "border-black/5 bg-[#F2F3F5]"}`}><p className="font-black text-[15px] leading-none">{d}</p><p className="text-[11px] font-bold text-slate-500 mt-1">{p}%</p></button>; })}
      </div>
      <p className="text-xs text-slate-500 mt-2">Most: <b className="text-emerald-600">{digitPct.indexOf(maxPct)} • {maxPct}%</b> • Least: <b className="text-red-500">{digitPct.indexOf(minPct)} • {minPct}%</b></p>
    </Card>
  );

  return (
    <div className="bg-[#F2F3F5] text-[#222] w-full flex flex-col" style={{ minHeight: "100dvh", height: "100dvh", width: "100vw", maxWidth: "100vw", overflow: "hidden" }}>
      <style>{`html,body{margin:0 !important;padding:0 !important;background:#F2F3F5 !important;width:100vw !important;max-width:100vw !important;overflow-x:hidden !important;} *,*::before,*::after{box-sizing:border-box !important;max-width:100vw !important;} .no-scrollbar::-webkit-scrollbar{display:none} .no-scrollbar{scrollbar-width:none}`}</style>
      <div className="bg-white px-4 pt-[max(10px,env(safe-area-inset-top))] pb-3 shrink-0 border-b border-black/5 z-20 w-full">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2"><div className="w-9 h-9 rounded-xl bg-[#FF444F] text-white font-black flex items-center justify-center text-lg shrink-0 shadow-sm">K</div><div><p className="font-black text-[16px] leading-none tracking-tight">KIRIMI <span className="text-[#FF444F]">TRADERS</span></p><p className="text-[10px] text-slate-400 font-semibold mt-0.5">Home • {isLive ? "● LIVE" : "○ CONNECTING"}</p></div></div>
          <div className="text-right"><p className="text-[9px] text-slate-400 font-semibold">Balance • DEMO</p><p className="text-[15px] font-black leading-none">${balance.toFixed(2)}</p></div>
        </div>
        <p className={`text-[11px] font-bold mt-2 truncate ${isLive ? "text-emerald-600" : "text-slate-400"}`}>{isLive ? `● LIVE ${symbol} • Ticks ${tickCount}` : `○ ${connectMsg}`}</p>
      </div>
      <div className="flex-1 overflow-y-auto px-3 pt-3 pb-4 w-full" style={{ WebkitOverflowScrolling: "touch" }}>
        <ChartCard />
        <div className="mt-3"><DigitCard /></div>
        <p className="text-[11px] text-slate-400 text-center mt-4 leading-relaxed pb-2">Trading carries risk. You may lose some or all of your money.<br />Accounts are provided by Deriv.</p>
      </div>
    </div>
  );
}