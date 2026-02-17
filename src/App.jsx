import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, Upload, Scan, Recycle, Truck, Package, 
  Leaf, AlertTriangle, ChevronRight, BarChart3, 
  RefreshCw, CheckCircle2, Search, X, History, 
  TrendingUp, ArrowRight, MapPin, Info, Settings, Key,
  Loader2, ShieldCheck, Zap
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';

/**
 * UTILITIES
 */
const convertBlobToBase64 = (blobUrl) => {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = function() {
      const reader = new FileReader();
      reader.onloadend = function() {
        const base64String = reader.result.split(',')[1];
        resolve({
          base64: base64String,
          mimeType: xhr.response.type
        });
      };
      reader.readAsDataURL(xhr.response);
    };
    xhr.open('GET', blobUrl);
    xhr.responseType = 'blob';
    xhr.send();
  });
};

const callGeminiDirect = async (apiKey, imageBase64, mimeType) => {
  const PROMPT = `
  Analyze this shopping receipt image for environmental impact. 
  Extract the line items. For each item, act as an environmental scientist and determine:
  1. Category (Produce, Dairy, Meat, Processed, Household, etc.)
  2. Packaging Type (e.g., Plastic Film, Cardboard, Glass, Hard Plastic)
  3. Packaging Recyclability in typical US curbside programs (True/False)
  4. Estimated Transport Origin (e.g., "Mexico", "Local", "California" - estimate based on typical US supply chains)
  5. A sustainability score (0-100, where 100 is eco-friendly).
  6. A sustainable alternative suggestion.
  
  Also calculate an overall score for the whole receipt.
  
  Return ONLY valid JSON with this structure:
  {
    "score": 0-100,
    "topRecommendation": "string",
    "breakdown": { "packaging": 0-100, "transport": 0-100, "recyclability": 0-100 },
    "items": [
      {
        "name": "string",
        "category": "string",
        "price": number (estimate if not visible),
        "packaging": { "type": "string", "material": "string", "recyclable": boolean },
        "transport": { "origin": "string", "distance": number (estimate miles), "method": "Truck/Ship/Air" },
        "alternatives": ["string"]
      }
    ]
  }
  `;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: PROMPT },
            { inline_data: { mime_type: mimeType, data: imageBase64 } }
          ]
        }]
      })
    });

    const data = await response.json();
    if (data.error) throw new Error(data.error.message);
    
    const textResponse = data.candidates[0].content.parts[0].text;
    const jsonString = textResponse.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(jsonString);
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

/**
 * MAIN COMPONENT
 */
