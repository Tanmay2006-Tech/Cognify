'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BellRing, Clock3, Pause, Play, RotateCcw, ShieldAlert, TimerReset } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/components/ui/use-toast';

const WORK_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;
const IDLE_ALERT_SECONDS = 45;

type DistractionReason =
  | 'TAB_SWITCH'
  | 'WINDOW_BLUR'
  | 'IDLE'
  | 'FULLSCREEN_EXIT';

function playAlertTone() {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const audio = new AudioContextClass();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();

    oscillator.type = 'triangle';
    oscillator.frequency.value = 880;
    gain.gain.value = 0.06;

    oscillator.connect(gain);
    gain.connect(audio.destination);

    oscillator.start();
    oscillator.stop(audio.currentTime + 0.15);
  } catch {
    // Audio alerts are best-effort in restricted browser contexts.
  }
}

function getReasonCopy(reason: DistractionReason) {
  switch (reason) {
    case 'TAB_SWITCH':
      return 'You switched tabs during focus mode.';
    case 'WINDOW_BLUR':
      return 'You left the study window during focus mode.';
    case 'IDLE':
      return 'No interaction detected. Stay engaged to keep your streak.';
    case 'FULLSCREEN_EXIT':
      return 'Fullscreen was exited during focus mode.';
    default:
      return 'Distraction detected.';
  }
}

