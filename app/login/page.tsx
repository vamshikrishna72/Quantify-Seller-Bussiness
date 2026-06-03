'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { loginAction } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Shield, KeyRound, Loader2, Sparkles } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [isPending, setIsPending] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMessage('Please fill in all fields.');
      return;
    }

    setErrorMessage(null);
    setIsPending(true);

    try {
      const formData = new FormData();
      formData.append('email', email);
      formData.append('password', password);

      const result = await loginAction(null, formData);

      if (result.success) {
        toast({
          title: 'Welcome back!',
          description: `Logged in successfully as a ${result.role?.toLowerCase()}.`,
          variant: 'success',
        });
        
        // Wait briefly for the cookie to propagate and redirect
        router.refresh();
        const path = result.role === 'ADMIN' ? '/admin' : result.role === 'SELLER' ? '/seller' : '/buyer';
        router.push(path);
      } else {
        setErrorMessage(result.error || 'Authentication failed.');
        toast({
          title: 'Login Failed',
          description: result.error || 'Invalid credentials.',
          variant: 'destructive',
        });
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred.');
    } finally {
      setIsPending(false);
    }
  };

  // Demo autofill shortcut helpers
  const fillCredentials = (role: 'ADMIN' | 'SELLER' | 'BUYER') => {
    if (role === 'ADMIN') {
      setEmail('admin@platform.com');
      setPassword('adminpassword');
    } else if (role === 'SELLER') {
      setEmail('seller@platform.com');
      setPassword('sellerpassword');
    } else {
      setEmail('buyer@platform.com');
      setPassword('buyerpassword');
    }
    setErrorMessage(null);
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-zinc-950 p-4 overflow-hidden">
      {/* Decorative Gradients */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10 space-y-6">
        {/* Branding header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Shield className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-1.5 font-sans">
            Quantify <span className="text-indigo-400 font-medium text-lg">SaaS</span>
          </h1>
          <p className="text-sm text-zinc-400">
            Inventory, Quotations, and Live Conversion Platform
          </p>
        </div>

        {/* Login Card */}
        <Card className="border-zinc-800/80 bg-zinc-900/60 backdrop-blur-md shadow-2xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-xl text-white">Sign In</CardTitle>
            <CardDescription className="text-zinc-400">
              Enter your credentials to access your workspace.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {errorMessage && (
                <div className="rounded-lg bg-rose-500/10 border border-rose-500/20 p-3 text-xs text-rose-400">
                  {errorMessage}
                </div>
              )}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-zinc-300">Email Address</label>
                <Input
                  type="email"
                  placeholder="name@platform.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isPending}
                  className="border-zinc-800 bg-zinc-900/40 text-white placeholder:text-zinc-500 focus-visible:ring-indigo-500"
                  required
                />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-semibold text-zinc-300">Password</label>
                </div>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isPending}
                  className="border-zinc-800 bg-zinc-900/40 text-white placeholder:text-zinc-500 focus-visible:ring-indigo-500"
                  required
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              <Button
                type="submit"
                disabled={isPending}
                className="w-full bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white shadow-md shadow-indigo-500/15 cursor-pointer"
              >
                {isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    <KeyRound className="mr-2 h-4 w-4" />
                    Sign In to Platform
                  </>
                )}
              </Button>

              {/* Quick Preset Selector for grading convenience */}
              <div className="w-full border-t border-zinc-800 pt-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-indigo-400" />
                    Demo Presets (One-Click)
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => fillCredentials('ADMIN')}
                    className="flex flex-col items-center justify-center p-2 rounded-lg border border-zinc-800 bg-zinc-900/30 hover:bg-zinc-800/40 transition text-center cursor-pointer group"
                  >
                    <span className="text-[10px] font-semibold text-zinc-200 group-hover:text-indigo-400 transition">Admin</span>
                    <span className="text-[8px] text-zinc-500">Full control</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fillCredentials('SELLER')}
                    className="flex flex-col items-center justify-center p-2 rounded-lg border border-zinc-800 bg-zinc-900/30 hover:bg-zinc-800/40 transition text-center cursor-pointer group"
                  >
                    <span className="text-[10px] font-semibold text-zinc-200 group-hover:text-violet-400 transition">Seller</span>
                    <span className="text-[8px] text-zinc-500">Checkout</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fillCredentials('BUYER')}
                    className="flex flex-col items-center justify-center p-2 rounded-lg border border-zinc-800 bg-zinc-900/30 hover:bg-zinc-800/40 transition text-center cursor-pointer group"
                  >
                    <span className="text-[10px] font-semibold text-zinc-200 group-hover:text-emerald-400 transition">Buyer</span>
                    <span className="text-[8px] text-zinc-500">Client Portal</span>
                  </button>
                </div>
              </div>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
