"use client";
import { useState, useEffect, useRef } from "react";

const PAIRS = ["EURUSD", "GBPUSD", "XAUUSD"] as const;
type Pair = (typeof PAIRS)[number];
type Prices = Record<Pair, number>;
const START: Prices = { EURUSD: 1.0668, GBPUSD: 1.2712, XAUUSD: 3658.0 };
const STALE_MS = 6000;

// DRAWING CHART - TradingView Advanced, drawing toolbar ON
function TradingViewChart({ pair, tf }: { pair: string, tf: string }) {
  useEffect(() => {
    const createWidget = () => {
      const w = (window as any).TradingView;
      if (!w) return;
      const container = document.getElementById("tv-chart");
      if (container) container.innerHTML = "";
      new w.widget({
        autosize: true,
        symbol: "OANDA:" + pair,
        interval: tf,
        timezone: "Africa/Nairobi",
        theme: "dark",
        style: "1",
        locale: "en",
        toolbar_bg: "#f1f3f6",
        enable_publishing: false,
        hide_top_toolbar: false,
        hide_side_toolbar: false,
        allow_symbol_change: true,
        container_id: "tv-chart",
        enabled_features: ["use_localstorage_for_settings", "save_chart_properties_to_local_storage", "create_volume_indicator_by_default"],
        disabled_features: [],
        overrides: {
          "mainSeriesProperties.candleStyle.upColor": "#22c55e",
          "mainSeriesProperties.candleStyle.downColor": "#e11d48",
        },
      });
    };
    const scriptId = "tv-script";
    if (!document.getElementById(scriptId)) {
      const s = document.createElement("script");
      s.id = scriptId;
      s.src = "https://s3.tradingview.com/tv.js";
      s.async = true;
      s.onload = () => createWidget();
      document.head.appendChild(s);
    } else {
      createWidget();
    }
  }, [pair, tf]);
  return <div id="tv-chart" style={{ width: "100%", height: "calc(100vh - 260px)", background: "#000", borderRadius: 10 }} />;
}

