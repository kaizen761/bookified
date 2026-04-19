import React from 'react';
import { Book as BookIcon, Trash2, Clock, FileText, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { Book } from '@/src/types';
import { cn } from '@/src/lib/utils';

interface LibraryProps {
  books: Book[];
  onSelectBook: (book: Book) => void;
  onDeleteBook: (id: string) => void;
}

export function Library({ books, onSelectBook, onDeleteBook }: LibraryProps) {
  if (books.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center opacity-60">
        <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
          <BookIcon className="w-10 h-10 text-slate-400" />
        </div>
        <h3 className="text-xl font-semibold mb-2">No books yet</h3>
        <p className="text-slate-500">Upload your first book to get started with AI insights.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {books.map((book, index) => (
        <motion.div
          key={book.id}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: index * 0.05 }}
          onClick={() => onSelectBook(book)}
          className="bento-card group relative cursor-pointer hover:border-bento-accent hover:shadow-[0_0_20px_rgba(124,58,237,0.1)] transition-all flex flex-col h-[280px]"
        >
          <div className="absolute top-4 right-4 z-10">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteBook(book.id);
              }}
              className="p-1.5 text-bento-muted hover:text-rose-500 bg-white dark:bg-[#18181b] rounded-md border border-slate-200 dark:border-[#27272a] hover:border-rose-500/50 transition-all opacity-0 group-hover:opacity-100"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bento-label">
             <BookIcon className="w-3 h-3 text-bento-accent" /> Book ID: {book.id.slice(0, 8)}
          </div>

          <div className="flex-1 flex flex-col justify-center">
            <h3 className="text-xl font-extrabold tracking-tighter mb-1 line-clamp-2 leading-tight uppercase transition-colors group-hover:text-bento-accent">
              {book.title}
            </h3>
            <p className="text-xs text-bento-muted font-medium mb-6 italic">{book.author || 'Unknown Author'}</p>
          </div>

          <div className="mt-auto flex items-center justify-between pt-4 border-t border-slate-100 dark:border-[#27272a]">
             <div className="flex gap-4">
               <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 dark:text-bento-muted uppercase tracking-widest">
                 <Clock className="w-3 h-3" />
                 {new Date(book.uploadDate).toLocaleDateString()}
               </div>
               {book.numpages && (
                 <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 dark:text-bento-muted uppercase tracking-widest">
                   <FileText className="w-3 h-3" />
                   {book.numpages} Pages
                 </div>
               )}
             </div>
             
             <div className="flex -space-x-1">
               {book.summary && <div className="w-2 h-2 rounded-full bg-indigo-500 shadow-[0_0_5px_rgba(99,102,241,0.5)]" />}
               {book.insights && <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.5)]" />}
             </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
