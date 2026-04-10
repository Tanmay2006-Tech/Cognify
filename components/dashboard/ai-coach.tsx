'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Mic, MicOff, SendHorizonal, Sparkles, User, Volume2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/components/ui/use-toast';

interface SpeechRecognitionEventLike extends Event {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionLike;
}

interface Message {
  id: string;
  role: 'assistant' | 'user';
  content: string;
}

interface AiCoachProps {
  weakestSubject: string | null;
  averageScore: number;
}

export function AiCoach({ weakestSubject, averageScore }: AiCoachProps) {
  const { toast } = useToast();
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [chips, setChips] = useState<string[]>([
    'Build my weekly plan',
    weakestSubject ? `How to improve ${weakestSubject}?` : 'How should I start?',
    'Show my risk drivers',
  ]);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: weakestSubject
        ? `I am your Cognify Coach. Your current average is ${averageScore.toFixed(1)}%, and ${weakestSubject} is the best place to improve first.`
        : 'I am your Cognify Coach. Ask me for a study strategy, focus routine, or score improvement plan.',
    },
  ]);

  const canSend = useMemo(() => input.trim().length >= 2 && !isLoading, [input, isLoading]);

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel();
      recognitionRef.current?.stop();
    };
  }, []);

  async function sendMessage(messageText?: string) {
    const message = (messageText ?? input).trim();
    if (message.length < 2 || isLoading) return;

    const userMessage: Message = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: message,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });

      const payload = await response.json();
      if (!response.ok || !payload?.success) {
        throw new Error(payload?.error || 'Unable to reach AI Coach');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: payload.data.reply,
        },
      ]);

      if ('speechSynthesis' in window && payload.data.reply) {
        const utterance = new SpeechSynthesisUtterance(payload.data.reply);
        utterance.rate = 1;
        utterance.pitch = 1;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
      }

      if (Array.isArray(payload.data.chips)) {
        setChips(payload.data.chips.slice(0, 4));
      }
    } catch (error) {
      toast({
        title: 'Coach unavailable',
        description: error instanceof Error ? error.message : 'Please try again shortly.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await sendMessage();
  }

  async function toggleVoiceInput() {
    const SpeechRecognition = (window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    }).SpeechRecognition || (window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    }).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      toast({
        title: 'Voice not supported',
        description: 'Your browser does not support speech recognition.',
        variant: 'destructive',
      });
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onresult = async (event) => {
      const transcript = event.results[0][0].transcript?.trim();
      if (!transcript) return;
      setInput(transcript);
      await sendMessage(transcript);
    };

    recognition.onerror = () => {
      toast({
        title: 'Voice capture error',
        description: 'Could not capture speech. Try again.',
        variant: 'destructive',
      });
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  }

  function speakLatestAssistantMessage() {
    if (!('speechSynthesis' in window)) return;

    const latest = [...messages].reverse().find((message) => message.role === 'assistant');
    if (!latest) return;

    const utterance = new SpeechSynthesisUtterance(latest.content);
    utterance.rate = 1;
    utterance.pitch = 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  return (
    <Card className="premium-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand-500" />
          Voice AI Study Coach
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <ScrollArea className="h-72 rounded-xl border border-border bg-background/70 p-3">
          <div className="space-y-2">
            <AnimatePresence initial={false}>
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-3 py-2 text-sm leading-relaxed ${
                      message.role === 'user'
                        ? 'bg-brand-500 text-white'
                        : 'bg-muted text-foreground'
                    }`}
                  >
                    <div className="mb-1 flex items-center gap-1.5 text-[11px] opacity-80">
                      {message.role === 'user' ? <User className="h-3 w-3" /> : <Bot className="h-3 w-3" />}
                      <span>{message.role === 'user' ? 'You' : 'Coach'}</span>
                    </div>
                    {message.content}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {isLoading && (
              <div className="text-xs text-muted-foreground animate-pulse">Coach is thinking...</div>
            )}
          </div>
        </ScrollArea>

        <div className="flex flex-wrap gap-2">
          {chips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => sendMessage(chip)}
              disabled={isLoading}
              className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-60"
            >
              {chip}
            </button>
          ))}
        </div>

        <form onSubmit={onSubmit} className="flex gap-2">
          <Input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask by typing or use voice..."
            maxLength={500}
          />
          <Button
            type="button"
            variant={isListening ? 'default' : 'outline'}
            onClick={toggleVoiceInput}
            className="shrink-0"
            title={isListening ? 'Stop voice capture' : 'Start voice capture'}
          >
            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={speakLatestAssistantMessage}
            className="shrink-0"
            title="Read latest coach response"
          >
            <Volume2 className="h-4 w-4" />
          </Button>
          <Button type="submit" disabled={!canSend} className="shrink-0">
            <SendHorizonal className="h-4 w-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}