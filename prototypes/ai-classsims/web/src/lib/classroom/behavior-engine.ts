import { StudentState } from "./student-state";

export type BehaviorType =
  | "attention_wandering"
  | "frustration"
  | "fatigue"
  | "curiosity"
  | "confusion";

interface BehaviorTrigger {
  type: BehaviorType;
  shouldTrigger(student: StudentState): boolean;
  getProbability(student: StudentState): number;
  modifyResponse(response: string, student: StudentState): string;
}

// ---------------------------------------------------------------------------
// Attention Wandering
// ---------------------------------------------------------------------------

const AttentionWanderingBehavior: BehaviorTrigger = {
  type: "attention_wandering",

  getProbability(student) {
    let baseProb = 0.1;
    if (student.engagement < 0.5) baseProb += (0.5 - student.engagement) * 0.6;
    if (student.energy < 0.5) baseProb += (0.5 - student.energy) * 0.3;
    if (student.comprehension > 0.7) baseProb *= 0.5;
    return Math.min(0.8, baseProb);
  },

  shouldTrigger(student) {
    return Math.random() < this.getProbability(student);
  },

  modifyResponse(response, student) {
    const wanderingPhrases = [
      "Um... what was the question again?",
      "Sorry, can you repeat that?",
      "Oh... I was thinking about something else...",
      "Wait, what are we doing?",
      "...huh? Oh, um...",
    ];

    if (student.age < 10) {
      wanderingPhrases.push(
        "When is recess?",
        "I'm hungry...",
        "Can I use the bathroom?",
        "Look at that bird outside!"
      );
    }

    if (Math.random() < 0.3) {
      return wanderingPhrases[Math.floor(Math.random() * wanderingPhrases.length)];
    }

    return `Um... ${response.toLowerCase()}`;
  },
};

// ---------------------------------------------------------------------------
// Frustration
// ---------------------------------------------------------------------------

const FrustrationBehavior: BehaviorTrigger = {
  type: "frustration",

  getProbability(student) {
    if (student.frustration < 0.6) return 0.0;
    return Math.min(1.0, student.frustration);
  },

  shouldTrigger(student) {
    return student.frustration >= 0.6;
  },

  modifyResponse(response, student) {
    const agreeableness = student.personality.agreeableness;

    const aggressivePhrases = [
      "This is stupid!",
      "I hate this!",
      "Why do we have to do this?",
      "This doesn't make any sense!",
      "I give up!",
    ];

    const politePhrases = [
      "I really don't understand...",
      "This is too hard for me.",
      "I'm trying but I can't get it.",
      "Can we do something else?",
      "I need help...",
    ];

    const phrases = agreeableness < 0.4 ? aggressivePhrases : politePhrases;

    if (student.frustration > 0.8 && Math.random() < 0.4) {
      return phrases[Math.floor(Math.random() * phrases.length)];
    }

    const prefixes = ["Ugh, ", "I don't know... ", "*sigh* "];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    return prefix + response.toLowerCase();
  },
};

// ---------------------------------------------------------------------------
// Fatigue
// ---------------------------------------------------------------------------

const FatigueBehavior: BehaviorTrigger = {
  type: "fatigue",

  getProbability(student) {
    if (student.energy >= 0.4) return 0.0;
    return (0.4 - student.energy) * 2.5;
  },

  shouldTrigger(student) {
    return student.energy < 0.4;
  },

  modifyResponse(response) {
    const words = response.split(" ");
    let result = response;

    if (words.length > 5) {
      const keepCount = Math.max(3, Math.floor(words.length / 2));
      result = words.slice(0, keepCount).join(" ") + "...";
    }

    if (Math.random() < 0.3) {
      result = "*yawn* " + result;
    } else if (Math.random() < 0.5) {
      result = result + " ...I'm tired";
    }

    return result;
  },
};

// ---------------------------------------------------------------------------
// Curiosity
// ---------------------------------------------------------------------------

const CuriosityBehavior: BehaviorTrigger = {
  type: "curiosity",

  getProbability(student) {
    if (
      student.engagement <= 0.7 ||
      student.comprehension <= 0.5 ||
      student.mood <= 0.6
    ) {
      return 0.0;
    }
    return student.engagement * 0.5 + student.personality.openness * 0.5;
  },

  shouldTrigger(student) {
    return (
      student.engagement > 0.7 &&
      student.comprehension > 0.5 &&
      student.mood > 0.6
    );
  },

  modifyResponse(response, student) {
    const curiosityAdditions = [
      " But why does that happen?",
      " What would happen if we changed it?",
      " Is that always true?",
      " Can you show me more examples?",
      " How did someone figure that out?",
      " Does this work for everything?",
    ];

    if (student.age < 10) {
      curiosityAdditions.push(
        " Why?",
        " How come?",
        " What about...?",
        " Can we try another one?"
      );
    }

    if (!response.endsWith("?")) {
      const addition =
        curiosityAdditions[Math.floor(Math.random() * curiosityAdditions.length)];
      return response + addition;
    }

    return response;
  },
};

// ---------------------------------------------------------------------------
// Confusion
// ---------------------------------------------------------------------------

const ConfusionBehavior: BehaviorTrigger = {
  type: "confusion",

  getProbability(student) {
    if (student.comprehension >= 0.3) return 0.0;
    return (0.3 - student.comprehension) * 3.0;
  },

  shouldTrigger(student) {
    return student.comprehension < 0.3 && student.getTurnCount() > 3;
  },

  modifyResponse(response) {
    const confusionPhrases = [
      "Wait, I don't understand...",
      "But I thought...",
      "How does that work?",
      "I'm confused about",
      "Can you explain again?",
    ];

    if (response.includes("is")) {
      const parts = response.split("is");
      if (parts.length >= 2) {
        return `${parts[0]}is... wait, is it ${parts.slice(1).join("is").trim()}?`;
      }
    }

    if (Math.random() < 0.5) {
      const phrase =
        confusionPhrases[Math.floor(Math.random() * confusionPhrases.length)];
      return phrase + " " + response.toLowerCase();
    }

    return response;
  },
};

