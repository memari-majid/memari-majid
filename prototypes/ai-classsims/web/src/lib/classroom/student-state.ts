import type { BehavioralState, StudentProfile, StudentStateData } from "./types";

function clamp(value: number, min = 0.0, max = 1.0): number {
  return Math.max(min, Math.min(max, value));
}

export class StudentState {
  name: string;
  age: number;
  mood: number;
  engagement: number;
  comprehension: number;
  frustration: number;
  energy: number;
  attentionSpan: number;
  personality: StudentProfile["personality"];
  behavioralState: BehavioralState;

  /** Internal turn counter (mirrors Python _turn_count). */
  private _turnCount: number = 0;

  constructor(params: {
    name: string;
    age: number;
    mood?: number;
    engagement?: number;
    comprehension?: number;
    frustration?: number;
    energy?: number;
    attentionSpan?: number;
    personality?: StudentProfile["personality"];
    behavioralState?: BehavioralState;
  }) {
    this.name = params.name;
    this.age = params.age;
    this.mood = params.mood ?? 0.7;
    this.engagement = params.engagement ?? 0.5;
    this.comprehension = params.comprehension ?? 0.0;
    this.frustration = params.frustration ?? 0.0;
    this.energy = params.energy ?? 1.0;
    this.attentionSpan = params.attentionSpan ?? 0.8;
    this.personality = params.personality ?? {
      openness: 0.5,
      conscientiousness: 0.5,
      extraversion: 0.5,
      agreeableness: 0.5,
      neuroticism: 0.5,
    };
    this.behavioralState = params.behavioralState ?? "normal";

    this._validateStates();
    this._adjustForAge();
  }

  private _validateStates(): void {
    this.mood = clamp(this.mood);
    this.engagement = clamp(this.engagement);
    this.comprehension = clamp(this.comprehension);
    this.frustration = clamp(this.frustration);
    this.energy = clamp(this.energy);
    this.attentionSpan = clamp(this.attentionSpan);
  }

  private _adjustForAge(): void {
    if (Math.abs(this.attentionSpan - 0.8) < 1e-9) {
      const ageFactor = Math.min(1.0, (this.age - 5) / 10);
      this.attentionSpan *= 0.5 + 0.5 * ageFactor;
    }
  }

  updateState(deltas: {
    mood?: number;
    engagement?: number;
    comprehension?: number;
    frustration?: number;
    energy?: number;
    attention?: number;
  }): void {
    const {
      mood: moodDelta = 0,
      engagement: engagementDelta = 0,
      comprehension: comprehensionDelta = 0,
      frustration: frustrationDelta = 0,
      energy: energyDelta = 0,
      attention: attentionDelta = 0,
    } = deltas;

    const neuroticism = this.personality.neuroticism;
    const extraversion = this.personality.extraversion;

    const adjMood = moodDelta * (0.5 + neuroticism);
    const adjFrustration = frustrationDelta * (0.5 + neuroticism);
    let adjEngagement = engagementDelta;

    if (engagementDelta < 0) {
      adjEngagement = engagementDelta * (1.5 - extraversion);
    }

    this.mood += adjMood;
    this.engagement += adjEngagement;
    this.comprehension += comprehensionDelta;
    this.frustration += adjFrustration;
    this.energy += energyDelta;
    this.attentionSpan += attentionDelta;

    if (frustrationDelta > 0) {
      this.mood -= frustrationDelta * 0.5;
    }

    if (this.energy < 0.4) {
      this.attentionSpan *= 0.8;
    }

    if (this.frustration > 0.6) {
      this.engagement *= 0.7;
    }

    if (this.frustration > 0.5 && this.energy < 0.4) {
      this.engagement *= 0.5;
    }

    this._validateStates();
    this._updateBehavioralState();
  }

  private _updateBehavioralState(): void {
    if (this.frustration >= 0.7) {
      this.behavioralState = "frustrated";
    } else if (this.energy < 0.3) {
      this.behavioralState = "exhausted";
    } else if (this.energy < 0.5) {
      this.behavioralState = "tired";
    } else if (this.engagement > 0.8 && this.mood > 0.7) {
      this.behavioralState = "engaged";
    } else if (this.engagement < 0.3) {
      this.behavioralState = "bored";
    } else if (this.comprehension < 0.3 && this._turnCount > 3) {
      this.behavioralState = "confused";
    } else if (this.mood > 0.8 && this.engagement > 0.7) {
      this.behavioralState = "excited";
    } else {
      this.behavioralState = "normal";
    }
  }

