import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
  useId,
} from 'react';
import {
  Check,
  X,
  Bookmark,
  RotateCcw,
  Shuffle,
  Search,
  ChevronLeft,
  ChevronRight,
  Zap,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import rawData from './data/questions.json';

export type QuestionType = 'MCQ' | 'MSQ' | 'TRUE_FALSE';

export interface Option {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  question_type: QuestionType;
  question: string;
  options: Option[];
  answer: string[];
  explanation: string;
  lecture_reference?: string;
  source_reference?: string;
  week: number;
  weekTitle: string;
}

export interface WeekData {
  week: number;
  title: string;
  question_count: number;
  total_marks: number;
  questions: Question[];
}

interface AnswerRecord {
  selected: string[];
  submitted: boolean;
  correct: boolean;
  timestamp: number;
}

type ViewMode = 'focus' | 'sheet' | 'revise' | 'weeks';
type StatusFilter = 'all' | 'unattempted' | 'mistakes' | 'bookmarked' | 'msq';

const STORAGE_KEYS = {
  ANSWERS: 'nptel_iot_answers_v2',
  BOOKMARKS: 'nptel_iot_bookmarks_v2',
  PREFS: 'nptel_iot_prefs_v2',
  THEME: 'theme-pref',
};

const WEEKS: WeekData[] = (rawData.weeks as any[]).map((w) => ({
  ...w,
  questions: w.questions.map((q: any) => ({
    ...q,
    week: w.week,
    weekTitle: w.title,
  })),
}));

const ALL_QUESTIONS: Question[] = WEEKS.flatMap((w) => w.questions);

function areSetsEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  const setA = new Set(a);
  return b.every((item) => setA.has(item));
}

function deterministicShuffle<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let i = copy.length - 1; i > 0; i--) {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const j = Math.abs(h) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateRunSeed(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Exact morphing Sun/Moon ThemeToggle from sreecharandesu.in
 */
function ThemeToggle() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });
  const maskId = `theme-toggle-cutout-${useId()}`;

  const toggleTheme = () => {
    const nextDark = !isDark;
    const apply = () => {
      setIsDark(nextDark);
      if (nextDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      try {
        localStorage.setItem(STORAGE_KEYS.THEME, nextDark ? 'dark' : 'light');
      } catch {}
    };

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };
    const root = document.documentElement;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    if (!doc.startViewTransition || prefersReducedMotion) {
      apply();
      return;
    }

    root.classList.add('theme-switching');
    const transition = doc.startViewTransition(() => {
      apply();
    });
    transition.finished.finally(() => {
      root.classList.remove('theme-switching');
    });
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      className="relative inline-flex size-9 shrink-0 items-center justify-center rounded-md text-secondary transition-colors duration-200 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none cursor-pointer"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        className="size-[18px] overflow-visible"
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width="24" height="24" fill="white" />
            <circle
              cx={isDark ? 17 : 26}
              cy={isDark ? 7 : 0}
              r={isDark ? 7 : 0.1}
              fill="black"
              style={{
                transition:
                  'cx 520ms cubic-bezier(0.34, 1.35, 0.64, 1), cy 520ms cubic-bezier(0.34, 1.35, 0.64, 1), r 520ms cubic-bezier(0.34, 1.35, 0.64, 1)',
              }}
            />
          </mask>
        </defs>

        <circle
          cx="12"
          cy="12"
          r={isDark ? 7.5 : 4.25}
          fill="currentColor"
          mask={`url(#${maskId})`}
          style={{
            transformOrigin: '12px 12px',
            transform: isDark ? 'rotate(-20deg)' : 'rotate(0deg)',
            transition:
              'r 520ms cubic-bezier(0.34, 1.35, 0.64, 1), transform 520ms cubic-bezier(0.34, 1.35, 0.64, 1)',
          }}
        />

        <g
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          style={{
            transformOrigin: '12px 12px',
            transform: isDark
              ? 'rotate(-100deg) scale(0.35)'
              : 'rotate(0deg) scale(1)',
            opacity: isDark ? 0 : 1,
            transition:
              'transform 480ms cubic-bezier(0.34, 1.35, 0.64, 1), opacity 260ms ease',
          }}
        >
          <line x1="12" y1="2.25" x2="12" y2="4.25" />
          <line x1="12" y1="19.75" x2="12" y2="21.75" />
          <line x1="4.25" y1="12" x2="2.25" y2="12" />
          <line x1="21.75" y1="12" x2="19.75" y2="12" />
          <line x1="5.81" y1="5.81" x2="4.4" y2="4.4" />
          <line x1="19.6" y1="19.6" x2="18.19" y2="18.19" />
          <line x1="18.19" y1="5.81" x2="19.6" y2="4.4" />
          <line x1="4.4" y1="19.6" x2="5.81" y2="18.19" />
        </g>
      </svg>
    </button>
  );
}

