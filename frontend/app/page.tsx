"use client";

import { useState, useRef } from "react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import { Check, Loader2, Shield, Sword, History, X, Sun, Moon, Sparkles, Download } from "lucide-react";

interface FactCheckResult {
  claim: string;
  verdict: "true" | "false" | "unverified";
  explanation: string;
}

interface DebaterScore {
  logic_score: number;
  rhetoric_score: number;
  evidence_score: number;
  feedback: string;
}

interface RoundScore {
  session_id: string;
  round_number: number;
  pro_score: DebaterScore;
  against_score: DebaterScore;
  winner: "pro" | "against" | "tie";
}

interface DebateRoundResult {
  pro_argument: string;
  against_argument: string;
  fact_checks: FactCheckResult[];
  score: RoundScore;
}

interface StartDebateResponse {
  session_id: string;
  topic: string;
  num_rounds: number;
}

interface DebateHistory {
  id: string;
  topic: string;
  numRounds: number;
  proArgs: string[];
  againstArgs: string[];
  factChecks: { round: number; checks: FactCheckResult[] }[];
  roundScores: RoundScore[];
  overallWinner: {
    winner: "pro" | "against" | "tie";
    tally: Record<string, number>;
  } | null;
  timestamp: Date;
}

function exportDebateToMarkdown(debate: DebateHistory): string {
  let md = `# Debate Topic: ${debate.topic}\n`;
  md += `**Date:** ${debate.timestamp.toLocaleString()}\n`;
  md += `**Rounds:** ${debate.numRounds}\n`;
  md += `**Overall Winner:** ${debate.overallWinner ? debate.overallWinner.winner.toUpperCase() : "N/A"}\n\n`;

  for (let i = 0; i < debate.numRounds; i++) {
    md += `## Round ${i + 1}\n\n`;
    
    if (debate.proArgs[i]) {
      md += `### PRO Argument\n${debate.proArgs[i]}\n\n`;
    }
    
    if (debate.againstArgs[i]) {
      md += `### AGAINST Argument\n${debate.againstArgs[i]}\n\n`;
    }

    const roundFactChecks = debate.factChecks.find((f) => f.round === i + 1)?.checks;
    if (roundFactChecks && roundFactChecks.length > 0) {
      md += `### Fact Checks\n`;
      for (const fc of roundFactChecks) {
        md += `- **Claim:** ${fc.claim}\n`;
        md += `  - **Verdict:** ${fc.verdict.toUpperCase()}\n`;
        md += `  - **Explanation:** ${fc.explanation}\n`;
      }
      md += `\n`;
    }

    const score = debate.roundScores.find((s) => s.round_number === i + 1);
    if (score) {
      md += `### Judge Scores\n`;
      md += `- **PRO:** Logic: ${score.pro_score.logic_score}/10 | Rhetoric: ${score.pro_score.rhetoric_score}/10 | Evidence: ${score.pro_score.evidence_score}/10\n`;
      md += `  - *Judge's Notes:* "${score.pro_score.feedback}"\n`;
      md += `- **AGAINST:** Logic: ${score.against_score.logic_score}/10 | Rhetoric: ${score.against_score.rhetoric_score}/10 | Evidence: ${score.against_score.evidence_score}/10\n`;
      md += `  - *Judge's Notes:* "${score.against_score.feedback}"\n`;
      md += `- **ROUND WINNER:** ${score.winner.toUpperCase()}\n\n`;
    }
  }

  md += `---\n\n`;
  return md;
}

function downloadMarkdown(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

const fadeIn = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: "easeOut" as const },
};

const slideInLeft = {
  initial: { opacity: 0, x: -50 },
  animate: { opacity: 1, x: 0 },
  transition: { duration: 0.6, ease: "easeOut" as const },
};

const slideInRight = {
  initial: { opacity: 0, x: 50 },
  animate: { opacity: 1, x: 0 },
  transition: { duration: 0.6, ease: "easeOut" as const },
};

function AnimatedEllipsis() {
  return (
    <span className="ml-1 inline-flex">
      {[0, 150, 300].map((delay) => (
        <motion.span
          key={delay}
          className="text-zinc-500"
          animate={{ y: [0, -4, 0] }}
          transition={{
            duration: 0.8,
            repeat: Infinity,
            delay: delay / 1000,
            ease: "easeInOut",
          }}
        >
          .
        </motion.span>
      ))}
    </span>
  );
}