export function FocusMode() {
  const [secondsLeft, setSecondsLeft] = useState(WORK_SECONDS);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [completedSessions, setCompletedSessions] = useState(0);
  const [noDistractionMode, setNoDistractionMode] = useState(false);
  const [distractionCount, setDistractionCount] = useState(0);
  const [sessionStartedAt, setSessionStartedAt] = useState<number | null>(null);
  const [focusedWorkSeconds, setFocusedWorkSeconds] = useState(0);
  const [brokenFocus, setBrokenFocus] = useState(false);
  const [lastReason, setLastReason] = useState<DistractionReason | null>(null);

  const { toast } = useToast();
  const lastInteractionRef = useRef<number>(Date.now());
  const idleAlertedRef = useRef<boolean>(false);
  const isAlertCoolingDownRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        if (!isBreak) {
          setCompletedSessions((count) => count + 1);
          setIsBreak(true);
          return BREAK_SECONDS;
        }

        setIsBreak(false);
        return WORK_SECONDS;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, isBreak]);

  useEffect(() => {
    if (!isRunning || isBreak) return;

    const interval = setInterval(() => {
      setFocusedWorkSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, isBreak]);

  useEffect(() => {
    if (isRunning && !sessionStartedAt) {
      setSessionStartedAt(Date.now());
    }
  }, [isRunning, sessionStartedAt]);

  const flagDistraction = useCallback((reason: DistractionReason) => {
    if (!isRunning || isBreak || !noDistractionMode) return;
    if (isAlertCoolingDownRef.current) return;

    isAlertCoolingDownRef.current = true;
    setTimeout(() => {
      isAlertCoolingDownRef.current = false;
    }, 2500);

    setLastReason(reason);
    setDistractionCount((prev) => {
      const next = prev + 1;

      playAlertTone();
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(120);
      }

      if (next === 1) {
        toast({
          title: 'Stay on task',
          description: getReasonCopy(reason),
        });
      } else if (next === 2) {
        setIsRunning(false);
        toast({
          variant: 'destructive',
          title: 'Focus paused',
          description: `${getReasonCopy(reason)} Session paused after repeated distractions.`,
        });
      } else {
        setIsRunning(false);
        setBrokenFocus(true);
        toast({
          variant: 'destructive',
          title: 'Session marked as broken focus',
          description: 'Too many distractions. Restart when you are ready for deep work.',
        });
      }

      return next;
    });
  }, [isBreak, isRunning, noDistractionMode, toast]);

  useEffect(() => {
    if (!noDistractionMode || !isRunning || isBreak) return;

    const onVisibilityChange = () => {
      if (document.hidden) flagDistraction('TAB_SWITCH');
    };

    const onBlur = () => flagDistraction('WINDOW_BLUR');

    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        flagDistraction('FULLSCREEN_EXIT');
      }
    };

    const markInteraction = () => {
      lastInteractionRef.current = Date.now();
      idleAlertedRef.current = false;
    };

    const idleWatcher = setInterval(() => {
      const idleSeconds = (Date.now() - lastInteractionRef.current) / 1000;
      if (idleSeconds >= IDLE_ALERT_SECONDS && !idleAlertedRef.current) {
        idleAlertedRef.current = true;
        flagDistraction('IDLE');
      }
    }, 1000);

    window.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onBlur);
    window.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('mousemove', markInteraction);
    window.addEventListener('keydown', markInteraction);
    window.addEventListener('touchstart', markInteraction);

    return () => {
      clearInterval(idleWatcher);
      window.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('mousemove', markInteraction);
      window.removeEventListener('keydown', markInteraction);
      window.removeEventListener('touchstart', markInteraction);
    };
  }, [flagDistraction, isBreak, isRunning, noDistractionMode]);

  const totalSeconds = isBreak ? BREAK_SECONDS : WORK_SECONDS;
  const progress = useMemo(() => ((totalSeconds - secondsLeft) / totalSeconds) * 100, [secondsLeft, totalSeconds]);
  const sessionElapsedSeconds = sessionStartedAt ? Math.max(1, Math.floor((Date.now() - sessionStartedAt) / 1000)) : 1;
  const focusScore = Math.max(0, Math.round((focusedWorkSeconds / sessionElapsedSeconds) * 100));

  const minutes = Math.floor(secondsLeft / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (secondsLeft % 60).toString().padStart(2, '0');

  function resetTimer() {
    setIsRunning(false);
    setIsBreak(false);
    setSecondsLeft(WORK_SECONDS);
    setDistractionCount(0);
    setSessionStartedAt(null);
    setFocusedWorkSeconds(0);
    setBrokenFocus(false);
    setLastReason(null);
    idleAlertedRef.current = false;
  }

  const noDistractionStatus = brokenFocus
    ? 'Broken Focus'
    : distractionCount === 0
      ? 'Locked In'
      : 'At Risk';

  return (
    <Card className="premium-card h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Clock3 className="h-4 w-4 text-brand-500" />
          Focus Mode
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-xl border border-border bg-background/70 p-4 text-center">
          <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
            {isBreak ? 'Recovery break' : 'Deep work sprint'}
          </p>
          <p className="text-4xl font-semibold tabular-nums text-foreground">{minutes}:{seconds}</p>
        </div>

        <Progress value={progress} className="h-2" />

        <div className="grid grid-cols-3 gap-2">
          <Button variant="outline" onClick={() => setIsRunning((v) => !v)}>
            {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {isRunning ? 'Pause' : 'Start'}
          </Button>
          <Button variant="outline" onClick={() => {
            setIsBreak((v) => !v);
            setSecondsLeft(isBreak ? WORK_SECONDS : BREAK_SECONDS);
            setIsRunning(false);
          }}>
            <TimerReset className="h-4 w-4" />
            {isBreak ? 'Work' : 'Break'}
          </Button>
          <Button variant="outline" onClick={resetTimer}>
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </div>

        <div className="rounded-xl border border-border bg-background/60 p-3 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">No Distraction Mode</p>
            <Button
              variant={noDistractionMode ? 'default' : 'outline'}
              size="sm"
              onClick={() => setNoDistractionMode((prev) => !prev)}
              className="h-8 px-3"
            >
              {noDistractionMode ? <BellRing className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
              {noDistractionMode ? 'Enabled' : 'Enable'}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Alerts on tab switch, app backgrounding, idle behavior, or fullscreen exit during active work.
          </p>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-border p-2">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Alerts</p>
              <p className="text-base font-semibold text-foreground">{distractionCount}</p>
            </div>
            <div className="rounded-lg border border-border p-2">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Status</p>
              <p className="text-sm font-semibold text-foreground">{noDistractionStatus}</p>
            </div>
            <div className="rounded-lg border border-border p-2">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Focus Score</p>
              <p className="text-base font-semibold text-foreground">{focusScore}%</p>
            </div>
          </div>
          {lastReason && (
            <p className="text-xs text-muted-foreground">
              Last alert: <span className="font-medium text-foreground">{getReasonCopy(lastReason)}</span>
            </p>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          Completed focus sessions today: <span className="font-semibold text-foreground">{completedSessions}</span>
        </p>
      </CardContent>
    </Card>
  );
}