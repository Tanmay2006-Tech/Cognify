// app/page.tsx
"use client";

import Link from 'next/link';
import { ComponentType } from 'react';
import { SignedIn, SignedOut } from '@clerk/nextjs';
import { motion } from 'framer-motion';
import { ArrowRight, BarChart3, Brain, Target, Zap, ShieldCheck, Sparkles, Clock3 } from 'lucide-react';
import { Logo } from '@/components/branding/logo';

const features = [
  { icon: Brain, title: 'AI Forecast Engine', desc: 'Predicts study hours, expected score improvement, and underperformance risk with confidence scores.' },
  { icon: Target, title: 'Focus Planner', desc: 'Turns weak-subject insights into weekly focus blocks and priority actions.' },
  { icon: BarChart3, title: 'Decision-Grade Analytics', desc: 'Trend cards and chart narratives that show what to fix and why it matters.' },
  { icon: ShieldCheck, title: 'Production-Ready Backend', desc: 'Typed API contracts, route validation, and scalable DB patterns suitable for real SaaS usage.' },
];

const metrics = [
  { label: 'Prediction confidence', value: '95%' },
  { label: 'Dashboard p95 target', value: '<700ms' },
  { label: 'Student insight generation', value: 'real-time' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Gradient orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 h-[34rem] w-[34rem] rounded-full bg-brand-500/12 blur-3xl animate-float-y" />
        <div className="absolute -bottom-40 -left-40 h-[30rem] w-[30rem] rounded-full bg-cyan-500/10 blur-3xl animate-float-y" style={{ animationDelay: '1.2s' }} />
        <div className="absolute inset-0 bg-grid opacity-40" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex h-16 items-center justify-between px-6 border-b border-border/60 bg-background/70 backdrop-blur-xl">
        <div className="flex items-center gap-2.5">
          <Logo compact={false} href="/" />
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
      <main className="relative z-10 px-6 pt-16 pb-20">
        <section className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
            className="text-center lg:text-left"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-4 py-1.5 text-xs font-medium text-brand-500 mb-8">
              <Zap className="h-3 w-3" />
              Adaptive study intelligence
            </div>

            <h1 className="font-display text-5xl sm:text-6xl md:text-7xl font-bold tracking-tight text-foreground max-w-3xl leading-[1.05] mb-6">
              Plan less.
              <br />
              <span className="text-brand-500">Learn with clarity.</span>
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed mb-10">
              Cognify turns your marks into clear forecasts, focused study blocks, and weekly actions so every session has a purpose.
            </p>

            <div className="flex items-center gap-4 flex-wrap justify-center lg:justify-start">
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
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.12 }}
            className="rounded-2xl border border-border/70 bg-card/80 backdrop-blur p-6 premium-card"
          >
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-semibold text-foreground">Live intelligence snapshot</p>
              <span className="text-xs rounded-full bg-emerald-500/10 text-emerald-500 px-2 py-1">Stable</span>
            </div>
            <div className="space-y-3">
              <SnapshotRow label="Recommended study hours" value="12.5 / week" icon={Clock3} />
              <SnapshotRow label="Expected score uplift" value="+7.8 points" icon={Sparkles} />
              <SnapshotRow label="Risk level" value="Medium (41%)" icon={ShieldCheck} />
            </div>
            <p className="mt-4 text-xs text-muted-foreground leading-relaxed">
              Forecast generated from weekly trend, consistency, weak subject count, and completion of high-priority actions.
            </p>
          </motion.div>
        </section>

        <section className="max-w-6xl mx-auto mt-20 grid grid-cols-1 md:grid-cols-3 gap-4">
          {metrics.map((metric, i) => (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="rounded-2xl border border-border/70 bg-card/80 backdrop-blur p-5 premium-card"
            >
              <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">{metric.label}</p>
              <p className="text-2xl font-semibold text-foreground">{metric.value}</p>
            </motion.div>
          ))}
        </section>

        <section className="max-w-6xl mx-auto mt-14">
          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center text-2xl sm:text-3xl font-display text-foreground mb-8"
          >
            Built for real performance gains
          </motion.h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {features.map(({ icon: Icon, title, desc }, i) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-30px' }}
                transition={{ duration: 0.4, delay: i * 0.07 }}
                className="rounded-xl border border-border bg-card/90 p-5 text-left hover:border-brand-500/35 hover:bg-brand-500/5 transition-all duration-300 premium-card"
              >
                <div className="rounded-lg bg-brand-500/10 p-2 w-fit mb-4">
                  <Icon className="h-5 w-5 text-brand-500" />
                </div>
                <h3 className="text-sm font-semibold text-foreground mb-1.5">{title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function SnapshotRow({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-border/70 bg-background/50 px-3 py-2">
      <div className="flex items-center gap-2 min-w-0">
        <Icon className="h-4 w-4 text-brand-500 shrink-0" />
        <span className="text-xs text-muted-foreground truncate">{label}</span>
      </div>
      <span className="text-xs font-semibold text-foreground ml-2">{value}</span>
    </div>
  );
}
