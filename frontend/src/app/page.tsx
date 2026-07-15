'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useQuizStore } from '../store/quizStore';
import { generateQuiz, generateFromTopic, uploadPdfQuiz, ApiException } from '../lib/api';
import { useToast } from '../components/Toast';
import { trackEvent } from '../lib/analytics';
import {
  Sparkles, FileText, Brain, Share2, Shield,
  ArrowRight, Zap, BookOpen, Trophy, Upload, LayoutList, Hash,
} from 'lucide-react';
import type { QuestionType, TopicGenerateRequest } from '../lib/types';

const MAX = 2000;

const FEATURES = [
  {
    icon: FileText,
    title: 'Paste any text',
    desc: 'Educational material, lecture notes, or a topic keyword — up to 2,000 characters.',
    color: 'accent' as const,
  },
  {
    icon: Brain,
    title: 'Smart generation',
    desc: 'Multiple choice, true/false, matching, and fill-in-the-blank — all auto-generated.',
    color: 'pink' as const,
  },
  {
    icon: Share2,
    title: 'Share instantly',
    desc: 'Every quiz gets a unique link. Send it to friends, students, or colleagues.',
    color: 'amber' as const,
  },
  {
    icon: Shield,
    title: 'Accessible by design',
    desc: 'WCAG AA compliant, keyboard navigable, dark/light theme. Learning for everyone.',
    color: 'mint' as const,
  },
];

const MARQUEE_WORDS = [
  'Multiple Choice', 'True / False', 'Fill in the Blank', 'Matching',
  'Drag & Drop', 'Instant Feedback', 'Shareable Links', 'Adaptive Difficulty',
];

const COLOR_MAP: Record<string, { bg: string; shadow: string }> = {
  accent: { bg: 'bg-[var(--accent)]', shadow: 'shadow-[var(--shadow-card-violet)]' },
  pink: { bg: 'bg-[var(--secondary)]', shadow: 'shadow-[var(--shadow-card-pink)]' },
  amber: { bg: 'bg-[var(--tertiary)]', shadow: 'shadow-[var(--shadow-card-amber)]' },
  mint: { bg: 'bg-[var(--quaternary)]', shadow: 'shadow-[var(--shadow-card-mint)]' },
};