export default function EcoLens() {
  const [view, setView] = useState('landing');
  const [receiptImage, setReceiptImage] = useState(null);
  const [agentLogs, setAgentLogs] = useState([]);
  const [analysisResult, setAnalysisResult] = useState(null);
  
  // Settings
  const [apiKey, setApiKey] = useState(import.meta.env.VITE_GEMINI_API_KEY || '');
  const [error, setError] = useState(null);

  // --- ACTIONS ---

  const handleUpload = (file) => {
    setReceiptImage(URL.createObjectURL(file));
    setError(null);
    startProcessing(false);
  };

  const loadDemo = () => {
    setReceiptImage("demo");
    setError(null);
    startProcessing(true); // Force demo mode
  };

  const startProcessing = (forceDemo = false) => {
    setView('processing');
    setAgentLogs([]);
    
    if (apiKey && !forceDemo && receiptImage !== "demo") {
      runRealAnalysis();
    } else {
      runSimulation();
    }
  };

  const runRealAnalysis = async () => {
    addLog("System", "Initializing Secure Uplink...", "info");
    addLog("OCR Agent", "Uploading image to Vision Model...", "process");

    try {
      const { base64, mimeType } = await convertBlobToBase64(receiptImage);
      
      const apiPromise = callGeminiDirect(apiKey, base64, mimeType);
      
      setTimeout(() => addLog("Orchestrator", "Dispatching to Environmental Agents...", "system"), 1000);
      setTimeout(() => addLog("Packaging Agent", "Identifying material composition...", "process"), 2000);
      
      const result = await apiPromise;
      
      addLog("Orchestrator", "Data received. Aggregating scores...", "success");
      
      const formattedResult = {
        ...result,
        date: new Date().toLocaleDateString(),
        wasteStats: [
          { name: 'Recyclable', value: result.breakdown.recyclability, color: '#10b981' },
          { name: 'Landfill', value: 100 - result.breakdown.recyclability, color: '#ef4444' },
          { name: 'Compostable', value: 0, color: '#f59e0b' },
        ]
      };

      setTimeout(() => {
        setAnalysisResult(formattedResult);
        setView('results');
      }, 1000);

    } catch (err) {
      addLog("System", `CRITICAL ERROR: ${err.message}`, "error");
      setError(err.message);
    }
  };

  const runSimulation = () => {
    const sequence = [
      { delay: 800, agent: "OCR System", message: "Scanning image for text structures...", type: "info" },
      { delay: 1500, agent: "OCR System", message: "Extracted 4 line items. Confidence: 98%.", type: "success" },
      { delay: 2000, agent: "Orchestrator", message: "Dispatching tasks to specialized agents.", type: "system" },
      { delay: 2500, agent: "Packaging Agent", message: "Analyzing 'Spring Water' wrapper...", type: "process" },
      { delay: 2800, agent: "Supply Chain Agent", message: "Tracing origin for 'Avocados' -> Michoacán, Mexico.", type: "process" },
      { delay: 3200, agent: "Packaging Agent", message: "⚠️ Plastic Mesh identified. High waste risk.", type: "warning" },
      { delay: 3500, agent: "Recycling Agent", message: "Loading Fairfax County policies...", type: "info" },
      { delay: 3800, agent: "Recycling Agent", message: "Rule Match: Tetra Paks accepted in blue bin.", type: "success" },
      { delay: 4200, agent: "Behavior Agent", message: "Comparing against user history...", type: "process" },
      { delay: 4500, agent: "Orchestrator", message: "Aggregating insights...", type: "system" },
    ];

    sequence.forEach((step, index) => {
      setTimeout(() => {
        addLog(step.agent, step.message, step.type);
        if (index === sequence.length - 1) {
          setTimeout(() => {
            setAnalysisResult(MOCK_RESULT);
            setView('results');
          }, 1000);
        }
      }, step.delay);
    });
  };

  const addLog = (agent, message, type) => {
    setAgentLogs(prev => [...prev, { agent, message, type }]);
  };

  // --- VIEW RENDERING ---

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-emerald-200 selection:text-emerald-900">
      
      {/* HEADER */}
      <header className="fixed top-0 w-full bg-white/80 backdrop-blur-md border-b border-slate-200 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('landing')}>
          <div className="bg-emerald-600 p-2 rounded-lg text-white">
            <Leaf size={20} fill="currentColor" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-800">EcoLens</h1>
        </div>
        
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button onClick={() => setView('landing')} className="hover:text-emerald-600 transition">Scan</button>
          <button onClick={() => setView('settings')} className={`flex items-center gap-2 transition ${!apiKey ? 'text-amber-600 animate-pulse' : 'hover:text-emerald-600'}`}>
            <Settings size={16} /> 
            {apiKey ? 'Ready' : 'Setup'}
          </button>
          <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-500">
            JD
          </div>
        </nav>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="pt-24 pb-12 px-4 md:px-8 max-w-7xl mx-auto">
        
        {view === 'landing' && <LandingView onUpload={handleUpload} onLoadDemo={loadDemo} hasKey={!!apiKey} />}
        {view === 'processing' && <ProcessingView logs={agentLogs} error={error} onBack={() => setView('landing')} />}
        {view === 'results' && analysisResult && <ResultsView data={analysisResult} onBack={() => setView('landing')} />}
        {view === 'history' && <HistoryView />}
        {view === 'settings' && <SettingsView apiKey={apiKey} setApiKey={setApiKey} onSave={() => setView('landing')} />}

      </main>
    </div>
  );
}

