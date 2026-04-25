/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { 
  Compass, 
  Map as MapIcon, 
  Sparkles, 
  Bookmark, 
  User as UserIcon,
  Search,
  Clock,
  Navigation,
  ShieldCheck,
  BatteryLow,
  Bus,
  Train,
  Bike,
  Footprints,
  ChevronRight,
  Send,
  MessageSquare,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getGeminiModel } from './lib/gemini';
import { db } from './lib/firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import Markdown from 'react-markdown';
import { cn } from './lib/utils';
import { RouteStep } from './types';

// --- Sub-components ---

const Navbar = () => {
  const { user, signIn, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center gap-2">
            <Compass className="w-8 h-8 text-teal-600" />
            <span className="text-xl font-black tracking-tight text-navy-900">CommuteMate PH</span>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8">
            <a href="#home" className="text-sm font-medium hover:text-teal-600 transition-colors">Home</a>
            <a href="#routes" className="text-sm font-medium hover:text-teal-600 transition-colors">Routes</a>
            <a href="#ai-assistant" className="text-sm font-medium hover:text-teal-600 transition-colors">AI Assistant</a>
            <a href="#saved" className="text-sm font-medium hover:text-teal-600 transition-colors">Saved</a>
            {user ? (
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 bg-slate-100 py-1.5 px-3 rounded-full">
                  <UserIcon className="w-4 h-4 text-slate-500" />
                  <span className="text-xs font-semibold">{user.displayName}</span>
                </div>
                <button onClick={() => logout()} className="p-2 hover:bg-slate-100 rounded-full text-slate-600">
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button 
                onClick={() => signIn()}
                className="bg-teal-600 text-white px-5 py-2 rounded-full text-sm font-bold hover:bg-teal-700 transition-all shadow-lg shadow-teal-600/20"
              >
                Sign In
              </button>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2">
              {isMenuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="md:hidden bg-white border-b border-slate-200 px-4 py-6"
          >
            <div className="flex flex-col gap-4">
              <a href="#home" className="text-lg font-bold">Home</a>
              <a href="#routes" className="text-lg font-bold">Routes</a>
              <a href="#ai-assistant" className="text-lg font-bold">AI Assistant</a>
              <a href="#saved" className="text-lg font-bold">Saved</a>
              {!user && (
                <button 
                  onClick={() => signIn()}
                  className="bg-teal-600 text-white px-5 py-3 rounded-xl font-bold"
                >
                  Sign In
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

const Dashboard = ({ onPlanJourney }: { onPlanJourney: () => void }) => {
  const { user } = useAuth();
  
  return (
    <section id="home" className="py-12 md:py-20 px-4 max-w-7xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div>
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <span className="inline-block bg-teal-100 text-teal-600 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest mb-4">
              Build with AI • Manila
            </span>
            <h1 className="text-5xl md:text-7xl font-black leading-tight mb-6">
              Magandang araw, <br />
              <span className="text-teal-600">{user?.displayName?.split(' ')[0] || 'Iskolar'}!</span>
            </h1>
            <p className="text-xl text-slate-600 mb-8 max-w-lg">
              Ang iyong katuwang sa matalinong pagbiyahe sa Metro Manila at iba pa. Iwas traffic, tipid sa pamasahe.
            </p>
          </motion.div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-4 mb-8">
            <button className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2.5 rounded-2xl font-bold shadow-sm hover:shadow-md transition-all active:scale-95">
              <Clock className="w-5 h-5 text-amber-500" />
              <span>I'm Late</span>
            </button>
            <button className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2.5 rounded-2xl font-bold shadow-sm hover:shadow-md transition-all active:scale-95">
              <ShieldCheck className="w-5 h-5 text-teal-600" />
              <span>Arrived Safely</span>
            </button>
            <button className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2.5 rounded-2xl font-bold shadow-sm hover:shadow-md transition-all active:scale-95">
              <BatteryLow className="w-5 h-5 text-red-500" />
              <span>Low Battery</span>
            </button>
          </div>
        </div>

        <div className="relative">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white/40 backdrop-blur-xl p-8 rounded-3xl border border-white shadow-2xl relative z-10"
          >
            <h3 className="text-2xl font-black mb-6 flex items-center gap-2">
              <Navigation className="w-6 h-6 text-teal-600" />
              Plan My Journey
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-black uppercase text-slate-400 ml-2">Where are you?</label>
                <div className="flex items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200 mt-1 shadow-inner">
                  <Search className="w-5 h-5 text-slate-300" />
                  <input type="text" placeholder="e.g. QC Memorial Circle" className="bg-transparent w-full outline-none font-medium placeholder:text-slate-300" />
                </div>
              </div>
              <div>
                <label className="text-xs font-black uppercase text-slate-400 ml-2">Where to go?</label>
                <div className="flex items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200 mt-1 shadow-inner">
                  <Navigation className="w-5 h-5 text-teal-600" />
                  <input type="text" placeholder="e.g. SM Megamall" className="bg-transparent w-full outline-none font-medium placeholder:text-slate-300" />
                </div>
              </div>
              <button 
                onClick={onPlanJourney}
                className="w-full bg-navy-900 text-white py-5 rounded-2xl font-black text-lg hover:bg-black transition-all shadow-xl shadow-navy-900/20 active:scale-[0.98]"
              >
                Hanapin ang pinakamabilis na ruta
              </button>
            </div>
          </motion.div>
          {/* Decorative elements */}
          <div className="absolute -top-12 -right-12 w-64 h-64 bg-teal-400/20 rounded-full blur-3xl -z-0" />
          <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-amber-400/20 rounded-full blur-3xl -z-0" />
        </div>
      </div>
    </section>
  );
};

const TransitIcon = ({ mode }: { mode: string }) => {
  switch (mode) {
    case 'Jeep': return <div className="bg-teal-100 p-2 rounded-lg"><Bus className="w-5 h-5 text-teal-600" /></div>;
    case 'Bus': return <div className="bg-blue-100 p-2 rounded-lg"><Bus className="w-5 h-5 text-blue-600" /></div>;
    case 'Train': return <div className="bg-orange-100 p-2 rounded-lg"><Train className="w-5 h-5 text-orange-600" /></div>;
    case 'Tricycle': return <div className="bg-amber-100 p-2 rounded-lg"><Bike className="w-5 h-5 text-amber-600" /></div>;
    default: return <div className="bg-slate-100 p-2 rounded-lg"><Footprints className="w-5 h-5 text-slate-600" /></div>;
  }
};

const ResultsSection = () => {
    // Mock data for results
    const routes = [
      {
        from: "QC Circle",
        to: "SM Megamall",
        totalFare: 42,
        trafficStatus: "Moderate",
        steps: [
          { mode: "Walk", description: "Walk to Philcoa bus stop", fare: 0 },
          { mode: "Bus", description: "Ride Bus to North Ave MRT Station", fare: 15 },
          { mode: "Train", description: "Ride MRT-3 from North Ave to Ortigas", fare: 20 },
          { mode: "Walk", description: "Walk to SM Megamall", fare: 0 }
        ] as RouteStep[]
      }
    ];

    return (
        <section id="routes" className="py-20 px-4 bg-white border-y border-slate-200">
            <div className="max-w-4xl mx-auto">
                <div className="flex justify-between items-center mb-10">
                    <h2 className="text-4xl font-black">Route Results</h2>
                    <div className="flex gap-2">
                        <span className="bg-amber-100 text-amber-700 font-black px-3 py-1 rounded-full text-xs">₱14 MIN FARE</span>
                        <span className="bg-teal-100 text-teal-700 font-black px-3 py-1 rounded-full text-xs">LIVE UPDATES</span>
                    </div>
                </div>

                {routes.map((route, idx) => (
                    <motion.div 
                        key={idx}
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="bg-slate-50 border border-slate-200 rounded-3xl p-8 shadow-sm"
                    >
                        <div className="flex flex-wrap justify-between items-start mb-8 gap-4">
                            <div>
                                <p className="text-sm font-black text-slate-400 uppercase tracking-widest">Recommended Route</p>
                                <h3 className="text-2xl font-black">{route.from} <ChevronRight className="inline w-5 h-5" /> {route.to}</h3>
                            </div>
                            <div className="text-right">
                                <p className="text-3xl font-black text-teal-600">₱{route.totalFare.toFixed(2)}</p>
                                <p className={cn(
                                    "text-xs font-bold uppercase",
                                    route.trafficStatus === 'Heavy' ? 'text-red-500' : 'text-amber-500'
                                )}>Status: {route.trafficStatus} Traffic</p>
                            </div>
                        </div>

                        {/* Journey Timeline */}
                        <div className="space-y-0 relative before:absolute before:left-6 before:top-4 before:bottom-4 before:w-0.5 before:bg-slate-200">
                            {route.steps.map((step, sIdx) => (
                                <div key={sIdx} className="flex gap-4 pb-8 relative z-10 group">
                                    <div className="relative">
                                        <TransitIcon mode={step.mode} />
                                        {sIdx === 0 && <div className="absolute -top-1 -left-1 w-3 h-3 bg-teal-500 rounded-full border-2 border-white" />}
                                    </div>
                                    <div className="flex-1 pt-1">
                                        <div className="flex justify-between items-start">
                                            <h4 className="font-bold text-lg leading-tight">{step.description}</h4>
                                            {step.fare && step.fare > 0 && <span className="text-xs font-black bg-slate-200 px-2 py-1 rounded-md">₱{step.fare}</span>}
                                        </div>
                                        <p className="text-xs text-slate-500 font-medium">Estimated 10-15 mins</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex gap-3 mt-4 pt-6 border-t border-slate-200">
                            <button className="flex-1 bg-white border border-slate-200 text-sm font-bold py-3 rounded-2xl hover:bg-slate-100 transition-all">Save Route</button>
                            <button className="flex-1 bg-teal-600 text-white text-sm font-bold py-3 rounded-2xl hover:bg-teal-700 shadow-lg shadow-teal-600/20">Start Commute Mode</button>
                        </div>
                    </motion.div>
                ))}
            </div>
        </section>
    );
};

const AIAssistant = () => {
    const { user } = useAuth();
    const [recipient, setRecipient] = useState('Parent');
    const [situation, setSituation] = useState('Heavy Traffic');
    const [tone, setTone] = useState('Polite Taglish');
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedMessage, setGeneratedMessage] = useState('');

    const generateUpdate = async () => {
        setIsGenerating(true);
        try {
            const model = getGeminiModel();
            const prompt = `Generate a realistic Filipino commute update message.
            Recipient: ${recipient}
            Situation: ${situation}
            Tone: ${tone}
            Include common Taglish expressions. The message should be "Ready-to-Send" for SMS/WhatsApp. Do not include subject lines or formal signatures unless matching the requested tone. Use local nuances like "trapik", "pila", "sakayan".`;
            
            const result = await model.generateContent(prompt);
            setGeneratedMessage(result.response.text());
        } catch (error) {
            console.error("AI Generation failed:", error);
            setGeneratedMessage("Pasensya na, medyo ma-trapik ang AI ngayon. Pakisubukan ulit mamaya!");
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <section id="ai-assistant" className="py-24 px-4 bg-slate-900 text-white overflow-hidden relative">
            {/* Background pattern */}
            <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(#fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
            
            <div className="max-w-6xl mx-auto relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
                    <div>
                        <div className="flex items-center gap-3 mb-6">
                            <Sparkles className="w-10 h-10 text-amber-500 animate-pulse" />
                            <h2 className="text-4xl md:text-5xl font-black">AI Commute Assistant</h2>
                        </div>
                        <p className="text-slate-400 text-lg mb-10 max-w-md italic">
                            "Huwag silang seryosohin, kami na ang bahala sa update mo."
                        </p>

                        <div className="space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-black uppercase text-slate-500 px-2">Kand kanino?</label>
                                    <select 
                                        value={recipient}
                                        onChange={(e) => setRecipient(e.target.value)}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 focus:ring-2 focus:ring-teal-600 outline-none font-bold appearance-none"
                                    >
                                        <option>Parent</option>
                                        <option>Boss/Supervisor</option>
                                        <option>Friend/Barkada</option>
                                        <option>Partner</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-black uppercase text-slate-500 px-2">Anong ganap?</label>
                                    <select 
                                        value={situation}
                                        onChange={(e) => setSituation(e.target.value)}
                                        className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 focus:ring-2 focus:ring-teal-600 outline-none font-bold appearance-none"
                                    >
                                        <option>Heavy Traffic</option>
                                        <option>Long MRT Queue</option>
                                        <option>Bus Breakdown</option>
                                        <option>Rainy/Baha</option>
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-black uppercase text-slate-500 px-2">Ano ang timpla?</label>
                                <div className="flex gap-2 flex-wrap">
                                    {['Polite Taglish', 'Formal English', 'Kanto Style', 'Drama/Malungkot'].map(t => (
                                        <button 
                                            key={t}
                                            onClick={() => setTone(t)}
                                            className={cn(
                                                "px-4 py-2 rounded-full text-sm font-bold border transition-all",
                                                tone === t ? "bg-teal-600 border-teal-600" : "bg-transparent border-slate-700 hover:border-slate-500"
                                            )}
                                        >
                                            {t}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <button 
                                onClick={generateUpdate}
                                disabled={isGenerating || !user}
                                className="w-full bg-amber-500 text-navy-900 py-4 rounded-2xl font-black text-lg hover:bg-amber-400 transition-all disabled:opacity-50 flex items-center justify-center gap-3"
                            >
                                {isGenerating ? <div className="w-6 h-6 border-4 border-navy-900/30 border-t-navy-900 rounded-full animate-spin" /> : <Sparkles className="w-6 h-6" />}
                                {user ? 'Gawan mo ako ng update' : 'Sign in to use AI'}
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-col h-full bg-slate-800/50 rounded-[40px] p-8 min-h-[400px] border border-slate-700/50">
                        <div className="flex items-center gap-2 mb-8">
                            <div className="w-10 h-10 bg-teal-600 rounded-full flex items-center justify-center font-bold">CM</div>
                            <div>
                                <p className="font-bold">CommuteMate AI</p>
                                <p className="text-[10px] text-teal-400 font-black uppercase opacity-60">Status: Fast ⚡</p>
                            </div>
                        </div>

                        <div className="flex-1 flex flex-col justify-end gap-6 overflow-y-auto pr-2 custom-scrollbar">
                            <AnimatePresence mode="wait">
                                {generatedMessage ? (
                                    <motion.div 
                                        key="msg"
                                        initial={{ opacity: 0, scale: 0.9, y: 10 }}
                                        animate={{ opacity: 1, scale: 1, y: 0 }}
                                        className="self-end max-w-[90%] bg-teal-600 p-4 rounded-3xl rounded-tr-none text-white shadow-xl relative"
                                    >
                                        <div className="prose prose-invert prose-sm">
                                          <Markdown>{generatedMessage}</Markdown>
                                        </div>
                                        <div className="mt-4 flex justify-end gap-2">
                                            <button 
                                                onClick={() => navigator.clipboard.writeText(generatedMessage)}
                                                className="p-2 hover:bg-white/10 rounded-lg transition-colors text-xs font-black uppercase"
                                            >
                                                Copy
                                            </button>
                                            <button className="bg-white/10 p-2 rounded-lg hover:bg-white/20 transition-all">
                                                <Send className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </motion.div>
                                ) : (
                                    <motion.div 
                                        key="empty"
                                        className="flex-1 flex items-center justify-center text-slate-600 italic text-center p-10"
                                    >
                                        Ang iyong update ay lalabas dito pagkatapos ma-generate. Ingat po!
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

const CommuteMode = () => {
    return (
        <section className="py-20 px-4 max-w-7xl mx-auto">
            <div className="bg-navy-900 rounded-[3rem] p-12 text-white relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 p-8">
                    <div className="flex items-center gap-2 bg-red-500/20 text-red-500 px-4 py-2 rounded-full font-black text-xs animate-pulse">
                        <div className="w-2 h-2 bg-red-500 rounded-full" />
                        LIVE TRACKING
                    </div>
                </div>

                <h2 className="text-4xl font-black mb-12 flex items-center gap-4">
                    <Navigation className="w-10 h-10 text-teal-600" />
                    Commute Mode
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                    <div className="md:col-span-2">
                        <div className="bg-slate-800/50 rounded-3xl p-8 border border-slate-700">
                            <span className="text-xs font-black uppercase text-teal-500 tracking-widest">Next Step</span>
                            <h3 className="text-4xl font-black mt-2 mb-4">Board Jeepney at Philcoa</h3>
                            <p className="text-xl text-slate-400 mb-8 font-medium">Bumaba sa SM North EDSA Sakayan (Estimated arrival: 8:45 AM)</p>
                            
                            <div className="flex gap-4">
                                <button className="flex-1 bg-teal-600 text-white py-5 rounded-2xl font-black text-xl hover:bg-teal-500 transition-all shadow-xl shadow-teal-600/20 active:scale-95">
                                    I've Arrived!
                                </button>
                                <button className="p-5 border border-slate-700 rounded-2xl hover:bg-slate-700 transition-all">
                                    <MessageSquare className="w-8 h-8" />
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="bg-amber-500/10 border border-amber-500/20 rounded-3xl p-6">
                            <h4 className="font-black text-amber-500 uppercase text-xs mb-2">Security Alert</h4>
                            <p className="font-bold text-sm">Beware of pickpockets near the terminal area. Keep your belongings safe!</p>
                        </div>
                        <div className="bg-teal-500/10 border border-teal-500/20 rounded-3xl p-6">
                            <h4 className="font-black text-teal-500 uppercase text-xs mb-2">Travel Tip</h4>
                            <p className="font-bold text-sm">Have your barya ready to pay the driver easily.</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

const Footer = () => (
    <footer className="bg-white border-t border-slate-200 py-12 px-4 mt-20">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
            <div className="flex items-center gap-2">
                <Compass className="w-6 h-6 text-teal-600" />
                <span className="text-lg font-black text-navy-900">CommuteMate PH</span>
            </div>
            <div className="flex gap-8 text-sm font-bold text-slate-500">
                <a href="#" className="hover:text-teal-600">Privacy</a>
                <a href="#" className="hover:text-teal-600">Terms</a>
                <a href="#" className="hover:text-teal-600">Help Center</a>
                <a href="#" className="hover:text-teal-600">Feedback</a>
            </div>
            <p className="text-xs font-bold text-slate-400">© 2026 CommuteMate PH • Made with ❤️ in Manila</p>
        </div>
    </footer>
);

export function AppContent() {
  const { user, loading } = useAuth();
  const [showResults, setShowResults] = useState(false);

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <Compass className="w-12 h-12 text-teal-600 animate-spin" />
          <p className="font-black text-navy-900 animate-pulse uppercase tracking-widest text-xs">Loading Angat Buhay...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <Dashboard onPlanJourney={() => setShowResults(true)} />
        {showResults && <ResultsSection />}
        <AIAssistant />
        <CommuteMode />
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
