
import React, { useState, useEffect, useCallback } from 'react';
import { Layout } from './components/Layout';
import { Uploader } from './components/Uploader';
import { VerseDisplay } from './components/VerseDisplay';
import { analyzeVerseImage, searchVerseByText } from './geminiService';
import { AppState, Language, VerseDetails, HistoryItem } from './types';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    isAnalyzing: false,
    currentVerse: null,
    history: [],
    bookmarks: [],
    language: Language.BOTH,
    isDarkMode: window.matchMedia('(prefers-color-scheme: dark)').matches,
    fontSize: 2.5
  });

  const [searchQuery, setSearchQuery] = useState('');

  // Persist state to local storage
  useEffect(() => {
    const saved = localStorage.getItem('quranlens_state');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setState(prev => ({ ...prev, ...parsed }));
      } catch (e) {
        console.error("Failed to load state", e);
      }
    }
  }, []);

  useEffect(() => {
    const { history, bookmarks, language, isDarkMode, fontSize } = state;
    localStorage.setItem('quranlens_state', JSON.stringify({ history, bookmarks, language, isDarkMode, fontSize }));
  }, [state.history, state.bookmarks, state.language, state.isDarkMode, state.fontSize]);

  const handleImageAnalysis = async (base64: string) => {
    setState(prev => ({ ...prev, isAnalyzing: true }));
    try {
      const details = await analyzeVerseImage(base64);
      setState(prev => ({
        ...prev,
        currentVerse: details,
        history: [details, ...prev.history].slice(0, 20),
        isAnalyzing: false
      }));
      window.scrollTo({ top: 400, behavior: 'smooth' });
    } catch (error) {
      console.error(error);
      alert("Analysis failed. Please ensure the image clearly shows a Quranic verse.");
      setState(prev => ({ ...prev, isAnalyzing: false }));
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setState(prev => ({ ...prev, isAnalyzing: true }));
    try {
      const details = await searchVerseByText(searchQuery);
      setState(prev => ({
        ...prev,
        currentVerse: details,
        history: [details, ...prev.history].slice(0, 20),
        isAnalyzing: false
      }));
      setSearchQuery('');
    } catch (error) {
      alert("Search failed. Try a different verse or part of it.");
      setState(prev => ({ ...prev, isAnalyzing: false }));
    }
  };

  const toggleBookmark = (id: string) => {
    setState(prev => ({
      ...prev,
      bookmarks: prev.bookmarks.includes(id) 
        ? prev.bookmarks.filter(b => b !== id) 
        : [...prev.bookmarks, id]
    }));
  };

  return (
    <Layout 
      language={state.language} 
      setLanguage={(l) => setState(prev => ({ ...prev, language: l }))}
      isDarkMode={state.isDarkMode}
      toggleDarkMode={() => setState(prev => ({ ...prev, isDarkMode: !prev.isDarkMode }))}
    >
      <div className="space-y-12">
        {/* Welcome Section */}
        <section className="text-center max-w-2xl mx-auto py-8">
          <h2 className="text-4xl font-extrabold tracking-tight mb-4">Divine Words, <span className="text-emerald-600">Instantly Identified</span></h2>
          <p className="text-lg text-stone-500 dark:text-stone-400">Upload a photo of any Quranic verse to identify its origin, explore its meaning, and listen to its beautiful recitation.</p>
        </section>

        {/* Search Bar */}
        <div className="max-w-xl mx-auto relative group">
          <form onSubmit={handleSearch} className="relative">
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by verse text or keywords..."
              className="w-full pl-12 pr-4 py-4 bg-white dark:bg-stone-800 border-2 border-stone-200 dark:border-stone-700 rounded-2xl focus:border-emerald-500 dark:focus:border-emerald-500 outline-none transition-all shadow-lg shadow-stone-200/50 dark:shadow-none"
            />
            <svg xmlns="http://www.w3.org/2000/svg" className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-emerald-700 transition-colors">Search</button>
          </form>
        </div>

        {/* Interaction Section */}
        <Uploader onImageSelect={handleImageAnalysis} isAnalyzing={state.isAnalyzing} />

        {/* Loading Overlay */}
        {state.isAnalyzing && (
          <div className="flex flex-col items-center justify-center py-20 space-y-6">
            <div className="w-20 h-20 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
            <div className="text-center space-y-2">
              <p className="text-xl font-bold animate-pulse">Analyzing Verse...</p>
              <p className="text-sm opacity-60">Gemini AI is examining the calligraphy and context</p>
            </div>
          </div>
        )}

        {/* Result Area */}
        {state.currentVerse && !state.isAnalyzing && (
          <VerseDisplay 
            verse={state.currentVerse} 
            language={state.language}
            fontSize={state.fontSize}
            isBookmarked={state.bookmarks.includes(state.currentVerse.id)}
            toggleBookmark={toggleBookmark}
          />
        )}

        {/* History / Bookmarks Tabs */}
        {!state.isAnalyzing && state.history.length > 0 && (
          <section className="pt-20 border-t dark:border-stone-800">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl font-bold">Recent History</h3>
              <button 
                onClick={() => setState(prev => ({ ...prev, history: [] }))}
                className="text-xs font-bold text-red-600 uppercase tracking-widest hover:opacity-70"
              >
                Clear History
              </button>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {state.history.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setState(prev => ({ ...prev, currentVerse: item }));
                    window.scrollTo({ top: 400, behavior: 'smooth' });
                  }}
                  className={`group text-left p-6 rounded-3xl transition-all border ${state.currentVerse?.id === item.id ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800' : 'bg-white dark:bg-stone-800 border-stone-100 dark:border-stone-700 hover:border-emerald-300 dark:hover:border-emerald-700'}`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <span className="text-xs font-bold px-2 py-1 bg-emerald-600 text-white rounded-md">Surah {item.ayahNumber}</span>
                    <span className="text-[10px] opacity-40 uppercase font-bold">{new Date(item.timestamp).toLocaleDateString()}</span>
                  </div>
                  <h4 className="font-bold text-lg mb-1">{item.surahNameEn}</h4>
                  <p className="text-stone-500 dark:text-stone-400 text-sm line-clamp-2 italic">"{item.translationEn}"</p>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Font Size Control - Fixed Bottom Right */}
      <div className="fixed bottom-6 right-6 z-50 group">
        <div className="flex items-center gap-2 bg-white dark:bg-stone-800 p-3 rounded-2xl shadow-xl border border-stone-100 dark:border-stone-700">
          <span className="text-xs font-bold opacity-60">A</span>
          <input 
            type="range" 
            min="1.5" 
            max="4" 
            step="0.1" 
            value={state.fontSize} 
            onChange={(e) => setState(prev => ({ ...prev, fontSize: parseFloat(e.target.value) }))}
            className="w-24 accent-emerald-600"
          />
          <span className="text-lg font-bold">A</span>
        </div>
      </div>
    </Layout>
  );
};

export default App;
