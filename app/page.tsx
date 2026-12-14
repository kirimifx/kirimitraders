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
  const wsRef = useRef<any>(null);

  useEffect(() => {
    const saved = localStorage.getItem("kirimi_user");
    if (saved) { setUser(JSON.parse(saved)); setScreen("dashboard"); }
    const savedToken = localStorage.getItem("kirimi_deriv_token");
    if (savedToken) { setDerivToken(savedToken); authorizeToken(savedToken); }
    const id = setInterval(() => setPrice((p) => +(p + (Math.random() - 0.48) * 1.2).toFixed(2)), 1000);
    return () => clearInterval(id);
  }, []);

  const authorizeToken = (token: string) => {
    setConnectMsg("Connecting...");
    const ws = new WebSocket("wss://ws.derivws.com/websockets/v3?app_id=35eLUjSU3AvowooChKmRv");
    wsRef.current = ws;
    ws.onopen = () => ws.send(JSON.stringify({ authorize: token }));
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
    localStorage.setItem("kirimi_deriv_login", "Token");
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

  const signup = () => {
    if (!email || !pass) return alert("Enter email + password");
    const u = { email, balance: 1000 };
    localStorage.setItem("kirimi_user", JSON.stringify(u));
    localStorage.setItem("kirimi_" + email, pass);
    setUser(u); setScreen("dashboard");
  };
  const login = () => {
    const savedPass = localStorage.getItem("kirimi_" + email);
    if (savedPass === pass) { setUser({ email, balance: 1000 }); setScreen("dashboard"); }
    else alert("Wrong email or password. Try Sign Up first.");
  };
  const logout = () => { localStorage.removeItem("kirimi_user"); setUser(null); setScreen("home"); };
  const disconnectDeriv = () => { localStorage.removeItem("kirimi_deriv_token"); setDerivToken(""); setDerivBalance(null); setDerivLogin(""); setConnectMsg(""); setAccountType("DEMO"); };
  const buy = (type: string) => {
    if (accountType === "REAL" && derivBalance === null) return alert("Connect Deriv Real first — or switch to DEMO");
    const last = Math.floor(price) % 10;
    const win = type === "Matches" ? last === parseInt(digit) : last !== parseInt(digit);
    const amt = win ? stake * 0.85 : -stake;
    setProfit((p) => +(p + amt).toFixed(2));
    if (accountType === "DEMO") setBalance((b) => +(b + amt).toFixed(2));
    setResult(win ? `WIN! Digit ${last} +$${(stake * 0.85).toFixed(2)} ${accountType}` : `LOSS! Digit ${last} -$${stake.toFixed(2)} ${accountType}`);
  };
  const doDeposit = () => {
    const a = parseFloat(amount);
    if (!a || a <= 0) return alert("Enter amount");
    if (accountType === "REAL") return alert("REAL: Go to Deriv > Cashier > Deposit via M-Pesa.");
    if (!phone) return alert("Enter M-Pesa number");
    setBalance((b) => b + a);
    setHistory((h) => [{ type: "Deposit DEMO", amount: a, phone }, ...h]);
    alert(`Demo Deposit $${a} added`);
    setModal(""); setAmount(""); setPhone("");
  };
  const doWithdraw = () => {
    const a = parseFloat(amount);
    if (!a || a <= 0) return alert("Enter amount");
    if (accountType === "REAL") return alert("REAL: Go to Deriv > Cashier > Withdraw.");
    if (a > balance) return alert("Not enough balance");
    if (!phone) return alert("Enter M-Pesa number");
    setBalance((b) => b - a);
    setHistory((h) => [{ type: "Withdraw DEMO", amount: a, phone }, ...h]);
    alert(`Demo Withdraw $${a} removed`);
    setModal(""); setAmount(""); setPhone("");
  };
  const showBalance = accountType === "REAL" && derivBalance !== null ? derivBalance : balance;

  if (screen === "home") return (
    <div className="min-h-screen bg-white flex flex-col">
      <div className="flex justify-between p-4 border-b"><span className="font-black text-xl">K Kirimitraders</span><span className="font-bold">${showBalance.toFixed(2)}</span></div>
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <h1 className="text-4xl font-black">Trade Smart.<br />Trade With Kirimi.</h1>
        <p className="text-gray-500 mt-3">Manual + Bot trading. Real + Demo.</p>
        <p className="text-3xl font-bold mt-6">{price.toFixed(2)}</p>
        <button onClick={() => setScreen("auth")} className="w-full mt-8 bg-black text-white py-4 rounded-xl font-bold">Log in / Sign up →</button>
        <input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="border rounded-xl p-4 mt-3 w-full" />
        <button onClick={loginWithToken} className="w-full mt-3 bg-[#FF444F] text-white py-4 rounded-xl font-bold">🔗 Connect with Deriv Token</button>
        {connectMsg && <p className="text-sm font-bold mt-2">{connectMsg}</p>}
        <button onClick={() => setScreen("manual")} className="w-full mt-3 border py-4 rounded-xl font-bold">Try Demo Without Login</button>
      </div>
    </div>
  );

  if (screen === "auth") return (
    <div className="min-h-screen bg-white p-6 flex flex-col">
      <button onClick={() => setScreen("home")} className="text-left font-bold">← Back</button>
      <h2 className="text-3xl font-black mt-6">Welcome to Kirimitraders</h2>
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="border rounded-xl p-4 mt-6 w-full" />
      <input value={pass} onChange={(e) => setPass(e.target.value)} type="password" placeholder="Password" className="border rounded-xl p-4 mt-3 w-full" />
      <button onClick={login} className="w-full bg-black text-white py-4 rounded-xl font-bold mt-4">Log In</button>
      <button onClick={signup} className="w-full bg-gray-100 py-4 rounded-xl font-bold mt-3">Sign Up (New Account)</button>
      <div className="flex items-center gap-3 my-5"><div className="h-px flex-1 bg-gray-200" /><span className="text-xs text-gray-400">OR</span><div className="h-px flex-1 bg-gray-200" /></div>
      <input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="border rounded-xl p-4 w-full" />
      <button onClick={loginWithToken} className="w-full bg-[#FF444F] text-white py-4 rounded-xl font-bold mt-3">🔗 Connect with Deriv Token</button>
      {connectMsg && <p className="text-sm font-bold mt-2 text-center">{connectMsg}</p>}
    </div>
  );

  if (screen === "dashboard") return (
    <div className="min-h-screen bg-[#070B14] text-white flex flex-col pb-8 font-sans relative">
      <div className="flex justify-between items-center px-5 py-4">
        <div className="flex items-center gap-3"><div className="w-11 h-11 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 text-black font-black flex items-center justify-center text-xl">{user?.email?.[0]?.toUpperCase() || "K"}</div><div><p className="text-xs text-gray-400">Good Evening</p><p className="font-bold">{user?.email?.split("@")[0] || derivLogin || "Trader"}</p></div></div>
        <button onClick={logout} className="w-9 h-9 bg-white/10 rounded-full flex items-center justify-center">↪</button>
      </div>
      <div className="flex mx-4 bg-white/10 rounded-full p-1">
        <button onClick={() => setAccountType("DEMO")} className={`flex-1 py-2 rounded-full font-bold ${accountType === "DEMO" ? "bg-amber-400 text-black" : ""}`}>DEMO</button>
        <button onClick={() => setAccountType("REAL")} className={`flex-1 py-2 rounded-full font-bold ${accountType === "REAL" ? "bg-red-500 text-white" : ""}`}>REAL</button>
      </div>
      <div className="mx-4 mt-3 rounded-[28px] bg-gradient-to-br from-[#1A2338] via-[#0F172A] to-black border border-white/10 p-5">
        <div className="flex justify-between"><span className="text-xs tracking-widest text-gray-400">● {accountType} BALANCE {derivLogin ? `— ${derivLogin}` : ""}</span><span className="text-xs bg-white/10 px-2 py-1 rounded-full">USD ▼</span></div>
        <p className="text-4xl font-black mt-3">${showBalance.toFixed(2)}</p>
        <p className="text-sm mt-1 text-green-400">▲ +${profit.toFixed(2)} today</p>
        <div className="flex gap-2 mt-5">
          <button onClick={() => setModal("deposit")} className="flex-1 bg-amber-400 text-black py-3 rounded-full font-bold">Deposit</button>
          <button onClick={() => setModal("withdraw")} className="flex-1 bg-white/10 py-3 rounded-full font-bold">Withdraw</button>
          <button onClick={() => setModal("deposit")} className="flex-1 bg-white/10 py-3 rounded-full font-bold">Transfer</button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 px-4 mt-4">
        <button onClick={() => setScreen("manual")} className="bg-white/5 border border-white/10 rounded-3xl p-4 text-left"><span className="text-2xl">📱</span><p className="font-bold mt-3">Manual Trading</p><p className="text-green-400 text-sm font-bold mt-2">Open →</p></button>
        <button onClick={() => setScreen("bot")} className="bg-white/5 border border-white/10 rounded-3xl p-4 text-left"><span className="text-2xl">🤖</span><p className="font-bold mt-3">Bot Trading</p><p className="text-red-400 text-sm font-bold mt-2">Open →</p></button>
      </div>
      <div className="mx-4 mt-4 bg-gradient-to-r from-amber-400 to-yellow-500 text-black rounded-3xl p-4">
        {derivLogin ? <><p className="font-black">✅ Connected to Deriv</p><p className="text-xs">{derivLogin} — Balance ${derivBalance}</p><button onClick={disconnectDeriv} className="w-full bg-black text-white py-3 rounded-xl font-bold mt-3">Disconnect Deriv</button></> : <><p className="font-black">Connect Deriv with Token</p><p className="text-xs">Paste your API Token from Deriv Settings.</p><input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} placeholder="Paste Deriv API Token" className="border rounded-xl p-3 mt-3 w-full text-black bg-white" /><button onClick={loginWithToken} className="w-full bg-[#FF444F] text-white py-3 rounded-xl font-bold mt-3">🔗 Connect →</button></>}
        {connectMsg && <p className="text-xs font-bold mt-2">{connectMsg}</p>}
      </div>
      {modal && <div className="fixed inset-0 bg-black/70 flex items-end z-50"><div className="bg-white text-black w-full rounded-t-[28px] p-5"><h3 className="text-2xl font-black capitalize">{modal} — {accountType}</h3>{accountType === "REAL" ? <p className="text-sm mt-2">Real money: Go to Deriv App {">"} Cashier {">"} {modal} via M-Pesa.</p> : <><input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" placeholder="Amount USD" className="border rounded-xl p-4 mt-4 w-full" /><input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="M-Pesa Number" className="border rounded-xl p-4 mt-3 w-full" /><button onClick={modal === "deposit" ? doDeposit : doWithdraw} className="w-full bg-amber-400 py-4 rounded-xl font-bold mt-4 capitalize">Confirm {modal}</button></>}<button onClick={() => setModal("")} className="w-full py-3 font-bold mt-2">Close</button></div></div>}
    </div>
  );

  if (screen === "manual") return (
    <div className="min-h-screen bg-white p-4 flex flex-col">
      <button onClick={() => setScreen(user ? "dashboard" : "home")} className="text-left font-bold">← Back</button>
      <h2 className="text-2xl font-black mt-2">Manual Trading — {accountType}</h2>
      <div className="border rounded-xl p-4 mt-3"><p className="text-3xl font-black">{price.toFixed(2)}</p><p className="text-sm text-gray-500">Balance ${showBalance.toFixed(2)} | Profit ${profit.toFixed(2)}</p></div>
      <p className="font-bold mt-4">Digit:</p>
      <div className="flex flex-wrap gap-2 mt-1">{["0","1","2","3","4","5","6","7","8","9"].map((d) => <button key={d} onClick={() => setDigit(d)} className={`w-10 h-10 rounded-full font-bold ${digit === d ? "bg-black text-white" : "bg-gray-100"}`}>{d}</button>)}</div>
      <p className="font-bold mt-4">Stake:</p>
      <div className="flex gap-2 mt-1">{[0.35, 1, 5].map((s) => <button key={s} onClick={() => setStake(s)} className={`px-4 py-2 rounded-full ${stake === s ? "bg-black text-white" : "bg-gray-100"}`}>${s}</button>)}</div>
      {result && <p className="text-center font-bold mt-4 p-3 rounded-xl bg-gray-100">{result}</p>}
      <div className="flex gap-2 mt-auto pt-4"><button onClick={() => buy("Matches")} className="flex-1 bg-green-600 text-white py-4 rounded-xl font-bold">MATCHES {digit}</button><button onClick={() => buy("Differs")} className="flex-1 bg-red-600 text-white py-4 rounded-xl font-bold">DIFFERS {digit}</button></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white p-4 flex flex-col">
      <button onClick={() => setScreen("dashboard")} className="text-left font-bold">← Back</button>
      <h2 className="text-2xl font-black mt-2">Bot Trading — {accountType}</h2>
      <div className="border rounded-xl p-4 mt-3"><p className="text-3xl font-black">{price.toFixed(2)}</p><p className="text-sm text-gray-500">Balance ${showBalance.toFixed(2)} | Bot Profit ${botProfit.toFixed(2)}</p></div>
      <div className="flex border rounded-xl overflow-hidden mt-6">
        <button onClick={() => setRunning(!running)} className={`px-6 py-4 font-bold text-white ${running ? "bg-red-600" : "bg-red-300"}`}>{running ? "■ Stop" : "▶ Run"}</button>
        <div className="flex-1 flex items-center justify-center font-bold">{running ? `Bot Running ${accountType}...` : "Bot Stopped"}</div>
      </div>
    </div>
  );
}
