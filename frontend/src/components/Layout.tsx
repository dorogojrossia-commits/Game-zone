import React from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CompareBar } from './CompareBar';

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#07070b] text-zinc-100">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <CompareBar />
    </div>
  );
}
