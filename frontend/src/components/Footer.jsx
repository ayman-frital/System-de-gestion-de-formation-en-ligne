import React from 'react';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200/90 bg-white/90 backdrop-blur-sm">
      <div className="container mx-auto flex flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:py-4">
        <span className="font-medium text-slate-600">© {new Date().getFullYear()} SGF Learning Platform</span>
        <span className="text-[11px] text-slate-400">
          Built with React, Tailwind CSS, and your existing Node.js backend.
        </span>
      </div>
    </footer>
  );
}

