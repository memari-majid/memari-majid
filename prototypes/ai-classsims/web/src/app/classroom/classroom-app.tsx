"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type {
  BehavioralState,
  StudentStateData,
  StudentResponse,
  TurnResult,
  TurnFeedback,
  StrategyDetection,
} from "@/lib/classroom/types";
import {
  GraduationCap,
  Send,
  Plus,
  RotateCcw,
  Users,
  BarChart2,
  MessageSquare,
  FlaskConical,
  Loader2,
  Brain,
} from "lucide-react";

// ─── Constants ────────────────────────────────────────────────────────────────

const personaOrder = [
  "Emma", "Jamal", "Sophia", "Marcus", "Luna", "Diego", "Aisha", "Tyler", "Zoe", "Liam", "Maya", "Carlos",
];

const STUDENT_EMOJIS: Record<string, string> = {
  // Core 4
  Emma: "😊",
  Jamal: "😄",
  Sophia: "🤓",
  Marcus: "⚽",
  // Extended 8 — diverse support needs & backgrounds
  Luna: "🌙",
  Diego: "🚀",
  Aisha: "💡",
  Tyler: "🌱",
  Zoe: "🦋",
  Liam: "📋",
  Maya: "⭐",
  Carlos: "🎯",
};

const STATE_COLORS: Record<BehavioralState, string> = {
  normal: "bg-muted text-muted-foreground",
  engaged: "bg-green-100 text-green-800",
  excited: "bg-blue-100 text-blue-800",
  frustrated: "bg-red-100 text-red-800",
  confused: "bg-orange-100 text-orange-800",
  tired: "bg-yellow-100 text-yellow-800",
  bored: "bg-gray-100 text-gray-600",
  exhausted: "bg-red-50 text-red-600",
};

const NASA_DIMENSIONS = [
  "Mental Demand",
  "Physical Demand",
  "Temporal Demand",
  "Performance",
  "Effort",
  "Frustration",
];

