import { useState, useEffect, useRef } from "react";

const APP_ID = "35eLUjSU3AvowooChKmRv";
const TOKEN_KEY = "kirimi_deriv_token";
const START_PRICE = 2132.36;
const SYMBOLS = ["R_10", "R_25", "R_50", "R_75", "R_100", "1HZ100V"];
const NAV = [
  ["hub", "🏠 Home"],
  ["builder", "🧩 Builder"],
  ["manual", "📈 Trade"],
  ["speed", "⚡ Speed"],
  ["bots", "🤖 Bots"],
  ["account", "👤 Account"],
];
const CONTRACTS = ["Differs", "Matches", "Over", "Under", "Even", "Odd"];

const simWin = (contract, last, pred) => {
  if (contract === "Differs") return last !== pred;
  if (contract === "Matches") return last === pred;
  if (contract === "Over") return last > pred;
  if (contract === "Under") return last < pred;
  if (contract === "Even") return last % 2 === 0;
  return last % 2 !== 0;
};

const Card = ({ children }) => (
  <div className="bg-white rounded-2xl p-4 border border-black/5 shadow-sm w-full min-w-0">
    {children}
  </div>
);

const Pill = ({ active, onClick, children }) => (
  <button
    onClick={onClick}
    className={`shrink-0 px-3 py-2 rounded-full text-xs font-bold active:scale-95 ${
      active ? "bg-[#0F4C6B] text-white" : "bg-[#F2F3F5] text-slate-600"
    }`}
  >
    {children}
  </button>
);

const Stepper = ({ value, onChange, step = 1, min = 0.35 }) => (
  <div className="flex items-center gap-2">
    <button
      onClick={() => onChange(Math.max(min, +(value - step).toFixed(2)))}
      className="w-11 h-11 rounded-full bg-[#F2F3F5] text-xl font-black shrink-0 active:scale-90"
    >−</button>
    <div className="flex-1 bg-[#F2F3F5] rounded-full py-2.5 text-center min-w-0">
      <p className="text-lg font-black leading-none">${value.toFixed(2)}</p>
    </div>
    <button
      onClick={() => onChange(+(value + step).toFixed(2))}
      className="w-11 h-11 rounded-full bg-[#FF444F] text-white text-xl font-black shrink-0 active:scale-90"
    >+</button>
  </div>
);

