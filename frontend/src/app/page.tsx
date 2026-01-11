'use client';
import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Send, FileText, Sparkles, UploadCloud, RefreshCw, AlertCircle } from 'lucide-react';
import { useChatStore } from '@/store/useChatStore';
import { useChatStream } from '@/hooks/useChatStream';
import SourceCard from '@/components/Shared/SourceCard';

const PdfViewer = dynamic(() => import('@/components/PDF/PdfViewer'), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col h-full items-center justify-center bg-slate-50 text-slate-400">
      <RefreshCw className="animate-spin mb-2" size={24} />
      <p className="text-sm font-medium">Initializing PDF Engine...</p>
    </div>
  ),
});

export default function Home() {
  const [input, setInput] = useState('');
  const [isIngesting, setIsIngesting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const { isSplitView, messages, transientSearch } = useChatStore();
  const { startStream } = useChatStream();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, transientSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    startStream(input);
    setInput('');
  };

  const handleIngest = async () => {
    setIsIngesting(true);
    try {
      const res = await fetch('http://localhost:8000/ingest?path=test.pdf', { method: 'POST' });
      const data = await res.json();
      alert(`Success! Indexed ${data.chunks} segments with coordinates.`);
    } catch (err) {
      alert("Ingestion failed. Ensure backend is running on port 8000.");
    } finally {
      setIsIngesting(false);
    }
  };

  return (
    <main className="flex h-screen w-full bg-[#fcfcfc] overflow-hidden font-sans text-slate-900">
      
      {/* LEFT PANEL: Chat & Search */}
      <motion.div 
        layout
        initial={false}
        animate={{ width: isSplitView ? '40%' : '100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="flex flex-col h-full border-r border-slate-200 bg-white z-20 shadow-2xl"
      >
        <div className={`flex flex-col h-full ${isSplitView ? 'p-6' : 'items-center justify-center p-4'}`}>
          
          {!isSplitView && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mb-10"
            >
              <h1 className="text-5xl font-extrabold tracking-tight mb-4 bg-gradient-to-br from-blue-600 to-indigo-700 bg-clip-text text-transparent">
                Calquity AI
              </h1>
              <p className="text-slate-500 text-lg mb-6">High-fidelity RAG with coordinate-based citations.</p>
              
              <button 
                onClick={handleIngest}
                disabled={isIngesting}
                className="flex items-center gap-2 mx-auto px-6 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full text-sm font-semibold transition-all border border-slate-200"
              >
                {isIngesting ? <RefreshCw className="animate-spin" size={16} /> : <UploadCloud size={16} />}
                {isIngesting ? "Indexing test.pdf..." : "Process test.pdf"}
              </button>
            </motion.div>
          )}

          {isSplitView && (
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto space-y-8 mb-6 pr-2 custom-scrollbar scroll-smooth"
            >
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  
                  {/* Thought Process (Steps) with Smooth Fadeout */}
                  <AnimatePresence mode="wait">
                    {msg.role === 'assistant' && !msg.content && (
                      <motion.div 
                        key="thought-process"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0, transition: { duration: 0.3 } }}
                        className="mb-3 space-y-2 overflow-hidden w-full"
                      >
                        {msg.steps && msg.steps.map((step, i) => (
                          <div key={i} className="flex items-center text-[11px] text-blue-500 font-bold uppercase tracking-wider">
                            <Sparkles size={12} className="mr-2" /> {step}
                          </div>
                        ))}

                        {/* DYNAMIC SEARCH CHUNKS */}
                        {idx === messages.length - 1 && transientSearch.map((chunk, i) => (
                          <motion.div 
                            key={`chunk-${i}`}
                            initial={{ opacity: 0, x: -5 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="ml-5 text-[10px] text-slate-400 italic border-l border-slate-200 pl-2 py-0.5 animate-pulse"
                          >
                            ↳ {chunk}
                          </motion.div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Message Bubble */}
                  <div className={`max-w-[90%] p-4 rounded-2xl leading-relaxed text-[15px] ${
                    msg.role === 'user' 
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-100 rounded-br-none' 
                    : 'bg-slate-50 text-slate-800 border border-slate-200 rounded-bl-none min-h-[50px]'
                  }`}>
                    {msg.content}
                    {/* Typing indicator for assistant */}
                    {!msg.content && msg.role === 'assistant' && (
                      <div className="flex gap-1.5 py-2">
                        <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" />
                      </div>
                    )}
                  </div>

                  {/* SOURCE CARDS */}
                  {msg.role === 'assistant' && (
                    <div className="mt-4 w-full">
                      {msg.citations && msg.citations.length > 0 ? (
                        <div className="flex gap-3 overflow-x-auto pb-3 no-scrollbar">
                          {msg.citations.map((cit, i) => (
                            <SourceCard key={i} index={i + 1} citation={cit} />
                          ))}
                        </div>
                      ) : (idx === messages.length - 1 && msg.content) && (
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 ml-1">
                          <AlertCircle size={12} />
                          Loading coordinate citations...
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <motion.form 
            layout
            onSubmit={handleSubmit}
            className={`relative w-full ${isSplitView ? 'max-w-full' : 'max-w-2xl'}`}
          >
            <div className="relative flex items-center group">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a question about the document..."
                className="w-full p-5 pl-14 pr-16 rounded-2xl border-2 border-slate-100 bg-white shadow-2xl group-hover:border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-50/50 outline-none transition-all text-lg"
              />
              <Search className="absolute left-5 text-slate-400 group-focus-within:text-blue-500" size={24} />
              <button 
                type="submit"
                className="absolute right-3 p-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 active:scale-95"
              >
                <Send size={20} />
              </button>
            </div>
          </motion.form>
        </div>
      </motion.div>

      <AnimatePresence>
        {isSplitView && (
          <motion.div
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 25 }}
            className="flex-1 h-full bg-slate-100 overflow-hidden border-l border-slate-200"
          >
            <PdfViewer />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}