const AUTHENTICITY_ITEMS = [
  "The student behaviors felt realistic",
  "The classroom felt like a real teaching environment",
  "This simulation would be useful for teacher training",
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function ProgressBar({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        <span>{(value * 100).toFixed(0)}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-muted">
        <div
          className={`h-1.5 rounded-full ${color}`}
          style={{ width: `${value * 100}%` }}
        />
      </div>
    </div>
  );
}

// ─── Chat message types ────────────────────────────────────────────────────────

type ChatMessage =
  | { type: "teacher"; content: string }
  | {
      type: "student";
      name: string;
      emoji: string;
      message: string;
      behavioralState: BehavioralState;
    }
  | { type: "peer"; speaker: string; listener: string; message: string }
  | { type: "system"; content: string };

// ─── Main component ────────────────────────────────────────────────────────────

export function ClassroomApp() {
  // Session state
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [studentStates, setStudentStates] = useState<
    Record<string, StudentStateData>
  >({});
  const [lastStrategies, setLastStrategies] = useState<StrategyDetection[]>([]);
  const [sessionStrategyCounts, setSessionStrategyCounts] = useState<
    Record<string, number>
  >({});
  const [lastFeedback, setLastFeedback] = useState<TurnFeedback | null>(null);
  const [activeTab, setActiveTab] = useState<
    "students" | "strategies" | "feedback" | "research"
  >("students");
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Config state
  const [numStudents, setNumStudents] = useState(4);
  const [selectedRoster, setSelectedRoster] = useState<string[]>([]);
  const [enableMemory, setEnableMemory] = useState(true);
  const [model, setModel] = useState("anthropic/claude-haiku-4.5");
  const [scenarioId, setScenarioId] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");
  const [subjectFilter, setSubjectFilter] = useState<string>("");
  const [scenarioSearch, setScenarioSearch] = useState<string>("");
  type ScenarioSummary = {
    id: string;
    title: string;
    description: string;
    category: string;
    subject: string;
    difficulty: string;
    gradeLevel: string;
    topic: string;
    durationMinutes: number;
    studentNames: string[];
  };
  const [scenarioGroups, setScenarioGroups] = useState<
    Array<{ category: string; scenarios: ScenarioSummary[] }>
  >([]);
  const allScenarios: ScenarioSummary[] = scenarioGroups.flatMap((g) => g.scenarios);
  const selectedScenario = allScenarios.find((s) => s.id === scenarioId) ?? null;

  const defaultRosterForScenario = (scenario: ScenarioSummary | null, count: number) => {
    if (!scenario) return [] as string[];
    const scenarioFirst = [...new Set(scenario.studentNames)];
    const fillCandidates = personaOrder.filter((name) => !scenarioFirst.includes(name));
    return [
      ...scenarioFirst.slice(0, count),
      ...fillCandidates.slice(0, Math.max(0, count - scenarioFirst.length)),
    ];
  };

  const plannedRoster = selectedScenario
    ? (selectedRoster.length > 0
      ? selectedRoster.slice(0, numStudents)
      : defaultRosterForScenario(selectedScenario, numStudents))
    : [];

  const toggleRosterStudent = (name: string) => {
    setSelectedRoster((prev) => {
      if (prev.includes(name)) {
        if (prev.length <= 1) {
          setError("Roster must include at least 1 student.");
          return prev;
        }
        setError(null);
        return prev.filter((n) => n !== name);
      }
      if (prev.length >= numStudents) {
        setError(`You can select up to ${numStudents} student${numStudents !== 1 ? "s" : ""}.`);
        return prev;
      }
      setError(null);
      return [...prev, name];
    });
  };

  const categoryOptions = scenarioGroups.map((g) => g.category);
  const subjectOptions = Array.from(new Set(allScenarios.map((s) => s.subject))).sort();
  const filteredScenarioGroups = scenarioGroups
    .filter((g) => !categoryFilter || g.category === categoryFilter)
    .map((g) => ({
      ...g,
      scenarios: g.scenarios.filter((s) => {
        if (subjectFilter && s.subject !== subjectFilter) return false;
        if (!scenarioSearch.trim()) return true;
        const q = scenarioSearch.toLowerCase();
        return (
          s.title.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.topic.toLowerCase().includes(q)
        );
      }),
    }))
    .filter((g) => g.scenarios.length > 0);

  // Research state
  const [participantCode, setParticipantCode] = useState("");
  const [consented, setConsented] = useState(false);
  const [researchRegistered, setResearchRegistered] = useState(false);
  const [susScores, setSusScores] = useState<Record<number, number>>({});
  const [nasaScores, setNasaScores] = useState<Record<number, number>>({});
  const [authScores, setAuthScores] = useState<Record<number, number>>({});

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Check for existing session on mount
  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch("/api/classroom/init");
        if (res.ok) {
          const data = (await res.json()) as {
            session: { id: string; studentNames: string[] } | null;
            state: { studentStates: Record<string, StudentStateData> } | null;
          };
          if (data.session && data.state) {
            setSessionId(data.session.id);
            setStudentStates(data.state.studentStates);
            setChatMessages([
              {
                type: "system",
                content: `Session resumed — ${data.session.studentNames.join(", ")} are in the classroom.`,
              },
            ]);
          }
        }
      } catch (err) {
        console.error("Session check failed:", err);
      } finally {
        setCheckingSession(false);
      }
    };
    void check();
  }, []);

  // Load scenarios list once for the setup picker
  useEffect(() => {
    const loadScenarios = async () => {
      try {
        const res = await fetch("/api/scenarios");
        if (res.ok) {
          const data = (await res.json()) as {
            groups: typeof scenarioGroups;
          };
          setScenarioGroups(data.groups);
        }
      } catch (err) {
        console.error("Failed to load scenarios:", err);
      }
    };
    void loadScenarios();
  }, []);

  // Auto-scroll to latest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // Keep roster selection synced to scenario and requested class size.
  useEffect(() => {
    if (!selectedScenario) {
      setSelectedRoster([]);
      return;
    }

    const defaults = defaultRosterForScenario(selectedScenario, numStudents);
    setSelectedRoster((prev) => {
      const inUniverse = prev.filter((name) => personaOrder.includes(name));
      const unique = [...new Set(inUniverse)];
      const trimmed = unique.slice(0, numStudents);
      const next = [...trimmed];
      for (const name of defaults) {
        if (next.length >= numStudents) break;
        if (!next.includes(name)) next.push(name);
      }
      return next;
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedScenario, numStudents]);

  // ─── Handlers ───────────────────────────────────────────────────────────────

  const handleInit = async () => {
    if (!scenarioId || !selectedScenario) {
      setError("Select a scenario to start this training simulation.");
      return;
    }
    setInitializing(true);
    setError(null);
    try {
      const res = await fetch("/api/classroom/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          numStudents,
          studentNames: plannedRoster,
          enableMemory,
          model,
          scenarioId,
        }),
      });
      if (!res.ok) {
        setError("Failed to initialize classroom.");
        return;
      }
      const data = (await res.json()) as {
        sessionId: string;
        students: Array<{ name: string }>;
        initialStudentStates?: Record<string, StudentStateData>;
        message: string;
      };
      setSessionId(data.sessionId);
      const initialStates: Record<string, StudentStateData> =
        data.initialStudentStates ?? {};
      if (Object.keys(initialStates).length === 0) {
        data.students.forEach((s) => {
          initialStates[s.name] = {
            name: s.name,
            age: 10,
            mood: 0.7,
            engagement: 0.6,
            comprehension: 0.5,
            frustration: 0.0,
            energy: 1.0,
            attentionSpan: 0.8,
            behavioralState: "normal",
            personality: {
              extraversion: 0.5,
              neuroticism: 0.3,
              openness: 0.6,
              conscientiousness: 0.6,
              agreeableness: 0.7,
            },
            turnsSinceLastResponse: 0,
            totalInteractions: 0,
          };
        });
      }
      setStudentStates(initialStates);
      setChatMessages([{ type: "system", content: data.message }]);
    } finally {
      setInitializing(false);
    }
  };

  const handleSend = async () => {
    if (!inputMessage.trim() || loading || !sessionId) return;
    const msg = inputMessage.trim();
    setInputMessage("");
    setLoading(true);
    setError(null);
    setChatMessages((prev) => [...prev, { type: "teacher", content: msg }]);

    try {
      const res = await fetch("/api/classroom/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg }),
      });
      if (!res.ok) {
        setError("Failed to get student responses.");
        return;
      }
      const { result } = (await res.json()) as { result: TurnResult };

      const newMessages: ChatMessage[] = [];
      if (result.noResponse) {
        newMessages.push({
          type: "system",
          content: "The students are quiet this time.",
        });
      }
      result.studentResponses.forEach((r: StudentResponse) => {
        newMessages.push({
          type: "student",
          name: r.name,
          emoji: r.emoji,
          message: r.message,
          behavioralState: r.behavioralState,
        });
      });
      result.peerResponses.forEach((p) => {
        newMessages.push({
          type: "peer",
          speaker: p.speaker,
          listener: p.listener,
          message: p.message,
        });
      });

      setChatMessages((prev) => [...prev, ...newMessages]);
      setStudentStates(result.stateSnapshot);
      setLastStrategies(result.strategiesDetected);
      setLastFeedback(result.feedback);
      setSessionStrategyCounts((prev) => {
        const updated = { ...prev };
        result.strategiesDetected.forEach((s) => {
          updated[s.strategy] = (updated[s.strategy] ?? 0) + 1;
        });
        return updated;
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEndSession = async () => {
    if (!sessionId || !confirm("End this classroom session?")) return;
    await fetch(`/api/classroom/session/${sessionId}`, { method: "DELETE" });
    setSessionId(null);
    setChatMessages([]);
    setStudentStates({});
    setLastStrategies([]);
    setLastFeedback(null);
    setSessionStrategyCounts({});
  };

  const handleResearchRegister = async () => {
    if (!participantCode || !consented) return;
    try {
      const res = await fetch("/api/research/participant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participantCode, consented }),
      });
      if (res.ok) {
        setResearchRegistered(true);
      } else {
        setError("Failed to register participant code.");
      }
    } catch {
      setError("Failed to register participant code.");
    }
  };

  const handleSurveySubmit = async (
    type: "sus" | "nasa_tlx" | "authenticity",
    scores: Record<number, number>,
  ) => {
    if (!participantCode) return;
    await fetch("/api/research/survey", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantCode, surveyType: type, responses: scores }),
    });
  };

  // ─── Loading state ───────────────────────────────────────────────────────────

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // ─── Setup screen ────────────────────────────────────────────────────────────

  if (!sessionId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <div className="mb-3 flex justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                <GraduationCap className="h-7 w-7" />
              </div>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">AI-ClassSims</h1>
            <p className="mx-auto mt-1 max-w-[320px] text-sm leading-relaxed text-muted-foreground">
              Elementary School Classroom Simulation for Pre-Service Teacher Training
            </p>
          </div>

          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Configure Classroom</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Scenario */}
              <div className="space-y-2">
                <Label>Scenario (required)</Label>
                <p className="text-xs text-muted-foreground">
                  Select the specific instructional scenario for this training session.
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Category</Label>
                    <Select
                      value={categoryFilter || "__all__"}
                      onValueChange={(v) => setCategoryFilter(v === "__all__" ? "" : v)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__all__">All categories</SelectItem>
                        {categoryOptions.map((c) => (
                          <SelectItem key={c} value={c}>
                            {c}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Subject</Label>
                    <Select
                      value={subjectFilter || "__any__"}
                      onValueChange={(v) => setSubjectFilter(v === "__any__" ? "" : v)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__any__">Any subject</SelectItem>
                        {subjectOptions.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Search</Label>
                  <Input
                    value={scenarioSearch}
                    onChange={(e) => setScenarioSearch(e.target.value)}
                    placeholder="Search by title, topic, or description"
                  />
                </div>

                <Select
                  value={scenarioId}
                  onValueChange={(v) => setScenarioId(v)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose a training scenario" />
                  </SelectTrigger>
                  <SelectContent className="max-h-96">
                    {filteredScenarioGroups.map((g) => {
                        return (
                          <div key={g.category}>
                            <div className="px-2 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                              {g.category} ({g.scenarios.length})
                            </div>
                            {g.scenarios.map((s) => (
                              <SelectItem key={s.id} value={s.id}>
                                G{s.gradeLevel} · {s.subject} · {s.title}
                              </SelectItem>
                            ))}
                          </div>
                        );
                      })}
                    {filteredScenarioGroups.length === 0 && (
                      <SelectItem value="__empty__" disabled>
                        No scenarios match current filters
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">
                  {filteredScenarioGroups.reduce((n, g) => n + g.scenarios.length, 0)} scenarios match your filters.
                </p>
                {scenarioId && (() => {
                  const sc = allScenarios.find((x) => x.id === scenarioId);
                  if (!sc) return null;
                  return (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      <span className="font-medium">{sc.category}</span> · {sc.description} · {sc.durationMinutes} min · with {sc.studentNames.join(", ")}
                    </p>
                  );
                })()}
              </div>

              {/* Number of students */}
              <div className="space-y-2">
                <Label>Number of Students</Label>
                <Select
                  value={String(numStudents)}
                  onValueChange={(v) => setNumStudents(Number(v))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        {n} student{n !== 1 ? "s" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Choose between 1 and 10 students for this simulation run.
                </p>
              </div>

              {/* Student selection */}
              <div className="space-y-2">
                <Label>Scenario Student Roster</Label>
                {selectedScenario ? (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {plannedRoster.map((name) => (
                        <span
                          key={name}
                          className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs"
                        >
                          {STUDENT_EMOJIS[name] ?? "🎓"} {name}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Selected {plannedRoster.length} of {numStudents} student{numStudents !== 1 ? "s" : ""}. Click names below to customize.
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {personaOrder.map((name) => {
                        const active = plannedRoster.includes(name);
                        return (
                          <button
                            key={name}
                            type="button"
                            onClick={() => toggleRosterStudent(name)}
                            className={`flex items-center justify-between rounded-md border px-2 py-1.5 text-xs transition-colors ${active ? "border-primary bg-primary/10" : "border-border bg-background hover:bg-muted/50"}`}
                          >
                            <span>
                              {STUDENT_EMOJIS[name] ?? "🎓"} {name}
                            </span>
                            <span className="text-muted-foreground">{active ? "Selected" : "Add"}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Select a scenario to view the fixed student roster.
                  </p>
                )}
              </div>

              {/* Memory toggle */}
              <div className="flex items-center justify-between">
                <Label htmlFor="memory">Enable Memory Context</Label>
                <input
                  id="memory"
                  type="checkbox"
                  className="h-4 w-4 rounded"
                  checked={enableMemory}
                  onChange={(e) => setEnableMemory(e.target.checked)}
                />
              </div>

              {/* Model selector */}
              <div className="space-y-2">
                <Label>AI Model</Label>
                <Select value={model} onValueChange={setModel}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="anthropic/claude-haiku-4.5">
                      Claude Haiku 4.5
                    </SelectItem>
                    <SelectItem value="anthropic/claude-sonnet-4.6">
                      Claude Sonnet 4.6
                    </SelectItem>
                    <SelectItem value="openai/gpt-4o-mini">
                      GPT-4o Mini
                    </SelectItem>
                    <SelectItem value="openai/gpt-5-mini">GPT-5 Mini</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                className="w-full"
                onClick={() => {
                  void handleInit();
                }}
                disabled={initializing || !scenarioId || !selectedScenario}
              >
                {initializing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Initializing…
                  </>
                ) : (
                  <>
                    <Plus className="mr-2 h-4 w-4" />
                    Initialize Classroom
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <p className="mt-4 text-center text-xs text-muted-foreground">
            Utah Valley University · School of Education
          </p>
        </div>
      </div>
    );
  }

  // ─── Active classroom ────────────────────────────────────────────────────────

  return (
    <div className="flex min-h-screen flex-col">
      {/* Header */}
      <header className="flex h-12 items-center justify-between border-b bg-card/80 px-4 backdrop-blur">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold">AI-ClassSims</span>
          <Badge variant="outline" className="hidden max-w-[36vw] truncate text-xs sm:inline-flex">
            {Object.keys(studentStates).join(", ")}
          </Badge>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            void handleEndSession();
          }}
        >
          <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
          <span className="hidden sm:inline">End Session</span>
        </Button>
      </header>

      {/* Main split layout */}
      <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
        {/* ── Left: Chat (60%) ── */}
        <div className="flex min-h-[52vh] flex-1 flex-col overflow-hidden border-b lg:min-h-0 lg:flex-[3] lg:border-r lg:border-b-0">
          {/* Message list */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {chatMessages.map((msg, i) => {
              if (msg.type === "teacher") {
                return (
                  <div key={i} className="flex justify-end">
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground sm:max-w-[75%]">
                      {msg.content}
                    </div>
                  </div>
                );
              }

              if (msg.type === "student") {
                return (
                  <div key={i} className="flex items-start gap-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-base">
                      {msg.emoji}
                    </div>
                    <div className="max-w-[85%] sm:max-w-[75%]">
                      <div className="mb-0.5 flex items-center gap-1.5">
                        <span className="text-xs font-medium">{msg.name}</span>
                        <Badge
                          className={`text-xs ${STATE_COLORS[msg.behavioralState]}`}
                        >
                          {msg.behavioralState}
                        </Badge>
                      </div>
                      <div className="rounded-2xl rounded-tl-sm border bg-card px-4 py-2.5 text-sm">
                        {msg.message}
                      </div>
                    </div>
                  </div>
                );
              }

              if (msg.type === "peer") {
                return (
                  <div key={i} className="flex items-start gap-2 pl-4 sm:pl-10">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs">
                      {STUDENT_EMOJIS[msg.speaker] ?? "🎓"}
                    </div>
                    <div className="max-w-[82%] sm:max-w-[70%]">
                      <div className="mb-0.5 text-xs text-muted-foreground">
                        {msg.speaker} → {msg.listener}
                      </div>
                      <div className="rounded-xl border bg-muted/60 px-3 py-2 text-xs italic text-muted-foreground">
                        {msg.message}
                      </div>
                    </div>
                  </div>
                );
              }

              // system message
              return (
                <div
                  key={i}
                  className="py-1 text-center text-xs text-muted-foreground"
                >
                  {msg.content}
                </div>
              );
            })}

            {/* Loading skeleton */}
            {loading && (
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Students are thinking…
                </div>
                <Skeleton className="h-12 w-3/4 rounded-2xl" />
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Error banner */}
          {error && (
            <div className="px-4 pb-2">
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            </div>
          )}

          {/* Input area */}
          <div className="border-t p-3">
            <div className="flex gap-2">
              <Textarea
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder="Say something to your students…"
                rows={2}
                className="resize-none text-sm"
                disabled={loading}
              />
              <Button
                className="shrink-0 self-end"
                onClick={() => {
                  void handleSend();
                }}
                disabled={loading || !inputMessage.trim()}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Press Enter to send · Shift+Enter for new line
            </p>
          </div>
        </div>

        {/* ── Right: Tabs (40%) ── */}
        <div className="flex min-h-[40vh] flex-1 flex-col overflow-hidden lg:min-h-0 lg:flex-[2]">
          {/* Tab bar */}
          <div className="flex overflow-x-auto border-b">
            {(
              [
                { id: "students" as const, icon: Users, label: "Students" },
                { id: "strategies" as const, icon: BarChart2, label: "Strategies" },
                { id: "feedback" as const, icon: MessageSquare, label: "Feedback" },
                { id: "research" as const, icon: FlaskConical, label: "Research" },
              ] as const
            ).map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex min-w-[100px] flex-1 items-center justify-center gap-1 border-b-2 px-2 py-2.5 text-xs font-medium transition-colors sm:min-w-0 ${
                  activeTab === id
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto p-4">
            {/* ── Students tab ── */}
            {activeTab === "students" && (
              <div className="space-y-3">
                {Object.values(studentStates).length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    Student states will appear here after the classroom initializes.
                  </p>
                ) : (
                  Object.values(studentStates).map((s) => (
                    <Card key={s.name} className="overflow-hidden">
                      <CardContent className="space-y-2 p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xl">
                              {STUDENT_EMOJIS[s.name] ?? "🎓"}
                            </span>
                            <div>
                              <div className="text-sm font-semibold">{s.name}</div>
                              <div className="text-xs text-muted-foreground">
                                Age {s.age}
                              </div>
                            </div>
                          </div>
                          <Badge
                            className={`text-xs ${STATE_COLORS[s.behavioralState]}`}
                          >
                            {s.behavioralState}
                          </Badge>
                        </div>
                        <Separator />
                        <div className="space-y-1.5">
                          <ProgressBar
                            label="Mood"
                            value={s.mood}
                            color="bg-green-500"
                          />
                          <ProgressBar
                            label="Engagement"
                            value={s.engagement}
                            color="bg-blue-500"
                          />
                          <ProgressBar
                            label="Comprehension"
                            value={s.comprehension}
                            color="bg-purple-500"
                          />
                          <ProgressBar
                            label="Frustration"
                            value={s.frustration}
                            color="bg-red-500"
                          />
                          <ProgressBar
                            label="Energy"
                            value={s.energy}
                            color="bg-yellow-500"
                          />
                          <ProgressBar
                            label="Attention"
                            value={s.attentionSpan}
                            color="bg-orange-500"
                          />
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            )}

            {/* ── Strategies tab ── */}
            {activeTab === "strategies" && (
              <div className="space-y-4">
                {lastStrategies.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-xs font-medium text-muted-foreground">
                      LAST TURN
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {lastStrategies.map((s) => (
                        <Badge
                          key={s.strategy}
                          variant="outline"
                          className="gap-1 text-xs"
                        >
                          {s.strategy.replace(/_/g, " ")}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {Object.keys(sessionStrategyCounts).length > 0 && (
                  <div>
                    <h3 className="mb-2 text-xs font-medium text-muted-foreground">
                      SESSION TOTAL
                    </h3>
                    <div className="space-y-1.5">
                      {Object.entries(sessionStrategyCounts)
                        .sort((a, b) => b[1] - a[1])
                        .map(([strategy, count]) => (
                          <div
                            key={strategy}
                            className="flex items-center justify-between rounded border px-2 py-1.5 text-sm"
                          >
                            <span>{strategy.replace(/_/g, " ")}</span>
                            <Badge variant="secondary" className="text-xs">
                              {count}
                            </Badge>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {lastStrategies.length === 0 &&
                  Object.keys(sessionStrategyCounts).length === 0 && (
                    <div className="py-8 text-center">
                      <Brain className="mx-auto mb-2 h-8 w-8 text-muted-foreground/40" />
                      <p className="text-sm text-muted-foreground">
                        Teaching strategies detected in your messages will appear
                        here.
                      </p>
                    </div>
                  )}
              </div>
            )}

            {/* ── Feedback tab ── */}
            {activeTab === "feedback" && (
              <div className="space-y-4">
                {lastFeedback ? (
                  <>
                    {lastFeedback.observations.length > 0 && (
                      <div>
                        <h3 className="mb-2 text-xs font-medium text-muted-foreground">
                          OBSERVATIONS
                        </h3>
                        <ul className="space-y-1.5">
                          {lastFeedback.observations.map((obs, i) => (
                            <li key={i} className="flex gap-2 text-sm">
                              <span className="mt-0.5 shrink-0 text-primary">
                                •
                              </span>
                              <span>{obs}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {lastFeedback.recommendations.length > 0 && (
                      <div>
                        <h3 className="mb-2 text-xs font-medium text-muted-foreground">
                          RECOMMENDATIONS
                        </h3>
                        <ul className="space-y-1.5">
                          {lastFeedback.recommendations.map((rec, i) => (
                            <li key={i} className="flex gap-2 text-sm">
                              <span className="mt-0.5 shrink-0 text-chart-2">
                                →
                              </span>
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-8 text-center">
                    <MessageSquare className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">
                      Feedback on your teaching strategies will appear here after
                      your first message.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* ── Research tab ── */}
            {activeTab === "research" && (
              <div className="space-y-5">
                {!researchRegistered ? (
                  <div className="space-y-3">
                    <h3 className="text-sm font-medium">Research Participation</h3>
                    <div className="space-y-2">
                      <Label htmlFor="pcode">Participant Code</Label>
                      <Input
                        id="pcode"
                        value={participantCode}
                        onChange={(e) => setParticipantCode(e.target.value)}
                        placeholder="Enter your code"
                      />
                    </div>
                    <label className="flex items-start gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="mt-0.5"
                        checked={consented}
                        onChange={(e) => setConsented(e.target.checked)}
                      />
                      <span className="text-muted-foreground">
                        I consent to have my interaction data collected anonymously
                        for research purposes.
                      </span>
                    </label>
                    <Button
                      size="sm"
                      onClick={() => {
                        void handleResearchRegister();
                      }}
                      disabled={!participantCode || !consented}
                    >
                      Register
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <Alert>
                      <AlertDescription>
                        Registered as participant {participantCode}.
                      </AlertDescription>
                    </Alert>

                    {/* SUS */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-medium">
                        SUS (System Usability Scale)
                      </h3>
                      {Array.from({ length: 10 }, (_, i) => i + 1).map((q) => (
                        <div key={q} className="space-y-1">
                          <Label className="text-xs text-muted-foreground">
                            Q{q}
                          </Label>
                          <Select
                            value={String(susScores[q] ?? "")}
                            onValueChange={(v) =>
                              setSusScores((p) => ({ ...p, [q]: Number(v) }))
                            }
                          >
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue placeholder="1–5" />
                            </SelectTrigger>
                            <SelectContent>
                              {[1, 2, 3, 4, 5].map((n) => (
                                <SelectItem key={n} value={String(n)}>
                                  {n}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      ))}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          void handleSurveySubmit("sus", susScores);
                        }}
                      >
                        Submit SUS
                      </Button>
                    </div>

                    <Separator />

                    {/* NASA-TLX */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-medium">NASA-TLX</h3>
                      {NASA_DIMENSIONS.map((dim, i) => (
                        <div key={dim} className="space-y-1">
                          <Label className="text-xs text-muted-foreground">
                            {dim}
                          </Label>
                          <Select
                            value={String(nasaScores[i] ?? "")}
                            onValueChange={(v) =>
                              setNasaScores((p) => ({ ...p, [i]: Number(v) }))
                            }
                          >
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue placeholder="0–10" />
                            </SelectTrigger>
                            <SelectContent>
                              {Array.from({ length: 11 }, (_, n) => (
                                <SelectItem key={n} value={String(n)}>
                                  {n}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      ))}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          void handleSurveySubmit("nasa_tlx", nasaScores);
                        }}
                      >
                        Submit NASA-TLX
                      </Button>
                    </div>

                    <Separator />

                    {/* Authenticity */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-medium">Authenticity (1–7)</h3>
                      {AUTHENTICITY_ITEMS.map((item, i) => (
                        <div key={item} className="space-y-1">
                          <Label className="text-xs text-muted-foreground">
                            {item}
                          </Label>
                          <Select
                            value={String(authScores[i] ?? "")}
                            onValueChange={(v) =>
                              setAuthScores((p) => ({ ...p, [i]: Number(v) }))
                            }
                          >
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue placeholder="1–7" />
                            </SelectTrigger>
                            <SelectContent>
                              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                                <SelectItem key={n} value={String(n)}>
                                  {n}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      ))}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          void handleSurveySubmit("authenticity", authScores);
                        }}
                      >
                        Submit Authenticity
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