export default function App() {
  // Fresh random runSeed generated on every page load / refresh AND regenerated on every fresh run / reset!
  const [runSeed, setRunSeed] = useState<string>(() => generateRunSeed());
  // By default on every page load & fresh run, both questions and options are shuffled!
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(true);
  const [shuffleOptions, setShuffleOptions] = useState<boolean>(true);

  // Persisted answers & bookmarks
  const [answers, setAnswers] = useState<Record<string, AnswerRecord>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ANSWERS);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BOOKMARKS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Preferences
  const [autoNext, setAutoNext] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PREFS);
      return saved ? (JSON.parse(saved).autoNext ?? false) : false;
    } catch {
      return false;
    }
  });

  const [autoCheckMsq, setAutoCheckMsq] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PREFS);
      return saved ? (JSON.parse(saved).autoCheckMsq ?? true) : true;
    } catch {
      return true;
    }
  });

  // Navigation & filter state
  const [selectedWeek, setSelectedWeek] = useState<number | 'all'>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('focus');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [showShortcuts, setShowShortcuts] = useState<boolean>(false);

  const autoNextTimerRef = useRef<number | null>(null);

  // Questions answered or retried in the current filtered view stay in the
  // list until the view changes, so the list doesn't jump while you work
  const viewKey = `${statusFilter}|${selectedWeek}|${searchQuery}|${runSeed}`;
  const [kept, setKept] = useState<{ key: string; ids: string[] }>({
    key: '',
    ids: [],
  });
  const keepInView = useCallback(
    (qId: string) => {
      setKept((prev) => {
        if (prev.key !== viewKey) return { key: viewKey, ids: [qId] };
        return prev.ids.includes(qId)
          ? prev
          : { key: viewKey, ids: [...prev.ids, qId] };
      });
    },
    [viewKey],
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ANSWERS, JSON.stringify(answers));
    } catch {}
  }, [answers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(bookmarks));
    } catch {}
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.PREFS,
        JSON.stringify({ autoNext, autoCheckMsq }),
      );
    } catch {}
  }, [autoNext, autoCheckMsq]);

  useEffect(() => {
    return () => {
      if (autoNextTimerRef.current) {
        window.clearTimeout(autoNextTimerRef.current);
      }
    };
  }, [currentIndex, selectedWeek, viewMode]);

  // Filtered & shuffled questions
  const filteredQuestions = useMemo(() => {
    let list =
      selectedWeek === 'all'
        ? ALL_QUESTIONS
        : WEEKS.find((w) => w.week === selectedWeek)?.questions ?? [];

    // Shuffle before filtering so questions dropping out don't reorder the rest
    if (shuffleQuestions) {
      list = deterministicShuffle(list, `q-${runSeed}-${selectedWeek}`);
    }

    const keptIds = kept.key === viewKey ? kept.ids : [];

    if (statusFilter === 'unattempted') {
      list = list.filter(
        (q) => keptIds.includes(q.id) || !answers[q.id]?.submitted,
      );
    } else if (statusFilter === 'mistakes') {
      list = list.filter(
        (q) =>
          keptIds.includes(q.id) ||
          (answers[q.id]?.submitted && !answers[q.id]?.correct),
      );
    } else if (statusFilter === 'bookmarked') {
      list = list.filter((q) => bookmarks.includes(q.id));
    } else if (statusFilter === 'msq') {
      list = list.filter((q) => q.question_type === 'MSQ');
    }

    const qTrim = searchQuery.trim().toLowerCase();
    if (qTrim) {
      list = list.filter(
        (q) =>
          q.question.toLowerCase().includes(qTrim) ||
          q.id.toLowerCase().includes(qTrim) ||
          q.options.some((o) => o.text.toLowerCase().includes(qTrim)) ||
          q.explanation.toLowerCase().includes(qTrim),
      );
    }

    return list;
  }, [
    selectedWeek,
    statusFilter,
    searchQuery,
    shuffleQuestions,
    runSeed,
    answers,
    bookmarks,
    kept,
    viewKey,
  ]);

  useEffect(() => {
    if (
      currentIndex >= filteredQuestions.length &&
      filteredQuestions.length > 0
    ) {
      setCurrentIndex(0);
    }
  }, [filteredQuestions.length, currentIndex]);

  // Switching week or starting a fresh run generates a new runSeed so questions & options reshuffle
  const handleSelectWeek = (week: number | 'all') => {
    if (autoNextTimerRef.current) window.clearTimeout(autoNextTimerRef.current);
    setSelectedWeek(week);
    setRunSeed(generateRunSeed());
    setCurrentIndex(0);
    if (viewMode === 'weeks') {
      setViewMode('focus');
    }
  };

  // Reshuffle order without wiping answers
  const handleReshuffleRun = useCallback(() => {
    if (autoNextTimerRef.current) window.clearTimeout(autoNextTimerRef.current);
    setShuffleQuestions(true);
    setShuffleOptions(true);
    setRunSeed(generateRunSeed());
    setCurrentIndex(0);
  }, []);

  const scopeQuestions = useMemo(() => {
    return selectedWeek === 'all'
      ? ALL_QUESTIONS
      : WEEKS.find((w) => w.week === selectedWeek)?.questions ?? [];
  }, [selectedWeek]);

  const scopeStats = useMemo(() => {
    let attempted = 0;
    let correct = 0;
    let mistakes = 0;
    for (const q of scopeQuestions) {
      const a = answers[q.id];
      if (a?.submitted) {
        attempted++;
        if (a.correct) correct++;
        else mistakes++;
      }
    }
    const total = scopeQuestions.length;
    const accuracy =
      attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    return { total, attempted, correct, mistakes, accuracy };
  }, [scopeQuestions, answers]);

  // Start a completely fresh run for the current scope (clears answers in scope + reshuffles questions & options)
  const handleFreshRunScope = useCallback(() => {
    if (autoNextTimerRef.current) window.clearTimeout(autoNextTimerRef.current);
    const idsToReset = new Set(scopeQuestions.map((q) => q.id));
    setAnswers((prev) => {
      const copy = { ...prev };
      for (const id of idsToReset) {
        delete copy[id];
      }
      return copy;
    });
    setShuffleQuestions(true);
    setShuffleOptions(true);
    setRunSeed(generateRunSeed());
    setCurrentIndex(0);
  }, [scopeQuestions]);

  // Display options for a question — shuffled on every fresh run/refresh (including True/False or 4-option MCQs/MSQs)
  const getDisplayOptions = useCallback(
    (q: Question): Option[] => {
      if (!shuffleOptions) {
        return q.options;
      }
      return deterministicShuffle(q.options, `${q.id}-opt-${runSeed}`);
    },
    [shuffleOptions, runSeed],
  );

  // Handle option selection (1-click instant check for single choice, smart toggle for MSQ)
  const handlePickOption = useCallback(
    (q: Question, optionId: string) => {
      if (autoNextTimerRef.current) {
        window.clearTimeout(autoNextTimerRef.current);
      }

      const existing = answers[q.id];
      if (existing?.submitted) return;

      if (q.question_type !== 'MSQ') {
        const selected = [optionId];
        const isCorrect = areSetsEqual(selected, q.answer);
        keepInView(q.id);
        setAnswers((prev) => ({
          ...prev,
          [q.id]: {
            selected,
            submitted: true,
            correct: isCorrect,
            timestamp: Date.now(),
          },
        }));

        if (autoNext && isCorrect && viewMode === 'focus') {
          autoNextTimerRef.current = window.setTimeout(() => {
            setCurrentIndex((idx) =>
              idx < filteredQuestions.length - 1 ? idx + 1 : idx,
            );
          }, 850);
        }
      } else {
        const currentSelected = existing?.selected ?? [];
        const nextSelected = currentSelected.includes(optionId)
          ? currentSelected.filter((id) => id !== optionId)
          : [...currentSelected, optionId];

        setAnswers((prev) => ({
          ...prev,
          [q.id]: {
            selected: nextSelected,
            submitted: false,
            correct: false,
            timestamp: Date.now(),
          },
        }));
      }
    },
    [
      answers,
      autoNext,
      autoCheckMsq,
      viewMode,
      filteredQuestions.length,
      keepInView,
    ],
  );

  const handleManualCheckMsq = useCallback(
    (q: Question) => {
      const existing = answers[q.id];
      if (!existing || existing.selected.length === 0 || existing.submitted)
        return;
      const isCorrect = areSetsEqual(existing.selected, q.answer);
      keepInView(q.id);
      setAnswers((prev) => ({
        ...prev,
        [q.id]: {
          ...existing,
          submitted: true,
          correct: isCorrect,
          timestamp: Date.now(),
        },
      }));

      if (autoNext && isCorrect && viewMode === 'focus') {
        autoNextTimerRef.current = window.setTimeout(() => {
          setCurrentIndex((idx) =>
            idx < filteredQuestions.length - 1 ? idx + 1 : idx,
          );
        }, 950);
      }
    },
    [answers, autoNext, viewMode, filteredQuestions.length, keepInView],
  );

  const handleRetryQuestion = useCallback(
    (qId: string) => {
      if (autoNextTimerRef.current)
        window.clearTimeout(autoNextTimerRef.current);
      keepInView(qId);
      setAnswers((prev) => {
        const copy = { ...prev };
        delete copy[qId];
        return copy;
      });
    },
    [keepInView],
  );

  const toggleBookmark = useCallback((qId: string) => {
    setBookmarks((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId],
    );
  }, []);

  // Keyboard shortcuts in Focus mode
  const activeQuestion = filteredQuestions[currentIndex];
  useEffect(() => {
    if (viewMode !== 'focus' || !activeQuestion) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const opts = getDisplayOptions(activeQuestion);
      const keyLower = e.key.toLowerCase();

      if (['1', '2', '3', '4'].includes(keyLower)) {
        const idx = parseInt(keyLower, 10) - 1;
        if (opts[idx]) {
          e.preventDefault();
          handlePickOption(activeQuestion, opts[idx].id);
        }
      } else if (['a', 'b', 'c', 'd'].includes(keyLower)) {
        const idx = keyLower.charCodeAt(0) - 97;
        if (opts[idx]) {
          e.preventDefault();
          handlePickOption(activeQuestion, opts[idx].id);
        }
      } else if (e.key === 'ArrowRight' || keyLower === 'j') {
        e.preventDefault();
        setCurrentIndex((idx) =>
          Math.min(filteredQuestions.length - 1, idx + 1),
        );
      } else if (e.key === 'ArrowLeft' || keyLower === 'k') {
        e.preventDefault();
        setCurrentIndex((idx) => Math.max(0, idx - 1));
      } else if (e.key === ' ' || e.key === 'Enter') {
        const rec = answers[activeQuestion.id];
        if (
          activeQuestion.question_type === 'MSQ' &&
          rec &&
          rec.selected.length > 0 &&
          !rec.submitted
        ) {
          e.preventDefault();
          handleManualCheckMsq(activeQuestion);
        } else if (rec?.submitted) {
          e.preventDefault();
          setCurrentIndex((idx) =>
            Math.min(filteredQuestions.length - 1, idx + 1),
          );
        }
      } else if (keyLower === 'r') {
        e.preventDefault();
        handleRetryQuestion(activeQuestion.id);
      } else if (keyLower === 's') {
        e.preventDefault();
        toggleBookmark(activeQuestion.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    viewMode,
    activeQuestion,
    filteredQuestions.length,
    getDisplayOptions,
    handlePickOption,
    handleManualCheckMsq,
    handleRetryQuestion,
    toggleBookmark,
    answers,
  ]);

  const currentWeekObj =
    selectedWeek === 'all'
      ? null
      : WEEKS.find((w) => w.week === selectedWeek) ?? null;

  return (
    <div className="relative flex min-h-dvh flex-col bg-background text-foreground">
      {/* Sticky Top Navbar — exact sreecharandesu.in Navbar geometry & typography */}
      <header className="sticky top-0 z-20 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <nav
          aria-label="Primary"
          className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between gap-4 px-5 sm:px-6"
        >
          <div className="flex items-center gap-4 sm:gap-6">
            {(
              [
                { id: 'focus', label: 'Focus' },
                { id: 'sheet', label: 'Sheet' },
                { id: 'revise', label: 'Revise' },
                { id: 'weeks', label: 'Weeks' },
              ] as { id: ViewMode; label: string }[]
            ).map((item) => {
              const active = viewMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setViewMode(item.id)}
                  className={`text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'text-foreground'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReshuffleRun}
              title="New shuffled run (reshuffles questions & options)"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-dashed border-foreground/15 px-2.5 font-mono text-[11px] text-secondary transition-colors hover:border-foreground/30 hover:bg-foreground/[0.04] hover:text-foreground cursor-pointer"
            >
              <Shuffle className="size-3" />
              <span>shuffle run</span>
            </button>
            <ThemeToggle />
          </div>
        </nav>

        {/* Subtle 2px progress line at bottom of navbar */}
        <div className="h-[1px] w-full bg-border/80 overflow-hidden">
          <div
            className="h-full bg-foreground transition-all duration-300"
            style={{
              width: `${
                scopeStats.total > 0
                  ? (scopeStats.attempted / scopeStats.total) * 100
                  : 0
              }%`,
            }}
          />
        </div>
      </header>

      {/* Main Narrow Shell — exact siteShellWidthNarrow (max-w-2xl px-5 sm:px-6) */}
      <main
        id="main"
        className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pt-8 pb-16 sm:px-6 sm:pt-10"
      >
        {/* Editorial Page Header matching sreecharandesu.in */}
        <header className="mb-6">
          <p className="work-eyebrow">
            <span className="work-eyebrow-rule" aria-hidden />
            <span>nptel · iit kharagpur · 180 verified questions</span>
          </p>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              introduction to internet of things
            </h1>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {scopeStats.correct}/{scopeStats.attempted} correct
              {scopeStats.attempted > 0 ? ` (${scopeStats.accuracy}%)` : ''}
            </span>
          </div>
          <p className="mt-1 text-base text-secondary sm:text-lg">
            {currentWeekObj
              ? `week ${currentWeekObj.week} — ${currentWeekObj.title.toLowerCase()}`
              : 'all 12 weeks combined · 1-click instant check · shuffled on every run'}
          </p>
        </header>

        {/* Week Selector Strip (All 12W + W1..W12) */}
        <div className="mb-6 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => handleSelectWeek('all')}
            className={`shrink-0 inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 font-mono text-xs transition-colors cursor-pointer ${
              selectedWeek === 'all'
                ? 'border-foreground bg-foreground text-background font-medium'
                : 'border-dashed border-foreground/15 text-secondary hover:border-foreground/30 hover:text-foreground'
            }`}
          >
            <span>all 12w</span>
            <span className="opacity-65">(180)</span>
          </button>

          {WEEKS.map((w) => {
            const wAttempted = w.questions.filter(
              (q) => answers[q.id]?.submitted,
            ).length;
            const wCorrect = w.questions.filter(
              (q) => answers[q.id]?.correct,
            ).length;
            const isDone = wAttempted === w.questions.length;
            const isActive = selectedWeek === w.week;
            return (
              <button
                key={w.week}
                type="button"
                onClick={() => handleSelectWeek(w.week)}
                className={`shrink-0 inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 font-mono text-xs transition-colors cursor-pointer ${
                  isActive
                    ? 'border-foreground bg-foreground text-background font-medium'
                    : 'border-dashed border-foreground/15 text-secondary hover:border-foreground/30 hover:text-foreground'
                }`}
              >
                <span>w{w.week}</span>
                {wAttempted > 0 && (
                  <span
                    className={`size-1.5 rounded-full ${
                      isDone
                        ? wCorrect === w.questions.length
                          ? 'bg-emerald-500'
                          : 'bg-sky-500'
                        : 'bg-amber-500'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {viewMode === 'weeks' ? (
          <WeeksDirectoryView
            weeks={WEEKS}
            answers={answers}
            onSelectWeek={(w) => {
              handleSelectWeek(w);
              setViewMode('focus');
            }}
            onSelectWeekRevise={(w) => {
              handleSelectWeek(w);
              setViewMode('revise');
            }}
          />
        ) : (
          <>
            {/* Minimal Controls & Filter Bar */}
            <div className="mb-6 space-y-3 border-y border-dashed border-border py-3">
              {/* Row 1: Filter tabs + Search */}
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {(
                    [
                      { id: 'all', label: `all (${scopeQuestions.length})` },
                      {
                        id: 'unattempted',
                        label: `left (${scopeStats.total - scopeStats.attempted})`,
                      },
                      {
                        id: 'mistakes',
                        label: `mistakes (${scopeStats.mistakes})`,
                      },
                      {
                        id: 'msq',
                        label: `msq (${
                          scopeQuestions.filter(
                            (q) => q.question_type === 'MSQ',
                          ).length
                        })`,
                      },
                      {
                        id: 'bookmarked',
                        label: `saved (${
                          scopeQuestions.filter((q) => bookmarks.includes(q.id))
                            .length
                        })`,
                      },
                    ] as { id: StatusFilter; label: string }[]
                  ).map((tab) => {
                    const active = statusFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setStatusFilter(tab.id);
                          setCurrentIndex(0);
                        }}
                        className={`shrink-0 rounded-md px-2 py-1 font-mono text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-foreground/[0.08] font-medium text-foreground'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="relative sm:w-48">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentIndex(0);
                    }}
                    placeholder="search questions..."
                    className="h-7 w-full rounded-md border border-border bg-background pl-8 pr-6 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-foreground/40 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Row 2: Run toggles (Auto-Next, Shuffle Qs, Shuffle Opts, Fresh Run) */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAutoNext((v) => !v)}
                    className={`inline-flex h-6 items-center gap-1 rounded border px-2 font-mono text-[11px] transition-colors cursor-pointer ${
                      autoNext
                        ? 'border-foreground/40 bg-foreground/[0.07] text-foreground font-medium'
                        : 'border-dashed border-foreground/15 text-muted-foreground hover:text-foreground'
                    }`}
                    title="Auto-advance 850ms after a correct pick"
                  >
                    <Zap className="size-3" />
                    <span>auto-next: {autoNext ? 'on' : 'off'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShuffleQuestions((v) => !v);
                      setCurrentIndex(0);
                    }}
                    className={`inline-flex h-6 items-center gap-1 rounded border px-2 font-mono text-[11px] transition-colors cursor-pointer ${
                      shuffleQuestions
                        ? 'border-foreground/40 bg-foreground/[0.07] text-foreground font-medium'
                        : 'border-dashed border-foreground/15 text-muted-foreground hover:text-foreground'
                    }`}
                    title="Shuffle question order"
                  >
                    <span>shuffle qs: {shuffleQuestions ? 'on' : 'off'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShuffleOptions((v) => !v)}
                    className={`inline-flex h-6 items-center gap-1 rounded border px-2 font-mono text-[11px] transition-colors cursor-pointer ${
                      shuffleOptions
                        ? 'border-foreground/40 bg-foreground/[0.07] text-foreground font-medium'
                        : 'border-dashed border-foreground/15 text-muted-foreground hover:text-foreground'
                    }`}
                    title="Shuffle option choices (a/b/c/d)"
                  >
                    <span>shuffle opts: {shuffleOptions ? 'on' : 'off'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleFreshRunScope}
                    className="inline-flex h-6 items-center gap-1 rounded border border-dashed border-foreground/20 px-2 font-mono text-[11px] text-secondary transition-colors hover:border-foreground/40 hover:bg-foreground/[0.04] hover:text-foreground cursor-pointer"
                    title="Clear current answers and start a fresh shuffled run"
                  >
                    <RotateCcw className="size-3" />
                    <span>fresh run</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Empty State */}
            {filteredQuestions.length === 0 ? (
              <div className="sc-card p-8 text-center">
                <p className="text-sm text-secondary">
                  no questions match the current filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}
                  className="mt-3 inline-flex h-8 items-center rounded-md border border-dashed border-foreground/20 px-3 font-mono text-xs text-foreground transition-colors hover:bg-foreground/[0.04] cursor-pointer"
                >
                  reset filters
                </button>
              </div>
            ) : viewMode === 'focus' && activeQuestion ? (
              /* FOCUS MODE: Single Narrow Card */
              <div className="space-y-5">
                <QuestionCard
                  question={activeQuestion}
                  index={currentIndex}
                  total={filteredQuestions.length}
                  displayOptions={getDisplayOptions(activeQuestion)}
                  record={answers[activeQuestion.id]}
                  bookmarked={bookmarks.includes(activeQuestion.id)}
                  reviseMode={false}
                  autoCheckMsq={autoCheckMsq}
                  onToggleAutoCheckMsq={() => setAutoCheckMsq((v) => !v)}
                  onPickOption={(optId) =>
                    handlePickOption(activeQuestion, optId)
                  }
                  onManualCheckMsq={() => handleManualCheckMsq(activeQuestion)}
                  onRetry={() => handleRetryQuestion(activeQuestion.id)}
                  onToggleBookmark={() => toggleBookmark(activeQuestion.id)}
                />

                {/* Minimal Navigation Bar */}
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-dashed border-foreground/15 px-3 font-mono text-xs text-foreground transition-colors hover:border-foreground/30 hover:bg-foreground/[0.04] disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
                  >
                    <ChevronLeft className="size-3.5" />
                    <span>prev</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {answers[activeQuestion.id]?.submitted && (
                      <button
                        type="button"
                        onClick={() => handleRetryQuestion(activeQuestion.id)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-dashed border-foreground/15 px-3 font-mono text-xs text-secondary transition-colors hover:border-foreground/30 hover:text-foreground cursor-pointer"
                      >
                        <RotateCcw className="size-3" />
                        <span>retry (r)</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowShortcuts((s) => !s)}
                      className="inline-flex size-8 items-center justify-center rounded-md border border-dashed border-foreground/15 text-secondary transition-colors hover:border-foreground/30 hover:text-foreground cursor-pointer"
                      title="Keyboard shortcuts"
                    >
                      <HelpCircle className="size-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={currentIndex >= filteredQuestions.length - 1}
                    onClick={() =>
                      setCurrentIndex((i) =>
                        Math.min(filteredQuestions.length - 1, i + 1),
                      )
                    }
                    className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3.5 font-mono text-xs font-medium transition-all disabled:opacity-35 disabled:pointer-events-none cursor-pointer ${
                      answers[activeQuestion.id]?.submitted
                        ? 'bg-foreground text-background hover:opacity-90'
                        : 'border border-dashed border-foreground/15 text-foreground hover:border-foreground/30 hover:bg-foreground/[0.04]'
                    }`}
                  >
                    <span>next</span>
                    <ChevronRight className="size-3.5" />
                  </button>
                </div>

                {showShortcuts && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border px-3.5 py-2.5 font-mono text-[11px] text-muted-foreground">
                    <span>
                      <strong className="text-foreground">1–4</strong> /{' '}
                      <strong className="text-foreground">a–d</strong> pick
                    </span>
                    <span>
                      <strong className="text-foreground">← / →</strong> or{' '}
                      <strong className="text-foreground">space</strong> nav
                    </span>
                    <span>
                      <strong className="text-foreground">r</strong> retry
                    </span>
                    <span>
                      <strong className="text-foreground">s</strong> save
                    </span>
                  </div>
                )}

                {/* Question Index Grid */}
                <div className="pt-2">
                  <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-muted-foreground">
                    <span>
                      question index ({currentIndex + 1} of{' '}
                      {filteredQuestions.length})
                    </span>
                    <span>click to jump</span>
                  </div>
                  <div className="flex max-h-32 flex-wrap gap-1 overflow-y-auto pr-1">
                    {filteredQuestions.map((q, idx) => {
                      const rec = answers[q.id];
                      const isCurrent = idx === currentIndex;
                      let stateCls =
                        'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground';
                      if (rec?.submitted) {
                        stateCls = rec.correct
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300';
                      }
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setCurrentIndex(idx)}
                          className={`grid size-7 place-items-center rounded border font-mono text-[11px] tabular-nums transition-all cursor-pointer ${stateCls} ${
                            isCurrent
                              ? 'ring-1 ring-foreground font-semibold text-foreground'
                              : ''
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              /* SHEET OR REVISE MODE: Narrow Vertical Stream */
              <div className="space-y-5">
                {filteredQuestions.map((q, idx) => (
                  <QuestionCard
                    key={q.id}
                    question={q}
                    index={idx}
                    total={filteredQuestions.length}
                    displayOptions={getDisplayOptions(q)}
                    record={answers[q.id]}
                    bookmarked={bookmarks.includes(q.id)}
                    reviseMode={viewMode === 'revise'}
                    autoCheckMsq={autoCheckMsq}
                    onToggleAutoCheckMsq={() => setAutoCheckMsq((v) => !v)}
                    onPickOption={(optId) => handlePickOption(q, optId)}
                    onManualCheckMsq={() => handleManualCheckMsq(q)}
                    onRetry={() => handleRetryQuestion(q.id)}
                    onToggleBookmark={() => toggleBookmark(q.id)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer in normal document flow matching sreecharandesu.in */}
      <footer className="mt-auto border-t border-border/60 py-8">
        <div className="mx-auto flex w-full max-w-2xl flex-col items-center justify-between gap-3 px-5 sm:flex-row sm:px-6">
          <p className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
            <span>made with</span>
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="size-3.5 text-rose-500 animate-heartbeat"
              aria-label="love"
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
            <a
              href="https://www.sreecharandesu.in"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
            >
              by sreecharan
            </a>
          </p>
          <p className="font-mono text-[11px] text-muted-foreground">
            nptel iot · 12 weeks · 180 questions
          </p>
        </div>
      </footer>
    </div>
  );
}

interface QuestionCardProps {
  question: Question;
  index: number;
  total: number;
  displayOptions: Option[];
  record?: AnswerRecord;
  bookmarked: boolean;
  reviseMode: boolean;
  autoCheckMsq: boolean;
  onToggleAutoCheckMsq: () => void;
  onPickOption: (optionId: string) => void;
  onManualCheckMsq: () => void;
  onRetry: () => void;
  onToggleBookmark: () => void;
}

function QuestionCard({
  question,
  index,
  total,
  displayOptions,
  record,
  bookmarked,
  reviseMode,
  autoCheckMsq,
  onToggleAutoCheckMsq,
  onPickOption,
  onManualCheckMsq,
  onRetry,
  onToggleBookmark,
}: QuestionCardProps) {
  const isMsq = question.question_type === 'MSQ';
  const isSubmitted = reviseMode || !!record?.submitted;
  const selected = record?.selected ?? [];

  return (
    <article className="sc-card p-5 sm:p-6">
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold text-foreground tabular-nums">
            #{String(index + 1).padStart(2, '0')}
            <span className="font-normal text-muted-foreground">/{total}</span>
          </span>
          <span>·</span>
          <span>week {question.week}</span>
          <span>·</span>
          {isMsq ? (
            <span className="rounded border border-dashed border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
              msq · multi-select
            </span>
          ) : question.question_type === 'TRUE_FALSE' ? (
            <span className="rounded border border-dashed border-border px-1.5 py-0.5 text-[11px]">
              true / false
            </span>
          ) : (
            <span className="rounded border border-dashed border-border px-1.5 py-0.5 text-[11px]">
              1-click mcq
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {!reviseMode && record?.submitted && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground cursor-pointer"
              title="Retry question (R)"
            >
              <RotateCcw className="size-3" />
              <span>retry</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleBookmark}
            className={`inline-flex size-6 items-center justify-center rounded transition-colors cursor-pointer ${
              bookmarked
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            title={bookmarked ? 'Remove bookmark (S)' : 'Bookmark question (S)'}
          >
            <Bookmark
              className="size-3.5"
              fill={bookmarked ? 'currentColor' : 'none'}
            />
          </button>
        </div>
      </div>

      {/* Question Prompt */}
      <h2 className="mt-3.5 text-base font-medium leading-relaxed text-foreground sm:text-[17px]">
        {question.question}
      </h2>



      {/* Options List */}
      <div className="mt-4 space-y-2">
        {displayOptions.map((opt, optIdx) => {
          const badgeLetter = String.fromCharCode(97 + optIdx); // 'a', 'b', 'c', 'd'
          const isPicked = selected.includes(opt.id);
          const isAccepted = question.answer.includes(opt.id);

          let rowCls =
            'border-border bg-background/60 text-foreground hover:border-foreground/30 hover:bg-foreground/[0.02]';
          let keyCls =
            'border-border text-muted-foreground group-hover:border-foreground/30 group-hover:text-foreground';
          let rightStatus: React.ReactNode = null;

          if (!isSubmitted) {
            if (isPicked) {
              rowCls =
                'border-foreground bg-foreground/[0.05] text-foreground ring-1 ring-foreground/20';
              keyCls =
                'border-foreground bg-foreground text-background font-semibold';
            }
          } else {
            if (isAccepted && (isPicked || reviseMode)) {
              rowCls =
                'border-emerald-500/60 bg-emerald-500/[0.08] text-foreground';
              keyCls =
                'border-emerald-600 bg-emerald-600 text-white font-semibold dark:border-emerald-500 dark:bg-emerald-500 dark:text-neutral-950';
              rightStatus = (
                <span className="shrink-0 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  <Check className="size-3.5 stroke-[2.25]" />
                  <span>{reviseMode ? 'accepted' : 'correct'}</span>
                </span>
              );
            } else if (isAccepted && !isPicked) {
              rowCls =
                'border-dashed border-emerald-500/60 bg-emerald-500/[0.05] text-foreground';
              keyCls =
                'border-emerald-500/60 text-emerald-700 dark:text-emerald-300 font-semibold';
              rightStatus = (
                <span className="shrink-0 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  <Check className="size-3.5" />
                  <span>answer</span>
                </span>
              );
            } else if (!isAccepted && isPicked) {
              rowCls = 'border-rose-500/60 bg-rose-500/[0.08] text-foreground';
              keyCls =
                'border-rose-600 bg-rose-600 text-white font-semibold dark:border-rose-500 dark:bg-rose-500';
              rightStatus = (
                <span className="shrink-0 inline-flex items-center gap-1 font-mono text-[11px] font-medium text-rose-600 dark:text-rose-400">
                  <X className="size-3.5 stroke-[2.25]" />
                  <span>your pick</span>
                </span>
              );
            } else {
              rowCls = 'border-border/60 bg-background/30 text-muted-foreground opacity-60';
              keyCls = 'border-border/60 text-muted-foreground';
            }
          }

          return (
            <button
              key={opt.id}
              type="button"
              disabled={isSubmitted}
              onClick={() => onPickOption(opt.id)}
              className={`group flex w-full items-start gap-3 rounded-lg border px-3.5 py-3 text-left text-sm leading-relaxed transition-all ${rowCls} ${
                isSubmitted ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              <span
                className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded border font-mono text-[11px] transition-colors ${keyCls}`}
              >
                {badgeLetter}
              </span>
              <span className="flex-1">{opt.text}</span>
              {rightStatus}
            </button>
          );
        })}
      </div>

      {/* Manual check button for MSQ when autoCheckMsq is off */}
      {isMsq && !isSubmitted && selected.length > 0 && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={onManualCheckMsq}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-foreground px-3.5 font-mono text-xs font-medium text-background transition-opacity hover:opacity-90 cursor-pointer"
          >
            <Check className="size-3.5" />
            <span>check answer (enter)</span>
          </button>
        </div>
      )}

      {/* Explanation Footer */}
      {isSubmitted && (
        <div className="sc-dashed-divider mt-4 pt-3.5 text-xs leading-relaxed">
          {!reviseMode && (
            <div className="mb-1.5 flex items-center justify-between font-mono text-[11px]">
              <span
                className={
                  record?.correct
                    ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                    : 'font-semibold text-rose-600 dark:text-rose-400'
                }
              >
                {record?.correct ? '✓ correct' : '✕ incorrect'}
              </span>
              <button
                type="button"
                onClick={onRetry}
                className="text-muted-foreground underline underline-offset-2 hover:text-foreground cursor-pointer"
              >
                try again (r)
              </button>
            </div>
          )}
          <p className="text-secondary">{question.explanation}</p>
          {(question.lecture_reference || question.source_reference) && (
            <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
              <BookOpen className="size-3 shrink-0" />
              <span>
                {question.lecture_reference || question.source_reference}
              </span>
            </p>
          )}
        </div>
      )}
    </article>
  );
}

interface WeeksDirectoryViewProps {
  weeks: WeekData[];
  answers: Record<string, AnswerRecord>;
  onSelectWeek: (week: number | 'all') => void;
  onSelectWeekRevise: (week: number | 'all') => void;
}

function WeeksDirectoryView({
  weeks,
  answers,
  onSelectWeek,
  onSelectWeekRevise,
}: WeeksDirectoryViewProps) {
  return (
    <div className="space-y-6">
      {/* All 12 Weeks Combined Card */}
      <div className="sc-card p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="work-eyebrow">
              <span className="work-eyebrow-rule" aria-hidden />
              <span>full course marathon</span>
            </p>
            <h2 className="mt-1.5 text-lg font-bold text-foreground">
              all 12 weeks combined (180 questions)
            </h2>
            <p className="mt-1 text-sm text-secondary">
              practice all 180 verified questions in a freshly shuffled stream
              or open rapid revision mode.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectWeek('all')}
              className="inline-flex h-8 items-center rounded-md bg-foreground px-3.5 font-mono text-xs font-medium text-background transition-opacity hover:opacity-90 cursor-pointer"
            >
              practice all
            </button>
            <button
              type="button"
              onClick={() => onSelectWeekRevise('all')}
              className="inline-flex h-8 items-center rounded-md border border-dashed border-foreground/20 px-3 font-mono text-xs text-foreground transition-colors hover:bg-foreground/[0.04] cursor-pointer"
            >
              revise
            </button>
          </div>
        </div>
      </div>

      {/* 12 Weeks List matching sreecharandesu.in divide-y list aesthetic */}
      <ul className="divide-y divide-border border-y border-border">
        {weeks.map((w) => {
          const attempted = w.questions.filter(
            (q) => answers[q.id]?.submitted,
          ).length;
          const correct = w.questions.filter(
            (q) => answers[q.id]?.correct,
          ).length;
          const msqCount = w.questions.filter(
            (q) => q.question_type === 'MSQ',
          ).length;

          return (
            <li
              key={w.week}
              className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">
                    w{String(w.week).padStart(2, '0')}
                  </span>
                  <h3 className="truncate text-base font-semibold text-foreground">
                    {w.title.toLowerCase()}
                  </h3>
                  {msqCount > 0 && (
                    <span className="rounded border border-dashed border-amber-500/40 px-1.5 py-0.5 font-mono text-[10px] text-amber-700 dark:text-amber-300">
                      {msqCount} msq
                    </span>
                  )}
                </div>
                <p className="mt-0.5 font-mono text-xs text-muted-foreground tabular-nums">
                  {w.questions.length} questions · {correct}/{attempted} correct
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectWeek(w.week)}
                  className="inline-flex h-7 items-center rounded-md border border-foreground/15 bg-foreground/[0.04] px-3 font-mono text-xs font-medium text-foreground transition-colors hover:bg-foreground hover:text-background cursor-pointer"
                >
                  {attempted > 0 ? 'continue' : 'practice'}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectWeekRevise(w.week)}
                  className="inline-flex h-7 items-center rounded-md border border-dashed border-foreground/15 px-2.5 font-mono text-xs text-secondary transition-colors hover:border-foreground/30 hover:text-foreground cursor-pointer"
                >
                  revise
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