  processTurn(): void {
    this._turnCount += 1;

    const energyDepletion = 0.05;
    this.updateState({ energy: -energyDepletion });

    if (Math.random() < this.attentionWanderProbability()) {
      this.updateState({ attention: -0.1, engagement: -0.1 });
    }
  }

  attentionWanderProbability(): number {
    let baseProbability = 0.1;

    if (this.engagement < 0.5) {
      baseProbability += 0.5 - this.engagement;
    }

    if (this.energy < 0.5) {
      baseProbability += 0.5 - this.energy;
    }

    if (this.comprehension > 0.6 && this.frustration < 0.3) {
      baseProbability *= 0.5;
    }

    return Math.min(0.8, baseProbability);
  }

  isFrustrated(): boolean {
    return this.frustration >= 0.6 || this.behavioralState === "frustrated";
  }

  isTired(): boolean {
    return (
      this.energy < 0.4 ||
      this.behavioralState === "tired" ||
      this.behavioralState === "exhausted"
    );
  }

  receiveEncouragement(): void {
    this.updateState({ mood: 0.1, frustration: -0.2, engagement: 0.1 });
  }

  getResponseModifiers(): {
    responseDelay: number;
    responseLength: number;
    clarity: number;
    cooperation: number;
    questionAsking: number;
    elaboration: number;
    enthusiasm: number;
    verbalIndicators: string[];
  } {
    const modifiers = {
      responseDelay: 1.0,
      responseLength: 1.0,
      clarity: 1.0,
      cooperation: 1.0,
      questionAsking: 1.0,
      elaboration: 1.0,
      enthusiasm: 0.5,
      verbalIndicators: [] as string[],
    };

    if (this.isFrustrated()) {
      modifiers.responseDelay = 1.5;
      modifiers.clarity = 0.8;
      modifiers.cooperation = 0.4;
      modifiers.verbalIndicators.push("sigh");
    }

    if (this.isTired()) {
      modifiers.responseLength = 0.6;
      modifiers.enthusiasm = 0.3;
      modifiers.verbalIndicators.push("yawn");
    }

    if (this.engagement > 0.8) {
      modifiers.questionAsking = 1.8;
      modifiers.elaboration = 1.3;
      modifiers.enthusiasm = 0.9;
      modifiers.cooperation = 1.0;
    }

    return modifiers;
  }

  getTurnCount(): number {
    return this._turnCount;
  }

  toData(): StudentStateData {
    return {
      name: this.name,
      age: this.age,
      mood: this.mood,
      engagement: this.engagement,
      comprehension: this.comprehension,
      frustration: this.frustration,
      energy: this.energy,
      attentionSpan: this.attentionSpan,
      personality: this.personality,
      behavioralState: this.behavioralState,
      turnsSinceLastResponse: 0,
      totalInteractions: this._turnCount,
    };
  }

  static fromData(data: StudentStateData): StudentState {
    const state = new StudentState({
      name: data.name,
      age: data.age,
      mood: data.mood,
      engagement: data.engagement,
      comprehension: data.comprehension,
      frustration: data.frustration,
      energy: data.energy,
      attentionSpan: data.attentionSpan,
      personality: data.personality,
      behavioralState: data.behavioralState,
    });
    state._turnCount = data.totalInteractions;
    return state;
  }
}

/**
 * Initialise a StudentState from a StudentProfile.
 * Pass an optional seed for reproducible initial randomization.
 */
export function initFromProfile(
  profile: StudentProfile,
  seed?: number
): StudentState {
  const rand = seed !== undefined ? seededRandom(seed) : Math.random;

  const jitter = () => (rand() - 0.5) * 0.1;

  return new StudentState({
    name: profile.name,
    age: profile.age,
    personality: profile.personality,
    mood: clamp(0.7 + jitter()),
    engagement: clamp(0.5 + profile.personality.openness * 0.2 + jitter()),
    comprehension: 0.0,
    frustration: clamp(profile.personality.neuroticism * 0.2 + jitter()),
    energy: 1.0,
    attentionSpan: 0.8,
  });
}

/** Simple LCG seeded RNG returning a callable that produces [0, 1). */
function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = ((s * 1664525 + 1013904223) >>> 0);
    return s / 4294967296;
  };
}
