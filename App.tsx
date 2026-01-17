
import React, { useState } from 'react';
import { 
  AmazonProduct, 
  TikTokListing, 
  AppState, 
  Credentials 
} from './types';
import { fetchAmazonProduct } from './services/amazonService';
import { rewriteAndCheckCompliance } from './services/geminiService';
import { publishToTikTok } from './services/tiktokService';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    asins: ['B08XYZ123', 'B07ABC456'],
    products: [],
    transformedListings: {},
    isDryRun: true,
    isProcessing: false,
    logs: ['System ready. Waiting for action...']
  });

  const [newAsin, setNewAsin] = useState('');

  const addLog = (message: string) => {
    setState(prev => ({
      ...prev,
      logs: [`[${new Date().toLocaleTimeString()}] ${message}`, ...prev.logs].slice(0, 50)
    }));
  };

  const handleAddAsin = () => {
    if (newAsin && !state.asins.includes(newAsin)) {
      setState(prev => ({ ...prev, asins: [...prev.asins, newAsin.trim().toUpperCase()] }));
      setNewAsin('');
      addLog(`Added ASIN: ${newAsin.toUpperCase()}`);
    }
  };

  const runMigration = async () => {
    if (state.asins.length === 0) return;
    
    setState(prev => ({ ...prev, isProcessing: true }));
    addLog(`Starting migration sequence (${state.isDryRun ? 'DRY RUN' : 'LIVE MODE'})...`);

    const updatedProducts: AmazonProduct[] = [...state.products];
    const updatedListings: Record<string, TikTokListing> = { ...state.transformedListings };

    for (const asin of state.asins) {
      try {
        addLog(`Fetching ${asin} from Amazon...`);
        const product = await fetchAmazonProduct(asin);
        
        // Update products array properly
        const prodIndex = updatedProducts.findIndex(p => p.asin === asin);
        if (prodIndex > -1) updatedProducts[prodIndex] = product;
        else updatedProducts.push(product);

        addLog(`Rewriting ${asin} for TikTok + Compliance check...`);
        const listing = await rewriteAndCheckCompliance(product);
        updatedListings[asin] = listing;

        if (!state.isDryRun) {
          addLog(`Live Mode: Publishing ${asin} to TikTok Shop...`);
          const result = await publishToTikTok(listing);
          if (result.success) {
            addLog(`✅ ${result.message}`);
          } else {
            addLog(`❌ ${result.message}`);
          }
        } else {
          addLog(`Dry Run: Skip publishing for ${asin}.`);
        }
      } catch (error) {
        addLog(`Error processing ${asin}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }

    setState(prev => ({
      ...prev,
      products: updatedProducts,
      transformedListings: updatedListings,
      isProcessing: false
    }));
    addLog("Migration sequence complete.");
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col md:flex-row">
      {/* Sidebar: Config & ASINs */}
      <aside className="w-full md:w-80 bg-white border-r border-gray-200 p-6 flex flex-col gap-6 h-screen overflow-y-auto sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-black rounded-xl flex items-center justify-center text-white font-black text-xl shadow-lg shadow-black/20">T</div>
          <h1 className="text-xl font-bold tracking-tight text-gray-900">TikTokLister <span className="text-red-500">MVP</span></h1>
        </div>

        <div className="h-px bg-gray-100" />

        <section>
          <h2 className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.1em] mb-4">Target ASINs</h2>
          <div className="flex gap-2 mb-4">
            <input 
              type="text" 
              placeholder="e.g. B08XYZ..." 
              value={newAsin}
              onChange={(e) => setNewAsin(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddAsin()}
              className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-all"
            />
            <button 
              onClick={handleAddAsin}
              className="px-4 py-2 bg-black text-white text-sm font-semibold rounded-lg hover:bg-gray-800 transition shadow-md active:scale-95"
            >
              Add
            </button>
          </div>
          <ul className="space-y-2">
            {state.asins.length === 0 && (
              <li className="text-xs text-gray-400 italic text-center py-4 border-2 border-dashed border-gray-100 rounded-lg">No ASINs added yet</li>
            )}
            {state.asins.map(asin => (
              <li key={asin} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg border border-gray-200 text-sm group hover:border-gray-400 transition-all">
                <span className="font-mono font-medium text-gray-700">{asin}</span>
                <button 
                  onClick={() => setState(prev => ({ ...prev, asins: prev.asins.filter(a => a !== asin) }))}
                  className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all p-1"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-[11px] font-bold text-gray-400 uppercase tracking-[0.1em] mb-3">API Credentials</h2>
          <div className="space-y-2 bg-gray-50 p-3 rounded-xl border border-gray-100">
            <div className="space-y-1.5">
              <label className="text-[10px] text-gray-400 font-bold uppercase">Amazon API</label>
              <input type="password" disabled value="••••••••••••••••" className="w-full px-3 py-1.5 text-xs border border-gray-200 rounded-md bg-white text-gray-400" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] text-gray-400 font-bold uppercase">TikTok API</label>
              <input type="password" disabled value="••••••••••••••••" className="w-full px-3 py-1.5 text-xs border border-gray-200 rounded-md bg-white text-gray-400" />
            </div>
            <p className="text-[10px] text-gray-400 italic leading-tight">Credentials pre-configured in Vercel environment.</p>
          </div>
        </section>

        <section className="mt-auto pt-6 border-t border-gray-100">
          <div className="flex items-center justify-between mb-4 bg-gray-50 p-3 rounded-xl border border-gray-100">
            <div>
              <span className="text-sm font-bold block">Live Mode</span>
              <span className="text-[10px] text-gray-500 uppercase font-medium">{state.isDryRun ? 'Testing Only' : 'Real Publishing'}</span>
            </div>
            <button 
              onClick={() => setState(prev => ({ ...prev, isDryRun: !prev.isDryRun }))}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-all focus:outline-none ${!state.isDryRun ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.4)]' : 'bg-gray-300'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${!state.isDryRun ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
          <button 
            onClick={runMigration}
            disabled={state.isProcessing || state.asins.length === 0}
            className={`w-full py-4 text-white rounded-xl font-bold text-lg shadow-xl transition-all active:scale-95 flex items-center justify-center gap-3 ${state.isProcessing ? 'bg-gray-400 cursor-not-allowed' : 'bg-black hover:bg-gray-800 shadow-black/20'}`}
          >
            {state.isProcessing ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                Processing...
              </>
            ) : state.isDryRun ? 'Run Migration Check' : 'Launch Live Publish'}
          </button>
        </section>
      </aside>

      {/* Main Content: Logs & Previews */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-[#f9fafb]">
        {/* Top: Log View */}
        <div className="h-64 border-b border-gray-200 bg-[#0a0a0a] text-emerald-400 font-mono text-xs p-6 overflow-y-auto selection:bg-emerald-500/30">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-white/10 sticky top-0 bg-[#0a0a0a] z-10">
            <span className="text-white/40 font-sans font-black uppercase tracking-[0.2em] text-[10px]">Process Logs</span>
            <button 
              onClick={() => setState(prev => ({ ...prev, logs: ['Logs cleared. Ready.'] }))}
              className="text-white/30 hover:text-white text-[10px] font-bold uppercase transition-colors"
            >
              Clear
            </button>
          </div>
          <div className="space-y-1">
            {state.logs.map((log, i) => (
              <div key={i} className="flex gap-3">
                <span className="text-white/20 select-none">{(state.logs.length - i).toString().padStart(2, '0')}</span>
                <span className="leading-relaxed whitespace-pre-wrap">{log}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom: Result Grid */}
        <div className="flex-1 p-8 overflow-y-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
            <div>
              <h3 className="text-2xl font-black text-gray-900 tracking-tight">Product Mapping</h3>
              <p className="text-sm text-gray-500 font-medium">Preview and verify your TikTok listings</p>
            </div>
            <div className="flex items-center gap-6 px-4 py-2 bg-white rounded-xl border border-gray-100 shadow-sm">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div>
                <span className="text-xs font-bold text-gray-600 uppercase tracking-tighter">Amazon Source</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
                <span className="text-xs font-bold text-gray-600 uppercase tracking-tighter">TikTok Optimized</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 pb-12">
            {state.asins.map(asin => {
              const product = state.products.find(p => p.asin === asin);
              const listing = state.transformedListings[asin];
              
              if (!product || !listing) {
                return (
                  <div key={asin} className="border-2 border-dashed border-gray-200 rounded-3xl p-12 flex flex-col items-center justify-center text-gray-400 bg-white group hover:border-black/20 transition-all">
                    <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m0-6h-6"></path></svg>
                    </div>
                    <span className="text-sm font-bold uppercase tracking-widest text-gray-300">Pending: {asin}</span>
                    <span className="text-xs font-medium mt-1">Run migration to generate preview</span>
                  </div>
                );
              }

              return (
                <div key={asin} className="bg-white rounded-3xl border border-gray-200 shadow-xl shadow-black/5 overflow-hidden flex flex-col group hover:shadow-2xl hover:shadow-black/10 transition-all duration-300">
                  <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-white px-6">
                    <span className="text-xs font-black font-mono px-3 py-1.5 bg-gray-100 rounded-lg text-gray-600 uppercase tracking-tight">ASIN: {asin}</span>
                    {listing.compliancePassed ? (
                      <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100 uppercase tracking-widest flex items-center gap-1.5">
                        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                        Compliance Ready
                      </span>
                    ) : (
                      <span className="text-[10px] font-black text-amber-700 bg-amber-50 px-3 py-1.5 rounded-full border border-amber-100 uppercase tracking-widest flex items-center gap-1.5">
                        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd"></path></svg>
                        Review Required
                      </span>
                    )}
                  </div>
                  
                  <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Amazon Side */}
                    <div className="space-y-5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-1.5 h-5 bg-blue-500 rounded-full shadow-[0_0_8px_rgba(59,130,246,0.3)]"></div>
                        <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Amazon Feed</h4>
                      </div>
                      <div className="relative group/img overflow-hidden rounded-2xl border border-gray-100 shadow-inner">
                        <img src={product.imageUrl} className="w-full h-40 object-cover transform group-hover/img:scale-105 transition-transform duration-500" alt="Source" />
                        <div className="absolute top-2 right-2 bg-white/90 backdrop-blur px-2 py-1 rounded-lg font-bold text-[10px] text-blue-600 shadow-sm">${product.price}</div>
                      </div>
                      <div className="space-y-3">
                        <div>
                          <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">Amazon Title</h5>
                          <p className="text-xs font-semibold text-gray-600 leading-snug mt-1.5 line-clamp-3">{product.title}</p>
                        </div>
                        <div className="flex gap-4">
                          <div>
                            <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">Inventory</h5>
                            <p className="text-xs font-black text-gray-700 mt-1">{product.inventory} Units</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* TikTok Side */}
                    <div className="space-y-5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-1.5 h-5 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,0.3)]"></div>
                        <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">TikTok Listing</h4>
                      </div>
                      <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100 min-h-[160px] shadow-inner relative">
                        <div className="absolute top-3 right-3 text-[9px] font-bold text-gray-300 uppercase">{listing.title.length}/60</div>
                        <h5 className="text-[10px] font-bold text-emerald-600 uppercase mb-1.5">Shortened Title</h5>
                        <p className="text-sm font-black text-black leading-tight mb-4">{listing.title}</p>
                        
                        <h5 className="text-[10px] font-bold text-emerald-600 uppercase mb-1.5">Native Description</h5>
                        <div className="text-[11px] text-gray-700 font-medium space-y-2 whitespace-pre-wrap leading-relaxed max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                          {listing.description}
                        </div>
                      </div>
                      <div>
                        <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter mb-2">Auto-Tags</h5>
                        <div className="flex flex-wrap gap-1.5">
                          {listing.hashtags.map(tag => (
                            <span key={tag} className="text-[9px] bg-black text-white px-2.5 py-1 rounded-md font-bold uppercase tracking-wider shadow-sm">{tag}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {listing.warnings.length > 0 && (
                    <div className="px-8 py-4 bg-red-50 border-t border-red-100 flex items-start gap-4 transition-colors hover:bg-red-100/50">
                      <div className="w-5 h-5 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 shadow-lg shadow-red-500/20">
                        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9 9a1 1 0 012 0v4a1 1 0 11-2 0V9zm1-3a1 1 0 100 2 1 1 0 000-2z" clipRule="evenodd"></path></svg>
                      </div>
                      <div className="text-[11px] text-red-900 leading-tight">
                        <span className="font-black uppercase tracking-widest text-[9px] block mb-1">Health Claims Scrubbed</span>
                        <p className="font-medium opacity-80">{listing.warnings.join(', ')}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
