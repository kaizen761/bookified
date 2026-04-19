import React, { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload as UploadIcon, FileText, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';

interface UploadProps {
  onUploadSuccess: (bookData: any) => void;
}

export function Upload({ onUploadSuccess }: UploadProps) {
  const [status, setStatus] = useState<'idle' | 'uploading' | 'parsing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    if (file.type !== 'application/pdf' && file.type !== 'text/plain') {
      setStatus('error');
      setErrorMessage('Please upload a PDF or Text file.');
      return;
    }

    setStatus('uploading');
    
    const formData = new FormData();
    formData.append('file', file);

    try {
      if (file.type === 'application/pdf') {
        setStatus('parsing');
        const response = await fetch('/api/parse-pdf', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) throw new Error('Failed to parse PDF');
        const data = await response.json();
        
        onUploadSuccess({
          title: file.name.replace('.pdf', ''),
          text: data.text,
          numpages: data.numpages,
          uploadDate: Date.now(),
        });
      } else {
        // Text file handling
        const text = await file.text();
        onUploadSuccess({
          title: file.name.replace('.txt', ''),
          text: text,
          uploadDate: Date.now(),
        });
      }
      setStatus('success');
    } catch (error: any) {
      console.error(error);
      setStatus('error');
      setErrorMessage(error.message || 'Something went wrong while processing your book.');
    }
  }, [onUploadSuccess]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxFiles: 1,
    multiple: false,
    accept: {
      'application/pdf': ['.pdf'],
      'text/plain': ['.txt'],
    }
  } as any);

  return (
    <div className="max-w-xl mx-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center mb-10"
      >
        <h2 className="text-4xl font-black mb-3 tracking-tighter uppercase">Add New Book</h2>
        <p className="text-slate-500 font-medium">Your personal digital library starts here.</p>
      </motion.div>

      <div
        {...getRootProps()}
        className={cn(
          "bento-card relative group border-2 border-dashed p-16 text-center transition-all cursor-pointer",
          isDragActive 
            ? "border-bento-accent bg-indigo-50/50 dark:bg-indigo-900/20 shadow-[0_0_20px_rgba(124,58,237,0.2)]" 
            : "border-slate-200 dark:border-bento-border hover:border-bento-accent dark:hover:border-bento-accent",
          status === 'uploading' || status === 'parsing' ? "pointer-events-none opacity-80" : ""
        )}
      >
        <input {...getInputProps()} />
        
        <div className="flex flex-col items-center">
          <div className={cn(
            "w-20 h-20 rounded-[2rem] flex items-center justify-center mb-8 transition-all shadow-2xl",
            isDragActive ? "bg-bento-accent text-white scale-110" : "bg-slate-100 dark:bg-[#27272a] text-slate-500 dark:text-bento-muted group-hover:scale-105"
          )}>
            {status === 'idle' && <UploadIcon className="w-10 h-10" />}
            {(status === 'uploading' || status === 'parsing') && <Loader2 className="w-10 h-10 animate-spin text-bento-accent" />}
            {status === 'success' && <CheckCircle2 className="w-10 h-10 text-emerald-500" />}
            {status === 'error' && <AlertCircle className="w-10 h-10 text-rose-500" />}
          </div>

          <p className="text-xl font-black tracking-tight mb-2 uppercase">
            {status === 'idle' && (isDragActive ? "Release to Scan" : "Drag your book here")}
            {status === 'uploading' && "Uploading..."}
            {status === 'parsing' && "Analyzing..."}
            {status === 'success' && "Analysis Complete"}
            {status === 'error' && "System Error"}
          </p>
          
          <p className="text-xs text-slate-400 dark:text-bento-muted mb-8 font-bold uppercase tracking-widest">
            {status === 'error' ? errorMessage : "Accepted: PDF / TXT • Max: 50MB"}
          </p>

          <div className="flex gap-4">
             <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 dark:bg-bento-bg rounded-lg text-[10px] font-bold text-slate-500 dark:text-bento-muted border border-slate-200 dark:border-bento-border transition-colors group-hover:border-bento-accent/50 uppercase tracking-widest">
               <span className="text-bento-accent">✦</span> PDF Source
             </div>
             <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 dark:bg-bento-bg rounded-lg text-[10px] font-bold text-slate-500 dark:text-bento-muted border border-slate-200 dark:border-bento-border transition-colors group-hover:border-bento-accent/50 uppercase tracking-widest">
               <span className="text-bento-accent">✦</span> Raw Text
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