export default function HomePage() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [questionCount, setQuestionCount] = useState(7);
  const [questionTypes] = useState<QuestionType[]>(['multiple-choice', 'true-false', 'fill-blank']);
  const router = useRouter();
  const setQuiz = useQuizStore((s) => s.setQuiz);
  const { showToast } = useToast();

  const overLimit = text.length > MAX;
  const canGenerate = text.trim().length >= 10 && !overLimit && !loading;

  const handleGenerate = async () => {
    if (!canGenerate) return;
    setLoading(true);
    try {
      const quiz = await generateQuiz({
        content: text,
        options: { questionCount, questionTypes },
      });
      setQuiz(quiz, true);
      trackEvent('quiz_generated', {
        question_count: quiz.questions.length,
        question_types: questionTypes.join(','),
      });
      router.push(`/quiz/${quiz.id}`);
    } catch (err) {
      if (err instanceof ApiException) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to generate quiz. Please try again.', 'error');
      }
      setLoading(false);
    }
  };

  // ── Topic tab state ──
  const [activeTab, setActiveTab] = useState<'text' | 'topic'>('text');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [language, setLanguage] = useState<'en' | 'id' | 'es' | 'fr' | 'de' | 'ja' | 'zh'>('en');
  const [topicQuestionCount, setTopicQuestionCount] = useState(7);
  const [topicLoading, setTopicLoading] = useState(false);

  const canGenerateTopic = topic.trim().length >= 2 && !topicLoading;

  const handleGenerateFromTopic = async () => {
    if (!canGenerateTopic) return;
    setTopicLoading(true);
    try {
      const req: TopicGenerateRequest = {
        topic: topic.trim(),
        difficulty,
        language,
        count: topicQuestionCount,
        questionTypes,
      };
      const quiz = await generateFromTopic(req);
      setQuiz(quiz, true);
      trackEvent('quiz_generated_topic', {
        topic: req.topic,
        difficulty,
        language,
        question_count: quiz.questions.length,
      });
      router.push(`/quiz/${quiz.id}`);
    } catch (err) {
      if (err instanceof ApiException) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to generate quiz from topic. Please try again.', 'error');
      }
      setTopicLoading(false);
    }
  };

  // ── PDF upload ──
  const pdfInputRef = React.useRef<HTMLInputElement>(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfLoading(true);
    try {
      const quiz = await uploadPdfQuiz(file);
      setQuiz(quiz, true);
      trackEvent('quiz_generated_pdf', { filename: file.name });
      router.push(`/quiz/${quiz.id}`);
    } catch (err) {
      if (err instanceof ApiException) {
        showToast(err.message, 'error');
      } else {
        showToast('Failed to generate quiz from PDF. Please try again.', 'error');
      }
      setPdfLoading(false);
    }
    // reset so same file can be re-uploaded
    e.target.value = '';
  };

  // ── Auth (read from store if available, fallback false) ──
  const isAuthenticated = useQuizStore((s) => (s as any).isAuthenticated ?? false);

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* ─ Background Decorations ─ */}
      {/* Big yellow circle top-right */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[var(--tertiary)] opacity-20" />
      {/* Small pink circle */}
      <div className="pointer-events-none absolute right-20 top-80 h-24 w-24 rounded-full bg-[var(--secondary)] opacity-15 animate-float-slow" />
      {/* Mint triangle bottom-left */}
      <svg className="pointer-events-none absolute -left-16 bottom-32 h-48 w-48 opacity-10 animate-float-medium" viewBox="0 0 100 100">
        <polygon points="50,0 100,100 0,100" fill="var(--quaternary)" />
      </svg>
      {/* Dot pattern strip */}
      <div className="dot-pattern pointer-events-none absolute left-0 top-0 h-full w-full opacity-30" />

      <main id="main" className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:py-24">
        {/* ─ Hero ─ */}
        <div className="grid items-center gap-12 lg:grid-cols-2">
          {/* Left: text */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
          >
            {/* Badge */}
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-[var(--tertiary)] px-4 py-1.5 shadow-[var(--shadow-pop)]">
              <Zap className="h-4 w-4 text-[var(--border-strong)]" strokeWidth={2.5} />
              <span className="text-xs font-bold text-[var(--border-strong)]">Powered by AI-assisted generation</span>
            </div>

            <h1 className="font-[var(--font-display)] text-5xl font-extrabold leading-[1.05] tracking-tight text-[var(--foreground)] sm:text-6xl">
              Turn any text into an{' '}
              <span className="relative inline-block">
                <span className="relative z-10 text-[var(--accent)]">interactive quiz</span>
                {/* Squiggle underline */}
                <svg className="absolute -bottom-2 left-0 w-full" height="8" viewBox="0 0 200 8" preserveAspectRatio="none">
                  <path d="M0,4 Q25,0 50,4 T100,4 T150,4 T200,4" stroke="var(--tertiary)" strokeWidth="3" fill="none" strokeLinecap="round" />
                </svg>
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-lg text-[var(--foreground-muted)]">
              Paste educational content or a topic, and LexiForm generates a quiz with
              multiple choice, matching, fill-in-the-blank, and true/false questions — instantly.
            </p>

            {/* CTA buttons */}
            <div className="mt-8 flex-wrap gap-3">
              <a
                href="#generator"
                className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-[var(--accent)] px-6 py-3 font-bold text-white shadow-[var(--shadow-pop)] transition-all duration-300 ease-[var(--ease-bounce)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)]"
              >
                Start Creating
                <ArrowRight className="h-5 w-5" strokeWidth={2.5} />
              </a>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-transparent px-6 py-3 font-bold text-[var(--foreground)] transition-all duration-300 ease-[var(--ease-bounce)] hover:bg-[var(--tertiary)] hover:text-[var(--border-strong)]"
              >
                <BookOpen className="h-5 w-5" strokeWidth={2.5} />
                Learn More
              </a>
            </div>

            {/* Auth nav links */}
            {isAuthenticated && (
              <div className="mt-4 flex items-center gap-3">
                <a
                  href="/leaderboard"
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--border-strong)] bg-[var(--quaternary)] px-4 py-1.5 text-xs font-bold text-[var(--border-strong)] shadow-[var(--shadow-pop)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)]"
                >
                  <Trophy className="h-3.5 w-3.5" strokeWidth={2.5} />
                  Leaderboard
                </a>
                <a
                  href="/flashcards"
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--border-strong)] bg-[var(--secondary)] px-4 py-1.5 text-xs font-bold text-white shadow-[var(--shadow-pop)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)]"
                >
                  <BookOpen className="h-3.5 w-3.5" strokeWidth={2.5} />
                  Flashcards
                </a>
              </div>
            )}
          </motion.div>

          {/* Right: input card */}
          <motion.div
            id="generator"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15, ease: [0.34, 1.56, 0.64, 1] }}
            className="relative"
          >
            {/* Decorative dots behind card */}
            <div className="dot-pattern absolute -inset-4 -z-10 rounded-3xl opacity-40" />

            <div className="rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-card-violet)]">
              {/* Card header */}
              <div className="mb-5 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[var(--border-strong)] bg-[var(--accent)]">
                  <Sparkles className="h-5 w-5 text-white" strokeWidth={2.5} />
                </div>
                <div>
                  <h2 className="font-[var(--font-display)] text-lg font-bold text-[var(--foreground)]">Quiz Generator</h2>
                  <p className="text-xs text-[var(--foreground-muted)]">Paste text or enter a topic — get a quiz instantly.</p>
                </div>
              </div>

              {/* ── Tabs ── */}
              <div className="mb-5 flex gap-2" role="tablist" aria-label="Generator mode">
                {(['text', 'topic'] as const).map((tab) => (
                  <button
                    key={tab}
                    role="tab"
                    aria-selected={activeTab === tab}
                    onClick={() => setActiveTab(tab)}
                    className={`
                      flex items-center gap-1.5 rounded-full border-2 border-[var(--border-strong)] px-4 py-1.5 text-xs font-bold
                      transition-all duration-200 ease-[var(--ease-bounce)]
                      ${activeTab === tab
                        ? 'bg-[var(--accent)] text-white shadow-[var(--shadow-pop)]'
                        : 'bg-[var(--bg-muted)] text-[var(--foreground-muted)] hover:bg-[var(--tertiary)] hover:text-[var(--border-strong)]'
                      }
                    `}
                  >
                    {tab === 'text' ? <FileText className="h-3.5 w-3.5" strokeWidth={2.5} /> : <Hash className="h-3.5 w-3.5" strokeWidth={2.5} />}
                    {tab === 'text' ? 'Text' : 'Topic'}
                  </button>
                ))}
              </div>

              {/* ── TEXT TAB ── */}
              {activeTab === 'text' && (
                <>
                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    rows={5}
                    maxLength={MAX + 100}
                    placeholder="Paste your text, lecture notes, or article…"
                    aria-label="Quiz source text"
                    className={`
                      w-full resize-none rounded-lg border-2 bg-[var(--bg-input)] px-4 py-3 text-sm text-[var(--foreground)]
                      placeholder:text-[var(--foreground-muted)] placeholder:opacity-60
                      transition-all duration-300 ease-[var(--ease-bounce)] focus:outline-none
                      ${overLimit
                        ? 'border-[var(--error)] shadow-[4px_4px_0px_0px_var(--error)]'
                        : 'border-[var(--border-input)] focus:border-[var(--accent)] focus:shadow-[var(--shadow-focus)]'
                      }
                    `}
                  />

                  {/* PDF upload */}
                  <div className="mt-2">
                    <input
                      ref={pdfInputRef}
                      type="file"
                      accept="application/pdf"
                      className="sr-only"
                      aria-label="Upload PDF"
                      onChange={handlePdfUpload}
                    />
                    <button
                      type="button"
                      onClick={() => pdfInputRef.current?.click()}
                      disabled={pdfLoading}
                      className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[var(--border-input)] px-3 py-1 text-xs text-[var(--foreground-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                    >
                      <Upload className="h-3 w-3" strokeWidth={2} />
                      {pdfLoading ? 'Uploading…' : 'Upload PDF'}
                    </button>
                  </div>

                  {/* Bottom row: char count + question count + generate */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className="text-xs font-bold"
                        style={{ color: overLimit ? 'var(--error)' : 'var(--foreground-muted)' }}
                      >
                        {text.length} / {MAX}
                      </span>
                      <div className="flex items-center gap-2">
                        <label htmlFor="qcount" className="text-xs font-bold text-[var(--foreground-muted)]">
                          Questions:
                        </label>
                        <select
                          id="qcount"
                          value={questionCount}
                          onChange={(e) => setQuestionCount(Number(e.target.value))}
                          className="rounded-lg border-2 border-[var(--border-input)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-bold text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none focus:shadow-[var(--shadow-focus)]"
                        >
                          {[3, 5, 7, 10, 15].map((n) => (
                            <option key={n} value={n}>{n}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      onClick={handleGenerate}
                      disabled={!canGenerate}
                      className={`
                        inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] px-5 py-2.5 text-sm font-bold
                        transition-all duration-300 ease-[var(--ease-bounce)]
                        ${canGenerate
                          ? 'bg-[var(--accent)] text-white shadow-[var(--shadow-pop)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[var(--shadow-pop-active)]'
                          : 'bg-[var(--bg-muted)] text-[var(--foreground-muted)] cursor-not-allowed'
                        }
                      `}
                    >
                      {loading ? (
                        <>
                          <Sparkles className="h-4 w-4 animate-spin" strokeWidth={2.5} />
                          Generating…
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" strokeWidth={2.5} />
                          Generate Quiz
                          <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}

              {/* ── TOPIC TAB ── */}
              {activeTab === 'topic' && (
                <>
                  {/* Topic input */}
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Photosynthesis, World War 2"
                    aria-label="Quiz topic"
                    className="w-full rounded-lg border-2 border-[var(--border-input)] bg-[var(--bg-input)] px-4 py-3 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] placeholder:opacity-60 transition-all duration-300 ease-[var(--ease-bounce)] focus:border-[var(--accent)] focus:outline-none focus:shadow-[var(--shadow-focus)]"
                  />

                  {/* Difficulty pills */}
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-bold text-[var(--foreground-muted)]">Difficulty</p>
                    <div className="flex gap-2" role="group" aria-label="Difficulty">
                      {(['easy', 'medium', 'hard'] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDifficulty(d)}
                          aria-pressed={difficulty === d}
                          className={`
                            rounded-full border-2 border-[var(--border-strong)] px-3 py-1 text-xs font-bold capitalize
                            transition-all duration-200 ease-[var(--ease-bounce)]
                            ${difficulty === d
                              ? d === 'easy'
                                ? 'bg-[var(--quaternary)] text-[var(--border-strong)] shadow-[var(--shadow-pop)]'
                                : d === 'medium'
                                ? 'bg-[var(--tertiary)] text-[var(--border-strong)] shadow-[var(--shadow-pop)]'
                                : 'bg-[var(--secondary)] text-white shadow-[var(--shadow-pop)]'
                              : 'bg-[var(--bg-muted)] text-[var(--foreground-muted)] hover:bg-[var(--bg-surface)]'
                            }
                          `}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Language + question count row */}
                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                      <label htmlFor="topic-lang" className="text-xs font-bold text-[var(--foreground-muted)]">
                        Language:
                      </label>
                      <select
                        id="topic-lang"
                        value={language}
                        onChange={(e) => setLanguage(e.target.value as 'en' | 'id' | 'es' | 'fr' | 'de' | 'ja' | 'zh')}
                        className="rounded-lg border-2 border-[var(--border-input)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-bold text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none focus:shadow-[var(--shadow-focus)]"
                      >
                        {[
                          { value: 'en', label: '🇺🇸 EN' },
                          { value: 'id', label: '🇮🇩 ID' },
                          { value: 'es', label: '🇪🇸 ES' },
                          { value: 'fr', label: '🇫🇷 FR' },
                          { value: 'de', label: '🇩🇪 DE' },
                          { value: 'ja', label: '🇯🇵 JA' },
                          { value: 'zh', label: '🇨🇳 ZH' },
                        ].map((l) => (
                          <option key={l.value} value={l.value}>{l.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <label htmlFor="topic-qcount" className="text-xs font-bold text-[var(--foreground-muted)]">
                        Questions:
                      </label>
                      <select
                        id="topic-qcount"
                        value={topicQuestionCount}
                        onChange={(e) => setTopicQuestionCount(Number(e.target.value))}
                        className="rounded-lg border-2 border-[var(--border-input)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-bold text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none focus:shadow-[var(--shadow-focus)]"
                      >
                        {[3, 5, 7, 10, 15].map((n) => (
                          <option key={n} value={n}>{n}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Question type pills */}
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-bold text-[var(--foreground-muted)]">Question types</p>
                    <div className="flex flex-wrap gap-2">
                      {(['multiple-choice', 'true-false', 'fill-blank'] as QuestionType[]).map((qt) => (
                        <span
                          key={qt}
                          className="rounded-full border-2 border-[var(--border-strong)] bg-[var(--bg-muted)] px-3 py-0.5 text-xs font-bold text-[var(--foreground-muted)]"
                        >
                          {qt === 'multiple-choice' ? 'Multiple Choice' : qt === 'true-false' ? 'True / False' : 'Fill in Blank'}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Generate from topic button */}
                  <div className="mt-5 flex justify-end">
                    <button
                      onClick={handleGenerateFromTopic}
                      disabled={!canGenerateTopic}
                      className={`
                        inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] px-5 py-2.5 text-sm font-bold
                        transition-all duration-300 ease-[var(--ease-bounce)]
                        ${canGenerateTopic
                          ? 'bg-[var(--secondary)] text-white shadow-[var(--shadow-pop)] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[var(--shadow-pop-hover)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-[var(--shadow-pop-active)]'
                          : 'bg-[var(--bg-muted)] text-[var(--foreground-muted)] cursor-not-allowed'
                        }
                      `}
                    >
                      {topicLoading ? (
                        <>
                          <Sparkles className="h-4 w-4 animate-spin" strokeWidth={2.5} />
                          Generating…
                        </>
                      ) : (
                        <>
                          <LayoutList className="h-4 w-4" strokeWidth={2.5} />
                          Generate from Topic
                          <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </div>

        {/* ─ Marquee ─ */}
        <div className="my-20 overflow-hidden border-y-2 border-[var(--border-strong)] bg-[var(--bg-muted)] py-4">
          <div className="flex animate-marquee whitespace-nowrap">
            {[...MARQUEE_WORDS, ...MARQUEE_WORDS].map((word, i) => (
              <span key={i} className="mx-6 flex items-center gap-3">
                <span className="font-[var(--font-display)] text-lg font-bold text-[var(--foreground)]">{word}</span>
                <span className="text-[var(--accent)]">✦</span>
              </span>
            ))}
          </div>
        </div>

        {/* ─ Features ─ */}
        <section id="features" className="relative">
          {/* Section header */}
          <div className="mb-12 text-center">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-[var(--quaternary)] px-4 py-1.5 shadow-[var(--shadow-pop)]">
              <Trophy className="h-4 w-4 text-[var(--border-strong)]" strokeWidth={2.5} />
              <span className="text-xs font-bold text-[var(--border-strong)]">Why LexiForm</span>
            </div>
            <h2 className="font-[var(--font-display)] text-4xl font-extrabold text-[var(--foreground)]">
              Everything you need to{' '}
              <span className="text-[var(--accent)]">learn faster</span>
            </h2>
          </div>

          {/* Feature cards */}
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => {
              const colors = COLOR_MAP[f.color];
              return (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, y: 20, scale: 0.9 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.1, ease: [0.34, 1.56, 0.64, 1] }}
                  className={`group relative rounded-xl border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] ${colors.shadow} pt-8 transition-all duration-300 ease-[var(--ease-bounce)] hover:-rotate-1 hover:scale-[1.03]`}
                >
                  {/* Floating icon */}
                  <div className={`absolute -top-5 left-5 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[var(--border-strong)] ${colors.bg} shadow-[var(--shadow-pop)] transition-transform group-hover:animate-wiggle`}>
                    <f.icon className="h-6 w-6 text-white" strokeWidth={2.5} />
                  </div>

                  <div className="p-5">
                    <h3 className="mb-2 font-[var(--font-display)] text-lg font-bold text-[var(--foreground)]">
                      {f.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--foreground-muted)]">
                      {f.desc}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Dashed connecting line */}
          <svg className="pointer-events-none absolute top-1/2 left-0 -z-10 hidden w-full lg:block" height="4" viewBox="0 0 1200 4" preserveAspectRatio="none">
            <line x1="0" y1="2" x2="1200" y2="2" stroke="var(--accent)" strokeWidth="2" strokeDasharray="8,8" opacity="0.3" />
          </svg>
        </section>

        {/* ─ CTA bottom ─ */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="mt-20 text-center"
        >
          <div className="relative inline-block">
            {/* Confetti shapes */}
            <div className="pointer-events-none absolute -left-8 -top-4 h-6 w-6 rounded-full bg-[var(--secondary)] opacity-60 animate-float-slow" />
            <div className="pointer-events-none absolute -right-6 -top-6 h-5 w-5 rotate-45 bg-[var(--tertiary)] opacity-60 animate-float-medium" />
            <div className="pointer-events-none absolute -bottom-4 -right-8 h-4 w-4 rounded-full bg-[var(--quaternary)] opacity-60 animate-float-slow" />

            <a
              href="#generator"
              className="inline-flex items-center gap-2 rounded-full border-2 border-[var(--border-strong)] bg-[var(--accent)] px-8 py-4 font-[var(--font-display)] text-lg font-extrabold text-white shadow-[var(--shadow-pop)] transition-all duration-300 ease-[var(--ease-bounce)] hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[var(--shadow-pop-hover)]"
            >
              <Sparkles className="h-6 w-6" strokeWidth={2.5} />
              Create Your First Quiz
              <ArrowRight className="h-6 w-6" strokeWidth={2.5} />
            </a>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
