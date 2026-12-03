"use client";

import { useState, useEffect, useRef } from "react";
import { Fragment } from "react";
import { 
  Calculator, Percent, Calendar, Banknote, 
  Zap, PieChart
} from "lucide-react";

const formatINR = (value: number) => `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

export default function LoanSolver() {
  const [values, setValues] = useState({
    amount: "600000",
    tenure: "36",
    rate: "",
    emi: "19800"
  });

  // This ref tracks what the user is currently typing so we don't overwrite it
  const lastChanged = useRef<"rate" | "emi" | null>("emi");

  const [stats, setStats] = useState({
    totalInterest: 0,
    totalPayment: 0,
    principalPercent: 0,
    solvingFor: ""
  });

  const [schedule, setSchedule] = useState<Array<{
    month: number;
    principal: number;
    interest: number;
    balance: number;
  }>>([]);

  useEffect(() => {
    const P = parseFloat(values.amount);
    const N = parseFloat(values.tenure);
    if (!P || !N) {
      setStats({ totalInterest: 0, totalPayment: 0, principalPercent: 0, solvingFor: "" });
      setSchedule([]);
      return;
    }

    let monthlyRate = 0;
    let monthlyEMI = 0;

    // If the annual rate was entered, calculate EMI and the amortization schedule.
    if (lastChanged.current === "rate" && values.rate) {
      monthlyRate = parseFloat(values.rate) / 12 / 100;
      if (monthlyRate >= 0) {
        monthlyEMI = monthlyRate === 0
          ? P / N
          : P * monthlyRate * Math.pow(1 + monthlyRate, N) / (Math.pow(1 + monthlyRate, N) - 1);

        setValues(prev => {
          const next = monthlyEMI.toFixed(2);
          return prev.emi === next ? prev : { ...prev, emi: next };
        });

        setStats({
          totalPayment: monthlyEMI * N,
          totalInterest: monthlyEMI * N - P,
          principalPercent: (P / (monthlyEMI * N)) * 100,
          solvingFor: "EMI"
        });
      }
    }

    // If EMI was entered, solve for the annual interest rate.
    else if (lastChanged.current === "emi" && values.emi) {
      monthlyEMI = parseFloat(values.emi);
      if (monthlyEMI > 0) {
        let low = 0;
        let high = 1;

        if (monthlyEMI >= P / N) {
          for (let i = 0; i < 100; i++) {
            const mid = (low + high) / 2;
            const growth = Math.pow(1 + mid, N);
            const emiAtMid = mid === 0 ? P / N : P * mid * growth / (growth - 1);

            if (emiAtMid > monthlyEMI) high = mid;
            else low = mid;
          }
          monthlyRate = (low + high) / 2;
        }

        const solvedRate = monthlyRate * 12 * 100;
        setValues(prev => {
          const next = solvedRate.toFixed(2);
          return prev.rate === next ? prev : { ...prev, rate: next };
        });

        const totalPayment = monthlyEMI * N;
        setStats({
          totalPayment,
          totalInterest: totalPayment - P,
          principalPercent: (P / totalPayment) * 100,
          solvingFor: "Interest Rate"
        });
      }
    }

    if (monthlyEMI <= 0) {
      setSchedule([]);
      return;
    }

    const rows: Array<{ month: number; principal: number; interest: number; balance: number }> = [];
    let balance = P;

    for (let month = 1; month <= N; month++) {
      const interest = balance * monthlyRate;
      let principal = monthlyEMI - interest;

      if (month === N || principal > balance) principal = balance;

      balance = Math.max(0, balance - principal);
      rows.push({ month, principal, interest, balance });

      if (balance === 0) break;
    }

    setSchedule(rows);
  }, [values.amount, values.tenure, values.rate, values.emi]);

  const handleManualInput = (field: "amount" | "tenure" | "rate" | "emi", val: string) => {
    if (field === "rate" || field === "emi") {
      lastChanged.current = field;
    }
    setValues(prev => ({ ...prev, [field]: val }));
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 animate-in fade-in duration-700 pb-16">
      
      {/* Header HUD */}
      <header className="flex flex-col gap-5 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-blue-400">Financial utility</p>
          <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">Loan Solver</h1>
          <p className="flex items-center gap-2 text-sm text-zinc-500">
            <Zap size={10} className="text-emerald-500" />
            Auto-solving {stats.solvingFor === "EMI" ? "interest rate" : "monthly EMI"}
          </p>
        </div>
        
        <div className="grid grid-cols-2 gap-3 sm:min-w-[320px]">
          <div className="rounded-2xl border border-orange-500/20 bg-orange-500/5 px-4 py-3 text-left">
            <p className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Interest cost</p>
            <p className="mt-1 text-lg font-bold text-orange-400 font-mono">{formatINR(stats.totalInterest)}</p>
          </div>
          <div className="rounded-2xl border border-blue-500/20 bg-blue-500/5 px-4 py-3 text-left">
            <p className="text-[9px] font-black uppercase tracking-widest text-zinc-500">Total payback</p>
            <p className="mt-1 text-lg font-bold text-blue-400 font-mono">{formatINR(stats.totalPayment)}</p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        
        {/* Input Controls */}
        <section className="xl:col-span-5 space-y-7 rounded-3xl border border-white/10 bg-zinc-900/25 p-5 sm:p-8">
          <div className="space-y-6">
            <SolverInput label="Loan Amount" icon={<Banknote size={18}/>} value={values.amount} onChange={(v:string) => handleManualInput("amount", v)} />
            <SolverInput label="Tenure (Months)" icon={<Calendar size={18}/>} value={values.tenure} onChange={(v:string) => handleManualInput("tenure", v)} />
            
            <div className="h-px bg-white/5 my-4" />

            <SolverInput 
              label="Annual Interest Rate (%)"
              icon={<Percent size={18}/>} 
              value={values.rate} 
              onChange={(v:string) => handleManualInput("rate", v)} 
              isAuto={lastChanged.current === "emi"} 
            />
            
            <SolverInput 
              label="Monthly EMI" 
              icon={<Calculator size={18}/>} 
              value={values.emi} 
              onChange={(v:string) => handleManualInput("emi", v)} 
              isAuto={lastChanged.current === "rate"} 
            />
          </div>
        </section>

        {/* Visual Analysis */}
        <div className="xl:col-span-7 flex flex-col gap-6">
          <div className="flex-grow space-y-8 rounded-3xl border border-white/10 bg-zinc-900/25 p-5 sm:p-8">
            <div className="flex items-center gap-3">
              <PieChart size={18} className="text-zinc-500" />
              <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Repayment Distribution</span>
            </div>

            
            
            <div className="space-y-8 relative z-10">
              <div className="flex h-4 w-full overflow-hidden rounded-full border border-white/10 bg-zinc-800">
                <div style={{ width: `${stats.principalPercent}%` }} className="h-full bg-emerald-500 transition-all duration-700" />
                <div style={{ width: `${100 - stats.principalPercent}%` }} className="h-full bg-orange-500 transition-all duration-700" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div className="rounded-2xl border border-white/10 bg-black/30 p-5 text-center">
                    <p className="text-[9px] font-black text-zinc-600 uppercase mb-2">Principal</p>
                    <p className="text-3xl font-black text-emerald-500">{stats.principalPercent.toFixed(1)}%</p>
                 </div>
                 <div className="rounded-2xl border border-white/10 bg-black/30 p-5 text-center">
                    <p className="text-[9px] font-black text-zinc-600 uppercase mb-2">Interest</p>
                    <p className="text-3xl font-black text-orange-500">{(100 - stats.principalPercent).toFixed(1)}%</p>
                 </div>
              </div>
            </div>
          </div>

          {/* Amortization Schedule Table */}
          {schedule.length > 0 && (
            <div className="space-y-6 rounded-3xl border border-white/10 bg-zinc-900/25 p-5 sm:p-8">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500">
                  Amortization Schedule
                </span>
                <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-600">
                  {schedule.length} Months
                </span>
              </div>

              {Array.from({ length: Math.ceil(schedule.length / 12) }, (_, yearIndex) => {
                const yearRows = schedule.slice(yearIndex * 12, (yearIndex + 1) * 12);
                const yearlyPrincipal = yearRows.reduce((sum, row) => sum + row.principal, 0);
                const yearlyInterest = yearRows.reduce((sum, row) => sum + row.interest, 0);

                return (
                  <div key={yearIndex} className="overflow-hidden rounded-2xl border border-white/5">
                    <div className="border-b border-white/10 bg-zinc-900/80 px-4 py-3">
                      <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">
                        Year {yearIndex + 1}
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[520px] border-collapse text-sm">
                        <thead className="bg-zinc-900">
                          <tr className="border-b border-white/10 text-[9px] font-black uppercase tracking-widest text-zinc-500">
                            <th className="px-4 py-3 text-left">Month</th>
                            <th className="px-4 py-3 text-right">Principal (₹)</th>
                            <th className="px-4 py-3 text-right">Interest (₹)</th>
                            <th className="px-4 py-3 text-right">Balance (₹)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {yearRows.map((row, index) => (
                            <tr
                              key={row.month}
                              className={`border-b border-white/[0.04] ${index % 2 === 0 ? "bg-white/[0.015]" : ""}`}
                            >
                              <td className="px-4 py-3 font-mono text-zinc-300">{row.month}</td>
                              <td className="px-4 py-3 text-right font-mono text-emerald-400">{formatINR(row.principal)}</td>
                              <td className="px-4 py-3 text-right font-mono text-orange-400">{formatINR(row.interest)}</td>
                              <td className="px-4 py-3 text-right font-mono text-zinc-200">{formatINR(row.balance)}</td>
                            </tr>
                          ))}
                          <tr className="bg-blue-500/[0.06]">
                            <td className="px-4 py-3 font-black text-blue-300">
                              Year {yearIndex + 1}
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-emerald-400">{formatINR(yearlyPrincipal)}</td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-orange-400">{formatINR(yearlyInterest)}</td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-zinc-100">{formatINR(yearRows[yearRows.length - 1].balance)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SolverInput({ label, icon, value, onChange, isAuto }: any) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center px-2">
        <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">{label}</label>
        {isAuto && <span className="text-[8px] font-bold text-emerald-500 uppercase animate-pulse">Auto-Solving</span>}
      </div>
      <div className="relative group">
        <div className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${isAuto ? "text-emerald-500" : "text-zinc-700 group-focus-within:text-blue-500"}`}>
          {icon}
        </div>
        <input 
          type="number" 
          value={value} 
          onChange={(e) => onChange(e.target.value)}
          className={`w-full bg-black/40 border p-4 pl-12 rounded-2xl text-sm font-mono outline-none transition-all ${
            isAuto 
              ? "border-emerald-500/40 text-emerald-400 bg-emerald-500/5 shadow-[0_0_15px_rgba(16,185,129,0.05)]" 
              : "border-white/5 focus:border-blue-500/40 text-zinc-200"
          }`}
        />
      </div>
    </div>
  );
}