// ---------------------------------------------------------------------------
// Response Modifier (state-level tweaks)
// ---------------------------------------------------------------------------

function applyStateModifiers(response: string, student: StudentState): string {
  let result = response;

  if (student.energy < 0.3) {
    const words = result.split(" ");
    if (words.length > 10) {
      result = words.slice(0, 7).join(" ") + "...";
    }
  }

  if (student.frustration > 0.7) {
    if (!result.match(/[!?.]$/)) {
      result = result.replace(/\.$/, "") + "!";
    }
  }

  if (student.mood < 0.3) {
    result = result.replace(/!/g, ".").toLowerCase();
  }

  return result;
}

// ---------------------------------------------------------------------------
// BehaviorLibrary (response templates)
// ---------------------------------------------------------------------------

export const BEHAVIOR_LIBRARY: Record<
  string,
  Record<string, string[]>
> = {
  attention_wandering: {
    young: [
      "Um... what?",
      "Can I get a drink of water?",
      "When is lunch?",
      "Look! A butterfly!",
      "I need to go to the bathroom",
      "My pencil broke...",
      "Is it time to go home?",
    ],
    middle: [
      "Sorry, what was that?",
      "Oh... I wasn't listening",
      "Can you repeat the question?",
      "I was thinking about something else",
      "Wait, where are we?",
      "Um... I forgot what we're doing",
    ],
    older: [
      "Sorry, I zoned out",
      "My mind wandered for a second",
      "Could you repeat that?",
      "I lost track of what we were doing",
      "Sorry, I was distracted",
    ],
  },
  frustration: {
    polite: [
      "This is really hard",
      "I don't think I can do this",
      "I keep getting confused",
      "Nothing makes sense",
      "I need more help",
    ],
    assertive: [
      "This is impossible!",
      "I hate this!",
      "Why is this so hard?",
      "This is stupid!",
      "I quit!",
    ],
  },
  confusion: {
    young: [
      "I don't get it",
      "What?",
      "I'm confused",
      "That doesn't make sense",
      "Huh?",
    ],
    older: [
      "I'm not following the logic here",
      "This contradicts what I learned before",
      "How does that connect to what we discussed?",
      "I'm having trouble understanding the concept",
      "Could you clarify that?",
    ],
  },
};

export function getLibraryResponses(
  behaviorType: string,
  age: number,
  personality?: StudentState["personality"]
): string[] {
  if (behaviorType === "attention_wandering") {
    if (age <= 8) return BEHAVIOR_LIBRARY.attention_wandering.young;
    if (age <= 14) return BEHAVIOR_LIBRARY.attention_wandering.middle;
    return BEHAVIOR_LIBRARY.attention_wandering.older;
  }

  if (behaviorType === "confusion") {
    return age < 12
      ? BEHAVIOR_LIBRARY.confusion.young
      : BEHAVIOR_LIBRARY.confusion.older;
  }

  if (behaviorType === "frustration") {
    return personality && personality.agreeableness < 0.4
      ? BEHAVIOR_LIBRARY.frustration.assertive
      : BEHAVIOR_LIBRARY.frustration.polite;
  }

  return [];
}

// ---------------------------------------------------------------------------
// BehaviorEngine
// ---------------------------------------------------------------------------

const ALL_BEHAVIORS: BehaviorTrigger[] = [
  AttentionWanderingBehavior,
  FrustrationBehavior,
  FatigueBehavior,
  CuriosityBehavior,
  ConfusionBehavior,
];

export class BehaviorEngine {
  getActiveBehaviors(student: StudentState): BehaviorType[] {
    return ALL_BEHAVIORS.filter((b) => b.shouldTrigger(student)).map(
      (b) => b.type
    );
  }

  processResponse(student: StudentState, rawResponse: string): string {
    const activeBehaviors = ALL_BEHAVIORS.filter((b) =>
      b.shouldTrigger(student)
    );

    let modified = rawResponse;
    for (const behavior of activeBehaviors) {
      modified = behavior.modifyResponse(modified, student);
    }

    modified = applyStateModifiers(modified, student);
    return modified;
  }

  applyBehavioralEffects(
    student: StudentState,
    behaviors: BehaviorType[]
  ): void {
    for (const type of behaviors) {
      switch (type) {
        case "attention_wandering":
          student.updateState({ engagement: -0.05 });
          break;
        case "frustration":
          student.updateState({ mood: -0.02 });
          break;
        case "fatigue":
          student.updateState({ attention: -0.05 });
          break;
        case "curiosity":
          student.updateState({ engagement: 0.05 });
          break;
        case "confusion":
          // No additional state change; confusion is already reflected
          break;
      }
    }
  }

  suggestIntervention(
    student: StudentState,
    activeBehaviors: BehaviorType[]
  ): string | null {
    const suggestions: string[] = [];

    for (const type of activeBehaviors) {
      switch (type) {
        case "attention_wandering":
          suggestions.push("Try a quick energizer or change of activity");
          break;
        case "frustration":
          suggestions.push(
            "Provide encouragement and break down the problem"
          );
          break;
        case "fatigue":
          suggestions.push("Consider a short break or easier task");
          break;
        case "confusion":
          suggestions.push(
            "Re-explain with different examples or visuals"
          );
          break;
      }
    }

    return suggestions.length > 0 ? suggestions.join("; ") : null;
  }
}
