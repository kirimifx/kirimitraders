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
    const ws = new WebSocket("wss
