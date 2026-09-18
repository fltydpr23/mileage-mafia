"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";

export default function Onboarding2027() {
    const [step, setStep] = useState(1);
    const [name, setName] = useState("");
    const [pledge, setPledge] = useState<string>("800");
    const [agreedRules, setAgreedRules] = useState<boolean[]>(new Array(9).fill(false));

    const toggleRule = (index: number) => {
        const newRules = [...agreedRules];
        newRules[index] = !newRules[index];
        setAgreedRules(newRules);
    };

    const allAgreed = agreedRules.every(Boolean);

    const handleNext = () => {
        if (step === 1 && name.trim().length > 0) {
            setStep(2);
        } else if (step === 2 && isValidPledge) {
            setStep(3);
        } else if (step === 3 && allAgreed) {
            setStep(4);
        } else if (step === 4) {
            setStep(5);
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

    const rules = [
        { title: "Strava is the Only Truth", desc: "If it's not on Strava, it didn't happen. No manual entries. No ghost kilometers. Track it, or it doesn't count." },
        { title: "The Buy-In", desc: "To join the Mafia, you pay a one-time entry fee of ₹1,499. ₹1,000 goes straight to the family pot, and ₹500 covers the syndicate's operational costs." },
        { title: "No Consecutive Zero Weeks", desc: "Missing one week happens. Missing two weeks costs you. Back-to-back zero-kilometer weeks carry an immediate ₹500 fine." },
        { title: "Running Only", desc: "Football, cycling, and gym sessions don't count. You cannot supplement your pledge with other sports. Only running builds the mileage." },
        { title: "The Pace Minimum", desc: "Any flat terrain run slower than 9:15 per kilometer will not be counted towards your yearly target. Keep the pace honest." },
        { title: "The Syndicate Poll", desc: "If there’s a dispute or a rule change, we put it to a group vote. Whatever the majority decides becomes the new law." },
        { title: "No Sandbagging", desc: "You run the distance you committed to. Lowering your pledge mid-season to dodge fines is strictly forbidden." },
        { title: "In for the Full Year", desc: "Once you swear in for 2027, you are locked in for 52 weeks. Dropping out halfway is not an option." },
        { title: "The Syndicate Split", desc: "At the end of the year, the entire pot is split equally among those who hit their pledged targets. Miss your pledge, and you lose your buy-in and fines. Winners take all." }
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
                                Identify <span className="text-red-600">Yourself</span>
                            </h1>
                            <p className="text-neutral-400 text-center mb-12 font-mono text-sm tracking-wide max-w-sm">
                                Enter your operative alias for the 2027 season.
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
                                The <span className="text-red-600">Pledge</span>
                            </h1>
                            <p className="text-neutral-400 text-center mb-10 font-mono text-sm tracking-wide max-w-sm">
                                How many kilometers will you conquer in 2027? Minimum 800km.
                            </p>

                            <div className="w-full flex justify-center mb-8">
                                <div className="relative group inline-flex items-baseline">
                                    <input
                                        type="number"
                                        value={pledge}
                                        onChange={(e) => setPledge(e.target.value)}
                                        className="bg-transparent border-none text-6xl md:text-8xl font-black tracking-tighter text-center focus:outline-none w-[200px] md:w-[300px] text-white"
                                        onKeyDown={(e) => e.key === "Enter" && isValidPledge && handleNext()}
                                        autoFocus
                                    />
                                    <span className="text-2xl md:text-4xl font-bold text-red-600 ml-2 uppercase">km</span>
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
                                Review The Oath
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
                                The <span className="text-red-600">Oath</span>
                            </h1>
                            <p className="text-neutral-400 text-center mb-10 font-mono text-sm tracking-wide max-w-sm">
                                Review and accept the sacred laws of the Mileage Mafia. Break them at your own peril.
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
                                Take The Oath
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
                                The <span className="text-red-600">Buy-In</span>
                            </h1>
                            <p className="text-neutral-400 text-center mb-10 font-mono text-sm tracking-wide max-w-sm leading-relaxed">
                                Scan to transfer <span className="text-white font-bold">₹1,499</span>. This secures your spot and funds the family pot. No refunds.
                            </p>

                            {/* QR Code Container */}
                            <div className="relative group mb-12">
                                {/* Glow effects */}
                                <div className="absolute -inset-1 bg-gradient-to-r from-red-600 to-red-900 rounded-2xl blur opacity-25 group-hover:opacity-60 transition duration-1000 group-hover:duration-200"></div>
                                
                                <div className="relative bg-black border border-white/10 rounded-2xl p-8 flex flex-col items-center shadow-2xl">
                                    <div className="w-56 h-56 bg-[#0a0a0a] rounded-xl border border-white/10 flex items-center justify-center mb-6 relative overflow-hidden group-hover:border-red-500/30 transition-colors">
                                        {/* Placeholder QR SVG */}
                                        <svg className="w-24 h-24 text-white/10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm14 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                                        </svg>
                                        
                                        {/* Scanner Line Animation */}
                                        <motion.div 
                                            className="absolute top-0 left-0 w-full h-0.5 bg-red-500 shadow-[0_0_20px_rgba(220,38,38,1)]"
                                            animate={{ y: [0, 224, 0] }}
                                            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                                        />
                                    </div>
                                    
                                    <div className="font-mono text-center">
                                        <div className="text-xs text-neutral-500 uppercase tracking-widest mb-1">Total Due</div>
                                        <div className="text-4xl font-black tracking-tighter text-white">₹1,499</div>
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={handleNext}
                                className="w-full md:w-auto px-12 py-4 rounded-full font-bold tracking-widest uppercase text-sm transition-all duration-300 bg-white text-black hover:bg-red-600 hover:text-white shadow-[0_0_40px_rgba(255,255,255,0.1)] hover:shadow-[0_0_40px_rgba(220,38,38,0.4)]"
                            >
                                I Have Transferred The Funds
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
                                Initiation <span className="text-red-600">Complete</span>
                            </motion.h1>
                            
                            <motion.div
                                className="text-center font-mono"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.6 }}
                            >
                                <p className="text-neutral-400 text-sm tracking-wide max-w-sm mb-8 leading-relaxed">
                                    Your payment is under review. The Syndicate will contact you once confirmed. 
                                </p>
                                <div className="bg-white/5 border border-white/10 rounded-xl px-6 py-4 inline-block shadow-[0_0_20px_rgba(0,0,0,0.5)]">
                                    <p className="text-neutral-500 text-xs uppercase tracking-widest mb-1">Operative</p>
                                    <p className="text-white font-bold tracking-widest uppercase text-lg">
                                        {name || "Runner"}
                                    </p>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
