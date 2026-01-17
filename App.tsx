
import React, { useState, useCallback } from 'react';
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
  const [credentials, setCredentials] = useState<Credentials>({
    amazonId: '', amazonSecret: '', tiktokId: '', tiktokSecret: ''
  });

  const addLog = (message: string) => {
    setState(prev => ({
      ...prev,
      logs: [`[${new Date().toLocaleTimeString()}] ${message}`, ...prev.logs].slice(0, 50)
    }));
  };

  const handleAddAsin = () => {
    if (newAsin && !state.asins.includes(newAsin)) {
      setState(prev => ({ ...prev, asins: [...prev.asins, newAsin.trim()] }));
      setNewAsin('');
      addLog(`Added ASIN: ${newAsin}`);
    }
  };

  const runMigration = async () => {
    if (state.asins.length === 0) return;
    
    setState(prev => ({ ...prev, isProcessing: true }));
    addLog(`Starting migration sequence (${state.isDryRun ? 'DRY RUN' : 'LIVE MODE'})...`);

    const updatedProducts: AmazonProduct[] = [];
    const updatedListings: Record<string, TikTokListing> = { ...state.transformedListings };

    for (const asin of state.asins) {
      try {
        addLog(`Fetching ${asin} from Amazon...`);
        const product = await fetchAmazonProduct(asin);
        updatedProducts.push(product);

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
      <aside className="w-full md:w-80 bg-white border-r border-gray-200 p-6 flex flex-col gap-6 h-screen overflow-y-auto sticky top-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center text-white font-bold">T</div>
          <h1 className="text-xl font-bold tracking-tight">TikTokLister <span className="text-red-500">MVP</span></h1>
        </div>

        <section>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Target ASINs</h2>
          <div className="flex gap-2 mb-3">
            <input 
              type="text" 
              placeholder="Enter ASIN..." 
              value={newAsin}
              onChange={(e) => setNewAsin(e.target.value)}
              className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-black"
            />
            <button 
              onClick={handleAddAsin}
              className="px-4 py-2 bg-black text-white text-sm font-medium rounded-md hover:bg-gray-800 transition"
            >
              Add
            </button>
          </div>
          <ul className="space-y-2 max-h-40 overflow-y-auto">
            {state.asins.map(asin => (
              <li key={asin} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-md border border-gray-200 text-sm group">
                <span className="font-mono text-gray-600">{asin}</span>
                <button 
                  onClick={() => setState(prev => ({ ...prev, asins: prev.asins.filter(a => a !== asin) }))}
                  className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">API Credentials</h2>
          <div className="space-y-2">
            <input 
              type="password" 
              placeholder="Amazon Client ID" 
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md bg-gray-100" 
              disabled 
              value="****************"
            />
            <input 
              type="password" 
              placeholder="TikTok Shop Secret" 
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-md bg-gray-100" 
              disabled 
              value="****************"
            />
            <p className="text-[10px] text-gray-400 italic">API keys are securely pre-configured in production.</p>
          </div>
        </section>

        <section className="mt-auto">
          <div className="flex items-center justify-between mb-4 bg-gray-100 p-2 rounded-lg">
            <span className="text-sm font-medium">Live Mode</span>
            <button 
              onClick={() => setState(prev => ({ ...prev, isDryRun: !prev.isDryRun }))}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${!state.isDryRun ? 'bg-red-500' : 'bg-gray-300'}`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${!state.isDryRun ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
          <button 
            onClick={runMigration}
            disabled={state.isProcessing || state.asins.length === 0}
            className={`w-full py-4 text-white rounded-xl font-bold text-lg shadow-lg shadow-black/10 flex items-center justify-center gap-2 transition active:scale-95 ${state.isProcessing ? 'bg-gray-400 cursor-not-allowed' : 'bg-black hover:bg-gray-800'}`}
          >
            {state.isProcessing ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                Processing...
              </>
            ) : state.isDryRun ? 'Run Migration Check' : 'Launch Live Publish'}
          </button>
        </section>
      </aside>

      {/* Main Content: Logs & Previews */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Top: Log View */}
        <div className="h-1/3 border-b border-gray-200 bg-gray-900 text-green-400 font-mono text-xs p-4 overflow-y-auto">
          <div className="flex items-center justify-between mb-2 pb-2 border-b border-gray-800">
            <span className="text-gray-500 font-sans font-bold uppercase tracking-widest">Process Logs</span>
            <button 
              onClick={() => setState(prev => ({ ...prev, logs: ['Logs cleared.'] }))}
              className="text-gray-600 hover:text-gray-400"
            >
              Clear
            </button>
          </div>
          {state.logs.map((log, i) => (
            <div key={i} className="mb-1 leading-relaxed">{log}</div>
          ))}
        </div>

        {/* Bottom: Result Grid */}
        <div className="flex-1 p-6 overflow-y-auto">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800">Product Mapping Preview</h3>
            <div className="flex gap-4 text-sm">
              <div className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-blue-500"></span> Amazon Data</div>
              <div className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-500"></span> TikTok Optimized</div>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
            {state.asins.map(asin => {
              const product = state.products.find(p => p.asin === asin);
              const listing = state.transformedListings[asin];
              
              if (!product || !listing) {
                return (
                  <div key={asin} className="border-2 border-dashed border-gray-200 rounded-2xl p-8 flex flex-col items-center justify-center text-gray-400">
                    <span className="text-sm font-medium">Pending: {asin}</span>
                    <span className="text-xs italic">Run migration to see preview</span>
                  </div>
                );
              }

              return (
                <div key={asin} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
                  <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                    <span className="text-xs font-bold font-mono px-2 py-1 bg-white border border-gray-200 rounded text-gray-600 uppercase">ASIN: {asin}</span>
                    {listing.compliancePassed ? (
                      <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full border border-green-200 uppercase tracking-tight flex items-center gap-1">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd"></path></svg>
                        Compliance Passed
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-full border border-amber-200 uppercase tracking-tight">Manual Review Needed</span>
                    )}
                  </div>
                  
                  <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {/* Amazon Side */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-1 h-4 bg-blue-500 rounded-full"></div>
                        <h4 className="text-xs font-bold text-gray-500 uppercase">Amazon Source</h4>
                      </div>
                      <img src={product.imageUrl} className="w-full h-32 object-cover rounded-lg border border-gray-200" alt="Source" />
                      <div>
                        <h5 className="text-xs font-bold text-gray-700">Original Title</h5>
                        <p className="text-xs text-gray-500 line-clamp-2 mt-1">{product.title}</p>
                      </div>
                      <div>
                        <h5 className="text-xs font-bold text-gray-700">Stock</h5>
                        <p className="text-xs text-gray-500 mt-1">{product.inventory} units available</p>
                      </div>
                    </div>

                    {/* TikTok Side */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-1 h-4 bg-green-500 rounded-full"></div>
                        <h4 className="text-xs font-bold text-gray-500 uppercase">TikTok Optimized</h4>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 min-h-[128px]">
                        <h5 className="text-xs font-bold text-black">New Title ({listing.title.length}/60)</h5>
                        <p className="text-sm font-semibold text-black mt-1">{listing.title}</p>
                        
                        <h5 className="text-xs font-bold text-black mt-4">New Description</h5>
                        <div className="text-[11px] text-gray-600 mt-1 space-y-2 whitespace-pre-wrap leading-relaxed">
                          {listing.description}
                        </div>
                      </div>
                      <div>
                        <h5 className="text-xs font-bold text-gray-700">Hashtags</h5>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {listing.hashtags.map(tag => (
                            <span key={tag} className="text-[10px] bg-black text-white px-2 py-0.5 rounded font-medium">{tag}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {listing.warnings.length > 0 && (
                    <div className="px-6 py-3 bg-red-50 border-t border-red-100 flex items-start gap-3">
                      <svg className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd"></path></svg>
                      <div className="text-[10px] text-red-800">
                        <span className="font-bold uppercase mr-1">Medical Claim Scrubbed:</span>
                        {listing.warnings.join(', ')}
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
