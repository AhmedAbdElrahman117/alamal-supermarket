import React from "react";

interface AuthCardShellProps {
  icon?: React.ReactNode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthCardShell({ icon, title, subtitle, children }: AuthCardShellProps) {
  return (
    <section className="mx-auto my-4 w-full max-w-md">
      <div className="rounded-2xl border border-outline bg-surface p-6 shadow-xs sm:p-8">
        <header className="mb-6 flex flex-col items-center text-center">
          {icon && (
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-tint text-brand">
              {icon}
            </div>
          )}
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">{subtitle}</p>
        </header>
        {children}
      </div>
    </section>
  );
}
