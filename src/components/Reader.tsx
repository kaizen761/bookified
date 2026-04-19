import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, MessageSquare, List, Quote, Users, Lightbulb, 
  ChevronRight, ChevronLeft, Search, Command, Play, Pause, 
  HelpCircle, BrainCircuit, Headphones, Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Book, ChatMessage } from '@/src/types';
import { cn } from '@/src/lib/utils';
import { generateSummary, extractInsights, askQuestion, explainLikeI5, generateFlashcards } from '@/src/lib/gemini';
import { v4 as uuidv4 } from 'uuid';
import { db, handleFirestoreError } from '@/src/lib/firebase';
import { collection, query, onSnapshot, orderBy, addDoc, serverTimestamp, Timestamp } from 'firebase/firestore';

interface ReaderProps {
  book: Book;
  onUpdateBook: (updatedBook: Book) => void;
}

export function Reader({ book, onUpdateBook }: ReaderProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Sync Messages from Firestore
  useEffect(() => {
     const messagesRef = collection(db, 'books', book.id, 'messages');
     const q = query(messagesRef, orderBy('timestamp', 'asc'));

     const unsubscribe = onSnapshot(q, (snapshot) => {
       const msgs = snapshot.docs.map(doc => {
         const data = doc.data();
         return {
           id: doc.id,
           role: data.role,
           content: data.content,
           timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toMillis() : data.timestamp
         } as ChatMessage;
       });
       setMessages(msgs);
     }, (error) => {
       handleFirestoreError(error, 'list', `books/${book.id}/messages`);
     });

     return () => unsubscribe();
  }, [book.id]);

  const handleGenerateAI = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      const summary = await generateSummary(book.text);
      const insights = await extractInsights(book.text);
      onUpdateBook({ ...book, summary, insights });
    } catch (error) {
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || chatLoading) return;

    const userInput = input;
    setInput('');
    setChatLoading(true);

    try {
      const messagesRef = collection(db, 'books', book.id, 'messages');
      await addDoc(messagesRef, {
        role: 'user',
        content: userInput,
        timestamp: serverTimestamp()
      });

      const answer = await askQuestion(userInput, [book.text.slice(0, 30000)]);
      await addDoc(messagesRef, {
        role: 'ai',
        content: answer || "I'm sorry, I couldn't find an answer in the book.",
        timestamp: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error as any, 'create', `books/${book.id}/messages`);
    } finally {
      setChatLoading(false);
    }
  };

  const handleELI5 = async () => {
    setChatLoading(true);
    try {
      const resp = await explainLikeI5(book.text);
      const messagesRef = collection(db, 'books', book.id, 'messages');
      await addDoc(messagesRef, {
        role: 'ai',
        content: `**Explain like I'm 10:**\n\n${resp}`,
        timestamp: serverTimestamp()
      });
    } catch (error) { 
      handleFirestoreError(error as any, 'create', `books/${book.id}/messages`);
    }
    finally { setChatLoading(false); }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 lg:grid-rows-[auto_auto_auto] gap-4 h-[calc(100vh-160px)] overflow-y-auto pr-2 pb-10">
      
      {/* 1. Chat Area (Main Feature - Bento Span) */}
      <section className="bento-card col-span-1 lg:col-span-2 lg:row-span-2 flex flex-col h-[500px] lg:h-full group relative overflow-hidden">
        <div className="bento-label">
          <Sparkles className="w-3.5 h-3.5 text-bento-accent" /> AI Reading Assistant
        </div>
        
        <div className="flex-1 overflow-y-auto space-y-4 mb-4 scrollbar-hide">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
               <MessageSquare className="w-12 h-12 mb-4" />
               <p className="text-sm">Ask anything about "{book.title}"</p>
            </div>
          )}
          {messages.map((msg) => (
             <motion.div 
               initial={{ opacity: 0, y: 10 }}
               animate={{ opacity: 1, y: 0 }}
               key={msg.id} 
               className={cn("text-sm max-w-[90%]", msg.role === 'user' ? "ml-auto text-right text-bento-muted" : "text-bento-text")}
             >
               {msg.role === 'ai' && <span className="text-bento-accent">✦ </span>}
               {msg.content}
             </motion.div>
          ))}
          {chatLoading && <Loader2 className="w-4 h-4 animate-spin text-bento-accent mx-auto" />}
          <div ref={chatEndRef} />
        </div>

        <form onSubmit={handleSendMessage} className="relative">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything about this book..."
            className="w-full bg-slate-50 dark:bg-bento-bg border border-slate-200 dark:border-[#3f3f46] rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-bento-accent transition-all pl-4 pr-12"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-bento-muted bg-slate-200 dark:bg-[#27272a] px-1.5 py-0.5 rounded border border-slate-300 dark:border-[#3f3f46]">
            ⌘K
          </div>
        </form>
      </section>

      {/* 2. Executive Summary */}
      <section className="bento-card">
        <div className="bento-label">Executive Summary</div>
        {!book.summary ? (
           <div className="flex flex-col items-center justify-center h-full py-4 text-center">
              <p className="text-xs text-bento-muted mb-4 italic">No summary generated yet.</p>
              <button onClick={handleGenerateAI} disabled={isProcessing} className="text-xs font-bold text-bento-accent uppercase tracking-widest hover:underline">Generate ✦</button>
           </div>
        ) : (
          <div className="space-y-4">
            <p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">{book.summary.shortSummary}</p>
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-bento-border">
               {book.summary.keyIdeas.slice(0, 3).map((idea, i) => (
                 <p key={i} className="text-[12px] text-bento-muted leading-tight">• {idea}</p>
               ))}
            </div>
          </div>
        )}
      </section>

      {/* 3. Smart Insights */}
      <section className="bento-card">
        <div className="bento-label">Smart Insights</div>
        {!book.insights ? (
           <div className="flex flex-col items-center justify-center h-full py-4 text-center opacity-40">
              <Lightbulb className="w-6 h-6 mb-2" />
              <p className="text-[10px] uppercase font-bold tracking-tighter">Insights await</p>
           </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
               {book.insights.themes.slice(0, 4).map((theme, i) => (
                 <span key={i} className="px-2 py-0.5 bg-slate-100 dark:bg-[#27272a] rounded text-[10px] font-bold text-slate-600 dark:text-[#e4e4e7] uppercase tracking-wider">
                   {theme}
                 </span>
               ))}
            </div>
            {book.insights.quotes.length > 0 && (
               <div className="pt-4 border-t border-slate-100 dark:border-bento-border text-center">
                  <p className="text-[10px] font-bold text-bento-muted tracking-widest mb-2 uppercase">Top Quote</p>
                  <p className="text-[11px] italic text-slate-400 leading-relaxed font-serif">"{book.insights.quotes[0].quote}"</p>
               </div>
            )}
          </div>
        )}
      </section>

      {/* 4. Reading Progress */}
      <section className="bento-card flex flex-col justify-center">
        <div className="bento-label">Reading Progress</div>
        <h3 className="text-lg font-extrabold tracking-tighter leading-tight truncate">{book.title}</h3>
        <p className="text-xs text-bento-muted mb-4 truncate italic">{book.author || 'Unknown Author'}</p>
        <div className="w-full h-1.5 bg-slate-100 dark:bg-[#27272a] rounded-full overflow-hidden">
          <motion.div 
             initial={{ width: 0 }} 
             animate={{ width: book.summary ? '100%' : '15%' }} 
             className="h-full bg-bento-accent shadow-[0_0_10px_rgba(124,58,237,0.5)]" 
          />
        </div>
        <p className="text-[10px] font-bold mt-3 text-bento-accent tracking-widest uppercase">
          {book.summary ? '100% Analyzed' : 'Awaiting Full AI Scan'}
        </p>
      </section>

      {/* 5. Flashcards Area */}
      <section className="bento-card text-center flex flex-col justify-center items-center">
        <div className="bento-label flex justify-center">Flashcards</div>
        <div className="w-full aspect-video bg-slate-50 dark:bg-[#27272a] rounded-xl border border-dashed border-slate-200 dark:border-[#3f3f46] flex flex-col items-center justify-center p-4">
           {!book.summary ? (
             <BrainCircuit className="w-8 h-8 opacity-20" />
           ) : (
             <p className="text-xs font-medium text-slate-400 italic">Generate cards to test your knowledge.</p>
           )}
        </div>
        <div className="flex gap-1.5 mt-4">
           {[1, 2, 3].map(i => <div key={i} className={cn("w-1.5 h-1.5 rounded-full", i === 1 ? "bg-bento-accent" : "bg-slate-200 dark:bg-[#3f3f46]")} />)}
        </div>
      </section>

      {/* 6. AI Magic Actions */}
      <section className="bento-card bg-gradient-to-br from-white to-slate-50 dark:from-[#18181b] dark:to-[#09090b]">
        <div className="bento-label">AI Magic</div>
        <div className="space-y-2 h-full">
           <button onClick={handleELI5} className="w-full flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-[#27272a] hover:bg-slate-100 dark:hover:bg-[#3f3f46] rounded-lg text-[11px] font-bold text-white transition-all text-left">
              <span className="text-bento-accent">✦</span> Explain Like I'm 10
           </button>
           <button className="w-full flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-[#27272a] hover:bg-slate-100 dark:hover:bg-[#3f3f46] rounded-lg text-[11px] font-bold text-white transition-all text-left">
              <span className="text-bento-accent">◈</span> Convert to Audio
           </button>
           <button className="w-full flex items-center gap-2 px-3 py-2 bg-slate-50 dark:bg-[#27272a] hover:bg-slate-100 dark:hover:bg-[#3f3f46] rounded-lg text-[11px] font-bold text-white transition-all text-left">
              <span className="text-bento-accent">◉</span> Generate Quiz
           </button>
        </div>
      </section>

      {/* Reader Source Text Area (Hidden by default or toggled) */}
      <div className="lg:col-span-3 mt-4">
         <details className="group bento-card p-0 overflow-hidden">
            <summary className="p-6 cursor-pointer list-none flex items-center justify-between hover:bg-slate-50 dark:hover:bg-bento-bg transition-colors">
              <div className="bento-label mb-0">Original Manuscript Source</div>
              <ChevronRight className="w-4 h-4 text-bento-muted group-open:rotate-90 transition-transform" />
            </summary>
            <div className="px-10 py-12 leading-relaxed text-lg font-serif max-h-[600px] overflow-y-auto border-t border-slate-100 dark:border-bento-border">
               <div className="relative mb-8 pb-4 border-b border-slate-100 dark:border-bento-border">
                  <Search className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-4 text-bento-muted" />
                  <input
                    type="text"
                    placeholder="Search inside book..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 w-full bg-transparent text-sm focus:outline-none"
                  />
               </div>
               {searchTerm ? (
                  <p className="whitespace-pre-wrap">
                    {book.text.split(new RegExp(`(${searchTerm})`, 'gi')).map((part, i) => 
                      part.toLowerCase() === searchTerm.toLowerCase() 
                        ? <mark key={i} className="bg-indigo-200 dark:bg-indigo-800/60 rounded px-0.5">{part}</mark>
                        : part
                    )}
                  </p>
               ) : (
                 <p className="whitespace-pre-wrap text-slate-700 dark:text-slate-300">{book.text}</p>
               )}
            </div>
         </details>
      </div>

    </div>
  );
}