export default function Home() {
  const [tab, setTab] = useState("chart");
  const [pair, setPair] = useState<Pair>("EURUSD");
  const [tf, setTf] = useState("15");
  const [login, setLogin] = useState("");
  const [pass, setPass] = useState("");
  const [server, setServer] = useState("Headway-Demo");
  const [connected, setConnected] = useState(false);
  const [botOn, setBotOn] = useState(false);
  const [kirimiOn, setKirimiOn] = useState(false);
  const [sPair, setSPair] = useState<Pair>("EURUSD");
  const [lot, setLot] = useState(0.01);
  const [balance, setBalance] = useState(10);
  const [openTrade, setOpenTrade] = useState<any>(null);
  const [signalsList, setSignalsList] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [msg, setMsg] = useState("Login is OPTIONAL");
  const [price, setPrice] = useState(3658.00);
  const [forexPrice, setForexPrice] = useState(1.0668);
  const [lastAnalysis, setLastAnalysis] = useState("Waiting...");
  const [priceSource, setPriceSource] = useState("Live Market");
  const [notifOn, setNotifOn] = useState(false);
  const [prices, setPrices] = useState<{ current: Prices; prev: Prices }>({ current: START, prev: START });
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [ticks, setTicks] = useState(0);
  const priceRef = useRef(3658.00);
  const forexRef = useRef(1.0668);
  const historyRef = useRef<number[]>([]);
  const forexHistRef = useRef<number[]>([]);
  const candlesRef = useRef<any[]>([]);
  const forexCandlesRef = useRef<any[]>([]);
  const tradeRef = useRef<any>(null);
  const tickRef = useRef(0);
  const lastSignalTime = useRef(0);
  const addLog = (t: string) => setLogs(p => [{ time: new Date().toLocaleTimeString(), text: t }, ...p].slice(0, 25));
  const connect = () => { if (!login || !pass) return setMsg("Login is optional"); setConnected(true); setMsg("Connected " + server + " - " + login); addLog("Connected " + server); setPass(""); };
  useEffect(() => { if ("Notification" in window && Notification.permission === "granted") setNotifOn(true); }, []);
  const enableNotif = async () => { if (!("Notification" in window)) return alert("Use Chrome"); const p = await Notification.requestPermission(); if (p === "granted") { setNotifOn(true); alert("✅ Pop ON"); } else alert("Please Allow"); };
  const popSignal = (s: any) => { const text = `${s.dir} XAUUSD @ ${s.entry.toFixed(2)} TP ${s.tp.toFixed(2)} SL ${s.sl.toFixed(2)}`; try { if ("Notification" in window && Notification.permission === "granted") { const n = new Notification("🔔 KIRIMISCALPER", { body: text, requireInteraction: true }); n.onclick = () => { window.focus(); setTab("signals"); n.close(); }; } } catch {} try { if (navigator.vibrate) navigator.vibrate([500,200,500,200,500]); } catch {} try { const a = new Audio("https://actions.google.com/sounds/v1/alarms/beep_short.ogg"); a.play(); } catch {} };
  const copyOne = (s: any) => { const txt = `${s.dir} XAUUSD @ ${s.entry.toFixed(2)} TP ${s.tp.toFixed(2)} SL ${s.sl.toFixed(2)} Lot ${lot}`; navigator.clipboard?.writeText(txt); alert("Copied!\n" + txt); };
  const MT5_INTENT = "intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;component=net.metaquotes.metatrader5/.MainActivity;end";
  const copySignal = (s: any) => {
    const txt = `${s.dir} XAUUSD @ ${s.entry.toFixed(2)} TP ${s.tp.toFixed(2)} SL ${s.sl.toFixed(2)} Lot ${lot}`;
    try { navigator.clipboard?.writeText(txt); } catch {}
    alert("Signal Copied! ✅\n" + txt + "\n\nNow tap OPEN MT5 APP below.");
  };
  const pushGold = (p: number, src: string) => { priceRef.current = p; setPrice(p); setPriceSource(src); historyRef.current.push(p); if (historyRef.current.length > 200) historyRef.current.shift(); tickRef.current++; if (tickRef.current % 3 === 0) { const slice = historyRef.current.slice(-3); candlesRef.current.push({ open: slice[0], high: Math.max(...slice), low: Math.min(...slice), close: slice[slice.length-1] }); if (candlesRef.current.length > 50) candlesRef.current.shift(); } };
  const pushForex = (p: number, src: string) => { forexRef.current = p; setForexPrice(p); forexHistRef.current.push(p); if (forexHistRef.current.length > 200) forexHistRef.current.shift(); if (forexHistRef.current.length % 3 === 0) { const slice = forexHistRef.current.slice(-3); forexCandlesRef.current.push({ open: slice[0], high: Math.max(...slice), low: Math.min(...slice), close: slice[slice.length-1] }); if (forexCandlesRef.current.length > 50) forexCandlesRef.current.shift(); } };
  useEffect(() => {
    const fetchLive = async () => {
      const updated: Partial<Prices> = {};
      try { const r = await fetch("https://api.binance.com/api/v3/ticker/price?symbol=PAXGUSDT"); const d = await r.json(); const p = parseFloat(d.price); if (p > 1000) { pushGold(p, "Live Gold"); updated.XAUUSD = p; } } catch {}
      try { const r = await fetch("https://api.exchangerate.host/convert?from=EUR&to=USD&amount=1"); const d = await r.json(); const p = parseFloat(d.result); if (p > 0.5 && p < 2) { if (sPair === "EURUSD") pushForex(p, "Live EURUSD"); updated.EURUSD = p; } } catch {}
      try { const r = await fetch("https://api.exchangerate.host/convert?from=GBP&to=USD&amount=1"); const d = await r.json(); const p = parseFloat(d.result); if (p > 0.5 && p < 2) { if (sPair === "GBPUSD") pushForex(p, "Live GBPUSD"); updated.GBPUSD = p; } } catch {}
      if (Object.keys(updated).length > 0) {
        setPrices((s) => {
          const prev = { ...s.prev };
          for (const k of Object.keys(updated) as Pair[]) prev[k] = s.current[k];
          return { prev, current: { ...s.current, ...updated } as Prices };
        });
        setLastUpdate(Date.now());
        setTicks((c) => c + 1);
      }
      if (tradeRef.current) { const tr = tradeRef.current; const cur = tr.pair === "XAUUSD" ? priceRef.current : forexRef.current; const isGold = tr.pair === "XAUUSD"; const mult = isGold ? 10 : 10000; const tp = tr.tp || 5; const pp = tr.dir === "BUY" ? (cur - tr.entry) * mult : (tr.entry - cur) * mult; if (pp >= tp || pp <= -tp) { tradeRef.current = null; setOpenTrade(null); addLog(`CLOSED ${tr.dir} ${tr.pair} ${pp.toFixed(1)} pips`); } else setOpenTrade({ ...tr, pips: pp, profit: pp * lot }); }
    };
    fetchLive(); const fetchTimer = setInterval(fetchLive, 2000); const clockTimer = setInterval(() => setNow(Date.now()), 1000);
    return () => { clearInterval(fetchTimer); clearInterval(clockTimer); };
  }, [lot, sPair]);
  useEffect(() => {
    if (!botOn) return;
    const iv = setInterval(() => {
      if (tradeRef.current) return;
      const isGold = sPair === "XAUUSD"; const candles = isGold ? candlesRef.current : forexCandlesRef.current; const cur = isGold ? priceRef.current : forexRef.current;
      if (candles.length < 5) return;
      const closes = candles.slice(-14).map(c => c.close); let gains = 0, losses = 0;
      for (let i = 1; i < closes.length; i++) { const d = closes[i] - closes[i-1]; if (d > 0) gains += d; else losses += -d; }
      const rs = losses === 0 ? 100 : gains / (losses || 0.00001); const rsi = 100 - (100 / (1 + rs));
      const ma9 = closes.slice(-9).reduce((a,b)=>a+b,0) / Math.min(9, closes.length); const maUp = cur > ma9;
      if (rsi < 30 && maUp) { const tr = { dir: "BUY", entry: cur, pips: 0, profit: 0, tp: 10, pair: sPair }; tradeRef.current = tr; setOpenTrade(tr); addLog(`AUTO BUY ${sPair} @ ${cur.toFixed(isGold ? 2 : 5)} RSI ${rsi.toFixed(1)} LIVE`); }
      else if (rsi > 70 && !maUp) { const tr = { dir: "SELL", entry: cur, pips: 0, profit: 0, tp: 10, pair: sPair }; tradeRef.current = tr; setOpenTrade(tr); addLog(`AUTO SELL ${sPair} @ ${cur.toFixed(isGold ? 2 : 5)} RSI ${rsi.toFixed(1)} LIVE`); }
    }, 3000);
    return () => clearInterval(iv);
  }, [botOn, sPair, lot]);
  useEffect(() => {
    if (!kirimiOn) return;
    const iv = setInterval(() => {
      const candles = candlesRef.current; const hist = historyRef.current;
      if (candles.length < 3 || hist.length < 6) { setLastAnalysis(`Starting... ${candles.length}/3 - Live XAUUSD ${priceRef.current.toFixed(2)}`); return; }
      const last = candles[candles.length - 1]; const prev = candles[candles.length - 2];
      const recentHigh = Math.max(...candles.slice(-5).map(c => c.high)); const recentLow = Math.min(...candles.slice(-5).map(c => c.low));
      const cur = priceRef.current; const prevPrice = hist[hist.length - 2] || cur;
      const momentumUp = cur > prevPrice; const momentumDown = cur < prevPrice;
      const sweepLow = last.low < recentLow && cur > recentLow; const sweepHigh = last.high > recentHigh && cur < recentHigh;
      const bosUp = cur > recentHigh; const bosDown = cur < recentLow;
      const bullishEngulfing = last.close > last.open && last.close > prev.open; const bearishEngulfing = last.close < last.open && last.close < prev.open;
      const buyScore = (sweepLow?1:0)+(bosUp?1:0)+(bullishEngulfing?1:0)+(momentumUp?1:0);
      const sellScore = (sweepHigh?1:0)+(bosDown?1:0)+(bearishEngulfing?1:0)+(momentumDown?1:0);
      setLastAnalysis(`Live XAUUSD ${cur.toFixed(2)} | BUY ${buyScore}/4 SELL ${sellScore}/4 | High ${recentHigh.toFixed(2)} Low ${recentLow.toFixed(2)}`);
      const now2 = Date.now(); if (now2 - lastSignalTime.current < 5000) return;
      if (buyScore >= 2) { const entry = cur; const s = { dir: "BUY", entry, tp: entry+0.5, sl: entry-0.5, livePrice: `Live ${cur.toFixed(2)}`, time: new Date().toLocaleTimeString(), reason: `Score ${buyScore}/4 UP - LIVE` }; lastSignalTime.current = now2; setSignalsList(p => [s, ...p].slice(0, 20)); popSignal(s); addLog(`KIRIMI BUY @ ${entry.toFixed(2)} LIVE`); }
      else if (sellScore >= 2) { const entry = cur; const s = { dir: "SELL", entry, tp: entry-0.5, sl: entry+0.5, livePrice: `Live ${cur.toFixed(2)}`, time: new Date().toLocaleTimeString(), reason: `Score ${sellScore}/4 DOWN - LIVE` }; lastSignalTime.current = now2; setSignalsList(p => [s, ...p].slice(0, 20)); popSignal(s); addLog(`KIRIMI SELL @ ${entry.toFixed(2)} LIVE`); }
    }, 1000);
    return () => clearInterval(iv);
  }, [kirimiOn, lot]);
  const isLive = lastUpdate !== null && now - lastUpdate < STALE_MS;
  const decimals = (p: Pair) => (p === "XAUUSD" ? 2 : 5);
  const curPairKey: Pair = tab === "scalper" ? sPair : pair;
  const currentPrice = prices.current[curPairKey];
  const change = currentPrice - prices.prev[curPairKey];
  const isUp = change >= 0;
  const badge = isLive ? "● LIVE" : lastUpdate === null ? "● CONNECTING" : "● DELAYED";
  const badgeColor = isLive ? "#14532d" : "#78350f";
  const inp = { width: "100%", padding: 11, borderRadius: 10, border: "none", background: "#222", color: "white", boxSizing: "border-box" as any };
  const navBtn = (v: string, label: string, icon: string) => (<button key={v} onClick={() => setTab(v)} style={{ flex: 1, padding: "8px 2px", border: "none", background: tab === v ? "#eab308" : "transparent", color: tab === v ? "#000" : "#fff", borderRadius: 10, fontSize: 10, fontWeight: "bold", display: "flex", flexDirection: "column" as any, alignItems: "center", gap: 1 }}><span style={{ fontSize: 16 }}>{icon}</span>{label}{v === "signals" && signalsList.length > 0 ? ` (${signalsList.length})` : ""}</button>);
  const displayPrice = tab === "scalper" && sPair !== "XAUUSD" ? forexPrice : price;
  return (
    <main style={{ maxWidth: 500, margin: "0 auto", background: "#0a0f1e", minHeight: "100vh", color: "white", fontFamily: "sans-serif", padding: "8px 8px 70px 8px" }}>
      <style>{`@keyframes pulse { 0%{opacity:1} 50%{opacity:0.3} 100%{opacity:1} }`}</style>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "2px 4px" }}><b style={{ fontSize: 14 }}>Kirimi FX <span style={{ color: "#eab308" }}>{displayPrice.toFixed(sPair !== "XAUUSD" && tab === "scalper" ? 5 : 2)}</span></b><button onClick={enableNotif} style={{ padding: "5px 10px", background: notifOn ? "#22c55e" : "#333", color: "#fff", border: "none", borderRadius: 20, fontSize: 11, fontWeight: "bold" }}>{notifOn ? "🔔 ON" : "🔕 OFF"}</button></div>
      <div style={{ background: "#111827", padding: 8, borderRadius: 10, margin: "6px 0", display: "flex", justifyContent: "space-between", fontSize: 11 }}><span style={{ animation: isLive ? "pulse 1.5s infinite" : "none", background: badgeColor, padding: "3px 8px", borderRadius: 20, fontWeight: "bold" }}>{badge}</span><span style={{ color: "#94a3b8" }}>{lastUpdate ? new Date(lastUpdate).toLocaleTimeString() : "..."} | Ticks: {ticks} | {priceSource} | Change: {isUp ? "+" : ""}{change.toFixed(decimals(curPairKey))}</span></div>
      {openTrade && <div style={{ background: openTrade.dir === "BUY" ? "#14532d" : "#7f1d1d", padding: 10, borderRadius: 10, marginBottom: 6, display: "flex", justifyContent: "space-between", fontSize: 12 }}><b>OPEN: {openTrade.dir} {openTrade.pair} @ {openTrade.entry.toFixed(openTrade.pair === "XAUUSD" ? 2 : 5)}</b><b style={{ color: openTrade.pips >= 0 ? "#4ade80" : "#fca5a5" }}>{openTrade.pips.toFixed(1)} pips | ${openTrade.profit?.toFixed(2)}</b></div>}
      {tab === "chart" && <div>
        <div style={{ display: "flex", gap: 6, margin: "4px 0" }}>{PAIRS.map((p) => { const up = prices.current[p] >= prices.prev[p]; return (<button key={p} onClick={() => setPair(p)} style={{ flex: 1, padding: "6px 10px", borderRadius: 20, border: "none", background: pair === p ? "#2563eb" : "#1e293b", color: "white", fontWeight: "bold", fontSize: 11 }}>{p} {prices.current[p].toFixed(decimals(p))} {up ? "▲" : "▼"}</button>); })}</div>
        <div style={{ display: "flex", gap: 6, margin: "4px 0" }}>{["1","5","15","60","240","D"].map(t => <button key={t} onClick={() => setTf(t)} style={{ flex: 1, padding: "6px 2px", borderRadius: 15, border: "none", background: tf === t ? "#eab308" : "#1e293b", color: tf === t ? "#000" : "#fff", fontWeight: "bold", fontSize: 11 }}>{t === "D" ? "1D" : t + "m"}</button>)}</div>
        <TradingViewChart pair={pair} tf={tf} />
      </div>}
      {tab === "scalper" && <div>
        <div style={{ display: "flex", gap: 8 }}><div style={{ flex: 1, background: "#111827", padding: 10, borderRadius: 10 }}><p style={{ margin: 0, fontSize: 12, color: "#aaa" }}>Balance</p><b>${balance.toFixed(2)}</b></div><div style={{ flex: 1, background: "#111827", padding: 10, borderRadius: 10 }}><p style={{ margin: 0, fontSize: 12, color: "#aaa" }}>Live {sPair}</p><b>{(sPair === "XAUUSD" ? price : forexPrice).toFixed(sPair === "XAUUSD" ? 2 : 5)}</b></div><div style={{ flex: 1, background: "#111827", padding: 10, borderRadius: 10 }}><p style={{ margin: 0, fontSize: 12, color: "#aaa" }}>Status</p><b>{botOn ? "ON - NO LOGIN" : "OFF"}</b></div></div>
        {openTrade && <div style={{ background: "#111827", padding: 12, borderRadius: 12, marginTop: 10, border: "1px solid #eab308" }}><b>Open Trade: {openTrade.dir} {openTrade.pair} @ {openTrade.entry.toFixed(openTrade.pair === "XAUUSD" ? 2 : 5)} | {openTrade.pips.toFixed(1)} pips | ${openTrade.profit?.toFixed(2)}</b></div>}
        <div style={{ background: "#111827", padding: 12, borderRadius: 12, marginTop: 10 }}><h3 style={{ margin: "0 0 8px" }}>Login Headway (OPTIONAL)</h3><input value={login} onChange={e => setLogin(e.target.value)} placeholder="Login - Optional" style={inp} /><input type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="Password - Optional" style={{ ...inp, marginTop: 8 }} /><select value={server} onChange={e => setServer(e.target.value)} style={{ ...inp, marginTop: 8 }}><option value="Headway-Demo">Headway-Demo</option><option value="Headway-Real">Headway-Real</option></select><button onClick={connect} style={{ width: "100%", marginTop: 8, padding: 13, background: connected ? "#22c55e" : "#2563eb", border: "none", borderRadius: 10, color: "white", fontWeight: "bold" }}>{connected ? "Connected " + login : "Save Login (Optional)"}</button><p style={{ fontSize: 12, textAlign: "center" }}>{msg}</p></div>
        <div style={{ background: "#111827", padding: 12, borderRadius: 12, marginTop: 10 }}><h3 style={{ margin: "0 0 8px" }}>Auto Scalper - NO LOGIN NEEDED - LIVE PRICE</h3><div style={{ display: "flex", gap: 6 }}>{PAIRS.map(p => <button key={p} onClick={() => setSPair(p)} style={{ flex: 1, padding: 9, borderRadius: 8, border: "none", background: sPair === p ? "#2563eb" : "#222", color: "white", fontWeight: "bold" }}>{p}</button>)}</div><p style={{ fontSize: 12 }}>Lot {lot} | TP 10 SL 10 | {badge} | {priceSource} | Ticks: {ticks}</p><div style={{ display: "flex", gap: 6 }}>{[0.01, 0.02, 0.05].map(l => <button key={l} onClick={() => setLot(l)} style={{ flex: 1, padding: 9, borderRadius: 8, border: "none", background: lot === l ? "#eab308" : "#222", color: lot === l ? "black" : "white", fontWeight: "bold" }}>{l}</button>)}</div>{!botOn ? <button onClick={() => setBotOn(true)} style={{ width: "100%", marginTop: 10, padding: 15, background: "#22c55e", border: "none", borderRadius: 10, color: "white", fontWeight: "bold" }}>START AUTO SCALPER - NO LOGIN</button> : <button onClick={() => setBotOn(false)} style={{ width: "100%", marginTop: 10, padding: 15, background: "#e11d48", border: "none", borderRadius: 10, color: "white", fontWeight: "bold" }}>STOP</button>}</div>
        <div style={{ background: "#111827", padding: 12, borderRadius: 12, marginTop: 10 }}><h3 style={{ margin: "0 0 8px" }}>Log</h3>{logs.map((l, i) => <p key={i} style={{ fontSize: 12, margin: "5px 0" }}>{l.time} - {l.text}</p>)}</div>
      </div>}
      {tab === "kirimi" && <div>
        <div style={{ display: "flex", gap: 8 }}><div style={{ flex: 1, background: "#111827", padding: 10, borderRadius: 10 }}><p style={{ margin: 0, fontSize: 12, color: "#aaa" }}>Balance</p><b>${balance.toFixed(2)}</b></div><div style={{ flex: 1, background: "#111827", padding: 10, borderRadius: 10 }}><p style={{ margin: 0, fontSize: 12, color: "#aaa" }}>Live XAUUSD</p><b>{price.toFixed(2)}</b></div><div style={{ flex: 1, background: "#111827", padding: 10, borderRadius: 10 }}><p style={{ margin: 0, fontSize: 12, color: "#aaa" }}>Kirimi</p><b>{kirimiOn ? "ON - NO LOGIN" : "OFF"}</b></div></div>
        <div style={{ background: "#065f46", padding: 10, borderRadius: 10, marginTop: 10, fontSize: 12 }}><b>Live:</b> {lastAnalysis}<br />Signals: {signalsList.length} | Pop: {notifOn ? "ON" : "OFF"} | {badge} | Ticks: {ticks}</div>
        <div style={{ background: "#111827", padding: 12, borderRadius: 12, marginTop: 10 }}><h3 style={{ margin: "0 0 8px" }}>Login Headway (OPTIONAL)</h3><input value={login} onChange={e => setLogin(e.target.value)} placeholder="Login - Optional" style={inp} /><input type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="Password - Optional" style={{ ...inp, marginTop: 8 }} /><select value={server} onChange={e => setServer(e.target.value)} style={{ ...inp, marginTop: 8 }}><option value="Headway-Demo">Headway-Demo</option><option value="Headway-Real">Headway-Real</option></select><button onClick={connect} style={{ width: "100%", marginTop: 8, padding: 13, background: connected ? "#22c55e" : "#2563eb", border: "none", borderRadius: 10, color: "white", fontWeight: "bold" }}>{connected ? "Connected " + login : "Save Login (Optional)"}</button><p style={{ fontSize: 12, textAlign: "center" }}>{msg}</p></div>
        <div style={{ background: "#111827", padding: 12, borderRadius: 12, marginTop: 10 }}><h3 style={{ margin: "0 0 8px" }}>KirimiScalper - NO LOGIN NEEDED - LIVE PRICE</h3><p style={{ fontSize: 12 }}>Lot {lot} | TP 5 SL 5 | {badge} | {priceSource}</p><div style={{ display: "flex", gap: 6 }}>{[0.01, 0.02, 0.05].map(l => <button key={l} onClick={() => setLot(l)} style={{ flex: 1, padding: 9, borderRadius: 8, border: "none", background: lot === l ? "#eab308" : "#222", color: lot === l ? "black" : "white", fontWeight: "bold" }}>{l}</button>)}</div>{!kirimiOn ? <button onClick={() => setKirimiOn(true)} style={{ width: "100%", marginTop: 10, padding: 15, background: "#22c55e", border: "none", borderRadius: 10, color: "white", fontWeight: "bold" }}>START KIRIMISCALPER - NO LOGIN</button> : <button onClick={() => setKirimiOn(false)} style={{ width: "100%", marginTop: 10, padding: 15, background: "#e11d48", border: "none", borderRadius: 10, color: "white", fontWeight: "bold" }}>STOP</button>}</div>
        <div style={{ background: "#111827", padding: 12, borderRadius: 12, marginTop: 10 }}><h3 style={{ margin: "0 0 8px" }}>Log</h3>{logs.map((l, i) => <p key={i} style={{ fontSize: 12, margin: "5px 0" }}>{l.time} - {l.text}</p>)}</div>
      </div>}
      {tab === "signals" && <div>
        <h2 style={{ textAlign: "center", fontSize: 18, margin: "6px 0" }}>📡 Signals for MT5 - TAP TO OPEN MT5</h2>
        <div style={{ background: "#111827", padding: 10, borderRadius: 10, fontSize: 12, textAlign: "center" }}>Step 1: Tap COPY on signal &nbsp;|&nbsp; Step 2: Tap OPEN MT5 APP &nbsp;|&nbsp; Step 3: Place trade in MT5</div>
        {signalsList.length === 0 && <div style={{ background: "#111827", padding: 20, borderRadius: 12, textAlign: "center", marginTop: 10 }}>No signals yet.<br />Go to KirimiScalper → START - NO LOGIN → Wait 6 sec.<br /><a href={MT5_INTENT} style={{ display: "block", marginTop: 10, padding: "12px 20px", background: "#2563eb", color: "#fff", borderRadius: 10, fontWeight: "bold", textDecoration: "none" }}>💹 OPEN MT5 APP NOW</a></div>}
        {signalsList.map((s, i) => (<div key={i} style={{ background: s.dir === "BUY" ? "#22c55e" : "#e11d48", padding: 14, borderRadius: 14, textAlign: "center", marginTop: 10, border: i === 0 ? "2px solid #eab308" : "none" }}><div style={{ fontSize: 18, fontWeight: "bold" }}>{i === 0 ? "🔔 LATEST - " : ""}{s.dir} XAUUSD @ {s.entry.toFixed(2)}</div><div style={{ fontSize: 12 }}>Time: {s.time} | {s.livePrice} | Lot {lot}</div><div style={{ background: "#00000055", padding: 10, borderRadius: 10, marginTop: 8, fontSize: 14 }}>Entry <b>{s.entry.toFixed(2)}</b> | TP <b>{s.tp.toFixed(2)}</b> | SL <b>{s.sl.toFixed(2)}</b><br />{s.reason}</div><div style={{ display: "flex", gap: 8, marginTop: 10 }}><a href={MT5_INTENT} onClick={() => copySignal(s)} style={{ flex: 1, padding: "12px 10px", background: "#fff", color: "#000", borderRadius: 10, fontWeight: "bold", textDecoration: "none", textAlign: "center" }}>💹 OPEN MT5 APP</a><button onClick={() => copyOne(s)} style={{ flex: 1, padding: "12px 10px", background: "transparent", color: "#fff", border: "1px solid #fff", borderRadius: 10, fontWeight: "bold" }}>📋 COPY ONLY</button></div></div>))}
      </div>}
      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, maxWidth: 500, margin: "0 auto", background: "#111827", display: "flex", gap: 4, padding: "6px 6px", borderTop: "1px solid #333", zIndex: 100 }}>
        {navBtn("chart", "Chart", "📈")}
        {navBtn("scalper", "Auto", "🤖")}
        {navBtn("kirimi", "Kirimi", "⚡")}
        {navBtn("signals", "Signals", "📡")}
        <a href={MT5_INTENT} style={{ flex: 1, padding: "8px 2px", background: "#2563eb", color: "#fff", borderRadius: 10, fontSize: 10, fontWeight: "bold", textAlign: "center", textDecoration: "none", display: "flex", flexDirection: "column" as any, alignItems: "center", gap: 1 }}><span style={{ fontSize: 16 }}>💹</span>MT5</a>
      </div>
    </main>
  );
}