export default function App() {
  const [screen, setScreen] = useState("hub");
  const [notice, setNotice] = useState("");
  const [connected, setConnected] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [loginId, setLoginId] = useState("");
  const [derivBalance, setDerivBalance] = useState(null);
  const [tokenInput, setTokenInput] = useState("");
  const [accountType, setAccountType] = useState("DEMO");
  const [demoBalance, setDemoBalance] = useState(1000);

  // market
  const [symbol, setSymbol] = useState("R_75");
  const [price, setPrice] = useState(START_PRICE);
  const [hist, setHist] = useState([START_PRICE]);
  const [prevPrice, setPrevPrice] = useState(START_PRICE);
  const [lastDigit, setLastDigit] = useState(6);
  const [digitCounts, setDigitCounts] = useState(Array(10).fill(0));
  const [tickCount, setTickCount] = useState(0);

  // manual trading
  const [tradeType, setTradeType] = useState("DIGITS");
  const [digit, setDigit] = useState(5);
  const [stake, setStake] = useState(1);
  const [duration, setDuration] = useState(5);
  const [tradeResult, setTradeResult] = useState("");
  const [sessionPL, setSessionPL] = useState(0);

  // simulated bots
  const [simOn, setSimOn] = useState(false);
  const [simCfg, setSimCfg] = useState({ name: "Free Bot", contract: "Differs", pred: 5, stake: 1, ms: 3000 });
  const [simPL, setSimPL] = useState(0);
  const [simTrades, setSimTrades] = useState(0);
  const [simWins, setSimWins] = useState(0);
  const [simLog, setSimLog] = useState([]);

  // builder
  const [xmlText, setXmlText] = useState("");
  const [xmlName, setXmlName] = useState("No bot loaded");
  const [bMarket, setBMarket] = useState("R_100");
  const [bContract, setBContract] = useState("Differs");
  const [bPred, setBPred] = useState(5);
  const [bStake, setBStake] = useState(1);

  // refs: latest values for WebSocket and timers
  const wsRef = useRef(null);
  const symbolRef = useRef(symbol);
  const priceRef = useRef(price);
  const lastDigitRef = useRef(lastDigit);
  const pipRef = useRef(2);
  const isLive = connected && tickCount > 0;

  // ---------- one place where every price enters ----------
  const pushTick = (q, ld) => {
    setPrevPrice(priceRef.current);
    priceRef.current = q;
    lastDigitRef.current = ld;
    setPrice(q);
    setLastDigit(ld);
    setHist((h) => [...h.slice(-29), q]);
    setDigitCounts((c) => {
      const n = [...c];
      n[ld] += 1;
      return n;
    });
  };

  // ---------- WebSocket: connect once, reconnect on drop ----------
  useEffect(() => {
    let closed = false;
    let timer;

    const connect = () => {
      const ws = new WebSocket(`wss://ws.derivws.com/websockets/v3?app_id=${APP_ID}`);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        ws.send(JSON.stringify({ ticks: symbolRef.current, subscribe: 1 }));
        const tok = localStorage.getItem(TOKEN_KEY);
        if (tok) ws.send(JSON.stringify({ authorize: tok }));
      };

      ws.onmessage = (e) => {
        const d = JSON.parse(e.data);
        if (d.error) {
          setNotice(d.error.message);
          setTradeResult("");
          return;
        }
        switch (d.msg_type) {
          case "tick": {
            const { quote, pip_size } = d.tick;
            if (pip_size !== undefined) pipRef.current = pip_size;
            const q = Number(quote);
            // toFixed keeps trailing zeros, so 2132.10 gives digit 0
            const ld = parseInt(q.toFixed(pipRef.current).slice(-1), 10);
            pushTick(q, isNaN(ld) ? 0 : ld);
            setTickCount((c) => c + 1);
            break;
          }
          case "authorize":
            setIsAuthorized(true);
            setLoginId(d.authorize.loginid);
            setDerivBalance(d.authorize.balance);
            setAccountType(d.authorize.loginid.startsWith("VR") ? "DEMO" : "REAL");
            ws.send(JSON.stringify({ balance: 1, subscribe: 1 }));
            setNotice(`Logged in as ${d.authorize.loginid}`);
            break;
          case "balance":
            setDerivBalance(d.balance.balance);
            break;
          case "buy":
            ws.send(JSON.stringify({
              proposal_open_contract: 1,
              contract_id: d.buy.contract_id,
              subscribe: 1,
            }));
            setTradeResult(`Trade #${d.buy.contract_id} open…`);
            break;
          case "proposal_open_contract": {
            const c = d.proposal_open_contract;
            if (c && c.is_sold) {
              const p = Number(c.profit);
              setSessionPL((s) => +(s + p).toFixed(2));
              setTradeResult(`${p >= 0 ? "WIN" : "LOSS"} ${p >= 0 ? "+" : ""}$${p.toFixed(2)}`);
            }
            break;
          }
          default:
            break;
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!closed) timer = setTimeout(connect, 3000);
      };
    };

    connect();
    return () => {
      closed = true;
      clearTimeout(timer);
      wsRef.current?.close();
    };
  }, []);

  // ---------- switch market: clear old data, resubscribe ----------
  useEffect(() => {
    symbolRef.current = symbol;
    setHist([priceRef.current]);
    setDigitCounts(Array(10).fill(0));
    setTickCount(0);
    const ws = wsRef.current;
    if (ws && ws.readyState === 1) {
      ws.send(JSON.stringify({ forget_all: "ticks" }));
      ws.send(JSON.stringify({ ticks: symbol, subscribe: 1 }));
    }
  }, [symbol]);

  // ---------- simulated price while not connected ----------
  useEffect(() => {
    if (isLive) return;
    const id = setInterval(() => {
      const next = +(priceRef.current + (Math.random() - 0.48) * 1.2).toFixed(2);
      const ld = parseInt(next.toFixed(2).slice(-1), 10);
      pushTick(next, ld);
    }, 1000);
    return () => clearInterval(id);
  }, [isLive]);

  // ---------- simulated bot engine ----------
  useEffect(() => {
    if (!simOn) return;
    const id = setInterval(() => {
      const last = lastDigitRef.current;
      const win = simWin(simCfg.contract, last, simCfg.pred);
      const amt = win ? +(simCfg.stake * 0.85).toFixed(2) : -simCfg.stake;
      setSimPL((p) => +(p + amt).toFixed(2));
      setSimTrades((t) => t + 1);
      if (win) setSimWins((w) => w + 1);
      if (accountType === "DEMO") setDemoBalance((b) => +(b + amt).toFixed(2));
      setSimLog((l) => [
        `${win ? "WIN" : "LOSS"} ${simCfg.contract} ${simCfg.pred} • digit ${last} • ${amt >= 0 ? "+" : ""}$${amt.toFixed(2)}`,
        ...l,
      ].slice(0, 6));
    }, simCfg.ms);
    return () => clearInterval(id);
  }, [simOn, simCfg, accountType]);

  // ---------- helpers ----------
  const resetSim = () => {
    setSimOn(false);
    setSimPL(0);
    setSimTrades(0);
    setSimWins(0);
    setSimLog([]);
  };

  const startSim = (cfg) => {
    setSimCfg(cfg);
    setSimPL(0); setSimTrades(0); setSimWins(0); setSimLog([]);
    setSimOn(true);
    setScreen("bots");
  };

  const placeTrade = (side) => {
    if (accountType === "REAL") {
      if (!isAuthorized || !wsRef.current) {
        setNotice("Log in with Deriv first to trade REAL.");
        return;
      }
      const map = {
        DIGITS: side === "Matches" ? "DIGITMATCH" : "DIGITDIFF",
        RISEFALL: side === "Rise" ? "CALL" : "PUT",
        OVERUNDER: side === "Over" ? "DIGITOVER" : "DIGITUNDER",
        EVENODD: side === "Even" ? "DIGITEVEN" : "DIGITODD",
      };
      const parameters = {
        amount: stake,
        basis: "stake",
        contract_type: map[tradeType],
        currency: "USD",
        duration,
        duration_unit: "t",
        symbol,
      };
      if (tradeType === "DIGITS" || tradeType === "OVERUNDER") parameters.barrier = String(digit);
      wsRef.current.send(JSON.stringify({ buy: 1, price: stake, parameters }));
      setTradeResult("Placing trade…");
      return;
    }

    // DEMO: resolved locally against the latest tick
    const last = lastDigitRef.current;
    let win = false;
    let label = "";
    if (tradeType === "DIGITS") {
      win = side === "Matches" ? last === digit : last !== digit;
      label = `${side} ${digit}`;
    } else if (tradeType === "RISEFALL") {
      win = side === "Rise" ? price > prevPrice : price < prevPrice;
      label = side;
    } else if (tradeType === "OVERUNDER") {
      win = side === "Over" ? last > digit : last < digit;
      label = `${side} ${digit}`;
    } else {
      win = side === "Even" ? last % 2 === 0 : last % 2 !== 0;
      label = side;
    }
    const amt = win ? +(stake * 0.85).toFixed(2) : -stake;
    setDemoBalance((b) => +(b + amt).toFixed(2));
    setSessionPL((s) => +(s + amt).toFixed(2));
    setTradeResult(`${win ? "WIN" : "LOSS"} • ${label} • last digit ${last} • ${amt >= 0 ? "+" : ""}$${amt.toFixed(2)}`);
  };

  const loadXml = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const txt = String(r.result || "");
      setXmlText(txt);
      setXmlName(f.name);
      const stakeM = txt.match(/(?:stake|amount)[^0-9]*([0-9]+(?:\.[0-9]+)?)/i);
      const predM = txt.match(/prediction[^0-9]*([0-9])/i);
      const symM = txt.match(/R_\d+|1HZ\d+V/i);
      if (stakeM) setBStake(parseFloat(stakeM[1]));
      if (predM) setBPred(parseInt(predM[1], 10));
      if (symM) setBMarket(symM[0].toUpperCase());
      const c = CONTRACTS.find((k) => new RegExp(k, "i").test(txt));
      if (c) setBContract(c);
      setNotice(`Loaded ${f.name}. Review settings before running.`);
    };
    r.readAsText(f);
  };

  const saveXml = () => {
    if (!xmlText) return setNotice("Load an XML bot first.");
    const url = URL.createObjectURL(new Blob([xmlText], { type: "text/xml" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = xmlName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveToken = () => {
    const t = tokenInput.trim();
    if (!t) return setNotice("Paste your Deriv API token.");
    localStorage.setItem(TOKEN_KEY, t);
    if (wsRef.current?.readyState === 1) wsRef.current.send(JSON.stringify({ authorize: t }));
    setTokenInput("");
    setNotice("Token saved. Connecting…");
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setIsAuthorized(false);
    setLoginId("");
    setDerivBalance(null);
    setAccountType("DEMO");
    setNotice("Logged out.");
  };

  const loginWithDeriv = () => {
    window.location.href = `https://oauth.deriv.com/oauth2/authorize?app_id=${APP_ID}&l=EN&brand=deriv`;
  };

  // ---------- derived values ----------
  const balance = accountType === "REAL" ? derivBalance ?? 0 : demoBalance;
  const totalDigits = digitCounts.reduce((a, b) => a + b, 0) || 1;
  const digitPct = digitCounts.map((c) => Math.round((c / totalDigits) * 100));
  const maxPct = Math.max(...digitPct);
  const minPct = Math.min(...digitPct);

  // ---------- layout ----------
  const shell = (title, body) => (
    <div className="h-[100dvh] w-full flex flex-col bg-[#F2F3F5] text-[#222] overflow-hidden">
      <header className="bg-white px-3 pt-[max(10px,env(safe-area-inset-top))] pb-2 border-b border-black/5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FF444F] text-white font-black flex items-center justify-center shrink-0">K</div>
            <div className="min-w-0">
              <p className="font-black text-[15px] leading-none truncate">
                KIRIMI <span className="text-[#FF444F]">TRADERS</span>
              </p>
              <p className="text-[10px] text-slate-400 font-semibold mt-0.5 truncate">
                {title} • {isLive ? "● LIVE" : connected ? "◐ WAITING" : "○ SIMULATED"}
              </p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[9px] text-slate-400 font-semibold">{accountType}</p>
            <p className="text-[15px] font-black leading-none">${balance.toFixed(2)}</p>
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto mt-2 pb-1 -mx-3 px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {NAV.map(([id, label]) => (
            <Pill key={id} active={screen === id} onClick={() => setScreen(id)}>{label}</Pill>
          ))}
        </div>
      </header>

      {notice && (
        <div className="mx-3 mt-2 shrink-0 bg-amber-50 text-amber-800 text-xs font-semibold rounded-xl px-3 py-2 flex justify-between gap-2">
          <span className="min-w-0 break-words">{notice}</span>
          <button onClick={() => setNotice("")} className="font-black shrink-0">✕</button>
        </div>
      )}

      <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] space-y-3">
        {body}
      </main>
    </div>
  );

  const chartView = () => {
    const min = Math.min(...hist);
    const max = Math.max(...hist);
    const range = max - min || 1;
    const pts = hist
      .map((p, i) => `${(i / Math.max(hist.length - 1, 1)) * 300},${60 - ((p - min) / range) * 50}`)
      .join(" ");
    const up = hist[hist.length - 1] >= hist[0];
    return (
      <Card>
        <div className="flex justify-between text-xs font-bold">
          <span className="text-slate-500">{symbol}</span>
          <span className={isLive ? "text-emerald-600" : "text-amber-600"}>{isLive ? "● LIVE" : "○ SIMULATED"}</span>
        </div>
        <p className="text-[30px] font-black leading-none mt-1">${price.toFixed(2)}</p>
        <svg viewBox="0 0 300 70" className="w-full h-[80px] mt-2" preserveAspectRatio="none">
          <polyline fill="none" stroke={up ? "#00A86B" : "#FF444F"} strokeWidth="2.5" strokeLinecap="round" points={pts} />
        </svg>
        <div className="flex justify-between text-[11px] text-slate-400">
          <span>Low ${min.toFixed(2)}</span><span>High ${max.toFixed(2)}</span>
        </div>
        <div className="flex gap-1.5 mt-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {SYMBOLS.map((s) => (
            <Pill key={s} active={symbol === s} onClick={() => setSymbol(s)}>{s === "1HZ100V" ? "V100" : s}</Pill>
          ))}
        </div>
      </Card>
    );
  };

  const digitsView = () => (
    <Card>
      <div className="flex justify-between text-sm font-bold">
        <span>Last-digit frequency</span>
        <span className="text-xs text-slate-400">{totalDigits} ticks</span>
      </div>
      <div className="grid grid-cols-5 gap-2 mt-3">
        {digitPct.map((p, d) => (
          <button
            key={d}
            onClick={() => setDigit(d)}
            className={`rounded-xl py-2.5 text-center border-2 active:scale-95 ${
              digit === d ? "border-[#FF444F] bg-red-50" : "border-transparent bg-[#F2F3F5]"
            }`}
          >
            <p className="font-black leading-none">{d}</p>
            <p className="text-[11px] font-bold text-slate-500 mt-1">{p}%</p>
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-500 mt-2">
        Most: <b className="text-emerald-600">{digitPct.indexOf(maxPct)} ({maxPct}%)</b> • Least:{" "}
        <b className="text-red-500">{digitPct.indexOf(minPct)} ({minPct}%)</b>
      </p>
    </Card>
  );

  const simPanel = () => (
    <Card>
      <p className="text-xs font-bold text-slate-500">{simCfg.name} • RANDOM SIMULATION</p>
      <p className="text-[11px] text-amber-700 bg-amber-50 rounded-lg px-2 py-1 mt-2">
        Not a strategy. Outcomes are random, so profit here does not show that a bot works.
      </p>
      <p className={`text-[30px] font-black mt-2 ${simPL >= 0 ? "text-emerald-600" : "text-red-500"}`}>
        {simPL >= 0 ? "+" : ""}${simPL.toFixed(2)}
      </p>
      <p className="text-sm text-slate-500">
        Trades {simTrades} • Wins {simWins} • {simTrades ? Math.round((simWins / simTrades) * 100) : 0}%
      </p>
      <div className="flex gap-2 mt-3">
        <button
          onClick={() => setSimOn(!simOn)}
          className={`flex-1 py-3.5 rounded-full font-bold text-white text-sm active:scale-95 ${simOn ? "bg-red-600" : "bg-[#00A86B]"}`}
        >
          {simOn ? "■ STOP" : "▶ RUN"}
        </button>
        <button onClick={resetSim} className="px-5 py-3.5 rounded-full font-bold bg-[#F2F3F5] text-sm active:scale-95">
          Reset
        </button>
      </div>
      <div className="space-y-1.5 mt-3">
        {simLog.map((l, i) => (
          <p key={i} className="text-xs font-semibold bg-[#F2F3F5] p-2.5 rounded-xl break-words">{l}</p>
        ))}
      </div>
    </Card>
  );

  // ---------- screens ----------
  if (screen === "hub")
    return shell("Home", (
      <>
        <button onClick={loginWithDeriv} className="w-full bg-[#FF444F] text-white py-3.5 rounded-full font-bold text-sm active:scale-95">
          Login with Deriv (Real)
        </button>
        {chartView()}
        {digitsView()}
        <div className="grid grid-cols-2 gap-3">
          {[
            ["🧩", "Bot Builder", "builder"],
            ["📈", "Manual Trade", "manual"],
            ["⚡", "Speed Bot", "speed"],
            ["🤖", "Free Bots", "bots"],
          ].map(([icon, title, go]) => (
            <button key={go} onClick={() => setScreen(go)} className="bg-white rounded-2xl p-4 text-left border border-black/5 shadow-sm active:scale-[0.98] min-w-0">
              <div className="text-2xl">{icon}</div>
              <p className="font-bold mt-2 text-sm">{title}</p>
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-400 text-center leading-relaxed">
          Trading carries risk. You may lose some or all of your money. Accounts are provided by Deriv.
        </p>
      </>
    ));

  if (screen === "builder")
    return shell("Bot Builder", (
      <>
        <Card>
          <div className="flex gap-2">
            <label className="flex-1 bg-[#FF444F] text-white py-3 rounded-full font-bold text-center text-sm cursor-pointer active:scale-95">
              Load XML
              <input type="file" accept=".xml,.txt" onChange={loadXml} className="hidden" />
            </label>
            <button onClick={saveXml} className="flex-1 bg-[#F2F3F5] py-3 rounded-full font-bold text-sm active:scale-95">Save XML</button>
          </div>
          <p className="text-xs font-bold mt-2 text-slate-600 truncate">Loaded: {xmlName}</p>
        </Card>
        <Card>
          <p className="font-bold text-sm">Settings</p>
          <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
            <label className="bg-[#F2F3F5] rounded-xl p-2.5">Market
              <select value={bMarket} onChange={(e) => setBMarket(e.target.value)} className="w-full bg-transparent font-bold outline-none mt-1">
                {SYMBOLS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label className="bg-[#F2F3F5] rounded-xl p-2.5">Contract
              <select value={bContract} onChange={(e) => setBContract(e.target.value)} className="w-full bg-transparent font-bold outline-none mt-1">
                {CONTRACTS.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label className="bg-[#F2F3F5] rounded-xl p-2.5">Prediction (0-9)
              <input type="number" min="0" max="9" value={bPred} onChange={(e) => setBPred(Math.min(9, Math.max(0, parseInt(e.target.value, 10) || 0)))} className="w-full bg-transparent font-bold outline-none mt-1" />
            </label>
            <label className="bg-[#F2F3F5] rounded-xl p-2.5">Stake (USD)
              <input type="number" min="0.35" step="0.01" value={bStake} onChange={(e) => setBStake(Math.max(0.35, parseFloat(e.target.value) || 0.35))} className="w-full bg-transparent font-bold outline-none mt-1" />
            </label>
          </div>
          <button
            onClick={() => {
              setSimCfg({ name: `Builder • ${xmlName}`, contract: bContract, pred: bPred, stake: bStake, ms: 2000 });
              setSimPL(0); setSimTrades(0); setSimWins(0); setSimLog([]);
              setSimOn(true);
            }}
            className="w-full bg-[#0F4C6B] text-white py-3 rounded-full font-bold mt-3 text-sm active:scale-95"
          >
            Run in simulation
          </button>
          <p className="text-[11px] text-slate-400 mt-2">Loaded XML only fills these fields. It does not run the XML logic.</p>
        </Card>
        {(simOn || simTrades > 0) && simPanel()}
      </>
    ));

  if (screen === "manual")
    return shell("Manual Trade", (
      <>
        {chartView()}
        <Card>
          <p className="text-xs text-slate-500">Session P/L: <b className={sessionPL >= 0 ? "text-emerald-600" : "text-red-500"}>${sessionPL.toFixed(2)}</b></p>
          {tradeResult && (
            <p className={`text-center font-bold mt-2 p-2.5 rounded-xl text-sm break-words ${tradeResult.startsWith("WIN") ? "bg-emerald-50 text-emerald-700" : tradeResult.startsWith("LOSS") ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-700"}`}>
              {tradeResult}
            </p>
          )}
          <p className="text-sm font-bold mt-4">Trade type</p>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {[["DIGITS", "Digits"], ["RISEFALL", "Rise / Fall"], ["OVERUNDER", "Over / Under"], ["EVENODD", "Even / Odd"]].map(([t, l]) => (
              <button key={t} onClick={() => setTradeType(t)} className={`py-2.5 rounded-full font-bold text-xs active:scale-95 ${tradeType === t ? "bg-[#0F4C6B] text-white" : "bg-[#F2F3F5]"}`}>{l}</button>
            ))}
          </div>
          <p className="text-sm font-bold mt-4">Stake</p>
          <div className="mt-2"><Stepper value={stake} onChange={setStake} /></div>
          <div className="flex flex-wrap gap-1.5 mt-2">
            {[0.35, 1, 2, 5, 10, 50].map((s) => (
              <button key={s} onClick={() => setStake(s)} className={`flex-1 min-w-[48px] py-2 rounded-full font-bold text-xs active:scale-95 ${stake === s ? "bg-black text-white" : "bg-[#F2F3F5]"}`}>${s}</button>
            ))}
          </div>
          {(tradeType === "DIGITS" || tradeType === "OVERUNDER") && (
            <p className="text-xs text-slate-500 mt-3">Barrier digit (tap a digit below): <b>{digit}</b></p>
          )}
          <div className="flex items-center gap-2 mt-3">
            <p className="text-xs text-slate-500 flex-1">Duration</p>
            {[5, 10].map((d) => (
              <button key={d} onClick={() => setDuration(d)} className={`px-3 py-2 rounded-full text-xs font-bold ${duration === d ? "bg-black text-white" : "bg-[#F2F3F5]"}`}>{d} ticks</button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 mt-4">
            {{
              DIGITS: [["Matches", `MATCH ${digit}`], ["Differs", `DIFFER ${digit}`]],
              RISEFALL: [["Rise", "↑ RISE"], ["Fall", "↓ FALL"]],
              OVERUNDER: [["Over", `OVER ${digit}`], ["Under", `UNDER ${digit}`]],
              EVENODD: [["Even", "EVEN"], ["Odd", "ODD"]],
            }[tradeType].map(([side, label], i) => (
              <button key={side} onClick={() => placeTrade(side)} className={`${i === 0 ? "bg-[#00A86B]" : "bg-[#FF444F]"} text-white py-3.5 rounded-full font-bold text-sm active:scale-95`}>
                {label}
              </button>
            ))}
          </div>
        </Card>
        {digitsView()}
      </>
    ));

  if (screen === "speed")
    return shell("Speed Bot", (
      <>
        {simPanel()}
        <div className="flex gap-2">
          <button onClick={() => startSim({ name: "Speed • Super", contract: "Differs", pred: 5, stake: 0.35, ms: 1000 })} className="flex-1 bg-[#7C3AED] text-white py-3 rounded-full font-bold text-xs active:scale-95">Super (1/sec)</button>
          <button onClick={() => startSim({ name: "Speed • Turbo", contract: "Differs", pred: 5, stake: 0.35, ms: 500 })} className="flex-1 bg-[#D946EF] text-white py-3 rounded-full font-bold text-xs active:scale-95">Turbo (2/sec)</button>
        </div>
        {chartView()}
        {digitsView()}
      </>
    ));

  if (screen === "bots")
    return shell("Free Bots", (
      <>
        {chartView()}
        <Card>
          <p className="font-bold text-sm">Preset bots (random simulation)</p>
          <div className="grid grid-cols-1 gap-2 mt-3">
            {[
              ["Differs 5", { name: "Differs 5", contract: "Differs", pred: 5, stake: 1, ms: 3000 }],
              ["Over 4", { name: "Over 4", contract: "Over", pred: 4, stake: 1, ms: 3000 }],
              ["Even", { name: "Even", contract: "Even", pred: 0, stake: 1, ms: 3000 }],
            ].map(([label, cfg]) => (
              <button key={label} onClick={() => startSim(cfg)} className="bg-[#F2F3F5] py-3 rounded-full font-bold text-sm active:scale-95">{label}</button>
            ))}
          </div>
        </Card>
        {simPanel()}
        {digitsView()}
      </>
    ));

  return shell("Account", (
    <Card>
      <h2 className="text-lg font-black">Account</h2>
      {isAuthorized ? (
        <div className="mt-2 space-y-2">
          <p className="text-sm text-emerald-600 font-bold">Logged in: {loginId}</p>
          <p className="text-xs text-slate-500">Balance: ${(derivBalance ?? 0).toFixed(2)}</p>
          <button onClick={logout} className="w-full bg-black text-white py-3 rounded-full font-bold text-sm active:scale-95">Log out</button>
        </div>
      ) : (
        <p className="text-xs text-slate-500 mt-1">Not logged in. You are on DEMO.</p>
      )}
      <button onClick={loginWithDeriv} className="w-full bg-[#FF444F] text-white py-3 rounded-full font-bold mt-4 text-sm active:scale-95">Login with Deriv</button>
      <p className="text-sm font-bold mt-5">Or connect with an API token</p>
      <input
        value={tokenInput}
        onChange={(e) => setTokenInput(e.target.value)}
        placeholder="Paste Deriv API token"
        type="password"
        autoComplete="off"
        className="bg-[#F2F3F5] rounded-xl p-3 w-full outline-none mt-2 text-sm"
      />
      <button onClick={saveToken} className="w-full bg-black text-white py-3 rounded-full font-bold mt-2 text-sm active:scale-95">Connect with token</button>
      <p className="text-[11px] text-slate-400 mt-3">Tokens are stored in this browser only. Use a token with the minimum scopes you need.</p>
    </Card>
  ));
}