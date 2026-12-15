"use client";
import { useState, useEffect, useRef } from "react";
const DERIV_APP_ID = "1089";

export default function App() {
  const [screen, setScreen] = useState("home");
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [price, setPrice] = useState(2132.36);
  const [realPrice, setRealPrice] = useState<number | null>(null);
  const [priceHist, setPriceHist] = useState<number[]>([2132,2132.4,2132.1,2132.6,2132.3,2132.8,2132.5,2132.9,2132.4,2132.7,2133,2132.6,2133.1,2132.8,2133.3,2132.9,2133.4,2133,2133.5,2133.2]);
  const [digit, setDigit] = useState("5");
  const [stake, setStake] = useState(1);
  const [stakeInput, setStakeInput] = useState("1");
  const [speedStakeInput, setSpeedStakeInput] = useState("0.35");
  const [balance, setBalance] = useState(1000);
  const [profit, setProfit] = useState(0);
  const [result, setResult] = useState("");
  const [running, setRunning] = useState(false);
  const [botProfit, setBotProfit] = useState(0);
  const [modal, setModal] = useState("");
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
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
  const [speedMode, setSpeedMode] = useState("SUPER");
  const [tradeType, setTradeType] = useState("DIGITS");
  const [prevPrice, setPrevPrice] = useState(2132.36);
  const [digitCounts, setDigitCounts] = useState<number[]>([10,10,10,10,10,10,10,10,10,10]);
  const [symbol, setSymbol] = useState("R_75");
  const [duration, setDuration] = useState(5);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [activeAccount, setActiveAccount] = useState<any>(null);
  const [tradeHistory, setTradeHistory] = useState<any[]>([]);
  const wsDeriv = useRef<any>(null);

  const displayPrice = realPrice !== null && isAuthorized ? realPrice : price;
  const toggleAccount = () => {
    const next = accountType === "DEMO" ? "REAL" : "DEMO";
    setAccountType(next);
    if (next === "REAL" && !isAuthorized) alert("REAL selected — Login with Deriv to trade real money. DEMO is practice.");
  };

  // TYPE YOUR OWN STAKE - NEW
  const setCustomStake = (v: string) => { setStakeInput(v); const n = parseFloat(v); if (!isNaN(n) && n > 0) setStake(n); };
  const setCustomSpeedStake = (v: string) => { setSpeedStakeInput(v); const n = parseFloat(v); if (!isNaN(n) && n > 0) setSpeedStake(n); };
  const pickStake = (s: number) => { setStake(s); setStakeInput(String(s)); };
  const pickSpeedStake = (s: number) => { setSpeedStake(s); setSpeedStakeInput(String(s)); };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const parsed: any[] = []; let i = 1;
    while (params.has(`acct${i}`) && params.has(`token${i}`)) { parsed.push({ acct: params.get(`acct${i}`) || "", token: params.get(`token${i}`) || "", cur: params.get(`cur${i}`) || "USD" }); i++; }
    if (parsed.length > 0) { setAccounts(parsed); setActiveAccount(parsed[0]); localStorage.setItem("deriv_accounts", JSON.stringify(parsed)); window.history.replaceState({}, document.title, window.location.pathname); }
    else {
      const saved = localStorage.getItem("deriv_accounts");
      if (saved) { const p = JSON.parse(saved); setAccounts(p); setActiveAccount(p[0]); }
      const st = localStorage.getItem("kirimi_deriv_token");
      if (st) { setDerivToken(st); authorizeToken(st); }
    }
    const su = localStorage.getItem("kirimi_user");
    if (su) { setUser(JSON.parse(su)); setScreen("dashboard"); }
  }, []);

  useEffect(() => {
    if (isAuthorized) return;
    const id = setInterval(() => setPrice((p) => { setPrevPrice(p); const np = +(p + (Math.random() - 0.48) * 1.2).toFixed(2); setPriceHist((h) => [...h.slice(-29), np]); return np; }), 1000);
    return () => clearInterval(id);
  }, [isAuthorized]);

  useEffect(() => {
    const last = Math.floor(displayPrice) % 10;
    setDigitCounts((c) => { const n = [...c]; n[last] += 1; return n; });
    if (isAuthorized) setPriceHist((h) => [...h.slice(-29), displayPrice]);
  }, [displayPrice]);

  const totalDigits = digitCounts.reduce((a,b) => a+b, 0);
  const digitPct = digitCounts.map((c) => Math.round((c/totalDigits)*100));
  const maxPct = Math.max(...digitPct);
  const minPct = Math.min(...digitPct);

  useEffect(() => {
    const socket = new WebSocket(`wss://ws.derivws.com/websockets/v3?app_id=${DERIV_APP_ID}`);
    wsDeriv.current = socket;
    socket.onopen = () => { setConnectMsg("Connected to Deriv API"); socket.send(JSON.stringify({ ticks: symbol, subscribe: 1 })); const tok = activeAccount?.token || derivToken; if (tok) socket.send(JSON.stringify({ authorize: tok })); };
    socket.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.error) { setConnectMsg("Error: " + data.error.message); return; }
      if (data.msg_type === "authorize") { setIsAuthorized(true); setDerivBalance(data.authorize.balance); setDerivLogin(data.authorize.loginid); setAccountType(data.authorize.loginid.startsWith("VR") ? "DEMO" : "REAL"); setConnectMsg(`Logged in as ${data.authorize.loginid}`); socket.send(JSON.stringify({ balance: 1, subscribe: 1 })); }
      if (data.msg_type === "balance") setDerivBalance(data.balance.balance);
      if (data.msg_type === "tick") { setRealPrice(data.tick.quote); setPrevPrice(displayPrice); }
      if (data.msg_type === "buy") { setConnectMsg(`Trade Executed! ${data.buy.contract_id}`); setTradeHistory((prev) => [{ id: data.buy.contract_id, shortcode: data.buy.shortcode, price: data.buy.buy_price, time: new Date().toLocaleTimeString() }, ...prev]); }
    };
    socket.onclose = () => setIsAuthorized(false);
    return () => socket.close();
  }, [activeAccount, symbol]);

  const authorizeToken = (token: string) => {
    setConnectMsg("Connecting...");
    if (wsDeriv.current && wsDeriv.current.readyState === 1) wsDeriv.current.send(JSON.stringify({ authorize: token }));
    else { const s = new WebSocket(`wss://ws.derivws.com/websockets/v3?app_id=${DERIV_APP_ID}`); wsDeriv.current = s; s.onopen = () => { s.send(JSON.stringify({ authorize: token })); s.send(JSON.stringify({ ticks: symbol, subscribe: 1 })); }; s.onmessage = (e) => { const data = JSON.parse(e.data); if (data.msg_type === "authorize") { setIsAuthorized(true); setDerivBalance(data.authorize.balance); setDerivLogin(data.authorize.loginid); setAccountType(data.authorize.loginid.startsWith("VR") ? "DEMO" : "REAL"); setConnectMsg(`Connected! ${data.authorize.loginid}`); s.send(JSON.stringify({ balance: 1, subscribe: 1 })); } if (data.msg_type === "balance") setDerivBalance(data.balance.balance); if (data.msg_type === "tick") setRealPrice(data.tick.quote); }; }
  };
  const loginWithToken = () => { const t = tokenInput.trim(); if (!t) return alert("Paste Deriv API Token"); localStorage.setItem("kirimi_deriv_token", t); setDerivToken(t); authorizeToken(t); setScreen("dashboard"); };
  const handleDerivLogin = () => { window.location.href = `https://oauth.deriv.com/oauth2/authorize?app_id=${DERIV_APP_ID}&l=EN&brand=deriv`; };
  const handleLogout = () => { localStorage.removeItem("deriv_accounts"); localStorage.removeItem("kirimi_deriv_token"); setAccounts([]); setActiveAccount(null); setIsAuthorized(false); setDerivBalance(null); setDerivLogin(""); setDerivToken(""); setConnectMsg("Logged out"); };

  useEffect(() => { if (!running) return; const id = setInterval(() => { const win = Math.random() > 0.45; const amt = win ? stake*0.85 : -stake; setBotProfit((p) => +(p+amt).toFixed(2)); if (accountType === "DEMO") setBalance((b) => +(b+amt).toFixed(2)); }, 3000); return () => clearInterval(id); }, [running, stake, accountType]);
  useEffect(() => { if (!speedRunning) return; const delay = speedMode === "TURBO" ? 100 : 200; const id = setInterval(() => { const last = Math.floor(Math.random()*10); const win = last !== parseInt(digit); const amt = win ? +(speedStake*0.85).toFixed(2) : -speedStake; setSpeedProfit((p) => +(p+amt).toFixed(2)); setSpeedTrades((t) => t+1); if (win) setSpeedWins((w) => w+1); if (accountType === "DEMO") setBalance((b) => +(b+amt).toFixed(2)); setSpeedLog((l) => [`${win ? "WIN" : "LOSS"} Digit ${last} ${amt>=0 ? "+" : ""}$${amt.toFixed(2)}`, ...l].slice(0,5)); }, delay); return () => clearInterval(id); }, [speedRunning, speedStake, digit, accountType, speedMode]);

  const signup = () => { if (!email || !pass) return alert("Enter email + password"); const u = { email, balance: 1000 }; localStorage.setItem("kirimi_user", JSON.stringify(u)); localStorage.setItem("kirimi_"+email, pass); setUser(u); alert("Welcome " + email); setScreen("dashboard"); };
  const login = () => { if (!email || !pass) return alert("Enter email + password"); const sp = localStorage.getItem("kirimi_"+email); if (sp === pass) { setUser({ email, balance: 1000 }); setScreen("dashboard"); } else alert("Wrong email or password. Try Sign Up."); };
  const logout = () => { localStorage.removeItem("kirimi_user"); setUser(null); setScreen("home"); };

  const buy = (type: string) => {
    if (!stake || stake <= 0) return alert("Type a stake first — e.g. 1, 2.50, 10");
    if (accountType === "REAL" && isAuthorized && wsDeriv.current) {
      let contract_type = "CALL"; let barrier = undefined;
      if (tradeType === "DIGITS") { contract_type = type === "Matches" ? "DIGITMATCH" : "DIGITDIFFER"; barrier = digit; }
      else if (tradeType === "RISEFALL") { contract_type = type === "Rise" ? "CALL" : "PUT"; }
      else if (tradeType === "OVERUNDER") { contract_type = type === "Over" ? "DIGITOVER" : "DIGITUNDER"; barrier = digit; }
      else if (tradeType === "EVENODD") { contract_type = type === "Even" ? "DIGITEVEN" : "DIGITODD"; }
      const req: any = { buy: 1, price: stake, parameters: { amount: stake, basis: "stake", contract_type, currency: activeAccount?.cur || "USD", duration, duration_unit: "t", symbol, barrier } };
      if (!barrier) delete req.parameters.barrier;
      wsDeriv.current.send(JSON.stringify(req)); setResult(`Placing REAL ${type} • $${stake} on ${symbol}...`); return;
    }
    if (accountType === "REAL" && !isAuthorized) return alert("Login with Deriv first for REAL. Tap DEMO/REAL pill to go DEMO.");
    const last = Math.floor(displayPrice) % 10; let win = false; let label = "";
    if (tradeType === "DIGITS") { win = type === "Matches" ? last === parseInt(digit) : last !== parseInt(digit); label = `${type} ${digit} • Digit ${last}`; }
    else if (tradeType === "RISEFALL") { win = type === "Rise" ? displayPrice > prevPrice : displayPrice < prevPrice; label = `${type} • $${prevPrice.toFixed(2)} → $${displayPrice.toFixed(2)}`; }
    else if (tradeType === "OVERUNDER") { win = type === "Over" ? last > parseInt(digit) : last < parseInt(digit); label = `${type} ${digit} • Digit ${last}`; }
    else if (tradeType === "EVENODD") { const isEven = last % 2 === 0; win = type === "Even" ? isEven : !isEven; label = `${type} • Digit ${last}`; }
    const amt = win ? stake*0.85 : -stake; setProfit((p) => +(p+amt).toFixed(2)); if (accountType === "DEMO") setBalance((b) => +(b+amt).toFixed(2)); setResult(win ? `WIN DEMO • ${label} +$${(stake*0.85).toFixed(2)}` : `LOSS DEMO • ${label} -$${stake.toFixed(2)}`);
  };
  const doDeposit = () => { const a = parseFloat(amount); if (!a || a <= 0) return alert("Enter amount"); if (accountType === "REAL") return alert("REAL: Deriv > Cashier > Deposit via M-Pesa."); if (!phone) return alert("Enter M-Pesa number"); setBalance((b) => b+a); alert(`Demo Deposit $${a}`); setModal(""); setAmount(""); setPhone(""); };
  const doWithdraw = () => { const a = parseFloat(amount); if (!a || a <= 0) return alert("Enter amount"); if (accountType === "REAL") return alert("REAL: Deriv > Cashier > Withdraw."); if (a > balance) return alert("Not enough balance"); if (!phone) return alert("Enter M-Pesa number"); setBalance((b) => b-a); alert(`Demo Withdraw $${a}`); setModal(""); setAmount(""); setPhone(""); };
  const showBalance = accountType === "REAL" ? (derivBalance ?? 0) : balance;

  const Chart = () => {
    const min = Math.min(...priceHist); const max = Math.max(...priceHist); const range = max - min || 1;
    const points = priceHist.map((p, i) => `${(i / (priceHist.length - 1)) * 300},${60 - ((p - min) / range) * 50}`).join(" ");
    const up = priceHist[priceHist.length - 1] >= priceHist[0];
    return (
      <div className="bg-black/30 rounded-2xl p-3 mt-3">
        <div className="flex justify-between"><p className="text-[11px] text-slate-400 font-bold">{symbol} • CHART • LIVE</p><p className={`text-[11px] font-bold ${up ? "text-emerald-400" : "text-red-400"}`}>{up ? "▲ Rising" : "
