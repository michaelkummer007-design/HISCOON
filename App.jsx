import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  Wallet, 
  Settings, 
  TrendingUp, 
  PiggyBank, 
  ShoppingBag, 
  Heart,
  PlusCircle,
  User,
  Coins,
  X,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

// Firebase Imports
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  doc, 
  setDoc, 
  onSnapshot 
} from 'firebase/firestore';
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken, 
  onAuthStateChanged 
} from 'firebase/auth';

// Firebase Configuration
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'pocket-money-michael';

const App = () => {
  // --- State ---
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('time');
  const [loading, setLoading] = useState(true);
  const [showDistributionModal, setShowDistributionModal] = useState(false);
  
  // App Data
  const [profile, setProfile] = useState({
    name: 'מיכאל',
    weeklyAllowance: 30
  });
  
  const [balance, setBalance] = useState({
    spending: 0,
    investment: 0,
    savings: 0,
    charity: 0
  });

  const [theme, setTheme] = useState({
    name: 'כחול ולבן',
    primary: '#3b82f6',
    bg: '#f8fafc',
    text: '#0f172a',
    card: '#ffffff'
  });

  // Distribution Form State
  const [distForm, setDistForm] = useState({
    spending: 0,
    investment: 0,
    savings: 0,
    charity: 0
  });

  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, totalHours: 0 });

  // --- Auth & Data Fetching ---
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) { console.error(error); }
    };
    initAuth();
    return onAuthStateChanged(auth, setUser);
  }, []);

  useEffect(() => {
    if (!user) return;
    const docRef = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'main');
    return onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.balance) setBalance(data.balance);
        if (data.profile) setProfile(data.profile);
        if (data.theme) setTheme(data.theme);
      }
      setLoading(false);
    }, () => setLoading(false));
  }, [user]);

  const saveData = async (newData) => {
    if (!user) return;
    await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'main'), newData, { merge: true });
  };

  // --- Timer ---
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const nextSun = new Date();
      nextSun.setDate(now.getDate() + (7 - now.getDay()) % 7);
      if (now.getDay() === 0 && now.getHours() >= 0) nextSun.setDate(now.getDate() + 7);
      nextSun.setHours(0, 0, 0, 0);
      const diff = nextSun - now;
      setTimeLeft({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff / 3600000) % 24),
        minutes: Math.floor((diff / 60000) % 60),
        seconds: Math.floor((diff / 1000) % 60),
        totalHours: Math.floor(diff / 3600000)
      });
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  // --- Handlers ---
  const currentTotalDist = Object.values(distForm).reduce((a, b) => a + (Number(b) || 0), 0);
  const remainingToDistribute = profile.weeklyAllowance - currentTotalDist;

  const handleFinalSubmit = () => {
    if (remainingToDistribute < 0) return;
    
    const newBalance = {
      spending: balance.spending + (Number(distForm.spending) || 0),
      investment: balance.investment + (Number(distForm.investment) || 0),
      savings: balance.savings + (Number(distForm.savings) || 0),
      charity: balance.charity + (Number(distForm.charity) || 0)
    };
    
    setBalance(newBalance);
    saveData({ balance: newBalance });
    setShowDistributionModal(false);
    setDistForm({ spending: 0, investment: 0, savings: 0, charity: 0 });
    setActiveTab('savings');
  };

  const themes = [
    { name: 'כחול ולבן', primary: '#3b82f6', bg: '#f8fafc', text: '#0f172a', card: '#ffffff' },
    { name: 'אדום ושחור', primary: '#ef4444', bg: '#020617', text: '#f8fafc', card: '#0f172a' },
    { name: 'ירוק רענן', primary: '#10b981', bg: '#f0fdf4', text: '#064e3b', card: '#ffffff' },
    { name: 'זהב יוקרתי', primary: '#eab308', bg: '#1c1917', text: '#fef3c7', card: '#292524' }
  ];

  if (loading) return <div className="h-screen flex items-center justify-center font-bold text-blue-600">טוען...</div>;

  return (
    <div dir="rtl" className="min-h-screen transition-all duration-500 pb-24" style={{ backgroundColor: theme.bg, color: theme.text }}>
      
      {/* Distribution Modal */}
      {showDistributionModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-md rounded-3xl p-6 shadow-2xl overflow-y-auto max-h-[90vh]" style={{ backgroundColor: theme.card }}>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-black">חלוקת הקצבה</h2>
              <button onClick={() => setShowDistributionModal(false)} className="p-2 opacity-50"><X /></button>
            </div>

            <div className="mb-6 p-4 rounded-2xl text-center" style={{ backgroundColor: remainingToDistribute < 0 ? '#fee2e2' : `${theme.primary}10` }}>
              <p className="text-sm opacity-70">סכום שנותר לחלוקה:</p>
              <p className={`text-3xl font-black ${remainingToDistribute < 0 ? 'text-red-500' : ''}`} style={{ color: remainingToDistribute >= 0 ? theme.primary : '' }}>
                {remainingToDistribute} ₪
              </p>
            </div>

            <div className="space-y-4">
              {[
                { id: 'spending', label: 'בזבוז', icon: ShoppingBag, color: '#ef4444' },
                { id: 'investment', label: 'השקעה', icon: TrendingUp, color: '#10b981' },
                { id: 'savings', label: 'חיסכון', icon: PiggyBank, color: '#3b82f6' },
                { id: 'charity', label: 'תרומה', icon: Heart, color: '#a855f7' }
              ].map((item) => (
                <div key={item.id} className="space-y-1">
                  <div className="flex items-center gap-2 px-1">
                    <item.icon size={14} style={{ color: item.color }} />
                    <label className="text-xs font-bold opacity-60">{item.label}</label>
                  </div>
                  <input 
                    type="number"
                    value={distForm[item.id]}
                    onChange={(e) => setDistForm({...distForm, [item.id]: e.target.value})}
                    placeholder="0"
                    className="w-full p-3 rounded-xl border outline-none font-bold"
                    style={{ backgroundColor: `${theme.text}05`, borderColor: `${theme.text}20` }}
                  />
                </div>
              ))}
            </div>

            {remainingToDistribute < 0 && (
              <div className="mt-4 flex items-center gap-2 text-red-500 text-xs font-bold animate-bounce">
                <AlertCircle size={14} />
                <span>חרגת מהקצבה! אי אפשר לחלק יותר מ-{profile.weeklyAllowance} ₪</span>
              </div>
            )}

            <button 
              disabled={remainingToDistribute < 0 || currentTotalDist === 0}
              onClick={handleFinalSubmit}
              className={`w-full mt-6 py-4 rounded-2xl font-black shadow-lg transition-all active:scale-95 ${ (remainingToDistribute < 0 || currentTotalDist === 0) ? 'opacity-30 grayscale cursor-not-allowed' : 'opacity-100'}`}
              style={{ backgroundColor: theme.primary, color: '#fff' }}
            >
              שלח חלוקה
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="p-6 flex justify-between items-center sticky top-0 z-40 backdrop-blur-md" style={{ borderBottom: `1px solid ${theme.text}10` }}>
        <div>
          <h1 className="text-2xl font-black" style={{ color: theme.primary }}>שלום, {profile.name}</h1>
          <p className="text-xs opacity-50">ניהול דמי כיס חכם</p>
        </div>
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner" style={{ backgroundColor: `${theme.primary}20`, color: theme.primary }}>
          <User size={24} />
        </div>
      </header>

      <main className="p-6 max-w-lg mx-auto">
        
        {/* TAB: TIME */}
        {activeTab === 'time' && (
          <div className="space-y-12 py-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="text-center space-y-2">
              <h2 className="text-lg font-medium opacity-60 tracking-tight">זמן עד ליום ראשון הקרוב</h2>
              <div className="text-5xl font-black tracking-tighter flex justify-center gap-2" style={{ color: theme.primary }}>
                <span>{String(timeLeft.totalHours).padStart(2,'0')}</span>
                <span className="animate-pulse">:</span>
                <span>{String(timeLeft.minutes).padStart(2,'0')}</span>
                <span className="animate-pulse">:</span>
                <span>{String(timeLeft.seconds).padStart(2,'0')}</span>
              </div>
            </div>

            <div className="p-8 rounded-[2rem] shadow-xl text-center space-y-4 relative overflow-hidden group" style={{ backgroundColor: theme.card, border: `1px solid ${theme.text}10` }}>
              <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: theme.primary }} />
              <p className="text-xl leading-relaxed">
                עוד <span className="text-3xl font-black italic underline decoration-4" style={{ color: theme.primary, textDecorationColor: `${theme.primary}30` }}>{timeLeft.days} ימים</span>
                <br/>
                ו-<span className="text-3xl font-black italic underline decoration-4" style={{ color: theme.primary, textDecorationColor: `${theme.primary}30` }}>{timeLeft.hours} שעות</span>
                <br/>
                <span className="text-sm font-bold opacity-40 uppercase tracking-widest">עד לקבלת דמי הכיס!</span>
              </p>
            </div>

            <div className="p-6 rounded-3xl flex items-center justify-between shadow-lg text-white" style={{ backgroundColor: theme.primary }}>
              <div className="flex items-center gap-4">
                <div className="bg-white/20 p-3 rounded-2xl"><Coins size={28} /></div>
                <div>
                  <div className="text-xs font-bold opacity-80">הקצבה השבועית:</div>
                  <div className="text-2xl font-black">{profile.weeklyAllowance} ₪</div>
                </div>
              </div>
              <CheckCircle2 className="opacity-40" size={40} />
            </div>
          </div>
        )}

        {/* TAB: SAVINGS (KISS) */}
        {activeTab === 'savings' && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <button 
              onClick={() => {
                setDistForm({ spending: 0, investment: 0, savings: 0, charity: 0 });
                setShowDistributionModal(true);
              }}
              className="w-full p-6 rounded-3xl border-2 border-dashed flex flex-col items-center gap-2 transition-all hover:scale-[1.02] active:scale-95" 
              style={{ borderColor: theme.primary, backgroundColor: `${theme.primary}05` }}
            >
              <PlusCircle size={32} style={{ color: theme.primary }} />
              <span className="font-black text-lg">בצע חלוקה שבועית עכשיו</span>
              <span className="text-xs opacity-50">לחץ כאן כדי לחלק את ה-{profile.weeklyAllowance} ₪ שלך</span>
            </button>

            <div className="grid gap-4">
              {[
                { id: 'spending', label: 'בזבוז', icon: ShoppingBag, color: '#ef4444' },
                { id: 'investment', label: 'השקעה', icon: TrendingUp, color: '#10b981' },
                { id: 'savings', label: 'חיסכון', icon: PiggyBank, color: '#3b82f6' },
                { id: 'charity', label: 'תרומה', icon: Heart, color: '#a855f7' }
              ].map((cat) => (
                <div key={cat.id} className="p-5 rounded-2xl flex justify-between items-center shadow-md transition-transform hover:translate-x-[-4px]" style={{ backgroundColor: theme.card, borderRight: `6px solid ${cat.color}` }}>
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-xl" style={{ backgroundColor: `${cat.color}10`, color: cat.color }}>
                      <cat.icon size={22} />
                    </div>
                    <span className="font-bold text-lg">{cat.label}</span>
                  </div>
                  <span className="text-2xl font-black" style={{ color: cat.color }}>{balance[cat.id].toFixed(0)} ₪</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: SETTINGS */}
        {activeTab === 'settings' && (
          <div className="space-y-8 animate-in slide-in-from-left duration-500">
            <div className="p-6 rounded-3xl shadow-xl space-y-6" style={{ backgroundColor: theme.card }}>
              <h3 className="font-black text-lg border-b pb-2" style={{ borderColor: `${theme.text}10` }}>עריכת פרופיל</h3>
              
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-black opacity-40 mr-1">השם שיופיע למעלה</label>
                  <input 
                    type="text" 
                    value={profile.name}
                    onChange={(e) => {
                      const p = {...profile, name: e.target.value};
                      setProfile(p);
                      saveData({ profile: p });
                    }}
                    className="w-full p-4 rounded-2xl border outline-none font-bold focus:ring-2"
                    style={{ backgroundColor: `${theme.bg}`, borderColor: `${theme.text}20`, ringColor: theme.primary }}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-black opacity-40 mr-1">סכום קצבה שבועי (₪)</label>
                  <input 
                    type="number" 
                    value={profile.weeklyAllowance}
                    onChange={(e) => {
                      const p = {...profile, weeklyAllowance: Number(e.target.value)};
                      setProfile(p);
                      saveData({ profile: p });
                    }}
                    className="w-full p-4 rounded-2xl border outline-none font-bold focus:ring-2"
                    style={{ backgroundColor: `${theme.bg}`, borderColor: `${theme.text}20`, ringColor: theme.primary }}
                  />
                </div>
              </div>
            </div>

            <div className="p-6 rounded-3xl shadow-xl space-y-4" style={{ backgroundColor: theme.card }}>
              <h3 className="font-black text-lg border-b pb-2" style={{ borderColor: `${theme.text}10` }}>בחירת צבע לאתר</h3>
              <div className="grid grid-cols-2 gap-3">
                {themes.map((t, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setTheme(t);
                      saveData({ theme: t });
                    }}
                    className="p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all active:scale-95"
                    style={{ 
                      backgroundColor: theme.bg,
                      borderColor: theme.name === t.name ? t.primary : 'transparent'
                    }}
                  >
                    <div className="w-8 h-8 rounded-full shadow-lg" style={{ backgroundColor: t.primary }} />
                    <span className="text-[10px] font-black opacity-60 uppercase">{t.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Nav Bar */}
      <nav className="fixed bottom-6 left-6 right-6 h-20 rounded-[2.5rem] shadow-2xl flex justify-around items-center px-6 z-50 border border-white/10 backdrop-blur-xl" style={{ backgroundColor: `${theme.card}E0` }}>
        {[
          { id: 'time', icon: Clock, label: 'זמן' },
          { id: 'savings', icon: PiggyBank, label: 'כיס' },
          { id: 'settings', icon: Settings, label: 'הגדרות' }
        ].map((btn) => (
          <button 
            key={btn.id}
            onClick={() => setActiveTab(btn.id)}
            className="relative flex flex-col items-center justify-center w-16 h-16 transition-all"
            style={{ color: activeTab === btn.id ? theme.primary : '#94a3b8' }}
          >
            {activeTab === btn.id && (
              <div className="absolute inset-0 rounded-2xl blur-lg opacity-20 animate-pulse" style={{ backgroundColor: theme.primary }} />
            )}
            <btn.icon size={26} strokeWidth={activeTab === btn.id ? 2.5 : 2} className="relative z-10" />
            <span className="text-[10px] font-black mt-1 relative z-10">{btn.label}</span>
          </button>
        ))}
      </nav>

    </div>
  );
};

export default App;