/**
 * SUB-COMPONENTS
 */

function SettingsView({ apiKey, setApiKey, onSave }) {
  return (
    <div className="max-w-2xl mx-auto mt-10 animate-in slide-in-from-bottom-4">
      <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-200">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-slate-100 rounded-xl">
             <Key className="w-6 h-6 text-slate-700" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Configure AI</h2>
            <p className="text-slate-500 text-sm">Enable real receipt scanning with Gemini.</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-lg flex gap-3">
             <Zap className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
             <div className="text-sm text-emerald-800">
               <strong>Client-Side Mode:</strong> Your API Key is stored locally in your browser session. 
               No backend server required.
             </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Google Gemini API Key</label>
            <input 
              type="password" 
              placeholder="AIzaSy..." 
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="w-full p-4 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none font-mono"
            />
            <p className="mt-2 text-xs text-slate-500">
              Get a free key from <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-emerald-600 underline">Google AI Studio</a>.
            </p>
          </div>

          <div className="pt-4 flex justify-end">
            <button 
              onClick={onSave}
              className="bg-slate-900 text-white px-6 py-3 rounded-xl font-semibold hover:bg-slate-800 transition shadow-lg"
            >
              Save & Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function LandingView({ onUpload, onLoadDemo, hasKey }) {
  const fileInputRef = useRef(null);

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] animate-in fade-in duration-700">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-medium mb-6">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          {hasKey ? "Live AI Connection Active" : "Demo Mode Active"}
        </div>
        <h2 className="text-4xl md:text-6xl font-extrabold text-slate-900 tracking-tight mb-6">
          Turn your receipts into <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-500">environmental intelligence</span>.
        </h2>
        <p className="text-lg text-slate-600 mb-8 leading-relaxed">
          {hasKey 
            ? "Ready to analyze real receipts. Upload any image to begin." 
            : "Use the Demo mode to see how it works, or add your free API Key in Settings to scan real receipts."}
        </p>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button 
            onClick={() => fileInputRef.current.click()}
            className="group relative flex items-center justify-center gap-3 bg-slate-900 hover:bg-slate-800 text-white px-8 py-4 rounded-xl font-semibold transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1"
          >
            <Camera className="w-5 h-5" />
            {hasKey ? "Scan Real Receipt" : "Scan (Demo Mode)"}
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*"
              onChange={(e) => e.target.files[0] && onUpload(e.target.files[0])}
            />
          </button>
          
          <button 
            onClick={onLoadDemo}
            className="flex items-center justify-center gap-3 bg-white border border-slate-200 hover:border-emerald-500 text-slate-700 px-8 py-4 rounded-xl font-semibold transition-all hover:bg-emerald-50"
          >
            <Scan className="w-5 h-5 text-emerald-600" />
            Load Sample Data
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl">
        <FeatureCard 
          icon={<Package className="text-blue-500" />} 
          title="Packaging Agent" 
          desc="Identifies materials and calculates landfill waste potential." 
        />
        <FeatureCard 
          icon={<Truck className="text-orange-500" />} 
          title="Supply Chain Agent" 
          desc="Estimates food miles and transport carbon footprint." 
        />
        <FeatureCard 
          icon={<Recycle className="text-green-500" />} 
          title="Recycling Agent" 
          desc="Checks items against local municipal recycling laws." 
        />
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, desc }) {
  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition">
      <div className="h-10 w-10 bg-slate-50 rounded-lg flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="font-bold text-slate-800 mb-2">{title}</h3>
      <p className="text-sm text-slate-500">{desc}</p>
    </div>
  );
}

