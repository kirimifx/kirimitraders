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
      <p className="text-xs text-gray-400 text-center mt-4">Demo: Saved on this phone only. Real Login (Supabase) coming next.</p>
    </div>
  );

  if (screen === "dashboard") return (
    <div className="min-h-screen bg-white p-4 flex flex-col">
      <div className="flex justify-between"><span className="font-black">Hi, {user?.email?.split("@")[0]}</span><button onClick={logout} className="text-red-500 font-bold">Log out</button></div>
      <div className="border rounded-xl p-4 mt-4"><p className="font-bold">Demo Balance</p><p className="text-3xl font-black">${balance.toFixed(2)}</p><p className="text-sm text-gray-500">Profit ${profit.toFixed(2)} | Bot ${botProfit.toFixed(2)}</p></div>
      <button onClick={() => setScreen("manual")} className="w-full bg-black text-white py-4 rounded-xl font-bold mt-4">📱 Manual Trading</button>
      <button onClick={() => setScreen("bot")} className="w-full bg-red-600 text-white py-4 rounded-xl font-bold mt-3">🤖 Bot Trading</button>
      <button onClick={() => setScreen("manual")} className="w-full border py-3 rounded-xl font-bold mt-3">Connect Deriv (Soon)</button>
    </div>
  );

  if (screen === "manual") return (
    <div className="min-h-screen bg-white p-4 flex flex-col">
      <button onClick={() => setScreen(user ? "dashboard" : "home")} className="text-left font-bold">← Back</button>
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
      <button onClick={() => setScreen("dashboard")} className="text-left font-bold">← Back</button>
      <h2 className="text-2xl font-black mt-2">Bot Trading</h2>
      <div className="border rounded-xl p-4 mt-3"><p className="text-3xl font-black">{price.toFixed(2)}</p><p className="text-sm text-gray-500">Balance ${balance.toFixed(2)} | Bot Profit ${botProfit.toFixed(2)}</p></div>
      <p className="font-bold mt-4">Bot Digit: {digit} | Stake ${stake}</p>
      <div className="flex border rounded-xl overflow-hidden mt-6">
        <button onClick={() => setRunning(!running)} className={`px-6 py-4 font-bold text-white ${running ? "bg-red-600" : "bg-red-300"}`}>{running ? "■ Stop" : "▶ Run"}</button>
        <div className="flex-1 flex items-center justify-center font-bold">{running ? "Bot Running..." : "Bot Stopped"}</div>
      </div>
      <p className="text-center text-xs text-gray-400 mt-2">Demo Bot — No real money</p>
    </div>
  );
}
