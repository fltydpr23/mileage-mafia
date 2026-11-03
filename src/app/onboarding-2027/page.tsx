"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import Image from "next/image";

export default function Onboarding2027() {
    const [step, setStep] = useState(1);
    const [name, setName] = useState("");
    const [pledge, setPledge] = useState<string>("800");
    const [agreedRules, setAgreedRules] = useState<boolean[]>(new Array(9).fill(false));
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    const toggleRule = (index: number) => {
        const newRules = [...agreedRules];
        newRules[index] = !newRules[index];
        setAgreedRules(newRules);
    };

    const allAgreed = agreedRules.every(Boolean);

    const handleCompleteOnboarding = async () => {
        if (isSubmitting) return;
        setIsSubmitting(true);
        setSubmitError(null);

        try {
            const res = await fetch("/api/onboarding-2027", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: name.trim(),
                    pledge: pledgeValue,
                    oathAccepted: allAgreed,
                }),
            });

            const data = await res.json();
            if (!res.ok || !data.ok) {
                throw new Error(data.error || "Failed to record your pledge. Please try again.");
            }

            setStep(5);
        } catch (err: any) {
            setSubmitError(err?.message || "Something went wrong. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleNext = () => {
        if (step === 1 && name.trim().length > 0) {
            setStep(2);
        } else if (step === 2 && isValidPledge) {
            setStep(3);
        } else if (step === 3 && allAgreed) {
            setStep(4);
        } else if (step === 4) {
            handleCompleteOnboarding();
        }
    };

    const handleBack = () => {
        if (step === 2) setStep(1);
        if (step === 3) setStep(2);
        if (step === 4) setStep(3);
    };

    const pledgeValue = parseInt(pledge) || 0;
    const isValidPledge = pledgeValue >= 800;
    const weeklyAvg = (pledgeValue / 52).toFixed(1);
    const monthlyAvg = (pledgeValue / 12).toFixed(1);
    const presetDistances = [800, 1000, 1200, 1500, 2000];

    const adjustPledge = (delta: number) => {
        const current = parseInt(pledge) || 800;
        const next = Math.max(800, Math.min(10000, current + delta));
        setPledge(String(next));
    };

    const rules = [
        { title: "Strava Only", desc: "If a run isn't logged on Strava, it doesn't count. No manual entries or untracked kilometers." },
        { title: "The Entry Fee", desc: "Joining for the year is a one-time ₹1,499 buy-in. ₹1,000 goes directly into the prize pot, and ₹500 covers club costs." },
        { title: "No Back-to-Back Zero Weeks", desc: "Missing a week happens. Missing two in a row costs ₹500, which gets added to the pot." },
        { title: "Running Only", desc: "Cycling, football, and gym sessions don't count toward your mileage. Only runs and trail runs count." },
        { title: "Pace Cutoff", desc: "Flat runs slower than 9:15/km won't count toward your yearly goal. Keep it an honest run." },
        { title: "Group Votes", desc: "If a grey area or rule question comes up during the year, we put it to a group vote and go with the majority." },
        { title: "Target is Locked", desc: "The distance you set now is your target for the year. You can't lower it mid-season to avoid penalties." },
        { title: "Full-Year Commitment", desc: "Once you're in for 2027, you're in for all 52 weeks." },
        { title: "Splitting the Pot", desc: "At the end of the year, everyone who hits their target splits the pot equally. If you miss your goal, your buy-in and fines stay in the pot." }
    ];

    return (
        <div className="min-h-screen bg-black text-white font-sans selection:bg-red-500/30 overflow-hidden relative flex flex-col items-center justify-center">
            {/* Background elements */}
            <div className="absolute inset-0 z-0">
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-600/10 rounded-full blur-[120px] mix-blend-screen" />
                <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-red-900/10 rounded-full blur-[150px] mix-blend-screen" />
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-100 contrast-150 mix-blend-overlay"></div>
            </div>

            <div className="z-10 w-full max-w-xl px-6 relative">
                {/* Header / Brand */}
                <motion.div 
                    className="absolute -top-32 left-0 right-0 flex flex-col items-center justify-center opacity-50"
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 0.5, y: 0 }}
                    transition={{ duration: 1 }}
                >
                    <span className="font-mono text-xs tracking-[0.3em] text-red-500 uppercase">Mileage Mafia</span>
                    <span className="font-mono text-[10px] tracking-widest text-neutral-500 mt-1">2027 Season</span>
                </motion.div>

                <AnimatePresence mode="wait">
                    {step === 1 && (
                        <motion.div
                            key="step1"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                            className="flex flex-col items-center w-full"
                        >
                            <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-center mb-4">
                                Your <span className="text-red-600">Name</span>
                            </h1>
                            <p className="text-neutral-400 text-center mb-12 font-mono text-sm tracking-wide max-w-sm">
                                Enter the name you want on the 2027 leaderboard.
                            </p>

                            <div className="w-full relative group">
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="YOUR NAME"
                                    className="w-full bg-black/50 border border-white/10 rounded-xl px-6 py-5 text-2xl font-bold uppercase tracking-wider text-center focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/50 transition-all placeholder:text-neutral-800"
                                    onKeyDown={(e) => e.key === "Enter" && handleNext()}
                                    autoFocus
                                />
                                <div className="absolute inset-0 -z-10 bg-red-500/0 group-focus-within:bg-red-500/5 blur-xl transition-all rounded-xl" />
                            </div>

                            <button
                                onClick={handleNext}
                                disabled={!name.trim()}
                                className={`mt-10 px-12 py-4 rounded-full font-bold tracking-widest uppercase text-sm transition-all duration-300 ${
                                    name.trim() 
                                    ? 'bg-white text-black hover:bg-red-600 hover:text-white shadow-[0_0_40px_rgba(255,255,255,0.1)] hover:shadow-[0_0_40px_rgba(220,38,38,0.4)]' 
                                    : 'bg-white/5 text-white/20 cursor-not-allowed'
                                }`}
                            >
                                Continue
                            </button>
                        </motion.div>
                    )}

                    {step === 2 && (
                        <motion.div
                            key="step2"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                            className="flex flex-col items-center w-full"
                        >
                            <button 
                                onClick={handleBack}
                                className="absolute -top-16 left-0 text-neutral-500 hover:text-white transition-colors font-mono text-xs uppercase tracking-widest flex items-center gap-2"
                            >
                                ← Back
                            </button>

                            <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-center mb-4">
                                Yearly <span className="text-red-600">Target</span>
                            </h1>
                            <p className="text-neutral-400 text-center mb-10 font-mono text-sm tracking-wide max-w-sm">
                                Set your total distance goal for 2027. Minimum is 800 km.
                            </p>

                            <div className="w-full mb-6">
                                {/* Tactile Hardware-Style Distance Dial */}
                                <div className="w-full bg-[#0a0a0a] border border-white/10 rounded-3xl p-4 sm:p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_20px_50px_rgba(0,0,0,0.8)] focus-within:border-red-500/40 focus-within:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_0_40px_rgba(220,38,38,0.12)] transition-all">
                                    <div className="flex items-center justify-between gap-2 sm:gap-4">
                                        {/* Decrement Button */}
                                        <button
                                            type="button"
                                            onClick={() => adjustPledge(-50)}
                                            disabled={pledgeValue <= 800}
                                            aria-label="Decrease target by 50 km"
                                            className={`h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-2xl border flex flex-col items-center justify-center select-none transition-all duration-150 ${
                                                pledgeValue <= 800
                                                    ? "bg-white/[0.02] border-white/5 text-neutral-700 cursor-not-allowed"
                                                    : "bg-neutral-900/90 border-white/10 border-b-2 border-b-white/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-neutral-800 hover:border-white/20 active:translate-y-0.5 active:scale-95 cursor-pointer"
                                            }`}
                                        >
                                            <span className="text-xl sm:text-2xl font-light leading-none">−</span>
                                            <span className="font-mono text-[9px] text-neutral-500 tracking-wider mt-0.5">50</span>
                                        </button>

                                        {/* Center Numeric Input */}
                                        <div className="flex-1 flex flex-col items-center justify-center min-w-0 py-1">
                                            <div className="flex items-baseline justify-center w-full">
                                                <input
                                                    type="text"
                                                    inputMode="numeric"
                                                    pattern="[0-9]*"
                                                    value={pledge}
                                                    onChange={(e) => {
                                                        const digits = e.target.value.replace(/[^0-9]/g, "");
                                                        if (digits.length <= 5) setPledge(digits);
                                                    }}
                                                    onKeyDown={(e) => {
                                                        if (e.key === "Enter" && isValidPledge) handleNext();
                                                        if (e.key === "ArrowUp") {
                                                            e.preventDefault();
                                                            adjustPledge(50);
                                                        }
                                                        if (e.key === "ArrowDown") {
                                                            e.preventDefault();
                                                            adjustPledge(-50);
                                                        }
                                                    }}
                                                    placeholder="800"
                                                    autoFocus
                                                    className="bg-transparent border-none text-5xl sm:text-7xl md:text-8xl font-black tracking-tighter text-center focus:outline-none w-full text-white tabular-nums selection:bg-red-500/30 placeholder:text-neutral-800"
                                                />
                                            </div>
                                            <span className="font-mono text-[11px] sm:text-xs font-bold text-red-500 uppercase tracking-[0.3em] mt-1">
                                                Kilometers
                                            </span>
                                        </div>

                                        {/* Increment Button */}
                                        <button
                                            type="button"
                                            onClick={() => adjustPledge(50)}
                                            aria-label="Increase target by 50 km"
                                            className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-2xl bg-neutral-900/90 border border-white/10 border-b-2 border-b-white/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-neutral-800 hover:border-red-500/40 active:translate-y-0.5 active:scale-95 transition-all duration-150 flex flex-col items-center justify-center select-none cursor-pointer"
                                        >
                                            <span className="text-xl sm:text-2xl font-light leading-none">+</span>
                                            <span className="font-mono text-[9px] text-neutral-500 tracking-wider mt-0.5">50</span>
                                        </button>
                                    </div>

                                    {/* Quick-Select Preset Pills */}
                                    <div className="mt-5 pt-4 border-t border-white/5 flex flex-wrap items-center justify-center gap-2">
                                        {presetDistances.map((preset) => {
                                            const isSelected = pledgeValue === preset;
                                            return (
                                                <button
                                                    key={preset}
                                                    type="button"
                                                    onClick={() => setPledge(String(preset))}
                                                    className={`px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold tracking-wider transition-all duration-150 select-none active:scale-95 cursor-pointer ${
                                                        isSelected
                                                            ? "bg-red-600 text-white border border-red-400/50 shadow-[0_0_20px_rgba(220,38,38,0.35)]"
                                                            : "bg-white/[0.03] text-neutral-400 border border-white/5 hover:bg-white/[0.08] hover:text-white hover:border-white/15"
                                                    }`}
                                                >
                                                    {preset.toLocaleString()} km
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {/* Live Math Stats */}
                            <motion.div 
                                className="w-full bg-[#0a0a0a] border border-white/5 rounded-2xl p-6 relative overflow-hidden"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.2 }}
                            >
                                <div className="absolute top-0 left-0 w-1 h-full bg-red-600" />
                                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                                    <div className="flex-1 text-center md:text-left">
                                        <div className="font-mono text-xs text-neutral-500 uppercase tracking-widest mb-1">Weekly Target</div>
                                        <div className="text-2xl font-bold font-mono">
                                            {weeklyAvg} <span className="text-sm text-neutral-400">km/wk</span>
                                        </div>
                                    </div>
                                    <div className="hidden md:block w-px h-12 bg-white/10" />
                                    <div className="flex-1 text-center md:text-left">
                                        <div className="font-mono text-xs text-neutral-500 uppercase tracking-widest mb-1">Monthly Target</div>
                                        <div className="text-2xl font-bold font-mono">
                                            {monthlyAvg} <span className="text-sm text-neutral-400">km/mo</span>
                                        </div>
                                    </div>
                                </div>
                                
                                {!isValidPledge && (
                                    <motion.div 
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: "auto" }}
                                        className="mt-4 pt-4 border-t border-white/5 text-center text-red-500 font-mono text-xs uppercase tracking-widest"
                                    >
                                        ⚠️ Minimum pledge is 800 km
                                    </motion.div>
                                )}
                            </motion.div>

                            <button
                                onClick={handleNext}
                                disabled={!isValidPledge}
                                className={`mt-10 w-full md:w-auto px-16 py-4 rounded-full font-bold tracking-widest uppercase text-sm transition-all duration-300 ${
                                    isValidPledge 
                                    ? 'bg-red-600 text-white hover:bg-red-500 shadow-[0_0_40px_rgba(220,38,38,0.3)] hover:shadow-[0_0_50px_rgba(220,38,38,0.6)]' 
                                    : 'bg-white/5 text-white/20 cursor-not-allowed'
                                }`}
                            >
                                Review The Rules
                            </button>
                        </motion.div>
                    )}

                    {step === 3 && (
                        <motion.div
                            key="step3"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                            className="flex flex-col items-center w-full pb-20"
                        >
                            <button 
                                onClick={handleBack}
                                className="absolute -top-16 left-0 text-neutral-500 hover:text-white transition-colors font-mono text-xs uppercase tracking-widest flex items-center gap-2"
                            >
                                ← Back
                            </button>

                            <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-center mb-4">
                                Ground <span className="text-red-600">Rules</span>
                            </h1>
                            <p className="text-neutral-400 text-center mb-10 font-mono text-sm tracking-wide max-w-sm">
                                Read through and check off each rule so everyone starts on the same page.
                            </p>

                            <div className="w-full flex flex-col gap-3 max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
                                {rules.map((rule, i) => (
                                    <div 
                                        key={i}
                                        onClick={() => toggleRule(i)}
                                        className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer flex gap-4 items-start ${
                                            agreedRules[i] 
                                            ? 'bg-red-950/20 border-red-500/50 shadow-[0_0_15px_rgba(220,38,38,0.1)]' 
                                            : 'bg-black/50 border-white/5 hover:border-white/20 hover:bg-white/5'
                                        }`}
                                    >
                                        <div className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded border flex items-center justify-center transition-colors ${
                                            agreedRules[i]
                                            ? 'bg-red-600 border-red-500 text-white'
                                            : 'border-white/20'
                                        }`}>
                                            {agreedRules[i] && (
                                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                </svg>
                                            )}
                                        </div>
                                        <div>
                                            <h3 className={`font-bold text-sm tracking-widest uppercase mb-1 ${agreedRules[i] ? 'text-red-500' : 'text-white'}`}>
                                                {i + 1}. {rule.title}
                                            </h3>
                                            <p className="text-xs text-neutral-400 leading-relaxed font-mono">
                                                {rule.desc}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <button
                                disabled={!allAgreed}
                                className={`mt-10 w-full md:w-auto px-16 py-4 rounded-full font-bold tracking-widest uppercase text-sm transition-all duration-300 ${
                                    allAgreed 
                                    ? 'bg-red-600 text-white hover:bg-red-500 shadow-[0_0_40px_rgba(220,38,38,0.3)] hover:shadow-[0_0_50px_rgba(220,38,38,0.6)]' 
                                    : 'bg-white/5 text-white/20 cursor-not-allowed'
                                }`}
                                onClick={handleNext}
                            >
                                Agree & Continue
                            </button>
                        </motion.div>
                    )}

                    {step === 4 && (
                        <motion.div
                            key="step4"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                            className="flex flex-col items-center w-full"
                        >
                            <button 
                                onClick={handleBack}
                                className="absolute -top-16 left-0 text-neutral-500 hover:text-white transition-colors font-mono text-xs uppercase tracking-widest flex items-center gap-2"
                            >
                                ← Back
                            </button>

                            <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight text-center mb-4">
                                Entry <span className="text-red-600">Fee</span>
                            </h1>
                            <p className="text-neutral-400 text-center mb-10 font-mono text-sm tracking-wide max-w-sm leading-relaxed">
                                Scan to pay <span className="text-white font-bold">₹1,499</span> to lock in your spot for 2027.
                            </p>

                            {/* QR Code Container */}
                            <div className="relative group mb-12">
                                {/* Glow effects */}
                                <div className="absolute -inset-1 bg-gradient-to-r from-red-600 to-red-900 rounded-2xl blur opacity-25 group-hover:opacity-60 transition duration-1000 group-hover:duration-200"></div>
                                
                                <div className="relative bg-black border border-white/10 rounded-2xl p-6 sm:p-8 flex flex-col items-center shadow-2xl">
                                    <div className="w-64 sm:w-72 bg-white rounded-xl border border-white/10 flex items-center justify-center mb-6 relative overflow-hidden group-hover:border-red-500/30 transition-colors p-3 shadow-lg">
                                        <Image
                                            src="/gpay-qr-2.jpeg"
                                            alt="GPay QR Code"
                                            width={976}
                                            height={1062}
                                            className="w-full h-auto object-contain rounded-lg"
                                            priority
                                        />
                                        
                                        {/* Scanner Line Animation */}
                                        <motion.div 
                                            className="absolute left-0 right-0 h-0.5 bg-red-500 shadow-[0_0_20px_rgba(220,38,38,1)] pointer-events-none"
                                            animate={{ top: ["4%", "96%", "4%"] }}
                                            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                                        />
                                    </div>
                                    
                                    <div className="font-mono text-center">
                                        <div className="text-xs text-neutral-500 uppercase tracking-widest mb-1">Total Due</div>
                                        <div className="text-4xl font-black tracking-tighter text-white">₹1,499</div>
                                    </div>
                                </div>
                            </div>

                            {submitError && (
                                <div className="mb-6 w-full bg-red-950/40 border border-red-500/40 text-red-400 rounded-xl px-4 py-3 text-center font-mono text-xs uppercase tracking-widest">
                                    ⚠️ {submitError}
                                </div>
                            )}

                            <button
                                onClick={handleNext}
                                disabled={isSubmitting}
                                className={`w-full md:w-auto px-12 py-4 rounded-full font-bold tracking-widest uppercase text-sm transition-all duration-300 ${
                                    isSubmitting
                                        ? "bg-white/20 text-white/50 cursor-wait"
                                        : "bg-white text-black hover:bg-red-600 hover:text-white shadow-[0_0_40px_rgba(255,255,255,0.1)] hover:shadow-[0_0_40px_rgba(220,38,38,0.4)]"
                                }`}
                            >
                                {isSubmitting ? "Saving..." : "I've Paid"}
                            </button>
                        </motion.div>
                    )}

                    {step === 5 && (
                        <motion.div
                            key="step5"
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                            className="flex flex-col items-center w-full pb-10"
                        >
                            <motion.div 
                                className="relative mb-10"
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.2 }}
                            >
                                <div className="absolute inset-0 bg-red-600 blur-[60px] opacity-20 rounded-full" />
                                <div className="w-32 h-32 rounded-full border border-red-500/30 bg-red-950/30 flex items-center justify-center relative z-10 shadow-[0_0_40px_rgba(220,38,38,0.3)]">
                                    <svg className="w-14 h-14 text-red-500 drop-shadow-[0_0_10px_rgba(220,38,38,0.8)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                                    </svg>
                                </div>
                            </motion.div>

                            <motion.h1 
                                className="text-4xl md:text-5xl font-black uppercase tracking-tight text-center mb-6"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.4 }}
                            >
                                You're <span className="text-red-600">In</span>
                            </motion.h1>
                            
                            <motion.div
                                className="text-center font-mono"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.6 }}
                            >
                                <p className="text-neutral-400 text-sm tracking-wide max-w-sm mb-8 leading-relaxed">
                                    Your entry for 2027 has been saved. Once we confirm your payment, you'll be added to the roster.
                                </p>
                                <div className="bg-white/5 border border-white/10 rounded-xl px-8 py-5 inline-flex items-center gap-8 shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                                    <div className="text-left">
                                        <p className="text-neutral-500 text-xs uppercase tracking-widest mb-1">Runner</p>
                                        <p className="text-white font-bold tracking-widest uppercase text-lg">
                                            {name || "Runner"}
                                        </p>
                                    </div>
                                    <div className="w-px h-10 bg-white/10" />
                                    <div className="text-left">
                                        <p className="text-neutral-500 text-xs uppercase tracking-widest mb-1">2027 Target</p>
                                        <p className="text-red-500 font-bold tracking-widest uppercase text-lg">
                                            {pledgeValue} KM
                                        </p>
                                    </div>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
