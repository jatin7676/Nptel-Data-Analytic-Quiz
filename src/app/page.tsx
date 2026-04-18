"use client";

import { useMemo, useState } from "react";
import sourceQuestions from "@/data/questions.json";

type RawQuestion = {
  id: string;
  week: number;
  question: string;
  options: string[];
  correctAnswer: string;
  correctIndex: number | null;
  theory: string;
  explanation: string;
};

type QuizQuestion = {
  id: string;
  week: number;
  question: string;
  options: string[];
  correctIndex: number;
  correctAnswer: string;
  theory: string;
  explanation: string;
};

type QuizMode = "ordered" | "mixed";
type ReviewItem = {
  question: QuizQuestion;
  selectedIndex: number;
  index: number;
};

const TOTAL_WEEKS = 12;
const questions = sourceQuestions as RawQuestion[];

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function toQuizQuestion(raw: RawQuestion): QuizQuestion {
  return {
    id: raw.id,
    week: raw.week,
    question: raw.question,
    options: raw.options,
    correctIndex: raw.correctIndex ?? 0,
    correctAnswer: raw.correctAnswer,
    theory: raw.theory,
    explanation: raw.explanation,
  };
}

export default function Home() {
  const [selectedWeeks, setSelectedWeeks] = useState<number[]>([]);
  const [mode, setMode] = useState<QuizMode>("ordered");

  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<number[]>([]);
  const [index, setIndex] = useState(0);

  const currentQuestion = quizQuestions[index];
  const selectedForCurrent = answers[index] ?? -1;

  const review = useMemo(() => {
    const correct: ReviewItem[] = [];
    const wrong: ReviewItem[] = [];
    const unmarked: ReviewItem[] = [];

    for (let i = 0; i < quizQuestions.length; i += 1) {
      const question = quizQuestions[i];
      const selectedIndex = answers[i] ?? -1;

      if (selectedIndex === -1) {
        unmarked.push({ question, selectedIndex, index: i });
      } else if (selectedIndex === question.correctIndex) {
        correct.push({ question, selectedIndex, index: i });
      } else {
        wrong.push({ question, selectedIndex, index: i });
      }
    }

    return { correct, wrong, unmarked };
  }, [answers, quizQuestions]);

  const stats = useMemo(() => {
    let correct = 0;
    let incorrect = 0;
    let unmarked = 0;

    for (let i = 0; i < quizQuestions.length; i += 1) {
      const selected = answers[i] ?? -1;
      const question = quizQuestions[i];
      if (selected === -1) {
        unmarked += 1;
      } else if (selected === question.correctIndex) {
        correct += 1;
      } else {
        incorrect += 1;
      }
    }

    const attempted = correct + incorrect;
    const percent = quizQuestions.length > 0 ? Math.round((correct / quizQuestions.length) * 100) : 0;

    return {
      correct,
      incorrect,
      unmarked,
      attempted,
      total: quizQuestions.length,
      percent,
    };
  }, [answers, quizQuestions]);

  function toggleWeek(week: number) {
    setSelectedWeeks((prev) => {
      if (prev.includes(week)) {
        return prev.filter((item) => item !== week);
      }

      return [...prev, week].sort((a, b) => a - b);
    });
  }

  function startQuiz() {
    const filtered = questions
      .filter((q) => selectedWeeks.includes(q.week))
      .map(toQuizQuestion)
      .sort((a, b) => a.week - b.week || a.id.localeCompare(b.id));

    const prepared = mode === "mixed" ? shuffle(filtered) : filtered;
    setQuizQuestions(prepared);
    setAnswers(Array(prepared.length).fill(-1));
    setIndex(0);
    setStarted(true);
    setFinished(false);
  }

  function submitAnswer(selectedOption: number) {
    if (!currentQuestion) return;

    setAnswers((prev) => {
      const next = [...prev];
      next[index] = selectedOption;
      return next;
    });
  }

  function goNext() {
    if (index < quizQuestions.length - 1) {
      setIndex((prev) => prev + 1);
    }
  }

  function goPrev() {
    if (index > 0) {
      setIndex((prev) => prev - 1);
    }
  }

  function submitQuizNow() {
    setFinished(true);
  }

  function resetQuiz() {
    setStarted(false);
    setFinished(false);
    setQuizQuestions([]);
    setAnswers([]);
    setIndex(0);
  }

  return (
    <main className="min-h-screen bg-linear-to-b from-slate-50 to-indigo-50 px-4 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-4xl rounded-3xl border border-slate-200 bg-white/90 p-5 shadow-xl backdrop-blur sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          NPTEL Quiz Trainer
        </h1>
        <p className="mt-2 text-sm text-slate-600 sm:text-base">
          Choose weeks, select question order, attempt quiz, and get a final score.
        </p>

        {!started && (
          <section className="mt-8 space-y-8">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Select Weeks</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {Array.from({ length: TOTAL_WEEKS }, (_, i) => i + 1).map((week) => (
                  <label
                    key={week}
                    className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 p-3 text-sm hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={selectedWeeks.includes(week)}
                      onChange={() => toggleWeek(week)}
                    />
                    Week {week}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-lg font-semibold text-slate-900">Question Order</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 p-3 text-sm hover:bg-slate-50">
                  <input
                    type="radio"
                    name="mode"
                    checked={mode === "ordered"}
                    onChange={() => setMode("ordered")}
                  />
                  Ordered by week
                </label>

                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 p-3 text-sm hover:bg-slate-50">
                  <input
                    type="radio"
                    name="mode"
                    checked={mode === "mixed"}
                    onChange={() => setMode("mixed")}
                  />
                  Mixed questions
                </label>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={startQuiz}
                disabled={selectedWeeks.length === 0}
                className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                Start Quiz
              </button>
              <p className="mt-3 text-sm text-slate-500">
                {selectedWeeks.length > 0
                  ? `Selected weeks: ${selectedWeeks.join(", ")}`
                  : "Select at least one week to begin."}
              </p>
            </div>
          </section>
        )}

        {started && !finished && currentQuestion && (
          <section className="mt-8">
            <div className="mb-3 text-sm font-medium text-slate-600">
              Question {index + 1} / {quizQuestions.length} • Week {currentQuestion.week}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-lg font-semibold leading-7 text-slate-900 sm:text-xl">
                {currentQuestion.question}
              </h2>

              <div className="mt-6 grid gap-3">
                {currentQuestion.options.map((option, optionIdx) => (
                  <button
                    key={`${currentQuestion.id}-${optionIdx}`}
                    type="button"
                    onClick={() => submitAnswer(optionIdx)}
                    className={`w-full rounded-xl border px-4 py-3 text-left text-sm text-slate-800 transition ${
                      selectedForCurrent === optionIdx
                        ? "border-indigo-500 bg-indigo-100"
                        : "border-slate-300 bg-slate-50 hover:border-indigo-400 hover:bg-indigo-50"
                    }`}
                  >
                    <span className="mr-2 font-semibold text-indigo-700">
                      {String.fromCharCode(65 + optionIdx)}.
                    </span>
                    {option}
                  </button>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={index === 0}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  disabled={index === quizQuestions.length - 1}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
                <button
                  type="button"
                  onClick={submitQuizNow}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500"
                >
                  Submit Test Now
                </button>
              </div>
            </div>
          </section>
        )}

        {started && finished && (
          <section className="mt-8">
            <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">Quiz Result</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  Correct
                </div>
                <div className="mt-2 text-2xl font-bold text-emerald-800">{stats.correct}</div>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                  Incorrect
                </div>
                <div className="mt-2 text-2xl font-bold text-rose-800">{stats.incorrect}</div>
              </div>

              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                  Unmarked
                </div>
                <div className="mt-2 text-2xl font-bold text-amber-800">{stats.unmarked}</div>
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-sky-700">
                  Score
                </div>
                <div className="mt-2 text-2xl font-bold text-sky-800">{stats.percent}%</div>
              </div>
            </div>

            <p className="mt-4 text-sm text-slate-600">
              Attempted: {stats.attempted} / {stats.total}
            </p>

            <div className="mt-8 space-y-6">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-6">
                <h3 className="text-lg font-semibold text-emerald-900">
                  Correct Questions History ({review.correct.length})
                </h3>
                {review.correct.length === 0 ? (
                  <p className="mt-2 text-sm text-emerald-800">No correct answers in this attempt.</p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {review.correct.map((item) => (
                      <div key={`correct-${item.question.id}-${item.index}`} className="rounded-xl border border-emerald-300 bg-white p-3">
                        <p className="text-sm font-semibold text-slate-900">Q{item.index + 1}. {item.question.question}</p>
                        <p className="mt-2 text-sm text-slate-700">Your answer: {item.question.options[item.selectedIndex]}</p>
                        <p className="mt-1 text-sm text-slate-700">Reason: {item.question.explanation}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:p-6">
                <h3 className="text-lg font-semibold text-rose-900">
                  Wrong Questions History ({review.wrong.length})
                </h3>
                {review.wrong.length === 0 ? (
                  <p className="mt-2 text-sm text-rose-800">No wrong answers in this attempt.</p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {review.wrong.map((item) => (
                      <div key={`wrong-${item.question.id}-${item.index}`} className="rounded-xl border border-rose-300 bg-white p-3">
                        <p className="text-sm font-semibold text-slate-900">Q{item.index + 1}. {item.question.question}</p>
                        <p className="mt-2 text-sm text-slate-700">Your answer: {item.question.options[item.selectedIndex]}</p>
                        <p className="mt-1 text-sm text-slate-700">Correct answer: {item.question.correctAnswer}</p>
                        <p className="mt-1 text-sm text-slate-700">Reason: {item.question.explanation}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-6">
                <h3 className="text-lg font-semibold text-amber-900">
                  Unmarked Questions ({review.unmarked.length})
                </h3>
                {review.unmarked.length === 0 ? (
                  <p className="mt-2 text-sm text-amber-800">You answered all questions.</p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {review.unmarked.map((item) => (
                      <div key={`unmarked-${item.question.id}-${item.index}`} className="rounded-xl border border-amber-300 bg-white p-3">
                        <p className="text-sm font-semibold text-slate-900">Q{item.index + 1}. {item.question.question}</p>
                        <p className="mt-2 text-sm text-slate-700">Correct answer: {item.question.correctAnswer}</p>
                        <p className="mt-1 text-sm text-slate-700">Reason: {item.question.explanation}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={resetQuiz}
              className="mt-6 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Start New Quiz
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
