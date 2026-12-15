"use client";

import React, { useState, useEffect, useRef } from "react";

// ==========================================
// CONFIGURATION - REPLACE WITH YOUR DETAILS
// ==========================================
const DERIV_APP_ID = "1089"; // Replace with your registered Deriv App ID
const AFFILIATE_TOKEN = ""; // Optional: Add your Deriv affiliate token for commissions
const REDIRECT_URI = typeof window !== "undefined" ? window.location.origin : "";

interface Account {
  acct: string;
  token: string;
  cur: string;
}

export default function DerivTradingApp() {
  // Auth & Account State
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [activeAccount, setActiveAccount] = useState<Account | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);

  // Market & Trading State
  const [symbol, setSymbol] = useState("R_75"); // Volatility 75 Index
  const [currentPrice, setCurrentPrice] = useState<number | null>(null);
  const [stake, setStake] = useState<number>(10);
  const [duration, setDuration] = useState<number>(5);
  const [statusMessage, setStatusMessage] = useState<string>("Disconnected");
  const [tradeHistory, setTradeHistory] = useState<any[]>([]);

  const ws = useRef<WebSocket | null>(null);

  // 1. Parse OAuth tokens from URL after Deriv Login redirect
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const parsedAccounts: Account[] = [];
    let i = 1;

    while (params.has(`acct${i}`) && params.has(`token${i}`)) {
      parsedAccounts.push({
        acct: params.get(`acct${i}`) || "",
        token: params.get(`token${i}`) || "",
        cur: params.get(`cur${i}`) || "USD",
      });
      i++;
    }

    if (parsedAccounts.length > 0) {
      setAccounts(parsedAccounts);
      setActiveAccount(parsedAccounts[0]);
      localStorage.setItem("deriv_accounts", JSON.stringify(parsedAccounts));
      // Clean URL parameters
      window.history.replaceState({}, document.title, window.location.pathname);
    } else {
      // Load saved session if available
      const saved = localStorage.getItem("deriv_accounts");
      if (saved) {
        const parsed = JSON.parse(saved);
        setAccounts(parsed);
        setActiveAccount(parsed[0]);
      }
    }
  }, []);

  // 2. Connect to Deriv WebSocket API
  useEffect(() => {
    const socket = new WebSocket(
      `wss://https://derivws.com{DERIV_APP_ID}`
    );
    ws.current = socket;

    socket.onopen = () => {
      setStatusMessage("Connected to Deriv API");
      // Subscribe to live ticks for the selected market
      socket.send(JSON.stringify({ ticks: symbol, subscribe: 1 }));

      // Authorize if user is logged in
      if (activeAccount?.token) {
        socket.send(JSON.stringify({ authorize: activeAccount.token }));
      }
    };

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.error) {
        setStatusMessage(`Error: ${data.error.message}`);
        return;
      }

      // Handle Authorization Response
      if (data.msg_type === "authorize") {
        setIsAuthorized(true);
        setBalance(data.authorize.balance);
        setStatusMessage(`Logged in as ${data.authorize.loginid}`);
        // Subscribe to real-time balance updates
        socket.send(JSON.stringify({ balance: 1, subscribe: 1 }));
      }

      // Handle Live Balance Updates
      if (data.msg_type === "balance") {
        setBalance(data.balance.balance);
      }

      // Handle Live Price Ticks
      if (data.msg_type === "tick") {
        setCurrentPrice(data.tick.quote);
      }

      // Handle Trade Execution Response
      if (data.msg_type === "buy") {
        setStatusMessage(`Trade Executed! Contract ID: ${data.buy.contract_id}`);
        setTradeHistory((prev) => [
          {
            id: data.buy.contract_id,
            shortcode: data.buy.shortcode,
            price: data.buy.buy_price,
            time: new Date().toLocaleTimeString(),
          },
          ...prev,
        ]);
      }
    };

    socket.onclose = () => {
      setStatusMessage("Disconnected from Deriv API");
      setIsAuthorized(false);
    };

    return () => {
      socket.close();
    };
  }, [activeAccount, symbol]);

  // 3. Redirect to Deriv OAuth Login
  const handleLogin = () => {
    let oauthUrl = `https://deriv.com{DERIV_APP_ID}&l=EN&brand=deriv`;
    if (AFFILIATE_TOKEN) {
      oauthUrl += `&affiliate_token=${AFFILIATE_TOKEN}`;
    }
    window.location.href = oauthUrl;
  };

  // 4. Logout Function
  const handleLogout = () => {
    localStorage.removeItem("deriv_accounts");
    setAccounts([]);
    setActiveAccount(null);
    setIsAuthorized(false);
    setBalance(null);
    setStatusMessage("Logged out");
  };

  // 5. Execute Rise / Fall Trade
  const placeTrade = (contractType: "CALL" | "PUT") => {
    if (!ws.current || !isAuthorized) {
      alert("Please log in with your Deriv account first.");
      return;
    }

    const tradeRequest = {
      buy: 1,
      price: stake,
      parameters: {
        amount: stake,
        basis: "stake",
        contract_type: contractType, // "CALL" = Rise, "PUT" = Fall
        currency: activeAccount?.cur || "USD",
        duration: duration,
        duration_unit: "t", // "t" = ticks, "m" = minutes
        symbol: symbol,
      },
    };

    ws.current.send(JSON.stringify(tradeRequest));
    setStatusMessage("Placing trade...");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-6 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header / Navigation */}
        <header className="flex flex-wrap items-center justify-between bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div>
            <h1 className="text-xl font-bold text-red-500">Deriv Third-Party Terminal</h1>
            <p className="text-xs text-slate-400">{statusMessage}</p>
          </div>

          <div className="flex items-center gap-4">
            {isAuthorized && activeAccount ? (
              <>
                <select
                  value={activeAccount.acct}
                  onChange={(e) => {
                    const selected = accounts.find((a) => a.acct === e.target.value);
                    if (selected) setActiveAccount(selected);
                  }}
                  className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                >
                  {accounts.map((acc) => (
                    <option key={acc.acct} value={acc.acct}>
                      {acc.acct} ({acc.cur})
                    </option>
                  ))}
                </select>

                <div className="bg-slate-800 px-4 py-2 rounded-lg border border-slate-700">
                  <span className="text-xs text-slate-400 block">Balance</span>
                  <span className="font-bold text-emerald-400">
                    {balance !== null ? `${balance.toFixed(2)} ${activeAccount.cur}` : "..."}
                  </span>
                </div>

                <button
                  onClick={handleLogout}
                  className="bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg text-sm font-medium transition"
                >
                  Logout
                </button>
              </>
            ) : (
              <button
                onClick={handleLogin}
                className="bg-red-600 hover:bg-red-700 px-5 py-2.5 rounded-lg text-sm font-semibold transition"
              >
                Login with Deriv
              </button>
            )}
          </div>
        </header>

        {/* Main Trading Panel */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Market & Live Quote Card */}
          <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div>
              <label className="block text-sm text-slate-400 mb-2">Select Synthetic Index</label>
              <select
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white mb-6"
              >
                <option value="R_10">Volatility 10 Index</option>
                <option value="R_25">Volatility 25 Index</option>
                <option value="R_50">Volatility 50 Index</option>
                <option value="R_75">Volatility 75 Index</option>
                <option value="R_100">Volatility 100 Index</option>
                <option value="1HZ100V">Volatility 100 (1s) Index</option>
              </select>

              <div className="bg-slate-950 p-6 rounded-xl border border-slate-800 text-center">
                <span className="text-xs uppercase tracking-wider text-slate-400">Live Spot Price</span>
                <div className="text-4xl font-mono font-bold text-white mt-2">
                  {currentPrice !== null ? currentPrice : "Loading..."}
                </div>
              </div>
            </div>

            <div className="mt-6 text-xs text-slate-500">
              * Quotes streamed directly via Deriv WebSocket API v3.
            </div>
          </div>

          {/* Order Execution Card */}
          <div className="bg-slate-900 p-6 rounded-xl border border-slate-800 space-y-4">
            <h2 className="text-lg font-semibold border-b border-slate-800 pb-2">Trade Parameters</h2>

            <div>
              <label className="block text-sm text-slate-400 mb-1">Stake (USD)</label>
              <input
                type="number"
                min="1"
                value={stake}
                onChange={(e) => setStake(Number(e.target.value))}
