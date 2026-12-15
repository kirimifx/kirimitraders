"use client";
import { useState, useEffect, useRef } from "react";

export default function App() {
  const [screen, setScreen] = useState("home");
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [price, setPrice] = useState(2132.36);
  const [digit, setDigit] = useState("5");
  const [stake, setStake] = useState(1);
  const [balance, setBalance] = useState(1000);
  const [profit, setProfit] = useState(0);
  const [result, setResult] = useState("");
  const [running, setRunning] = useState(false);
  const [botProfit, setBotProfit] = useState(0);
  const [modal, setModal] = useState("");
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [history, setHistory] = useState<any[]>([]);
  const [accountType, setAccountType] = useState("DEMO");
  const [derivToken, setDerivToken] = useState("");
  const [derivBalance, setDerivBalance] = useState<number | null>(null);
  const [derivLogin, setDerivLogin] = useState("");
  const [connectMsg, setConnectMsg] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [speedRunning, setSpeedRunning] = useState(false);
  const [speedProfit, setSpeedProfit] = useState(0);
  const [speedTrades, setSpeedTrades] = useState(0);
  const [speedWins, setSpeedWins] = useState(0);
  const [speedStake, setSpeedStake] = useState(0.35);
  const [speedLog, setSpeedLog] = useState<string[]>([]);
  const [speedMode, setSpeedMode] = useState("SUPER"); // SUPER = 200ms, TURBO = 100ms
  const wsRef = useRef<any>(null);

  useEffect(() => {
    const saved = localStorage.getItem("kirimi_user");
    if (saved) { setUser(JSON.parse(saved)); setScreen("dashboard"); }
    const savedToken = localStorage.getItem("kirimi_deriv_token");
    if (savedToken) { setDerivToken(savedToken); authorizeToken(savedToken); }
    // SUPER FAST PRICE — 300ms so SpeedBot sees new digits fast
    const id = setInterval(() => setPrice((p) => +(p + (Math.random() - 0.48) * 1.2).toFixed(2)), 300);
    return () => clearInterval(id);
  }, []);

  const authorizeToken = (token: string) => {
    setConnectMsg("Connecting...");
    const ws = new WebSocket("wss://ws.derivws.com/websockets/v3?app_id=35eLUjSU3AvowooChKmRv");
    wsRef.current = ws;
    ws.onopen = () => ws.send(JSON.stringify({ authorize: token }));
    ws.onerror = () => setConnectMsg("Failed: Could not connect. Check token / internet.");
    ws.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.error) { setConnectMsg("Failed: " + data.error.message); return; }
      if (data.authorize) {
        setDerivLogin(data.authorize.loginid);
        setDerivBalance(data.authorize.balance);
        setAccountType(data.authorize.loginid.startsWith("VR") ? "DEMO" : "REAL");
        setConnectMsg(`Connected! ${data.authorize.loginid} — Balance $${data.authorize.balance}`);
        ws.send(JSON.stringify({ balance: 1, subscribe: 1 }));
      }
      if (data.balance) setDerivBalance(data.balance.balance);
    };
  };

  const loginWithToken = () => {
    const token = tokenInput.trim();
    if (!token) return alert("Paste your Deriv API Token first");
    localStorage.setItem("kirimi_deriv_token", token);
    setDerivToken(token);
    authorizeToken(token);
    setScreen("dashboard");
  };

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const win = Math.random() > 0.45;
      const amt = win ? stake * 0.85 : -stake;
      setBotProfit((p) => +(p + amt).toFixed(2));
      if (accountType === "DEMO") setBalance((b) => +(b + amt).toFixed(2));
    }, 3000);
    return () => clearInterval(id);
  }, [running, stake, accountType]);

  // SUPER SPEEDBOT — 200ms SUPER, 100ms TURBO
  useEffect(() => {
    if (!speedRunning) return;
    const delay = speedMode === "TURBO" ? 100 : 200;
    const id = setInterval(() => {
      // New random digit each trade so it doesn't repeat same digit
      const last = Math.floor(Math.random() * 10);
      const win = last !== parseInt(digit);
      const amt = win ? +(speedStake * 0.85).toFixed(2) : -speedStake;
      setSpeedProfit((p) => +(p + amt).toFixed(2));
      setSpeedTrades((t) => t + 1);
      if (win) setSpeedWins((w) => w + 1);
      if (accountType === "DEMO") setBalance((b) => +(b + amt).toFixed(2));
      setSpeedLog((l) => [`${win ? "✅ WIN" : "❌ LOSS"} Digit ${last} ${amt >= 0 ? "+"
