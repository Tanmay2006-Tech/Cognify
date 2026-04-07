// app/page.tsx
import Link from 'next/link';
import { SignedIn, SignedOut } from '@clerk/nextjs';
import { ArrowRight, BarChart3, Brain, Lightbulb, Target, Zap, GraduationCap } from 'lucide-react';

const features = [
  { icon: BarChart3, title: 'Deep Analytics', desc: 'Visual performance breakdowns across all subjects with trend analysis.' },
  { icon: Brain, title: 'AI Recommendations', desc: 'Personalized study paths generated from your performance patterns.' },
  { icon: Target, title: 'Smart Goals', desc: 'Automatic study plan creation prioritizing your weakest subjects.' },
  { icon: Zap, title: 'Instant Analysis', desc: 'Upload CSV or enter marks manually — results in seconds.' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background bg-grid relative overflow-hidden">
      {/* Gradient orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-brand-500/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-brand-500/5 blur-3xl" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex h-16 items-center justify-between px-6 border-b border-border/50 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500">
            <GraduationCap className="h-4 w-4 text-white" />
          </div>
          <span className="font-display font-bold text-foreground">StudyAI</span>
        </div>
        <div className="flex items-center gap-3">
          <SignedOut>
            <Link
              href="/sign-in"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/sign-up"
              className="rounded-lg bg-brand-500 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-600 transition-colors"
            >
              Get started
            </Link>
          </SignedOut>
          <SignedIn>
            <Link
              href="/dashboard"
              className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-600 transition-colors"
            >
              Dashboard <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </SignedIn>
        </div>
      </nav>

      {/* Hero */}
      <main className="relative z-10 flex flex-col items-center justify-center text-center px-6 pt-24 pb-20">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-4 py-1.5 text-xs font-medium text-brand-500 mb-8">
          <Zap className="h-3 w-3" />
          AI-Powered Study Intelligence
        </div>

        <h1 className="font-display text-5xl sm:text-6xl md:text-7xl font-bold tracking-tight text-foreground max-w-3xl leading-[1.1] mb-6">
          Study Smarter,<br />
          <span className="text-brand-500">Score Higher</span>
        </h1>

        <p className="text-lg text-muted-foreground max-w-xl leading-relaxed mb-10">
          Enter your marks and get instant AI-powered analysis with personalized recommendations
          for every subject — weak spots highlighted, study plans generated.
        </p>

        <div className="flex items-center gap-4 flex-wrap justify-center">
          <SignedOut>
            <Link
              href="/sign-up"
              className="flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-600 hover:shadow-brand-500/40 transition-all duration-200"
            >
              Start for free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/sign-in"
              className="rounded-xl border border-border px-6 py-3 text-sm font-medium text-foreground hover:bg-accent transition-colors"
            >
              Sign in
            </Link>
          </SignedOut>
          <SignedIn>
            <Link
              href="/dashboard"
              className="flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/25 hover:bg-brand-600 transition-all"
            >
              Go to Dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          </SignedIn>
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-24 max-w-5xl w-full">
          {features.map(({ icon: Icon, title, desc }, i) => (
            <div
              key={title}
              className="rounded-xl border border-border bg-card p-5 text-left hover:border-brand-500/30 hover:bg-brand-500/5 transition-all duration-200"
            >
              <div className="rounded-lg bg-brand-500/10 p-2 w-fit mb-4">
                <Icon className="h-5 w-5 text-brand-500" />
              </div>
              <h3 className="text-sm font-semibold text-foreground mb-1.5">{title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
