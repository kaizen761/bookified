/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { Library } from './components/Library';
import { Upload } from './components/Upload';
import { Reader } from './components/Reader';
import { Book } from './types';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Library as LibIcon, BookOpen, LogIn, Loader2 } from 'lucide-react';
import { auth, db, signInWithGoogle, handleFirestoreError } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, onSnapshot, doc, setDoc, deleteDoc, serverTimestamp, Timestamp } from 'firebase/firestore';

export default function App() {
  const [activeTab, setActiveTab] = useState('library');
  const [books, setBooks] = useState<Book[]>([]);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Auth & Theme Persistence
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    
    const savedTheme = localStorage.getItem('bookified_theme');
    if (savedTheme === 'dark') setDarkMode(true);

    return () => unsubscribe();
  }, []);

  // Sync Books from Firestore
  useEffect(() => {
    if (!user) {
      setBooks([]);
      return;
    }

    const q = query(collection(db, 'books'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const booksData = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          ...data,
          id: doc.id,
          // Convert Firestore Timestamp to number for our types
          uploadDate: data.uploadDate instanceof Timestamp ? data.uploadDate.toMillis() : data.uploadDate
        } as Book;
      });
      setBooks(booksData.sort((a, b) => b.uploadDate - a.uploadDate));
    }, (error) => {
      handleFirestoreError(error, 'list', 'books');
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    localStorage.setItem('bookified_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const handleBookUpload = async (bookData: any) => {
    if (!user) return;
    
    const bookId = crypto.randomUUID();
    const newBook = {
      ...bookData,
      userId: user.uid,
      uploadDate: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'books', bookId), newBook);
      setActiveTab('library');
    } catch (error) {
      handleFirestoreError(error, 'create', `books/${bookId}`);
    }
  };

  const handleUpdateBook = async (updatedBook: Book) => {
    if (!user) return;
    try {
      const bookRef = doc(db, 'books', updatedBook.id);
      await setDoc(bookRef, {
        ...updatedBook,
        userId: user.uid,
        // We keep local uploadDate if it's already there or let Firestore handle it if new
      }, { merge: true });
      setSelectedBook(updatedBook);
    } catch (error) {
      handleFirestoreError(error, 'update', `books/${updatedBook.id}`);
    }
  };

  const handleDeleteBook = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'books', id));
      if (selectedBook?.id === id) setSelectedBook(null);
    } catch (error) {
      handleFirestoreError(error, 'delete', `books/${id}`);
    }
  };

  const handleSelectBook = (book: Book) => {
    setSelectedBook(book);
    setActiveTab('reader');
  };

  const handleLogin = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
        <div className="max-w-md w-full text-center space-y-8">
           <div className="w-20 h-20 bg-indigo-600 rounded-[2.5rem] flex items-center justify-center text-white font-black text-4xl mx-auto shadow-2xl shadow-indigo-600/30">
             B
           </div>
           <div className="space-y-2">
             <h1 className="text-4xl font-black tracking-tighter uppercase">Bookified AI</h1>
             <p className="text-slate-500 font-medium">Your personal AI library awaits. Sign in to start reading.</p>
           </div>
           
           <button 
             onClick={handleLogin}
             className="w-full flex items-center justify-center gap-3 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl font-bold shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-all group"
           >
             <LogIn className="w-5 h-5 text-indigo-600 group-hover:scale-110 transition-transform" />
             Continue with Google
           </button>

           <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">
             Private & Secure Reading
           </p>
        </div>
      </div>
    );
  }

  return (
    <Layout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab} 
      user={user} 
      darkMode={darkMode} 
      setDarkMode={setDarkMode}
    >
      <AnimatePresence mode="wait">
        {activeTab === 'library' && (
          <motion.div
            key="library"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-12"
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                 <h1 className="text-5xl font-black tracking-tight mb-4 uppercase">My Library</h1>
                 <p className="text-slate-500 font-medium">You have {books.length} books in your collection.</p>
              </div>
              <button 
                onClick={() => setActiveTab('upload')}
                className="px-8 py-3 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-600/20"
              >
                + New Book
              </button>
            </div>
            
            <Library 
              books={books} 
              onSelectBook={handleSelectBook} 
              onDeleteBook={handleDeleteBook} 
            />
          </motion.div>
        )}

        {activeTab === 'upload' && (
          <motion.div
            key="upload"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            className="py-12"
          >
            <Upload onUploadSuccess={handleBookUpload} />
          </motion.div>
        )}

        {activeTab === 'reader' && (
          <motion.div
            key="reader"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="h-full"
          >
            {selectedBook ? (
              <Reader book={selectedBook} onUpdateBook={handleUpdateBook} />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 opacity-60 text-center">
                 <BookOpen className="w-16 h-16 mb-4 text-slate-400" />
                 <h3 className="text-xl font-bold mb-2">No book selected</h3>
                 <p className="mb-8">Select a book from your library to start reading.</p>
                 <button 
                   onClick={() => setActiveTab('library')}
                   className="text-indigo-600 font-bold uppercase tracking-tight hover:underline flex items-center gap-2"
                 >
                   Go to Library <Sparkles className="w-4 h-4" />
                 </button>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'dashboard' && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-12"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
               <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-6">Reading Stats</h4>
                  <p className="text-4xl font-black mb-2">{books.length}</p>
                  <p className="text-sm text-slate-500 font-medium">Total books processed</p>
               </div>
               <div className="bg-indigo-600 p-8 rounded-3xl text-white shadow-xl shadow-indigo-600/20">
                  <h4 className="text-xs font-black uppercase tracking-widest opacity-70 mb-6">AI Credits</h4>
                  <p className="text-4xl font-black mb-2">Unlimited</p>
                  <p className="text-sm opacity-80 font-medium">Powered by Gemini Flash</p>
               </div>
                <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-6">Account Type</h4>
                  <p className="text-4xl font-black mb-2 uppercase tracking-tight">Free</p>
                  <p className="text-sm text-slate-500 font-medium tracking-tight">Upgrade for more perks</p>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Layout>
  );
}

