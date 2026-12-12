import type { ReactNode } from 'react';

interface Props {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export default function AuthLayout({ title, subtitle, children, footer }: Props) {
  return (
    <div className="flex min-h-[calc(100vh-65px)] items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.15),_transparent_55%)] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900/80 p-8 shadow-2xl">
        <h1 className="text-2xl font-extrabold text-white">{title}</h1>
        <p className="mt-1 text-sm text-slate-400">{subtitle}</p>
        <div className="mt-6">{children}</div>
        <div className="mt-6 border-t border-white/5 pt-5 text-center text-sm text-slate-400">{footer}</div>
      </div>
    </div>
  );
}
