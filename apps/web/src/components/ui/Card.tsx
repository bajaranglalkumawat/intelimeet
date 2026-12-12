import React from 'react';
import { clsx } from 'clsx';

export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => {
  return (
    <div className={clsx('bg-slate-900 border border-slate-800/80 rounded-xl p-5 shadow-lg backdrop-blur-sm', className)}>
      {children}
    </div>
  );
};
