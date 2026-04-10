// app/sign-up/[[...sign-up]]/page.tsx
import { SignUp } from '@clerk/nextjs';
import { Logo } from '@/components/branding/logo';

export default function SignUpPage() {
  return (
    <div className="min-h-screen bg-background bg-grid flex items-center justify-center px-4">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full bg-brand-500/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-brand-500/5 blur-3xl" />
      </div>
      <div className="relative z-10 flex flex-col items-center gap-8">
        <Logo href="/" />
        <SignUp />
      </div>
    </div>
  );
}
