import React from 'react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white/80">
      <div className="container mx-auto flex flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row">
        <span>© {new Date().getFullYear()} SGF Learning Platform</span>
        <span className="text-[11px]">
          Built with React, Tailwind CSS, and your existing Node.js backend.
        </span>
      </div>
    </footer>
  );
}

