import type { StrategyDetection, TeachingStrategy } from "./types";

interface PatternRule {
  strategy: TeachingStrategy;
  keywords: RegExp;
  context: string;
}

const STRATEGY_PATTERNS: PatternRule[] = [
  {
    strategy: "scaffolding",
    keywords:
      /\b(step[s]?\s+by\s+step|let[''s]+\s+break|think\s+about|start\s+with|first.*then|build\s+on|hint|clue|walk\s+through|guide)\b/i,
    context: "Breaking down concepts or providing structured support",
  },
  {
    strategy: "positive_reinforcement",
    keywords:
      /\b(great|excellent|good\s+job|well\s+done|nice\s+work|that[''s]+\s+right|correct|perfect|wonderful|awesome|bravo|fantastic|love\s+that|exactly right|spot on)\b/i,
    context: "Using praise and positive feedback",
  },
  {
    strategy: "questioning_technique",
    keywords:
      /\b(why|how\s+(do|does|did|would)|what\s+do\s+you\s+think|can\s+anyone|what\s+if|does\s+anyone|who\s+can|what\s+would\s+happen|can\s+you\s+explain|tell\s+me)\b/i,
    context: "Using questions to engage student thinking",
  },
  {
    strategy: "wait_time",
    keywords:
      /\b(take\s+(a\s+)?moment|think\s+(about\s+it|carefully)|no\s+rush|take\s+your\s+time|anyone\s+else|let[s']+\s+all\s+think|I[''ll]+\s+wait|before\s+you\s+answer)\b/i,
    context: "Providing thinking time before expecting responses",
  },
  {
    strategy: "differentiation",
    keywords:
      /\b(some\s+of\s+you|for\s+those\s+who|another\s+way|different\s+approach|if\s+you[''re]+\s+(ready|finding)|challenge|easier\s+way|try\s+this\s+instead)\b/i,
    context: "Adapting instruction for different learning needs",
  },
  {
    strategy: "guided_discovery",
    keywords:
      /\b(what\s+do\s+you\s+notice|can\s+you\s+(see|find|figure\s+out)|what\s+pattern|discover|explore|try\s+(it\s+out|to\s+figure)|what\s+happens\s+when|see\s+if\s+you\s+can)\b/i,
    context: "Leading students to discover concepts independently",
  },
  {
    strategy: "cooperative_learning",
    keywords:
      /\b(work\s+(with\s+your\s+partner|together|in\s+(pairs|groups)|as\s+a\s+team)|share\s+with|discuss\s+with|turn\s+and\s+talk|partner|compare\s+(your|with))\b/i,
    context: "Encouraging peer collaboration",
  },
  {
    strategy: "formative_assessment",
    keywords:
      /\b(do\s+you\s+(understand|get\s+it|follow)|check\s+(for\s+understanding|in|your)|thumbs\s+(up|down)|show\s+me|does\s+that\s+make\s+sense|any\s+questions|clear\s+(on|about)|who\s+got)\b/i,
    context: "Checking for student understanding",
  },
  {
    strategy: "metacognitive_reflection",
    keywords:
      /\b(how\s+did\s+you\s+(figure|know|get\s+to)|what\s+(strategy|method|steps)\s+did\s+you\s+use|explain\s+your\s+thinking|walk\s+us\s+through|think\s+out\s+loud|what\s+were\s+you\s+thinking)\b/i,
    context: "Prompting reflection on thinking processes",
  },
];

interface Turn {
  role: "teacher" | "student";
  content: string;
  ts: number;
}

export class TeachingStrategyDetector {
  private turns: Turn[] = [];

  addConversationTurn(role: "teacher" | "student", content: string): void {
    this.turns.push({ role, content, ts: Date.now() });
  }

  detectStrategies(limit = 10): StrategyDetection[] {
    const teacherTurns = this.turns
      .filter((t) => t.role === "teacher")
      .slice(-limit);

    const allDetections: StrategyDetection[] = [];

    for (const turn of teacherTurns) {
      for (const rule of STRATEGY_PATTERNS) {
        const match = turn.content.match(rule.keywords);
        if (match) {
          const evidence = match.slice(0, 3).filter(Boolean) as string[];
          const confidence = Math.min(0.95, 0.6 + evidence.length * 0.1);
          allDetections.push({
            strategy: rule.strategy,
            confidence,
            context: rule.context,
            evidence,
            timestamp: turn.ts,
          });
        }
      }
    }

    // Keep highest-confidence detection per strategy
    const byStrategy = new Map<TeachingStrategy, StrategyDetection>();
    for (const d of allDetections) {
      const existing = byStrategy.get(d.strategy);
      if (!existing || d.confidence > existing.confidence) {
        byStrategy.set(d.strategy, d);
      }
    }

    return Array.from(byStrategy.values()).sort(
      (a, b) => b.confidence - a.confidence,
    );
  }
}
