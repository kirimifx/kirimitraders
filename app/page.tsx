"use client";
import { useState, useEffect } from "react";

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

  useEffect(() => {
    const saved = localStorage.getItem("kirimi_user");
    if (saved) { setUser(JSON.parse(saved)); setScreen("dashboard"); }
    const id = setInterval(() => setPrice((p) => +(p + (Math.random() - 0.48) * 1.2).toFixed(2)), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const win = Math.random() > 0.45;
      const amt = win ? stake * 0.85 : -stake;
      setBotProfit((p) => +(p + amt).toFixed(2));
      setBalance((b) => +(b + amt).toFixed(2));
    }, 3000);
    return () => clearInterval(id);
  }, [running, stake]);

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
  const buy = (type: string) => {
    const last = Math.floor(price) % 10;
    const win = type === "Matches" ? last === parseInt(digit) : last !== parseInt(digit);
    const amt = win ? stake * 0.85 : -stake;
    setProfit((p) => +(p + amt).toFixed(2));
    setBalance((b) => +(b + amt).toFixed(2));
    setResult(win ? `WIN! Digit ${last} +$${(stake * 0.85).toFixed(2)}` : `LOSS! Digit ${last} -$${stake.toFixed(2)}`);
  };

  if (screen === "home") return (
    <div className="min-h-screen bg-white flex flex-col">
      <div className="flex justify-between p-4 border-b"><span className="font-black text-xl">K Kirimitraders</span><span className="font-bold">${balance.toFixed(2)}</span></div>
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <h1 className="text-4xl font-black">Trade Smart.<br />Trade With Kirimi.</h1>
        <p className="text-gray-500 mt-3">Manual + Bot trading. Volatility 100 (1s).</p>
        <p className="text-3xl font-bold mt-6">{price.toFixed(2)}</p>
        <button onClick={() => setScreen("auth")} className="w-full mt-8 bg-black text-white py-4 rounded-xl font-bold">Log in / Sign up →</button>
        <button onClick={() => setScreen("manual")} className="w-full mt-3 border py-4 rounded-xl font-bold">Try Demo Without Login</button>
      </div>
    </div>
  );

  if (screen === "auth") return (
    <div className="min-h-screen bg-white p-6 flex flex-col">
      <button onClick={() => setScreen("home")} className="text-left font-bold">← Back</button>
      <h2 className="text-3xl font-black mt-6">Welcome to Kirimitraders</h2>
      <p className="text-gray-500 mt-1">Demo Login — works on this phone</p>
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="border rounded-xl p-4 mt-6 w-full" />
      <input value={pass} onChange={(e) => setPass(e.target.value)} type="password" placeholder="Password" className="border rounded-xl p-4 mt-3 w-full" />
      <button onClick={login} className="w-full bg-black text-white py-4 rounded-xl font-bold mt-4">Log In</button>
      <button onClick={signup} className="w-full bg-gray-100 py-4 rounded-xl font-bold mt-3">Sign Up (New Account)</button>
    </div>
  );

  // PREMIUM DASHBOARD
  if (screen === "dashboard") return (
    <div className="min-h-screen bg-[#070B14] text-white flex flex-col pb-8 font-sans">
      <div className="flex justify-between items-center px-5 py-4">
        <div className="flex items-center gap-3"><div className="w-11 h-11 rounded-full bg-gradient-to-br from-yellow-300 to-amber-500 text-black font-black flex items-center justify-center text-xl">{user?.email?.[0]?.toUpperCase()}</div><div><p className="text-xs text-gray-400">Good Evening</p><p className="font-bold">{user?.email?.split("@")[0]}</p></div></div>
        <div className="flex gap-2"><span className="w-9 h-9 bg-white/10 rounded-full flex items-center justify-center">🔔</span><button onClick={logout} className="w-9 h-9 bg-white/10 rounded-full flex items-center justify-center">↪</button></div>
      </div>
      <div className="mx-4 rounded-[28px] bg-gradient-to-br from-[#1A2338] via-[#0F172A] to-black border border-white/10 p-5 relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-amber-400/20 blur-3xl rounded-full" />
        <div className="flex justify-between"><span className="text-xs tracking-widest text-gray-400">● DEMO BALANCE</span><span className="text-xs bg-white/10 px-2 py-1 rounded-full">USD ▼</span></div>
        <p className="text-4xl font-black mt-3">${balance.toFixed(2)}</p>
        <p className="text-sm mt-1 text-green-400">▲ +${profit.toFixed(2)} today</p>
        <div className="flex gap-2 mt-5"><button onClick={() => setScreen("manual")} className="flex-1 bg-amber-400 text-black py-3 rounded-full font-bold">Deposit</button><button className="flex-1 bg-white/10 py-3 rounded-full font-bold">Withdraw</button><button className="flex-1 bg-white/10 py-3 rounded-full font-bold">Transfer</button></div>
      </div>
      <div className="grid grid-cols-3 gap-3 px-4 mt-4">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-3"><p className="text-[11px] text-gray-400">Profit</p><p className="font-bold text-green-400">${profit.toFixed(2)}</p></div>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-3"><p className="text-[11px] text-gray-400">Bot Profit</p><p className="font-bold text-amber-300">${botProfit.toFixed(2)}</p></div>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-3"><p className="text-[11px] text-gray-400">V100 (1s)</p><p className="font-bold">{price.toFixed(2)}</p></div>
      </div>
      <p className="px-5 mt-6 font-bold">Quick Actions</p>
      <div className="grid grid-cols-2 gap-3 px-4 mt-3">
        <button onClick={() => setScreen("manual")} className="bg-white/5 border border-white/10 rounded-3xl p-4 text-left"><span className="w-11 h-11 bg-green-500/20 rounded-2xl flex items-center justify-center text-2xl">📱</span><p className="font-bold mt-3">Manual Trading</p><p className="text-xs text-gray-400">Full control, trade your way</p><p className="text-green-400 text-sm font-bold mt-2">Open →</p></button>
        <button onClick={() => setScreen("bot")} className="bg-white/5 border border-white/10 rounded-3xl p-4 text-left"><span className="w-11 h-11 bg-red-500/20 rounded-2xl flex items-center justify-center text-2xl">🤖</span><p className="font-bold mt-3">Bot Trading</p><p className="text-xs text-gray-400">Automated strategies</p><p className="text-red-400 text-sm font-bold mt-2">Open →</p></button>
      </div>
      <div className="mx-4 mt-4 bg-gradient-to-r from-amber-400 to-yellow-500 text-black rounded-3xl p-4 flex justify-between items-center"><div><p className="font-black">Connect Deriv</p><p className="text-xs">Link Real / Demo account</p></div><span className="bg-black text-white px-4 py-2 rounded-full text-sm font-bold">Connect →</span></div>
      <div className="flex justify-around mt-6 text-xs text-gray-400"><span className="text-amber-300 font-bold">⌂ Home</span><span onClick={() => setScreen("manual")} className="cursor-pointer">📈 Trade</span><span onClick={() => setScreen("bot")} className="cursor-pointer">🤖 Bot</span><span>👤 Profile</span></div>
    </div>
  );

  if (screen === "manual") return (
    <div className="min-h-screen bg-white p-4 flex flex-col">
      <button onClick={() => setScreen(user ? "dashboard" : "home")} className="text-left font-bold">← Back to Dashboard</button>
      <h2 className="text-2xl font-black mt-2">Manual Trading</h2>
      <div className="border rounded-xl p-4 mt-3"><p className="text-3xl font-black">{price.toFixed(2)}</p><p className="text-sm text-gray-500">Balance ${balance.toFixed(2)} | Profit ${profit.toFixed(2)}</p></div>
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
      <button onClick={() => setScreen("dashboard")} className="text-left font-bold">← Back to Dashboard</button>
      <h2 className="text-2xl font-black mt-2">Bot Trading</h2>
      <div className="border rounded-xl p-4 mt-3"><p className="text-3xl font-black">{price.toFixed(2)}</p><p className="text-sm text-gray-500">Balance ${balance.toFixed(2)} | Bot Profit ${botProfit.toFixed(2)}</p></div>
      <p className="font-bold mt-4">Bot Digit: {digit} | Stake ${stake}</p>
      <div className="flex border rounded-xl overflow-hidden mt-6">
        <button onClick={() => setRunning(!running)} className={`px-6 py-4 font-bold text-white ${running ? "bg-red-600" : "bg-red-300"}`}>{running ? "■ Stop" : "▶ Run"}</button>
        <div className="flex-1 flex items-center justify-center font-bold">{running ? "Bot Running..." : "Bot Stopped"}</div>
      </div>
    </div>
  );
}