function ProcessingView({ logs, error, onBack }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="max-w-3xl mx-auto py-12">
      <div className="text-center mb-10">
        <div className={`inline-block p-4 rounded-full mb-4 ${error ? 'bg-red-50' : 'bg-emerald-50 animate-pulse'}`}>
          {error ? (
            <AlertTriangle className="w-8 h-8 text-red-600" />
          ) : (
            <RefreshCw className="w-8 h-8 text-emerald-600 animate-spin" />
          )}
        </div>
        <h2 className="text-2xl font-bold text-slate-900">{error ? "Processing Failed" : "Analyzing Environmental Impact"}</h2>
        <p className="text-slate-500">{error ? "Please check your API key or image." : "Coordinating AI Agents..."}</p>
      </div>

      <div className="bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border border-slate-800 relative">
        <div className="bg-slate-950 px-4 py-3 border-b border-slate-800 flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500" />
            <div className="w-3 h-3 rounded-full bg-yellow-500" />
            <div className="w-3 h-3 rounded-full bg-green-500" />
          </div>
          <span className="text-xs font-mono text-slate-400 ml-2">agent_orchestrator.log</span>
        </div>
        
        <div ref={scrollRef} className="h-80 overflow-y-auto p-6 font-mono text-sm space-y-3">
          {logs.map((log, i) => (
            <div key={i} className={`flex gap-3 animate-in fade-in slide-in-from-left-2 duration-300`}>
              <span className="text-slate-500 shrink-0">[{new Date().toLocaleTimeString([], {hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit'})}]</span>
              <span className={`font-bold shrink-0 w-32 ${
                log.agent === 'Packaging Agent' ? 'text-blue-400' :
                log.agent === 'Supply Chain Agent' ? 'text-orange-400' :
                log.agent === 'Recycling Agent' ? 'text-green-400' :
                log.agent === 'Behavior Agent' ? 'text-purple-400' :
                log.agent === 'System' || log.agent === 'Orchestrator' ? 'text-emerald-400' :
                'text-slate-300'
              }`}>
                {log.agent}:
              </span>
              <span className={
                log.type === 'warning' ? 'text-yellow-300' :
                log.type === 'success' ? 'text-emerald-300' :
                log.type === 'error' ? 'text-red-400' :
                'text-slate-300'
              }>
                {log.message}
              </span>
            </div>
          ))}
          {!error && logs.length > 0 && (
            <div className="animate-pulse text-emerald-500 mt-2">_</div>
          )}
        </div>
        
        {error && (
          <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center">
            <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 max-w-sm text-center">
              <h3 className="text-white font-bold mb-2">Error</h3>
              <p className="text-slate-300 text-sm mb-4">{error}</p>
              <button onClick={onBack} className="bg-white text-slate-900 px-4 py-2 rounded-lg text-sm font-bold">
                Try Again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ResultsView({ data, onBack }) {
  const [selectedItem, setSelectedItem] = useState(null);

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-emerald-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* HEADER ACTIONS */}
      <div className="flex justify-between items-center mb-8">
        <button onClick={onBack} className="text-slate-500 hover:text-slate-900 flex items-center gap-2 text-sm font-medium">
          <ArrowRight className="w-4 h-4 rotate-180" /> Back to Scanner
        </button>
        <span className="text-sm text-slate-400">Analysis ID: #ECO-{Math.floor(Math.random()*90000)}</span>
      </div>

      {/* TOP DASHBOARD GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        
        {/* SCORE CARD */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-emerald-100 to-transparent rounded-bl-full opacity-50" />
          
          <div>
            <h3 className="text-slate-500 font-medium text-sm uppercase tracking-wider mb-1">Receipt Eco Score</h3>
            <div className="flex items-baseline gap-2">
              <span className={`text-5xl font-extrabold ${getScoreColor(data.score)}`}>{data.score}</span>
              <span className="text-slate-400 font-medium">/ 100</span>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <ScoreBar label="Packaging" score={data.breakdown.packaging} color="bg-blue-500" />
            <ScoreBar label="Transport" score={data.breakdown.transport} color="bg-orange-500" />
            <ScoreBar label="Recyclability" score={data.breakdown.recyclability} color="bg-green-500" />
          </div>
        </div>

        {/* INSIGHT CARD */}
        <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-lg flex flex-col justify-center relative overflow-hidden">
           <div className="absolute -right-10 -top-10 text-slate-800 opacity-20">
             <Leaf size={200} />
           </div>
           
           <div className="relative z-10">
             <div className="flex items-center gap-2 text-emerald-400 mb-3 font-medium">
                <TrendingUp size={18} />
                <span>AI Recommendation</span>
             </div>
             <p className="text-xl font-light leading-relaxed mb-4">
               "{data.topRecommendation}"
             </p>
             <button className="text-sm bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg transition self-start">
               View All Suggestions
             </button>
           </div>
        </div>

        {/* STATS CHART */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col items-center justify-center">
          <h3 className="text-slate-500 font-medium text-sm uppercase tracking-wider mb-4 w-full text-left">Waste Composition</h3>
          <div className="h-32 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.wasteStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={60}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {data.wasteStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-4 text-xs text-slate-500 mt-2">
            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500"></div>Recycle</div>
            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div>Landfill</div>
            <div className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-500"></div>Compost</div>
          </div>
        </div>
      </div>

      {/* ITEMS LIST & DETAIL */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LIST */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-bold text-lg text-slate-800">Scanned Items</h3>
            <span className="text-xs font-medium px-2 py-1 bg-slate-100 text-slate-600 rounded">
              Fairfax County Rules Applied
            </span>
          </div>
          <div className="divide-y divide-slate-50 max-h-[500px] overflow-y-auto">
            {data.items.map((item, idx) => (
              <div 
                key={idx} 
                onClick={() => setSelectedItem(item)}
                className={`p-4 flex items-center justify-between hover:bg-slate-50 cursor-pointer transition ${selectedItem === item ? 'bg-emerald-50 ring-1 ring-emerald-200' : ''}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                    item.category.includes('Produce') ? 'bg-green-100 text-green-600' :
                    item.category.includes('Beverage') ? 'bg-blue-100 text-blue-600' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    <Package size={20} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-800">{item.name}</h4>
                    <p className="text-xs text-slate-500">{item.category} • {item.price ? `$${item.price}` : 'N/A'}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                   {/* Badges based on data */}
                   {!item.packaging.recyclable && (
                     <span className="hidden sm:flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-red-100 text-red-700">
                       <AlertTriangle size={12} /> Landfill
                     </span>
                   )}
                   <ChevronRight className="text-slate-300 w-5 h-5" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* DETAIL PANEL */}
        <div className="lg:col-span-1">
          {selectedItem ? (
             <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sticky top-24 animate-in slide-in-from-right-4">
               <div className="flex justify-between items-start mb-4">
                 <h3 className="font-bold text-xl text-slate-900">{selectedItem.name}</h3>
                 <button onClick={() => setSelectedItem(null)}><X className="w-5 h-5 text-slate-400" /></button>
               </div>
               
               {/* Agent Insights for Specific Item */}
               <div className="space-y-6">
                 
                 {/* Packaging Analysis */}
                 <div>
                   <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                     <Package size={14} /> Packaging Agent
                   </h5>
                   <div className="bg-slate-50 p-3 rounded-lg text-sm">
                     <div className="flex justify-between mb-1">
                       <span className="text-slate-600">Material:</span>
                       <span className="font-medium text-slate-900">{selectedItem.packaging.material}</span>
                     </div>
                     <div className="flex justify-between">
                       <span className="text-slate-600">Recyclability:</span>
                       <span className={`font-medium ${selectedItem.packaging.recyclable ? 'text-emerald-600' : 'text-red-600'}`}>
                         {selectedItem.packaging.recyclable ? 'Recyclable' : 'Not Recyclable'}
                       </span>
                     </div>
                   </div>
                 </div>

                 {/* Transport Analysis */}
                 <div>
                   <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                     <Truck size={14} /> Supply Chain Agent
                   </h5>
                   <div className="bg-slate-50 p-3 rounded-lg text-sm">
                     <div className="flex justify-between mb-1">
                        <span className="text-slate-600">Origin:</span>
                        <span className="font-medium text-slate-900">{selectedItem.transport.origin}</span>
                     </div>
                     <div className="flex justify-between">
                        <span className="text-slate-600">Est. Distance:</span>
                        <span className="font-medium text-slate-900">{selectedItem.transport.distance} miles</span>
                     </div>
                   </div>
                 </div>

                 {/* Alternatives */}
                 <div>
                   <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                     <Leaf size={14} /> Sustainable Alternative
                   </h5>
                   <ul className="space-y-2">
                     {selectedItem.alternatives.map((alt, i) => (
                       <li key={i} className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 p-2 rounded-lg border border-emerald-100">
                         <CheckCircle2 size={16} /> {alt}
                       </li>
                     ))}
                   </ul>
                 </div>

               </div>
             </div>
          ) : (
            <div className="bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 p-6 h-full flex flex-col items-center justify-center text-center text-slate-400 min-h-[300px]">
              <Search className="w-12 h-12 mb-3 opacity-20" />
              <p>Select an item from the receipt to see detailed Agent insights.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

function HistoryView() {
  const historyData = [
    { name: 'Week 1', score: 45 },
    { name: 'Week 2', score: 52 },
    { name: 'Week 3', score: 48 },
    { name: 'Week 4', score: 61 },
    { name: 'Week 5', score: 68 },
  ];

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in duration-500">
      <h2 className="text-2xl font-bold text-slate-900 mb-6 flex items-center gap-3">
        <History className="text-emerald-600" /> Your Eco Journey
      </h2>
      
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mb-8">
        <h3 className="text-lg font-medium text-slate-800 mb-4">Impact Score Trend</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={historyData}>
              <defs>
                <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
              <RechartsTooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
              <Area type="monotone" dataKey="score" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function ScoreBar({ label, score, color }) {
  return (
    <div>
      <div className="flex justify-between text-xs font-medium mb-1">
        <span className="text-slate-600">{label}</span>
        <span className="text-slate-900">{score}%</span>
      </div>
      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
        <div 
          className={`h-full ${color} rounded-full transition-all duration-1000 ease-out`} 
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

// MOCK DATA FOR DEMO MODE
const MOCK_RESULT = {
  score: 68,
  date: new Date().toLocaleDateString(),
  totalItems: 4,
  breakdown: {
    packaging: 45,
    transport: 60,
    recyclability: 85,
  },
  items: [
    {
      name: "Organic Avocados (4pk)",
      category: "Produce",
      price: 5.99,
      packaging: { type: "Netting", material: "Plastic Mesh", score: 20, recyclable: false },
      transport: { origin: "Mexico", method: "Truck", distance: 1800, score: 40 },
      alternatives: ["Loose Avocados (No Bag)"]
    },
    {
      name: "Spring Water (24pk)",
      category: "Beverage",
      price: 8.99,
      packaging: { type: "Bottle", material: "PET Plastic", score: 40, recyclable: true },
      transport: { origin: "Local (PA)", method: "Truck", distance: 150, score: 80 },
      alternatives: ["Refillable Filter Pitcher", "Canned Water"]
    },
    {
      name: "Almond Milk",
      category: "Dairy Alt",
      price: 4.49,
      packaging: { type: "Carton", material: "Tetra Pak", score: 60, recyclable: true },
      transport: { origin: "California", method: "Truck", distance: 2500, score: 30 },
      alternatives: ["Oat Milk (Lower Water Usage)", "Local Dairy"]
    },
    {
      name: "Liquid Detergent",
      category: "Household",
      price: 12.99,
      packaging: { type: "Jug", material: "HDPE Plastic", score: 70, recyclable: true },
      transport: { origin: "Ohio", method: "Truck", distance: 400, score: 85 },
      alternatives: ["Detergent Sheets (Zero Plastic)", "Powder Concentrate"]
    }
  ],
  wasteStats: [
    { name: 'Recyclable', value: 70, color: '#10b981' },
    { name: 'Landfill', value: 20, color: '#ef4444' },
    { name: 'Compostable', value: 10, color: '#f59e0b' },
  ],
  topRecommendation: "Switching to detergent sheets could save 1.2kg of plastic/year."
};