function FactCheckCard({ check, lightMode }: { check: FactCheckResult; lightMode?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = check.explanation.length > 120;

  const verdictStyles = {
    true: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    false: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    unverified: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  };

  return (
    <motion.li
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-2xl border p-6 backdrop-blur-sm ${
        lightMode ? "bg-zinc-100 border-zinc-200" : "bg-white/[0.03] border-white/[0.06]"
      }`}
    >
      <div className="mb-2 flex items-start justify-between gap-3">
        <p className={`text-sm font-medium ${lightMode ? "text-zinc-900" : "text-zinc-100"}`}>{check.claim}</p>
        <span
          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${verdictStyles[check.verdict]}`}
        >
          {check.verdict}
        </span>
      </div>
      <p className={`text-sm leading-relaxed ${lightMode ? "text-zinc-600" : "text-zinc-400"}`}>
        {expanded || !isLong ? check.explanation : `${check.explanation.slice(0, 120)}...`}
      </p>
      {isLong && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-2 text-xs font-medium text-purple-400 hover:text-purple-300"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </motion.li>
  );
}

function ScoreBar({
  label,
  value,
  color = "#7c3aed",
  lightMode,
}: {
  label: string;
  value: number;
  color?: string;
  lightMode?: boolean;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className={lightMode ? "text-zinc-700" : "text-zinc-400"}>{label}</span>
        <span className={`font-semibold ${lightMode ? "text-zinc-900" : "text-zinc-100"}`}>{value}/10</span>
      </div>
      <div className={`h-1.5 w-full overflow-hidden rounded-full ${lightMode ? "bg-zinc-200" : "bg-white/[0.05]"}`}>
        <motion.div
          className="h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${value * 10}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          style={{ backgroundColor: color }}
        />
      </div>
    </div>
  );
}

function RoundTimeline({
  numRounds,
  completedRounds,
  activeRound,
  lightMode,
}: {
  numRounds: number;
  completedRounds: number;
  activeRound: number | null;
  lightMode?: boolean;
}) {
  return (
    <div className="flex items-center justify-center gap-2">
      {Array.from({ length: numRounds }, (_, i) => {
        const round = i + 1;
        const isCompleted = round <= completedRounds;
        const isActive = round === activeRound;

        return (
          <div key={round} className="flex items-center">
            <div className="relative flex flex-col items-center">
              <motion.div
                className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-bold ${
                  isCompleted
                    ? "border-purple-500 bg-purple-600 text-white"
                    : isActive
                      ? "border-purple-500 bg-purple-500/20 text-purple-400"
                      : lightMode
                        ? "border-zinc-200 bg-zinc-50 text-zinc-400"
                        : "border-white/10 bg-white/[0.03] text-zinc-600"
                }`}
                animate={
                  isActive
                    ? {
                        boxShadow: [
                          "0 0 0 0 rgba(124, 58, 237, 0.4)",
                          "0 0 0 8px rgba(124, 58, 237, 0)",
                        ],
                      }
                    : {}
                }
                transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut" }}
              >
                {isCompleted ? <Check className="h-4 w-4" /> : round}
              </motion.div>
              <span className="mt-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-600">
                {isCompleted ? "Done" : isActive ? "Active" : "Upcoming"}
              </span>
            </div>
            {round < numRounds && (
              <div
                className={`mx-2 h-0.5 w-8 rounded-full ${
                  isCompleted ? "bg-purple-500/50" : lightMode ? "bg-zinc-200" : "bg-white/10"
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function Home() {
  const [topic, setTopic] = useState("");
  const [numRounds, setNumRounds] = useState(1);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proArgs, setProArgs] = useState<string[]>([]);
  const [againstArgs, setAgainstArgs] = useState<string[]>([]);
  const [factChecks, setFactChecks] = useState<{ round: number; checks: FactCheckResult[] }[]>([]);
  const [roundScores, setRoundScores] = useState<RoundScore[]>([]);
  const [overallWinner, setOverallWinner] = useState<{
    winner: "pro" | "against" | "tie";
    tally: Record<string, number>;
  } | null>(null);
  const [debateHistory, setDebateHistory] = useState<DebateHistory[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedDebate, setSelectedDebate] = useState<DebateHistory | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [lightMode, setLightMode] = useState(false);

  const handleDownloadSingle = (debate: DebateHistory) => {
    const content = exportDebateToMarkdown(debate);
    downloadMarkdown(`debate_${debate.topic.replace(/\s+/g, '_').substring(0, 30)}.md`, content);
  };

  const handleDownloadAll = () => {
    let content = "# All Debates History\n\n";
    debateHistory.forEach(debate => {
      content += exportDebateToMarkdown(debate);
    });
    downloadMarkdown(`all_debates_history.md`, content);
  };

  const wsRef = useRef<WebSocket | null>(null);
  const proArgsRef = useRef<string[]>([]);
  const againstArgsRef = useRef<string[]>([]);
  const factChecksRef = useRef<{ round: number; checks: FactCheckResult[] }[]>([]);
  const roundScoresRef = useRef<RoundScore[]>([]);
  const overallWinnerRef = useRef<{
    winner: "pro" | "against" | "tie";
    tally: Record<string, number>;
  } | null>(null);

  const completedRounds = proArgs.length;
  const activeRound = isRunning
    ? Math.min(completedRounds + 1, numRounds)
    : null;

  const startDebate = async () => {
    if (!topic.trim()) {
      setError("Please enter a topic.");
      return;
    }

    setIsRunning(true);
    setError(null);
    setProArgs([]);
    proArgsRef.current = [];
    setAgainstArgs([]);
    againstArgsRef.current = [];
    setFactChecks([]);
    factChecksRef.current = [];
    setRoundScores([]);
    roundScoresRef.current = [];
    setOverallWinner(null);
    overallWinnerRef.current = null;

    try {
      const startRes = await fetch("http://localhost:8000/debate/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, num_rounds: numRounds }),
      });

      if (!startRes.ok) throw new Error("Failed to start debate");
      const { session_id } = await startRes.json();

      const ws = new WebSocket(
        `ws://localhost:8000/debate/ws/${session_id}`
      );
      wsRef.current = ws;

      const saveToHistory = () => {
        const debate: DebateHistory = {
          id: session_id,
          topic,
          numRounds,
          proArgs: proArgsRef.current,
          againstArgs: againstArgsRef.current,
          factChecks: factChecksRef.current,
          roundScores: roundScoresRef.current,
          overallWinner: overallWinnerRef.current,
          timestamp: new Date(),
        };
        setDebateHistory((prev) => [debate, ...prev]);
      };

      ws.onopen = () => {
        ws.send(JSON.stringify({ topic, num_rounds: numRounds }));
      };

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);

        if (msg.type === "pro_chunk") {
          setProArgs((prev) => {
            const updated = [...prev];
            const roundIndex = msg.round - 1;
            if (!updated[roundIndex]) updated[roundIndex] = "";
            updated[roundIndex] += msg.content;
            proArgsRef.current = updated;
            return updated;
          });
        }

        if (msg.type === "against_chunk") {
          setAgainstArgs((prev) => {
            const updated = [...prev];
            const roundIndex = msg.round - 1;
            if (!updated[roundIndex]) updated[roundIndex] = "";
            updated[roundIndex] += msg.content;
            againstArgsRef.current = updated;
            return updated;
          });
        }

        if (msg.type === "fact_checks") {
          setFactChecks((prev) => {
            const updated = [...prev, { round: msg.round, checks: msg.data }];
            factChecksRef.current = updated;
            return updated;
          });
        }

        if (msg.type === "scores") {
          setRoundScores((prev) => {
            const updated = [...prev, msg.data];
            roundScoresRef.current = updated;
            return updated;
          });
        }

        if (msg.type === "overall_winner") {
          const winner = { winner: msg.winner, tally: msg.tally };
          setOverallWinner(winner);
          overallWinnerRef.current = winner;
        }

        if (msg.type === "debate_complete") {
          saveToHistory();
          setIsRunning(false);
          ws.close();
        }

        if (msg.type === "error") {
          setError(msg.message);
          setIsRunning(false);
          ws.close();
        }
      };

      ws.onerror = () => {
        setError("WebSocket connection failed.");
        setIsRunning(false);
      };

      ws.onclose = () => {
        setIsRunning(false);
      };

    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
      setIsRunning(false);
    }
  };

  const cancelDebate = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsRunning(false);
  };

  const suggestTopics = async () => {
    setIsSuggesting(true);
    try {
      const res = await fetch("http://localhost:8000/suggest-topics");
      const data = await res.json();
      setSuggestions(data.topics);
    } catch {
      setSuggestions([]);
    } finally {
      setIsSuggesting(false);
    }
  };

  return (
    <div
      className={`relative min-h-screen overflow-x-hidden px-4 py-8 sm:px-6 lg:px-8 ${
        lightMode ? "bg-zinc-100 text-zinc-900" : "bg-[#050816] text-zinc-100"
      }`}
      style={{
        backgroundImage: lightMode
          ? "linear-gradient(rgba(0,0,0,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.04) 1px, transparent 1px)"
          : "linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
        backgroundSize: "40px 40px",
      }}
    >
      <div className="fixed right-4 top-4 z-50 flex gap-2">
        <button
          onClick={() => setLightMode(!lightMode)}
          className={`flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-sm transition-all ${
            lightMode
              ? "border border-zinc-300 bg-white text-zinc-600 hover:text-zinc-900"
              : "border border-white/[0.12] bg-white/[0.08] text-zinc-400 hover:text-white"
          }`}
        >
          {lightMode ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className={`flex h-9 items-center gap-2 rounded-full px-3 text-xs font-medium backdrop-blur-sm transition-all ${
            lightMode
              ? "border border-zinc-300 bg-white text-zinc-600 hover:text-zinc-900"
              : "border border-white/[0.12] bg-white/[0.08] text-zinc-400 hover:text-white"
          }`}
        >
          <History className="h-4 w-4" />
          History {debateHistory.length > 0 && `(${debateHistory.length})`}
        </button>
      </div>

      <div
        className="pointer-events-none fixed left-0 top-0 h-[500px] w-[500px] -translate-x-1/3 -translate-y-1/3 rounded-full blur-[120px]"
        style={{ background: "rgba(124, 58, 237, 0.08)", zIndex: 0 }}
      />
      <div
        className="pointer-events-none fixed bottom-0 right-0 h-[600px] w-[600px] translate-x-1/4 translate-y-1/4 rounded-full blur-[120px]"
        style={{ background: "rgba(59, 130, 246, 0.08)", zIndex: 0 }}
      />

      <main className="relative z-10 mx-auto max-w-6xl space-y-8 pb-16">
        <motion.section
          className="mb-8 flex flex-col items-center pt-8 text-center"
          initial={fadeIn.initial}
          animate={fadeIn.animate}
          transition={fadeIn.transition}
        >
          <div className={`flex items-center gap-2 rounded-full border px-3 py-1 backdrop-blur-md ${lightMode ? "border-zinc-300 bg-white shadow-sm" : "border-white/[0.08] bg-white/[0.03]"}`}>
            <motion.span
              className="h-2 w-2 rounded-full bg-emerald-400"
              animate={{ scale: [1, 1.4, 1], opacity: [1, 0.6, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-400">
              System Ready
            </span>
          </div>

          <h1 className="mt-5 text-5xl font-extrabold tracking-tight sm:text-6xl">
            <span className={lightMode ? "text-zinc-900" : "text-white"}>Debate Arena </span>
            <span className="bg-gradient-to-r from-purple-400 to-purple-600 bg-clip-text text-transparent">
              AI
            </span>
          </h1>
          <p className="mt-2 text-zinc-500">Where Intelligence Battles Intelligence</p>

          <div className={`mt-10 w-full max-w-2xl rounded-2xl p-8 ${
            lightMode ? "border border-zinc-200 bg-white shadow-md" : "border border-white/[0.08] bg-white/[0.03]"
          }`} style={{ backdropFilter: "blur(12px)" }}>
              <div className="space-y-5">
                <div>
                  <label htmlFor="topic" className="mb-1.5 block text-left text-sm font-medium text-zinc-400">
                    Debate Topic
                  </label>
                  <input
                    id="topic"
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Enter a topic..."
                    disabled={isRunning}
                    className={`w-full rounded-xl border px-4 py-3 text-base outline-none ring-purple-500/20 transition-all focus:border-purple-500/40 focus:ring-2 disabled:opacity-60 ${
                      lightMode
                        ? "bg-zinc-100 text-zinc-900 border-zinc-300 placeholder-zinc-400"
                        : "bg-white/[0.05] text-white border-white/[0.12] placeholder-zinc-500"
                    }`}
                  />
                  <div className="mt-3">
                    <button
                      onClick={suggestTopics}
                      disabled={isRunning || isSuggesting}
                      className="flex items-center gap-1.5 text-sm font-medium text-purple-400 hover:text-purple-300 disabled:opacity-50 transition-all"
                    >
                      {isSuggesting
                        ? <Loader2 className="h-3 w-3 animate-spin" />
                        : <Sparkles className="h-3 w-3" />}
                      {isSuggesting ? "Generating..." : "Suggest topics"}
                    </button>
                    {suggestions.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {suggestions.map((s, i) => (
                          <button
                            key={i}
                            onClick={() => { setTopic(s); setSuggestions([]); }}
                            disabled={isRunning}
                            className="rounded-full border border-purple-500/30 bg-purple-500/10 px-4 py-1.5 text-sm text-purple-300 hover:bg-purple-500/20 transition-all"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-left text-sm font-medium text-zinc-400">
                    Rounds
                  </label>
                  <div className="flex gap-2">
                    {[1, 2, 3].map((n) => (
                      <button
                        key={n}
                        onClick={() => setNumRounds(n)}
                        disabled={isRunning}
                        className={`h-10 w-10 rounded-full border text-sm font-semibold transition-all ${
                          numRounds === n
                            ? "border-purple-500 bg-gradient-to-r from-purple-600 to-purple-500 text-white shadow-[0_0_18px_rgba(124,58,237,0.35)]"
                            : `${lightMode ? "border-zinc-300 bg-zinc-100 text-zinc-700 hover:text-purple-500" : "border-white/[0.15] bg-white/[0.08] text-white hover:text-white"} hover:border-purple-500/40`
                        } disabled:opacity-60`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <motion.button
                  onClick={startDebate}
                  disabled={isRunning}
                  whileHover={!isRunning ? { scale: 1.02 } : undefined}
                  whileTap={!isRunning ? { scale: 0.98 } : undefined}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-6 py-4 text-lg font-bold text-white shadow-lg shadow-purple-900/25 transition-all disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isRunning && <Loader2 className="h-5 w-5 animate-spin" />}
                  Start Debate
                </motion.button>

                {isRunning && (
                  <motion.button
                    onClick={cancelDebate}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-6 py-4 text-lg font-bold text-rose-400 transition-all hover:bg-rose-500/20"
                  >
                    Stop Debate
                  </motion.button>
                )}
              </div>

              {error && (
                <motion.p
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-2 text-sm text-rose-300"
                >
                  {error}
                </motion.p>
              )}
            </div>
          </motion.section>

        {numRounds > 1 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={`rounded-2xl border p-6 backdrop-blur-sm ${
              lightMode ? "border-zinc-200 bg-white shadow-sm" : "border-white/[0.06] bg-white/[0.03]"
            }`}
          >
            <RoundTimeline
              numRounds={numRounds}
              completedRounds={roundScores.length}
              activeRound={isRunning ? roundScores.length + 1 : null}
              lightMode={lightMode}
            />
          </motion.div>
        )}

        <section className="relative mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="absolute left-1/2 top-4 z-20 hidden -translate-x-1/2 md:block">
            <motion.span
              className={`flex h-12 w-12 items-center justify-center rounded-full border border-purple-500 text-sm font-bold text-purple-500 shadow-[0_0_24px_rgba(124,58,237,0.35)] ${
                lightMode ? "bg-white" : "bg-[#050816]"
              }`}
              animate={{ opacity: [0.7, 1, 0.7] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            >
              VS
            </motion.span>
          </div>

          <motion.div
            initial={slideInLeft.initial}
            animate={slideInLeft.animate}
            transition={slideInLeft.transition}
            className={`relative rounded-2xl border p-6 backdrop-blur-sm ${
              lightMode ? "border-zinc-200 bg-white shadow-sm" : "border-white/[0.06] bg-white/[0.03]"
            }`}
            style={{
              borderLeft: "2px solid #3b82f6",
              boxShadow: "inset -200px 0 200px rgba(59, 130, 246, 0.03)",
            }}
          >
            <div className="mb-5 flex items-center gap-2">
              <Sword className="h-5 w-5 text-[#3b82f6]" />
              <h2 className="text-lg font-bold tracking-wider text-[#3b82f6]">PRO</h2>
            </div>
            <div className="space-y-6">
              {proArgs.map((arg, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-xl p-6 ${lightMode ? "bg-blue-100/60 border border-blue-100" : "bg-blue-500/[0.07]"}`}
                >
                  <span className="mb-2 inline-block rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-bold text-blue-400">
                    Round {index + 1}
                  </span>
                  <div className={`prose prose-sm max-w-none ${lightMode ? "prose-zinc" : "prose-invert"}`}>
                    <ReactMarkdown
                      components={{
                        p: ({ children }) => (
                          <p className={`m-0 text-sm leading-relaxed ${lightMode ? "text-zinc-700" : "text-zinc-200"}`}>{children}</p>
                        ),
                        strong: ({ children }) => (
                          <strong className={`font-semibold ${lightMode ? "text-zinc-900" : "text-zinc-100"}`}>{children}</strong>
                        ),
                        em: ({ children }) => <em className={`italic ${lightMode ? "text-zinc-600" : "text-zinc-300"}`}>{children}</em>,
                      }}
                    >
                      {arg}
                    </ReactMarkdown>
                  </div>
                </motion.div>
              ))}
              {isRunning && (
                <div className="flex flex-col items-center justify-center gap-2 py-10 text-zinc-500">
                  <Loader2 className="h-7 w-7 animate-spin text-blue-500" />
                  <p className="text-sm">
                    Generating argument
                    <AnimatedEllipsis />
                  </p>
                </div>
              )}
            </div>
          </motion.div>

          <motion.div
            initial={slideInRight.initial}
            animate={slideInRight.animate}
            transition={slideInRight.transition}
            className={`relative rounded-2xl border p-6 backdrop-blur-sm ${
              lightMode ? "border-zinc-200 bg-white shadow-sm" : "border-white/[0.06] bg-white/[0.03]"
            }`}
            style={{
              borderLeft: "2px solid #ef4444",
              boxShadow: "inset -200px 0 200px rgba(239, 68, 68, 0.03)",
            }}
          >
            <div className="mb-5 flex items-center gap-2">
              <Shield className="h-5 w-5 text-[#ef4444]" />
              <h2 className="text-lg font-bold tracking-wider text-[#ef4444]">AGAINST</h2>
            </div>
            <div className="space-y-6">
              {againstArgs.map((arg, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-xl p-6 ${lightMode ? "bg-red-100/60 border border-red-100" : "bg-red-500/[0.07]"}`}
                >
                  <span className="mb-2 inline-block rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-bold text-rose-400">
                    Round {index + 1}
                  </span>
                  <div className={`prose prose-sm max-w-none ${lightMode ? "prose-zinc" : "prose-invert"}`}>
                    <ReactMarkdown
                      components={{
                        p: ({ children }) => (
                          <p className={`m-0 text-sm leading-relaxed ${lightMode ? "text-zinc-700" : "text-zinc-200"}`}>{children}</p>
                        ),
                        strong: ({ children }) => (
                          <strong className={`font-semibold ${lightMode ? "text-zinc-900" : "text-zinc-100"}`}>{children}</strong>
                        ),
                        em: ({ children }) => <em className={`italic ${lightMode ? "text-zinc-600" : "text-zinc-300"}`}>{children}</em>,
                      }}
                    >
                      {arg}
                    </ReactMarkdown>
                  </div>
                </motion.div>
              ))}
              {isRunning && (
                <div className="flex flex-col items-center justify-center gap-2 py-10 text-zinc-500">
                  <Loader2 className="h-7 w-7 animate-spin text-red-500" />
                  <p className="text-sm">
                    Generating argument
                    <AnimatedEllipsis />
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className={`relative rounded-2xl border p-6 backdrop-blur-sm ${
            lightMode ? "border-zinc-200 bg-white shadow-sm" : "border-white/[0.06] bg-white/[0.03]"
          }`}>
            {isRunning && (
              <motion.div
                className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-purple-500 to-transparent"
                animate={{ top: ["0%", "100%"] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
              />
            )}
            <h2 className={`mb-4 text-xl font-bold ${lightMode ? "text-zinc-900" : "text-zinc-100"}`}>
              <span className="mr-2">⚡</span>Fact Verification Engine
            </h2>
            {factChecks.length > 0 ? (
              <ul
                className="space-y-4 overflow-y-auto pr-2"
                style={{
                  maxHeight: "400px",
                  scrollbarWidth: "thin",
                  scrollbarColor: "rgba(124, 58, 237, 0.35) rgba(255, 255, 255, 0.05)",
                }}
              >
                {factChecks.map((group, groupIndex) => (
                  <li key={groupIndex}>
                    <div className="mb-2 flex items-center gap-2">
                      <div className={`h-px flex-1 ${lightMode ? "bg-zinc-200" : "bg-white/[0.06]"}`} />
                      <span className={`text-[10px] font-bold uppercase tracking-widest ${lightMode ? "text-zinc-400" : "text-zinc-500"}`}>
                        Round {group.round}
                      </span>
                      <div className={`h-px flex-1 ${lightMode ? "bg-zinc-200" : "bg-white/[0.06]"}`} />
                    </div>
                    <ul className="space-y-3">
                      {group.checks.map((check, checkIndex) => (
                        <FactCheckCard key={checkIndex} check={check} lightMode={lightMode} />
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={`text-sm ${lightMode ? "text-zinc-500" : "text-zinc-600"}`}>No fact checks yet.</p>
            )}
          </div>

          {roundScores.length > 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className={`rounded-2xl border p-6 backdrop-blur-sm ${
                lightMode ? "border-zinc-200 bg-white shadow-sm" : "border-white/[0.06] bg-white/[0.03]"
              }`}
            >
              <h2 className={`mb-5 text-xl font-bold ${lightMode ? "text-zinc-900" : "text-zinc-100"}`}>
                <span className="mr-2">🏛</span>Round {roundScores[roundScores.length - 1].round_number} Verdict
              </h2>
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 flex flex-col">
                    <h3 className={`mb-3 text-sm font-bold ${lightMode ? "text-blue-600" : "text-blue-400"}`}>PRO</h3>
                    <div className="space-y-2 mb-4">
                      <ScoreBar label="Logic" value={roundScores[roundScores.length - 1].pro_score.logic_score} color="#3b82f6" lightMode={lightMode} />
                      <ScoreBar label="Rhetoric" value={roundScores[roundScores.length - 1].pro_score.rhetoric_score} color="#3b82f6" lightMode={lightMode} />
                      <ScoreBar label="Evidence" value={roundScores[roundScores.length - 1].pro_score.evidence_score} color={roundScores[roundScores.length - 1].pro_score.evidence_score <= 5 ? "#ef4444" : "#3b82f6"} lightMode={lightMode} />
                    </div>
                    <div className="mt-auto pt-3 border-t border-blue-500/20">
                      <span className={`mb-2 block text-[10px] font-bold uppercase tracking-widest ${lightMode ? "text-blue-500" : "text-blue-400/70"}`}>Judge's Notes</span>
                      <blockquote className={`border-l-2 pl-3 italic ${lightMode ? "border-blue-400 text-blue-700" : "border-blue-500 text-blue-300"}`}>
                        <p className="text-xs leading-relaxed">&ldquo;{roundScores[roundScores.length - 1].pro_score.feedback}&rdquo;</p>
                      </blockquote>
                    </div>
                  </div>
                  <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 flex flex-col">
                    <h3 className={`mb-3 text-sm font-bold ${lightMode ? "text-rose-600" : "text-rose-400"}`}>AGAINST</h3>
                    <div className="space-y-2 mb-4">
                      <ScoreBar label="Logic" value={roundScores[roundScores.length - 1].against_score.logic_score} color="#ef4444" lightMode={lightMode} />
                      <ScoreBar label="Rhetoric" value={roundScores[roundScores.length - 1].against_score.rhetoric_score} color="#ef4444" lightMode={lightMode} />
                      <ScoreBar label="Evidence" value={roundScores[roundScores.length - 1].against_score.evidence_score} color={roundScores[roundScores.length - 1].against_score.evidence_score <= 5 ? "#ef4444" : "#ef4444"} lightMode={lightMode} />
                    </div>
                    <div className="mt-auto pt-3 border-t border-rose-500/20">
                      <span className={`mb-2 block text-[10px] font-bold uppercase tracking-widest ${lightMode ? "text-rose-500" : "text-rose-400/70"}`}>Judge's Notes</span>
                      <blockquote className={`border-l-2 pl-3 italic ${lightMode ? "border-rose-400 text-rose-700" : "border-rose-500 text-rose-300"}`}>
                        <p className="text-xs leading-relaxed">&ldquo;{roundScores[roundScores.length - 1].against_score.feedback}&rdquo;</p>
                      </blockquote>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-3 pt-2">
                  <span className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
                    Winner
                  </span>
                  <span
                    className={`rounded-full px-6 py-2 text-base font-bold capitalize ${
                      roundScores[roundScores.length - 1].winner === "pro"
                        ? "bg-blue-500/15 text-blue-400"
                        : roundScores[roundScores.length - 1].winner === "against"
                          ? "bg-rose-500/15 text-rose-400"
                          : "bg-emerald-500/15 text-emerald-400"
                    }`}
                    style={{
                      boxShadow:
                        roundScores[roundScores.length - 1].winner === "pro"
                          ? "0 0 24px rgba(59,130,246,0.22)"
                          : roundScores[roundScores.length - 1].winner === "against"
                            ? "0 0 24px rgba(239,68,68,0.22)"
                            : "0 0 24px rgba(52,211,153,0.22)",
                    }}
                  >
                    {roundScores[roundScores.length - 1].winner}
                  </span>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className={`rounded-2xl border p-6 backdrop-blur-sm ${
              lightMode ? "border-zinc-200 bg-white shadow-sm" : "border-white/[0.06] bg-white/[0.03]"
            }`}>
              <h2 className={`mb-5 text-xl font-bold ${lightMode ? "text-zinc-900" : "text-zinc-100"}`}>
                <span className="mr-2">🏛</span>Round Verdict
              </h2>
              <p className={`text-sm ${lightMode ? "text-zinc-500" : "text-zinc-600"}`}>No scores yet.</p>
            </div>
          )}
        </section>

        {roundScores.length > 0 && (
          <div className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
              Round Results
            </p>
            {roundScores.map((score, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className={`rounded-2xl border p-6 backdrop-blur-sm ${
                  lightMode ? "border-zinc-200 bg-white shadow-sm" : "border-white/[0.06] bg-white/[0.03]"
                }`}
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className={`text-sm font-bold uppercase tracking-wider ${lightMode ? "text-zinc-600" : "text-zinc-400"}`}>
                    Round {score.round_number}
                  </span>
                  <span
                    className={`rounded-full px-4 py-1 text-sm font-bold capitalize ${
                      score.winner === "pro"
                        ? "bg-blue-500/15 text-blue-400"
                        : score.winner === "against"
                        ? "bg-rose-500/15 text-rose-400"
                        : "bg-emerald-500/15 text-emerald-400"
                    }`}
                    style={{
                      boxShadow:
                        score.winner === "pro"
                          ? "0 0 16px rgba(59,130,246,0.2)"
                          : score.winner === "against"
                          ? "0 0 16px rgba(239,68,68,0.2)"
                          : "0 0 16px rgba(52,211,153,0.2)",
                    }}
                  >
                    Winner: {score.winner}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl border border-blue-500/10 bg-blue-500/5 p-3 flex flex-col">
                    <span className={`mb-2 block text-xs font-bold ${lightMode ? "text-blue-600" : "text-blue-400"}`}>PRO</span>
                    <div className="space-y-2 mb-3">
                      <ScoreBar label="Logic" value={score.pro_score.logic_score} color="#3b82f6" lightMode={lightMode} />
                      <ScoreBar label="Rhetoric" value={score.pro_score.rhetoric_score} color="#3b82f6" lightMode={lightMode} />
                      <ScoreBar label="Evidence" value={score.pro_score.evidence_score} color={score.pro_score.evidence_score <= 5 ? "#ef4444" : "#3b82f6"} lightMode={lightMode} />
                    </div>
                    <div className="mt-auto pt-3 border-t border-blue-500/20">
                      <span className={`mb-1.5 block text-[9px] font-bold uppercase tracking-widest ${lightMode ? "text-blue-500" : "text-blue-400/70"}`}>Judge's Notes</span>
                      <p className={`text-[11px] italic leading-relaxed ${lightMode ? "text-blue-700" : "text-blue-300/80"}`}>&ldquo;{score.pro_score.feedback}&rdquo;</p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-rose-500/10 bg-rose-500/5 p-3 flex flex-col">
                    <span className={`mb-2 block text-xs font-bold ${lightMode ? "text-rose-600" : "text-rose-400"}`}>AGAINST</span>
                    <div className="space-y-2 mb-3">
                      <ScoreBar label="Logic" value={score.against_score.logic_score} color="#ef4444" lightMode={lightMode} />
                      <ScoreBar label="Rhetoric" value={score.against_score.rhetoric_score} color="#ef4444" lightMode={lightMode} />
                      <ScoreBar label="Evidence" value={score.against_score.evidence_score} color={score.against_score.evidence_score <= 5 ? "#ef4444" : "#ef4444"} lightMode={lightMode} />
                    </div>
                    <div className="mt-auto pt-3 border-t border-rose-500/20">
                      <span className={`mb-1.5 block text-[9px] font-bold uppercase tracking-widest ${lightMode ? "text-rose-500" : "text-rose-400/70"}`}>Judge's Notes</span>
                      <p className={`text-[11px] italic leading-relaxed ${lightMode ? "text-rose-700" : "text-rose-300/80"}`}>&ldquo;{score.against_score.feedback}&rdquo;</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {overallWinner && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className={`rounded-2xl border p-10 text-center backdrop-blur-sm ${
              lightMode ? "border-zinc-200 bg-white shadow-sm" : "border-white/[0.06] bg-white/[0.03]"
            }`}
          >
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-zinc-500">
              Grand Champion
            </p>
            <h2
              className={`text-5xl font-extrabold capitalize ${
                overallWinner.winner === "pro"
                  ? "text-blue-400"
                  : overallWinner.winner === "against"
                  ? "text-rose-400"
                  : "text-emerald-400"
              }`}
              style={{
                textShadow:
                  overallWinner.winner === "pro"
                    ? "0 0 40px rgba(59,130,246,0.5)"
                    : overallWinner.winner === "against"
                    ? "0 0 40px rgba(239,68,68,0.5)"
                    : "0 0 40px rgba(52,211,153,0.5)",
              }}
            >
              🏆 {overallWinner.winner}
            </h2>
            <div className="mt-4 flex justify-center gap-6 text-sm text-zinc-500">
              <span>Pro wins: {overallWinner.tally.pro || 0}</span>
              <span>Against wins: {overallWinner.tally.against || 0}</span>
              <span>Ties: {overallWinner.tally.tie || 0}</span>
            </div>
          </motion.div>
        )}

        {overallWinner && debateHistory.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2, ease: "easeOut" }}
            className={`mt-6 rounded-2xl border p-6 flex flex-col items-center justify-center backdrop-blur-sm ${
              lightMode ? "border-zinc-200 bg-white shadow-sm" : "border-white/[0.06] bg-white/[0.03]"
            }`}
          >
            <h3 className={`mb-4 text-xs font-bold uppercase tracking-widest ${lightMode ? "text-zinc-500" : "text-zinc-500"}`}>
              Export Results
            </h3>
            <button
              onClick={() => handleDownloadSingle(debateHistory[0])}
              className={`flex items-center justify-center gap-2 rounded-full px-8 py-3 text-sm font-bold shadow-lg transition-all ${
                lightMode
                  ? "bg-purple-600 text-white hover:bg-purple-700 hover:shadow-purple-500/30"
                  : "bg-white text-black hover:bg-zinc-200 hover:shadow-white/20"
              }`}
            >
              <Download className="h-4 w-4" />
              Download Full Debate Log
            </button>
          </motion.div>
        )}
      </main>

      <motion.div
        initial={{ x: "-100%" }}
        animate={{ x: sidebarOpen ? "0%" : "-100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
        className={`fixed left-0 top-0 z-40 h-full w-72 border-r backdrop-blur-xl ${
          lightMode ? "border-zinc-200 bg-white" : "border-white/[0.08] bg-[#0a0a18]"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/[0.06] p-4">
          <div className="flex items-center gap-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">
              History
            </h2>
            {debateHistory.length > 0 && (
              <button onClick={handleDownloadAll} className={`flex items-center gap-1 rounded px-2 py-1 text-[10px] font-bold transition-colors ${lightMode ? "bg-zinc-200 text-zinc-700 hover:bg-zinc-300 hover:text-zinc-900" : "bg-white/[0.05] text-zinc-300 hover:bg-white/[0.1] hover:text-white"}`}>
                <Download className="h-3 w-3" /> Export
              </button>
            )}
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className={`transition-colors ${lightMode ? "text-zinc-400 hover:text-zinc-900" : "text-zinc-500 hover:text-white"}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto h-[calc(100%-56px)] p-3 space-y-2">
          {debateHistory.length === 0 ? (
            <p className="text-center text-xs text-zinc-600 mt-8">
              No debates yet. Complete a debate to see it here.
            </p>
          ) : (
            debateHistory.map((debate) => (
              <button
                key={debate.id}
                onClick={() => { setSelectedDebate(debate); setSidebarOpen(false); }}
                className={`w-full rounded-xl border p-3 text-left transition-all ${
                  lightMode ? "border-zinc-200 bg-zinc-50 hover:bg-zinc-100" : "border-white/[0.06] bg-white/[0.03] hover:bg-white/[0.06]"
                }`}
              >
                <p className={`text-sm font-medium line-clamp-2 ${lightMode ? "text-zinc-800" : "text-zinc-200"}`}>
                  {debate.topic}
                </p>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className={`text-xs font-bold capitalize ${
                    debate.overallWinner?.winner === "pro" ? "text-blue-400"
                    : debate.overallWinner?.winner === "against" ? "text-rose-400"
                    : "text-emerald-400"
                  }`}>
                    {debate.overallWinner ? `🏆 ${debate.overallWinner.winner}` : `${debate.numRounds} round${debate.numRounds > 1 ? "s" : ""}`}
                  </span>
                  <span className="text-[10px] text-zinc-600">
                    {debate.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </motion.div>

      {selectedDebate && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-8 backdrop-blur-sm"
          onClick={() => setSelectedDebate(null)}
        >
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className={`relative w-full max-w-4xl rounded-2xl border p-6 ${
              lightMode ? "border-zinc-200 bg-white shadow-xl" : "border-white/[0.08] bg-[#0a0a18]"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-purple-400">
                  Debate Review
                </p>
                <h2 className={`mt-1 text-2xl font-bold ${lightMode ? "text-zinc-900" : "text-white"}`}>
                  {selectedDebate.topic}
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  {selectedDebate.numRounds} round{selectedDebate.numRounds > 1 ? "s" : ""} · {selectedDebate.timestamp.toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => handleDownloadSingle(selectedDebate)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${lightMode ? "bg-zinc-200 text-zinc-700 hover:bg-zinc-300 hover:text-zinc-900" : "bg-white/[0.05] text-zinc-300 hover:bg-white/[0.1] hover:text-white"}`}
                >
                  <Download className="h-4 w-4" /> Download
                </button>
                <button
                  onClick={() => setSelectedDebate(null)}
                  className={`transition-colors ${lightMode ? "text-zinc-400 hover:text-zinc-900" : "text-zinc-500 hover:text-white"}`}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 mb-6">
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/[0.05] p-4">
                <h3 className="mb-3 text-sm font-bold text-blue-400">PRO</h3>
                {selectedDebate.proArgs.map((arg, i) => (
                  <div key={i} className="mb-3">
                    <span className="text-xs font-bold text-blue-400/60">Round {i + 1}</span>
                    <p className={`mt-1 text-sm leading-relaxed ${lightMode ? "text-zinc-700" : "text-zinc-300"}`}>{arg}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.05] p-4">
                <h3 className="mb-3 text-sm font-bold text-rose-400">AGAINST</h3>
                {selectedDebate.againstArgs.map((arg, i) => (
                  <div key={i} className="mb-3">
                    <span className="text-xs font-bold text-rose-400/60">Round {i + 1}</span>
                    <p className={`mt-1 text-sm leading-relaxed ${lightMode ? "text-zinc-700" : "text-zinc-300"}`}>{arg}</p>
                  </div>
                ))}
              </div>
            </div>

            {selectedDebate.roundScores.length > 0 && (
              <div className="mb-6 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">Round Scores</p>
                {selectedDebate.roundScores.map((score, i) => (
                  <div key={i} className={`rounded-xl border p-4 ${lightMode ? "border-zinc-200 bg-zinc-50" : "border-white/[0.06] bg-white/[0.03]"}`}>
                    <div className="mb-2 flex items-center justify-between">
                      <span className={`text-xs font-bold ${lightMode ? "text-zinc-600" : "text-zinc-400"}`}>Round {score.round_number}</span>
                      <span className={`text-xs font-bold capitalize ${
                        score.winner === "pro" ? "text-blue-400"
                        : score.winner === "against" ? "text-rose-400"
                        : "text-emerald-400"
                      }`}>Winner: {score.winner}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div className="rounded border border-blue-500/20 bg-blue-500/5 p-2 flex flex-col">
                        <span className={`mb-1 block text-center font-bold ${lightMode ? "text-blue-600" : "text-blue-400"}`}>PRO</span>
                        <div className="flex justify-between px-1"><span className={`font-medium ${lightMode ? "text-zinc-600" : "text-zinc-500"}`}>Logic</span><span className={`font-bold ${lightMode ? "text-zinc-800" : "text-zinc-200"}`}>{score.pro_score.logic_score}/10</span></div>
                        <div className="flex justify-between px-1"><span className={`font-medium ${lightMode ? "text-zinc-600" : "text-zinc-500"}`}>Rhetoric</span><span className={`font-bold ${lightMode ? "text-zinc-800" : "text-zinc-200"}`}>{score.pro_score.rhetoric_score}/10</span></div>
                        <div className="flex justify-between px-1"><span className={`font-medium ${lightMode ? "text-zinc-600" : "text-zinc-500"}`}>Evidence</span><span className={`font-bold ${lightMode ? "text-zinc-800" : "text-zinc-200"}`}>{score.pro_score.evidence_score}/10</span></div>
                        <div className="mt-2 pt-2 border-t border-blue-500/20">
                          <span className={`mb-1 block text-[8px] font-bold uppercase tracking-widest ${lightMode ? "text-blue-500" : "text-blue-400/70"}`}>Judge's Notes</span>
                          <p className={`text-[10px] italic leading-tight ${lightMode ? "text-blue-700" : "text-blue-400/60"}`}>&ldquo;{score.pro_score.feedback}&rdquo;</p>
                        </div>
                      </div>
                      <div className="rounded border border-rose-500/20 bg-rose-500/5 p-2 flex flex-col">
                        <span className={`mb-1 block text-center font-bold ${lightMode ? "text-rose-600" : "text-rose-400"}`}>AGAINST</span>
                        <div className="flex justify-between px-1"><span className={`font-medium ${lightMode ? "text-zinc-600" : "text-zinc-500"}`}>Logic</span><span className={`font-bold ${lightMode ? "text-zinc-800" : "text-zinc-200"}`}>{score.against_score.logic_score}/10</span></div>
                        <div className="flex justify-between px-1"><span className={`font-medium ${lightMode ? "text-zinc-600" : "text-zinc-500"}`}>Rhetoric</span><span className={`font-bold ${lightMode ? "text-zinc-800" : "text-zinc-200"}`}>{score.against_score.rhetoric_score}/10</span></div>
                        <div className="flex justify-between px-1"><span className={`font-medium ${lightMode ? "text-zinc-600" : "text-zinc-500"}`}>Evidence</span><span className={`font-bold ${lightMode ? "text-zinc-800" : "text-zinc-200"}`}>{score.against_score.evidence_score}/10</span></div>
                        <div className="mt-2 pt-2 border-t border-rose-500/20">
                          <span className={`mb-1 block text-[8px] font-bold uppercase tracking-widest ${lightMode ? "text-rose-500" : "text-rose-400/70"}`}>Judge's Notes</span>
                          <p className={`text-[10px] italic leading-tight ${lightMode ? "text-rose-700" : "text-rose-400/60"}`}>&ldquo;{score.against_score.feedback}&rdquo;</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {selectedDebate.overallWinner && (
              <div className="rounded-xl border border-purple-500/20 bg-purple-500/[0.05] p-4 text-center">
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">Grand Champion</p>
                <p className={`mt-1 text-2xl font-extrabold capitalize ${
                  selectedDebate.overallWinner.winner === "pro" ? "text-blue-400"
                  : selectedDebate.overallWinner.winner === "against" ? "text-rose-400"
                  : "text-emerald-400"
                }`}>
                  🏆 {selectedDebate.overallWinner.winner}
                </p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
