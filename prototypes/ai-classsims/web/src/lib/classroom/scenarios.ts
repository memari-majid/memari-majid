/**
 * Classroom scenarios — pre-built learning situations that elementary (K–6)
 * pre-service teachers practice with during a simulation session.
 *
 * Ported from the Python app's `src/scenarios/{scenario_library,
 * classroom_challenges}.py`, consolidated into a single typed library and
 * Built around a 12-student persona roster (see profiles.ts):
 *
 * Core 4:
 *   Emma   — anxious, hardworking, needs reassurance
 *   Jamal  — social, energetic, easily distracted
 *   Sophia — high-achieving, easily bored, needs challenge
 *   Marcus — kinesthetic, athletic, low frustration tolerance
 *
 * Extended 8 (diverse support needs & backgrounds):
 *   Luna   — ELL newcomer (Spanish), visual, strong in math
 *   Diego  — ADHD/504, kinesthetic, creative, impulsive
 *   Aisha  — twice-exceptional (gifted + dyslexia), auditory
 *   Tyler  — trauma history, selective participation, needs felt safety
 *   Zoe    — social/empathetic, natural mediator, cooperative
 *   Liam   — anxiety IEP, perfectionist, needs predictability
 *   Maya   — foster care/food insecurity, resilient, inconsistent attendance
 *   Carlos — bilingual ELL (developing), confident, peer bridge-builder
 *
 * Each scenario carries enough metadata for:
 *   • `session.ts` to initialise per-student state overlays
 *   • `prompts.ts` (when wired) to inject backgroundContext + teachingHints
 *   • UI to render objectives, hints, and post-session evaluation
 */
import type {
  Scenario,
  ScenarioCategory,
  ScenarioDifficulty,
  ScenarioSubject,
  ScenarioType,
} from "./types";

// ─── Mathematics ────────────────────────────────────────────────────────────

const mathScenarios: Scenario[] = [
  {
    id: "math_001_intro_fractions",
    category: "Differentiation & UDL",
    title: "Introducing Fractions with Pizza Slices",
    description:
      "Teach students that fractions represent parts of a whole using pizza models. Build from concrete manipulatives to fraction notation.",
    type: "introduction",
    difficulty: "intermediate",
    subject: "Mathematics",
    gradeLevel: "3",
    topic: "Fractions",
    durationMinutes: 30,
    studentNames: ["Emma", "Jamal", "Sophia"],
    studentOverlays: [
      {
        name: "Emma",
        initialState: { comprehension: 0.3, frustration: 0.4, mood: 0.5 },
        contextNote: "Emma missed yesterday's place-value review and is worried she'll fall behind.",
      },
      {
        name: "Sophia",
        initialState: { comprehension: 0.7, engagement: 0.5 },
        contextNote: "Sophia already knows halves and quarters from home cooking.",
      },
    ],
    objectives: [
      {
        id: "obj_1",
        description: "Students can identify a fraction as parts of a whole.",
        successCriteria: ["identifies whole", "recognizes parts", "counts pieces"],
        weight: 1.0,
      },
      {
        id: "obj_2",
        description: "Students can visualise fractions with concrete materials.",
        successCriteria: ["uses manipulatives", "demonstrates understanding"],
        weight: 1.0,
      },
      {
        id: "obj_3",
        description: "Students can correctly name simple fractions (1/2, 1/4).",
        successCriteria: ["uses fraction notation", "correct naming"],
        weight: 1.0,
      },
    ],
    setupInstructions: [
      "Prepare paper pizza models cut into wholes, halves, and quarters.",
      "Set up the whiteboard with a labelled fraction bar.",
      "Have colored markers and student notebooks ready.",
    ],
    teachingHints: [
      "Start with the whole pizza before introducing parts.",
      "Use physical models to make abstract notation tangible.",
      "Connect to real-world examples (sharing food, splitting candy).",
      "Encourage student questions, especially Emma's.",
    ],
    commonChallenges: [
      "Confusion between numerator and denominator.",
      "Difficulty seeing that 2/4 equals 1/2.",
      "Abstract jump from picture to symbolic notation.",
    ],
    recommendedStrategies: [
      "Concrete → pictorial → abstract progression",
      "Frequent comprehension checks",
      "Pair Sophia with Emma for peer modelling",
      "Sentence frames: 'I see ___ parts out of ___ total'",
    ],
    backgroundContext:
      "Third-grade math block, late October. The class just finished a unit on division and is moving into fractions.",
    triggerBehaviors: ["confused", "frustrated"],
    triggerProbability: 0.35,
    tags: ["elementary", "fractions", "hands-on", "visual"],
  },
  {
    id: "math_002_multiplication_word_problems",
    category: "Engagement & Active Participation",
    title: "Multiplication Word Problems",
    description:
      "Students apply multiplication to real-world word problems, identifying when to multiply and explaining their reasoning.",
    type: "practice",
    difficulty: "intermediate",
    subject: "Mathematics",
    gradeLevel: "4",
    topic: "Multiplication",
    durationMinutes: 25,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    studentOverlays: [
      {
        name: "Marcus",
        initialState: { engagement: 0.4, attentionSpan: 0.4 },
        contextNote: "Marcus just came in from recess and is still bouncing.",
      },
    ],
    objectives: [
      {
        id: "obj_1",
        description: "Identify multiplication situations in word problems.",
        successCriteria: ["recognizes multiplication context", "identifies 'groups of'"],
        weight: 1.5,
      },
      {
        id: "obj_2",
        description: "Set up and solve multiplication word problems correctly.",
        successCriteria: ["writes correct equation", "calculates correctly"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Explain problem-solving strategy.",
        successCriteria: ["articulates reasoning", "shows work clearly"],
        weight: 1.0,
      },
    ],
    setupInstructions: [
      "Print mixed word-problem worksheets.",
      "Place manipulatives (counters, base-10 blocks) at each table.",
      "Review multiplication facts as a 5-minute warm-up.",
    ],
    teachingHints: [
      "Highlight keywords: 'each', 'every', 'groups of', 'rows'.",
      "Model think-alouds: 'how many groups? how many in each?'",
      "Provide graphic organizers for struggling students.",
      "Use Marcus's energy — let him act out a problem at the board.",
    ],
    commonChallenges: [
      "Confusing multiplication with repeated addition only.",
      "Missing relevant information in the problem.",
      "Forgetting to label the answer with units.",
    ],
    recommendedStrategies: [
      "Graphic organisers (problem / equation / answer / check)",
      "Worked examples before independent practice",
      "Manipulatives for visual learners",
      "Cooperative pairs",
    ],
    backgroundContext:
      "Fourth-grade math, post-lunch block. The class is reviewing single-digit × two-digit multiplication ahead of Friday's quiz.",
    triggerBehaviors: ["bored", "confused", "engaged"],
    triggerProbability: 0.4,
    tags: ["multiplication", "problem-solving", "word-problems"],
  },
  {
    id: "math_003_place_value_blocks",
    category: "Engagement & Active Participation",
    title: "Place Value with Base-10 Blocks",
    description:
      "Use base-10 blocks to build understanding of ones, tens, and hundreds, then connect to standard and expanded form.",
    type: "introduction",
    difficulty: "intermediate",
    subject: "Mathematics",
    gradeLevel: "2",
    topic: "Place Value",
    durationMinutes: 35,
    studentNames: ["Emma", "Jamal", "Marcus"],
    objectives: [
      {
        id: "obj_1",
        description: "Understand the value of each digit in a 3-digit number.",
        successCriteria: ["identifies place value", "explains value"],
        weight: 2.0,
      },
      {
        id: "obj_2",
        description: "Represent numbers with base-10 blocks.",
        successCriteria: ["creates model", "uses correct blocks"],
        weight: 1.5,
      },
      {
        id: "obj_3",
        description: "Read and write numbers in expanded form.",
        successCriteria: ["expands number", "uses notation correctly"],
        weight: 1.0,
      },
    ],
    setupInstructions: [
      "Distribute base-10 blocks to each student.",
      "Set out place-value charts in each table group.",
      "Have number cards ready for partner activities.",
    ],
    teachingHints: [
      "Start with concrete blocks before any abstract notation.",
      "Use 'bundling' language when 10 ones become 1 ten.",
      "Connect to money: pennies → dimes → dollars.",
      "Celebrate students who notice the place-value pattern.",
    ],
    commonChallenges: [
      "Confusing the position of a digit with its value.",
      "Difficulty regrouping when adding/subtracting.",
      "Misunderstanding the role of 0 as a placeholder.",
    ],
    recommendedStrategies: [
      "Concrete-pictorial-abstract progression",
      "Anchor chart with place-value vocabulary",
      "Partner work using number cards",
      "Quick checks with whiteboards",
    ],
    backgroundContext: "Second-grade math, mid-morning. Students have mastered counting to 100 and are building toward 1,000.",
    triggerBehaviors: ["confused", "engaged"],
    triggerProbability: 0.3,
    tags: ["place-value", "base-10", "number-sense"],
  },
  {
    id: "math_004_subtraction_regrouping",
    category: "Differentiation & UDL",
    title: "Subtraction with Regrouping (Borrowing)",
    description:
      "Teach the standard subtraction algorithm with regrouping, anchored in base-10 block models before moving to symbolic work.",
    type: "practice",
    difficulty: "advanced",
    subject: "Mathematics",
    gradeLevel: "3",
    topic: "Subtraction",
    durationMinutes: 40,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    studentOverlays: [
      {
        name: "Emma",
        initialState: { frustration: 0.5, mood: 0.4 },
        contextNote: "Emma struggled with this concept last week and is anxious about repeating it.",
      },
    ],
    objectives: [
      {
        id: "obj_1",
        description: "Identify when regrouping is necessary.",
        successCriteria: ["compares digits", "recognizes need to regroup"],
        weight: 1.5,
      },
      {
        id: "obj_2",
        description: "Execute the regrouping step accurately.",
        successCriteria: ["borrows correctly", "updates values"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Solve multi-digit subtraction problems independently.",
        successCriteria: ["calculates correctly", "shows work"],
        weight: 1.5,
      },
    ],
    setupInstructions: [
      "Prepare leveled regrouping worksheets.",
      "Place base-10 blocks at every table.",
      "Have a 'try again' bin for self-correction.",
    ],
    teachingHints: [
      "Use concrete blocks to demonstrate the trade before symbolic work.",
      "Slow think-aloud: 'I don't have enough ones, so I'll trade a ten.'",
      "Build confidence with non-regrouping problems first.",
      "Privately reassure Emma — give her a try before public sharing.",
    ],
    commonChallenges: [
      "Forgetting to reduce the digit you borrowed from.",
      "Confusing when regrouping is or isn't needed.",
      "Mechanical procedure with no conceptual understanding.",
    ],
    recommendedStrategies: [
      "Manipulatives for the regrouping trade",
      "Partner check after each problem",
      "Estimation for reasonableness check",
      "Provide an exit ticket with one regrouping and one non-regrouping problem",
    ],
    backgroundContext:
      "Third-grade math, end-of-unit. Students have practiced subtraction without regrouping; this is their second lesson on regrouping.",
    triggerBehaviors: ["frustrated", "confused"],
    triggerProbability: 0.5,
    tags: ["subtraction", "regrouping", "algorithms"],
  },
];

// ─── Science ────────────────────────────────────────────────────────────────

const scienceScenarios: Scenario[] = [
  {
    id: "sci_001_plant_life_cycle",
    category: "Engagement & Active Participation",
    title: "Exploring the Plant Life Cycle",
    description:
      "Students plant seeds, make observations, and connect what they see to the stages of a plant's life cycle.",
    type: "introduction",
    difficulty: "beginner",
    subject: "Science",
    gradeLevel: "2",
    topic: "Life Cycles",
    durationMinutes: 30,
    studentNames: ["Emma", "Jamal", "Sophia"],
    objectives: [
      {
        id: "obj_1",
        description: "Identify the stages of a plant's life cycle.",
        successCriteria: ["names stages", "sequences correctly"],
        weight: 1.0,
      },
      {
        id: "obj_2",
        description: "Record observations about plant growth.",
        successCriteria: ["records observations", "uses scientific language"],
        weight: 1.0,
      },
      {
        id: "obj_3",
        description: "Connect observations to life-cycle stages.",
        successCriteria: ["makes connections", "explains relationships"],
        weight: 1.5,
      },
    ],
    setupInstructions: [
      "Set up planting stations with seeds, soil, and small pots.",
      "Place magnifying glasses at each station.",
      "Distribute observation journals.",
      "Review safety: hand-washing, not eating seeds.",
    ],
    teachingHints: [
      "Open with a 'mystery seed' to spark curiosity.",
      "Have students predict before they plant.",
      "Show a time-lapse video of germination.",
      "Connect to seasons students see outside the window.",
    ],
    commonChallenges: [
      "Impatience with slow growth.",
      "Confusing germination with bloom.",
      "Forgetting one or more stages.",
    ],
    recommendedStrategies: [
      "Picture books about plant growth",
      "Class observation log on bulletin board",
      "Compare multiple seed types",
      "Songs or rhymes to sequence stages",
    ],
    backgroundContext:
      "Second-grade science, early spring. The classroom has a sunny window for a 'plant lab' the class will tend for the next six weeks.",
    triggerBehaviors: ["engaged", "excited"],
    triggerProbability: 0.5,
    tags: ["life-cycles", "plants", "observation", "hands-on"],
  },
  {
    id: "sci_002_water_cycle",
    category: "Engagement & Active Participation",
    title: "Modelling the Water Cycle",
    description:
      "Students explore evaporation, condensation, and precipitation through hands-on demonstrations and build their own water-cycle models.",
    type: "introduction",
    difficulty: "advanced",
    subject: "Science",
    gradeLevel: "4",
    topic: "Water Cycle",
    durationMinutes: 40,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    objectives: [
      {
        id: "obj_1",
        description: "Identify evaporation, condensation, and precipitation.",
        successCriteria: ["names processes", "explains each step"],
        weight: 1.5,
      },
      {
        id: "obj_2",
        description: "Explain that water changes state during the cycle.",
        successCriteria: ["recognizes evaporation", "understands condensation"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Build and label a water-cycle model.",
        successCriteria: ["includes all stages", "shows flow direction"],
        weight: 1.0,
      },
    ],
    setupInstructions: [
      "Prepare a heated water demo (teacher-controlled).",
      "Set out ziplock bag 'mini terrariums' for each pair.",
      "Distribute drawing paper and colored pencils for models.",
    ],
    teachingHints: [
      "Anchor in familiar examples (fog on a mirror, puddles drying).",
      "Demo evaporation visibly with warm water.",
      "Use a clear diagram as a constant visual anchor.",
      "Have students teach the cycle back to a partner.",
    ],
    commonChallenges: [
      "Believing water vapor disappears rather than rising.",
      "Mixing up condensation and precipitation.",
      "Remembering technical vocabulary.",
    ],
    recommendedStrategies: [
      "Multiple demos of each process",
      "Mnemonic or song for sequence",
      "Step-by-step drawing as a class",
      "Connect to today's weather",
    ],
    backgroundContext:
      "Fourth-grade science, mid-unit on weather. Students have already discussed clouds and types of precipitation.",
    triggerBehaviors: ["confused", "engaged"],
    triggerProbability: 0.35,
    tags: ["water-cycle", "states-of-matter", "weather"],
  },
];

// ─── Literacy ───────────────────────────────────────────────────────────────

const literacyScenarios: Scenario[] = [
  {
    id: "lit_001_main_idea",
    category: "Formative Assessment & Feedback",
    title: "Identifying the Main Idea in Stories",
    description:
      "Students practice picking out the main idea and supporting details using short, engaging texts.",
    type: "practice",
    difficulty: "intermediate",
    subject: "Literacy",
    gradeLevel: "3",
    topic: "Reading Comprehension",
    durationMinutes: 30,
    studentNames: ["Emma", "Jamal", "Sophia"],
    objectives: [
      {
        id: "obj_1",
        description: "Identify the main idea of a short text.",
        successCriteria: ["states main idea", "expresses in own words"],
        weight: 2.0,
      },
      {
        id: "obj_2",
        description: "Identify supporting details.",
        successCriteria: ["lists details", "connects to main idea"],
        weight: 1.5,
      },
      {
        id: "obj_3",
        description: "Apply strategies to find the main idea.",
        successCriteria: ["uses headings", "checks first/last paragraphs"],
        weight: 1.0,
      },
    ],
    setupInstructions: [
      "Choose two short, age-appropriate passages.",
      "Print main-idea graphic organizers.",
      "Have highlighters available.",
    ],
    teachingHints: [
      "Model a think-aloud on the first paragraph.",
      "Show how to use headings and topic sentences.",
      "Provide sentence stems: 'The main idea is __ because __'.",
      "Use think-pair-share before whole-class discussion.",
    ],
    commonChallenges: [
      "Confusing the most interesting detail with the main idea.",
      "Summarising in copy-paste sentences instead of own words.",
      "Difficulty with implicit main ideas.",
    ],
    recommendedStrategies: [
      "Start short and simple",
      "Explicit strategy instruction",
      "Graphic organisers",
      "Specific feedback on attempts",
    ],
    backgroundContext:
      "Third-grade literacy block. Students are reading at a range of levels — Emma is below grade level, Sophia above.",
    triggerBehaviors: ["confused", "engaged"],
    triggerProbability: 0.3,
    tags: ["reading", "comprehension", "main-idea"],
  },
  {
    id: "lit_002_descriptive_writing",
    category: "Engagement & Active Participation",
    title: "Descriptive Writing with Sensory Details",
    description:
      "Students learn to bring writing to life by adding sensory details and vivid language to descriptive paragraphs.",
    type: "practice",
    difficulty: "intermediate",
    subject: "Literacy",
    gradeLevel: "4",
    topic: "Writing",
    durationMinutes: 40,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    objectives: [
      {
        id: "obj_1",
        description: "Identify sensory details in mentor texts.",
        successCriteria: ["names senses", "identifies examples"],
        weight: 1.0,
      },
      {
        id: "obj_2",
        description: "Write a paragraph using multiple sensory details.",
        successCriteria: ["includes multiple senses", "uses vivid language"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Revise writing to add or improve details.",
        successCriteria: ["adds details", "improves word choice"],
        weight: 1.0,
      },
    ],
    setupInstructions: [
      "Choose a vivid mentor paragraph to read aloud.",
      "Prepare sensory word banks (sight, sound, touch, taste, smell).",
      "Provide drafting paper and a revision checklist.",
    ],
    teachingHints: [
      "Open with a sensory exploration (e.g., pass around an orange).",
      "Read the mentor text twice — once for enjoyment, once for craft.",
      "Model adding details to a flat sentence on the board.",
      "Celebrate specific examples from student work.",
    ],
    commonChallenges: [
      "Writing vague descriptions ('it was nice').",
      "Overusing cliché phrases.",
      "Reluctance to revise once a draft is written.",
    ],
    recommendedStrategies: [
      "Mentor texts as models",
      "Sensory word banks",
      "Model the revision process",
      "Sentence frames for reluctant writers",
    ],
    backgroundContext:
      "Fourth-grade writing workshop. Students are mid-way through a personal narrative unit.",
    triggerBehaviors: ["engaged", "frustrated"],
    triggerProbability: 0.3,
    tags: ["writing", "descriptive", "sensory-details"],
  },
  {
    id: "lit_003_phonics_blending",
    category: "Differentiation & UDL",
    title: "Blending Sounds to Read CVC Words",
    description:
      "Emerging readers practice segmenting and blending consonant-vowel-consonant words using sound cards and Elkonin boxes.",
    type: "introduction",
    difficulty: "beginner",
    subject: "Literacy",
    gradeLevel: "1",
    topic: "Phonics",
    durationMinutes: 25,
    studentNames: ["Emma", "Jamal"],
    objectives: [
      {
        id: "obj_1",
        description: "Segment a CVC word into individual sounds.",
        successCriteria: ["identifies sounds", "counts phonemes"],
        weight: 1.5,
      },
      {
        id: "obj_2",
        description: "Blend sounds smoothly into a CVC word.",
        successCriteria: ["sounds out", "reads word correctly"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Apply blending to unfamiliar CVC words.",
        successCriteria: ["attempts new words", "uses strategy"],
        weight: 1.0,
      },
    ],
    setupInstructions: [
      "Lay out letter cards (consonants in one pile, vowels in another).",
      "Prepare Elkonin sound boxes.",
      "Choose 6–8 target CVC words.",
    ],
    teachingHints: [
      "Begin with sounds the students already know well.",
      "Make blending a slow stretch, then a quick blend.",
      "Use big arm motions to model the blend.",
      "Celebrate every successful attempt.",
    ],
    commonChallenges: [
      "Difficulty hearing the middle vowel.",
      "Chopping sounds instead of blending them.",
      "Frustration when sounds don't immediately combine.",
    ],
    recommendedStrategies: [
      "Elkonin sound boxes",
      "Magnetic letters or letter tiles",
      "Songs / chants for blending",
      "Immediate positive feedback",
    ],
    backgroundContext:
      "First-grade small-group phonics. The two students are reading at similar levels and benefit from peer modelling.",
    triggerBehaviors: ["frustrated", "engaged"],
    triggerProbability: 0.35,
    tags: ["phonics", "blending", "beginning-reading"],
  },
];

// ─── Classroom Management ───────────────────────────────────────────────────

const classroomManagementScenarios: Scenario[] = [
  {
    id: "cmg_001_off_task_redirect",
    category: "Positive Behavior Support & Redirection",
    title: "Redirecting Off-Task Behavior Respectfully",
    description:
      "Marcus is repeatedly off-task during a science lesson. Practice positive redirection strategies that preserve student dignity and lesson momentum.",
    type: "behavioral",
    difficulty: "intermediate",
    subject: "Classroom Management",
    gradeLevel: "4",
    topic: "Behavior Management",
    durationMinutes: 15,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    studentOverlays: [
      {
        name: "Marcus",
        initialState: { engagement: 0.2, frustration: 0.7, energy: 0.9, attentionSpan: 0.3 },
        contextNote: "Marcus didn't sleep well last night and is bouncing in his seat.",
      },
    ],
    objectives: [
      {
        id: "obj_1",
        description: "Redirect behavior without disrupting the lesson.",
        successCriteria: ["uses proximity", "minimal disruption"],
        weight: 2.0,
      },
      {
        id: "obj_2",
        description: "Maintain a positive classroom climate.",
        successCriteria: ["respectful tone", "preserves dignity"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Prevent escalation of the behavior.",
        successCriteria: ["defuses situation", "maintains control"],
        weight: 1.5,
      },
    ],
    setupInstructions: [
      "Have a planned proximity path through the room.",
      "Identify a 'job' you can offer Marcus (passing papers, holding a chart).",
      "Pre-plan a 1-minute movement break option.",
    ],
    teachingHints: [
      "Try proximity and eye contact before saying anything.",
      "Give a calm, private reminder of the expectation.",
      "Acknowledge the need behind the behavior, not just the behavior.",
      "Offer a choice when appropriate.",
    ],
    commonChallenges: [
      "Staying calm when frustrated yourself.",
      "Avoiding public callouts that embarrass the student.",
      "Not getting drawn into a power struggle.",
      "Maintaining momentum for the other students.",
    ],
    recommendedStrategies: [
      "Non-verbal cues first",
      "Give the student a job or responsibility",
      "Use 'when-then' statements",
      "Offer a movement break",
      "Connect consequences to choices, not personality",
    ],
    backgroundContext:
      "Fourth-grade afternoon science block, last 15 minutes before specials. Marcus has been off-task for the past two lessons.",
    triggerBehaviors: ["frustrated", "bored", "excited"],
    triggerProbability: 0.55,
    tags: ["behavior", "management", "positive-discipline"],
  },
  {
    id: "cmg_002_inclusive_participation",
    category: "Engagement & Active Participation",
    title: "Encouraging a Shy Student to Participate",
    description:
      "Emma never volunteers in whole-class discussion. Find ways to invite her in without forcing her into the spotlight.",
    type: "intervention",
    difficulty: "intermediate",
    subject: "Classroom Management",
    gradeLevel: "3",
    topic: "Participation",
    durationMinutes: 20,
    studentNames: ["Emma", "Jamal", "Sophia"],
    studentOverlays: [
      {
        name: "Emma",
        initialState: { engagement: 0.6, mood: 0.5, frustration: 0.2 },
        contextNote: "Emma has strong written work but rarely speaks in class.",
      },
    ],
    objectives: [
      {
        id: "obj_1",
        description: "Encourage participation without pressuring.",
        successCriteria: ["provides options", "respects choice"],
        weight: 1.5,
      },
      {
        id: "obj_2",
        description: "Build student confidence over time.",
        successCriteria: ["takes small steps", "celebrates attempts"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Create an inclusive participation environment.",
        successCriteria: ["multiple participation methods", "all voices valued"],
        weight: 1.5,
      },
    ],
    setupInstructions: [
      "Plan multiple participation modes (written, partner, small group, whole class).",
      "Have a private conversation with Emma earlier in the day.",
      "Identify a low-risk question she has already answered correctly in writing.",
    ],
    teachingHints: [
      "Use think-pair-share so Emma rehearses with one peer first.",
      "Give visible wait time before calling on anyone.",
      "Offer 'pass' as a respectful option.",
      "Privately acknowledge contributions she makes.",
    ],
    commonChallenges: [
      "Resisting the urge to call on Emma to 'make her' speak.",
      "Ensuring her thinking is heard even when she doesn't speak.",
      "Building confidence gradually without overcorrection.",
    ],
    recommendedStrategies: [
      "Think-pair-share",
      "Written response options",
      "Strategic pairing with kind, confident peers",
      "Private praise for participation attempts",
    ],
    backgroundContext: "Third-grade morning meeting. Emma's parents have shared that she is anxious about being wrong in front of peers.",
    triggerBehaviors: ["normal", "engaged"],
    triggerProbability: 0.2,
    tags: ["participation", "shy-students", "inclusion"],
  },
  {
    id: "cmg_003_group_dynamics",
    category: "Cooperative Learning Structures",
    title: "Managing Productive Group Work",
    description:
      "During group work Sophia dominates while Emma stays silent. Establish structures that balance participation across all students.",
    type: "collaborative",
    difficulty: "intermediate",
    subject: "Classroom Management",
    gradeLevel: "4",
    topic: "Collaborative Learning",
    durationMinutes: 30,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    objectives: [
      {
        id: "obj_1",
        description: "Establish clear roles and expectations for group work.",
        successCriteria: ["assigns roles", "explains expectations"],
        weight: 1.5,
      },
      {
        id: "obj_2",
        description: "Ensure all students participate.",
        successCriteria: ["monitors participation", "encourages involvement"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Manage group conflict respectfully.",
        successCriteria: ["addresses issues", "maintains respect"],
        weight: 1.5,
      },
    ],
    setupInstructions: [
      "Prepare role cards (Leader, Recorder, Reporter, Materials).",
      "Display the collaboration rubric.",
      "Plan a 'check-in' question for the midpoint.",
    ],
    teachingHints: [
      "Assign roles deliberately; rotate them across lessons.",
      "Use turn-taking tokens (each student gets 2 talk chips).",
      "Circulate to monitor — don't sit at your desk.",
      "Name and celebrate quieter students' contributions.",
    ],
    commonChallenges: [
      "One student monopolising the conversation.",
      "Quieter students being talked over.",
      "Off-task behavior in groups out of your sightline.",
    ],
    recommendedStrategies: [
      "Rotating role assignments",
      "Talk chips or other turn-taking tools",
      "Mid-task check-in",
      "Public celebration of balanced groups",
    ],
    backgroundContext:
      "Fourth-grade social studies. Groups of four are researching state symbols for a poster project.",
    triggerBehaviors: ["engaged", "frustrated", "bored"],
    triggerProbability: 0.4,
    tags: ["group-work", "collaboration", "classroom-management"],
  },
  {
    id: "cmg_004_differentiated_instruction",
    category: "Differentiation & UDL",
    title: "Meeting Diverse Learning Needs in One Lesson",
    description:
      "Emma needs scaffolding, Sophia needs challenge, and Marcus needs movement. Practice differentiating instruction in real time.",
    type: "differentiated",
    difficulty: "advanced",
    subject: "Classroom Management",
    gradeLevel: "3",
    topic: "Differentiated Instruction",
    durationMinutes: 40,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    studentOverlays: [
      {
        name: "Emma",
        initialState: { comprehension: 0.2, frustration: 0.6, mood: 0.5 },
        contextNote: "Emma is two months behind grade level in this skill.",
      },
      {
        name: "Sophia",
        initialState: { comprehension: 0.9, engagement: 0.5 },
        contextNote: "Sophia mastered this skill in second grade.",
      },
      {
        name: "Marcus",
        initialState: { engagement: 0.4, energy: 0.9, attentionSpan: 0.4 },
        contextNote: "Marcus needs to move every 10 minutes or he disengages.",
      },
    ],
    objectives: [
      {
        id: "obj_1",
        description: "Assess individual student needs accurately.",
        successCriteria: ["identifies skill levels", "recognizes learning styles"],
        weight: 2.0,
      },
      {
        id: "obj_2",
        description: "Provide appropriate scaffolds for struggling students.",
        successCriteria: ["offers support", "maintains high expectations"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Challenge advanced students with meaningful extensions.",
        successCriteria: ["provides enrichment", "maintains engagement"],
        weight: 1.5,
      },
    ],
    setupInstructions: [
      "Prepare tiered tasks (support / on-level / extension) on the same concept.",
      "Set up flexible grouping zones in the room.",
      "Have manipulatives for support and 'challenge cards' for extension.",
    ],
    teachingHints: [
      "Begin with a whole-group hook, then break into differentiated tasks.",
      "Make tiered tasks look similar so no student feels singled out.",
      "Offer choice in how to demonstrate understanding.",
      "Build a movement break into the lesson for Marcus and the class.",
    ],
    commonChallenges: [
      "Managing multiple groups simultaneously.",
      "Feeling like you're shortchanging someone.",
      "Advanced learners finishing early and disengaging.",
      "Struggling learners feeling singled out.",
    ],
    recommendedStrategies: [
      "Stations or centers",
      "Tiered tasks that look similar",
      "Strategic pairing for peer support",
      "Choice boards",
      "Student self-monitoring checklists",
    ],
    backgroundContext:
      "Third-grade math, one week before the district benchmark assessment. The teacher must meet a wide range of student needs in a single 40-minute block.",
    triggerBehaviors: ["frustrated", "bored", "engaged"],
    triggerProbability: 0.5,
    tags: ["differentiation", "inclusion", "tiered-instruction"],
  },
  {
    id: "cmg_005_peer_conflict",
    category: "De-escalation & Conflict Resolution",
    title: "Peer Conflict Spilling into Class Time",
    description:
      "Jamal and Marcus had an argument at recess. Tension is now affecting the whole class. Navigate the lesson while addressing the conflict.",
    type: "behavioral",
    difficulty: "advanced",
    subject: "Classroom Management",
    gradeLevel: "5",
    topic: "Social Dynamics",
    durationMinutes: 30,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    studentOverlays: [
      {
        name: "Jamal",
        initialState: { mood: 0.3, engagement: 0.3, frustration: 0.6 },
        contextNote: "Jamal feels the recess argument was unfair to him.",
      },
      {
        name: "Marcus",
        initialState: { mood: 0.3, engagement: 0.3, frustration: 0.6 },
        contextNote: "Marcus is sulking and won't look at Jamal.",
      },
    ],
    objectives: [
      {
        id: "obj_1",
        description: "Continue the lesson despite the tension.",
        successCriteria: ["keeps lesson on track", "all students engaged"],
        weight: 1.5,
      },
      {
        id: "obj_2",
        description: "Address the social conflict appropriately.",
        successCriteria: ["acknowledges feelings", "plans next steps"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Maintain a positive classroom climate.",
        successCriteria: ["respectful tone", "models conflict skills"],
        weight: 1.5,
      },
    ],
    setupInstructions: [
      "Plan a brief, calm acknowledgment of the recess situation.",
      "Decide on a private check-in time for Jamal and Marcus (after the lesson).",
      "Prepare partner work that keeps them separated for now.",
    ],
    teachingHints: [
      "Acknowledge that 'something happened at recess' without re-litigating it.",
      "Use clear, calm transitions to refocus the class.",
      "Give Jamal and Marcus a non-shared task so they can cool down.",
      "Plan a restorative conversation for later, not during the lesson.",
    ],
    commonChallenges: [
      "Ignoring the elephant in the room (which makes it worse).",
      "Letting the conflict consume class time.",
      "Picking a side accidentally.",
    ],
    recommendedStrategies: [
      "Short, neutral acknowledgment",
      "Strategic seating / pairing",
      "Restorative conversation later",
      "Reinforce community norms",
    ],
    backgroundContext:
      "Fifth-grade reading block, mid-morning. Jamal and Marcus are usually friends.",
    triggerBehaviors: ["frustrated", "normal"],
    triggerProbability: 0.45,
    tags: ["peer-conflict", "social-emotional", "classroom-management"],
  },
  {
    id: "cmg_006_test_anxiety",
    category: "Social-Emotional Learning",
    title: "Multiple Needs Before a Test",
    description:
      "It's the day before a math test. Emma is anxious, Sophia finished review early and is bored, Marcus is antsy. Juggle all three while keeping the lesson on track.",
    type: "differentiated",
    difficulty: "advanced",
    subject: "Classroom Management",
    gradeLevel: "4",
    topic: "Multiplication Review",
    durationMinutes: 30,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    studentOverlays: [
      {
        name: "Emma",
        initialState: { mood: 0.3, frustration: 0.6, engagement: 0.5 },
        contextNote: "Emma told you privately she's worried about failing the test.",
      },
      {
        name: "Sophia",
        initialState: { engagement: 0.4, comprehension: 0.9 },
        contextNote: "Sophia finished the review packet in 5 minutes.",
      },
      {
        name: "Marcus",
        initialState: { energy: 0.9, attentionSpan: 0.3 },
        contextNote: "Marcus is ready to move; he's been still for 40 minutes.",
      },
    ],
    objectives: [
      {
        id: "obj_1",
        description: "Review multiplication for tomorrow's test.",
        successCriteria: ["covers key concepts", "checks understanding"],
        weight: 1.5,
      },
      {
        id: "obj_2",
        description: "Support the anxious student.",
        successCriteria: ["reassures privately", "builds confidence"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Challenge the advanced learner.",
        successCriteria: ["provides extension", "maintains engagement"],
        weight: 1.5,
      },
      {
        id: "obj_4",
        description: "Manage the kinesthetic learner's energy.",
        successCriteria: ["provides movement", "redirects positively"],
        weight: 1.5,
      },
    ],
    setupInstructions: [
      "Prepare a leveled review packet.",
      "Have an extension challenge card ready for Sophia.",
      "Plan a movement-based review activity (e.g., 'around-the-world').",
      "Identify a quiet moment for a 1-minute check-in with Emma.",
    ],
    teachingHints: [
      "Open with a confidence-builder: a problem most can solve.",
      "Quietly tell Emma which problem types she should focus on.",
      "Give Sophia a 'teach a friend' or extension task.",
      "Break the review into short chunks with a movement transition.",
    ],
    commonChallenges: [
      "Trying to address everyone at once and losing the lesson.",
      "Forgetting the anxious student in the bustle.",
      "Letting the advanced learner become a behavior issue.",
    ],
    recommendedStrategies: [
      "Tiered review tasks",
      "Private encouragement",
      "Movement-based review",
      "Peer tutoring (Sophia helps a partner)",
    ],
    backgroundContext:
      "Fourth-grade math, day before the unit test. The classroom mood is a mix of nerves and end-of-unit fatigue.",
    triggerBehaviors: ["frustrated", "bored", "excited"],
    triggerProbability: 0.55,
    tags: ["test-prep", "differentiation", "anxiety", "classroom-management"],
  },
];

// ─── Professional Practice (cross-cutting program competencies) ─────────────

const professionalPracticeScenarios: Scenario[] = [
  // ── Routines, Procedures & Transitions ────────────────────────────────────
  {
    id: "rpt_001_first_day_signals",
    category: "Routines, Procedures & Transitions",
    title: "First-Day Hand Signals & Voice Levels",
    description:
      "It's the first day of school. Teach the class your hand-signal system (quiet, bathroom, water, question) and the 0–4 voice-level chart before any instruction.",
    type: "introduction",
    difficulty: "beginner",
    subject: "Classroom Management",
    gradeLevel: "1",
    topic: "Procedures & Expectations",
    durationMinutes: 20,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    objectives: [
      { id: "obj_1", description: "Model each hand signal explicitly.", successCriteria: ["names each signal", "demonstrates each signal"], weight: 1.5 },
      { id: "obj_2", description: "Have students practice signals together.", successCriteria: ["all-class practice", "individual check"], weight: 2.0 },
      { id: "obj_3", description: "Introduce and rehearse 0–4 voice levels.", successCriteria: ["explains levels", "students whisper-talk-share"], weight: 1.5 },
    ],
    setupInstructions: [
      "Post a hand-signal anchor chart at student eye level.",
      "Post the voice-level chart near the front board.",
      "Have a small bell or chime for signaling whole-class attention.",
    ],
    teachingHints: [
      "Model first, then have students mirror you (2–3 reps each).",
      "Practice the bathroom signal by having every student try it.",
      "Celebrate clean attempts with specific praise: 'Beautiful Level 1 voice, Jamal.'",
      "Re-teach the very first time a signal is missed — don't wait.",
    ],
    commonChallenges: [
      "Talking through your own demonstration.",
      "Skipping the rehearsal step and assuming kids will remember.",
      "Forgetting to reinforce the signals in the next 10 minutes.",
    ],
    recommendedStrategies: [
      "Anchor charts at eye level",
      "Choral and individual rehearsal",
      "Specific positive narration",
      "Immediate re-teach for any miss",
    ],
    backgroundContext: "Day 1 of the school year. Students don't know each other or you yet.",
    triggerBehaviors: ["excited", "normal"],
    triggerProbability: 0.4,
    tags: ["first-week", "procedures", "wong", "signals"],
  },
  {
    id: "rpt_002_morning_arrival",
    category: "Routines, Procedures & Transitions",
    title: "Morning Arrival & Unpacking Routine",
    description:
      "Students are arriving from buses with backpacks, lunch boxes, and notes from home. Run a calm morning-arrival routine that gets everyone settled within 7 minutes.",
    type: "practice",
    difficulty: "beginner",
    subject: "Classroom Management",
    gradeLevel: "2",
    topic: "Arrival Procedures",
    durationMinutes: 10,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    objectives: [
      { id: "obj_1", description: "Greet every student at the door.", successCriteria: ["uses name", "eye contact"], weight: 1.5 },
      { id: "obj_2", description: "Cue the unpack sequence (coat → backpack → notes → seat).", successCriteria: ["clear sequence", "visual reminder"], weight: 2.0 },
      { id: "obj_3", description: "Get whole class to the morning task within 7 minutes.", successCriteria: ["timer used", "task posted"], weight: 1.5 },
    ],
    setupInstructions: [
      "Post a 4-step arrival visual at the cubby area.",
      "Have the morning soft-start activity on each desk.",
      "Stand at the door with a calm greeting.",
    ],
    teachingHints: [
      "A 5-second greeting per student is plenty — keep the line moving.",
      "Use the visual to redirect instead of repeating yourself.",
      "Acknowledge students who follow the sequence independently.",
      "Don't start the lesson until 90%+ are on the soft-start.",
    ],
    commonChallenges: [
      "Getting drawn into a long conversation while the line stalls.",
      "Forgetting to set up the soft-start in advance.",
      "Letting unpacking drag past 10 minutes.",
    ],
    recommendedStrategies: [
      "Door greeting",
      "Visual sequence anchor",
      "Soft-start activity on desks",
      "Specific positive narration",
    ],
    backgroundContext: "It's Tuesday morning, week 3 of school. Students know the routine but Marcus often forgets one step.",
    triggerBehaviors: ["excited", "normal", "tired"],
    triggerProbability: 0.4,
    tags: ["arrival", "procedures", "morning", "first-week"],
  },
  {
    id: "rpt_003_recess_to_reading",
    category: "Routines, Procedures & Transitions",
    title: "Transition from Recess to Reading Block",
    description:
      "Students come in from recess sweaty, loud, and energized. Bring the class to a focused reading block in under 4 minutes using a calming transition.",
    type: "practice",
    difficulty: "intermediate",
    subject: "Classroom Management",
    gradeLevel: "3",
    topic: "Transitions",
    durationMinutes: 8,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    studentOverlays: [
      { name: "Marcus", initialState: { energy: 0.95, attentionSpan: 0.3, engagement: 0.4 }, contextNote: "Marcus was the goalie in soccer — still wound up." },
      { name: "Jamal", initialState: { energy: 0.9, engagement: 0.5 }, contextNote: "Jamal got into a dispute over the kickball score." },
    ],
    objectives: [
      { id: "obj_1", description: "Use a calming transition signal (chime, breathing, etc.).", successCriteria: ["signal modeled", "students respond"], weight: 1.5 },
      { id: "obj_2", description: "Acknowledge the energy without amplifying it.", successCriteria: ["calm tone", "neutral observation"], weight: 2.0 },
      { id: "obj_3", description: "Land in the reading block ready to read silently in under 4 minutes.", successCriteria: ["books out", "voices off"], weight: 2.0 },
    ],
    setupInstructions: [
      "Have a chime or quiet music ready at the door.",
      "Books and a 'reading goal' anchor visible.",
      "Pre-plan a 30-second breathing or stretching reset.",
    ],
    teachingHints: [
      "Lower your voice — don't try to outvolume the energy.",
      "Use a count-down (5-4-3-2-1) tied to a specific student action.",
      "Run a brief breathing reset before any directive.",
      "Don't begin the lesson until voices are at Level 0.",
    ],
    commonChallenges: [
      "Trying to start the lesson immediately and losing the class.",
      "Raising your voice and triggering more chaos.",
      "Punishing the whole class for one student's energy.",
    ],
    recommendedStrategies: [
      "Calming signal",
      "Brief breathing or stretching reset",
      "Lowered teacher voice",
      "Specific positive narration",
    ],
    backgroundContext: "Right after lunch recess. Reading block runs 1:00–1:45.",
    triggerBehaviors: ["excited", "frustrated", "engaged"],
    triggerProbability: 0.55,
    tags: ["transition", "recess", "energy-management"],
  },

  // ── Building Classroom Community ──────────────────────────────────────────
  {
    id: "com_001_morning_meeting",
    category: "Building Classroom Community",
    title: "Morning Meeting Greeting Circle",
    description:
      "Run a Responsive Classroom–style morning meeting: greeting, share, group activity, morning message. Build community in 15 minutes.",
    type: "practice",
    difficulty: "intermediate",
    subject: "Classroom Management",
    gradeLevel: "2",
    topic: "Morning Meeting",
    durationMinutes: 15,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    objectives: [
      { id: "obj_1", description: "Model a sincere greeting that names each student.", successCriteria: ["uses name", "makes eye contact"], weight: 1.5 },
      { id: "obj_2", description: "Facilitate the share with active listening.", successCriteria: ["one speaker", "listeners attend"], weight: 2.0 },
      { id: "obj_3", description: "Close with a short group activity that builds belonging.", successCriteria: ["all participate", "positive tone"], weight: 1.5 },
    ],
    setupInstructions: [
      "Arrange chairs or floor spots in a circle.",
      "Choose a low-risk share prompt (favorite breakfast, weekend high).",
      "Plan a brief unison activity (clap-pattern, count-to-10 group).",
    ],
    teachingHints: [
      "Use a consistent greeting structure — handshake, high-five, or name.",
      "Honor pass-options for students who don't want to share.",
      "Keep the share to ~30 seconds per student to maintain attention.",
      "Reference the morning message as the bridge to academics.",
    ],
    commonChallenges: [
      "Greetings becoming silly or off-task.",
      "Shares running long and losing attention.",
      "Students opting out and feeling excluded.",
    ],
    recommendedStrategies: [
      "Consistent greeting protocol",
      "Pass option for shares",
      "Time-bounded structure",
      "Linked morning message",
    ],
    backgroundContext: "Wednesday morning, mid-year. The class has done morning meetings since week 1.",
    triggerBehaviors: ["normal", "engaged"],
    triggerProbability: 0.2,
    tags: ["morning-meeting", "responsive-classroom", "community"],
  },
  {
    id: "com_002_new_student_midyear",
    category: "Building Classroom Community",
    title: "Welcoming a New Student Mid-Year",
    description:
      "A new student joined this morning. Introduce them, assign a buddy, and pre-empt the awkward silence at recess.",
    type: "intervention",
    difficulty: "intermediate",
    subject: "Classroom Management",
    gradeLevel: "4",
    topic: "Community & Belonging",
    durationMinutes: 15,
    studentNames: ["Emma", "Jamal", "Sophia"],
    studentOverlays: [
      { name: "Emma", initialState: { mood: 0.5, engagement: 0.5 }, contextNote: "Emma remembers being a new student last year." },
      { name: "Sophia", initialState: { engagement: 0.7 }, contextNote: "Sophia volunteered to be class greeter." },
    ],
    objectives: [
      { id: "obj_1", description: "Introduce the new student warmly without putting them on the spot.", successCriteria: ["brief, low-key intro", "no demand to share"], weight: 1.5 },
      { id: "obj_2", description: "Assign a thoughtful buddy.", successCriteria: ["matches personality", "explains buddy role"], weight: 2.0 },
      { id: "obj_3", description: "Set up a plan for recess and lunch.", successCriteria: ["named lunch table", "recess buddy"], weight: 1.5 },
    ],
    setupInstructions: [
      "Pre-fill a name tag and welcome packet.",
      "Identify a buddy who is kind, not just popular.",
      "Save a desk near the buddy.",
    ],
    teachingHints: [
      "Keep the public introduction to 20 seconds.",
      "Give the new student a choice: introduce themselves or just wave.",
      "Brief the buddy privately about what's expected.",
      "Check in with the new student at the end of the day.",
    ],
    commonChallenges: [
      "Putting the new student on the spot to perform.",
      "Picking the wrong buddy (popular but indifferent).",
      "Forgetting to follow up after the first hour.",
    ],
    recommendedStrategies: [
      "Low-key public introduction",
      "Thoughtful buddy matching",
      "Recess + lunch plan",
      "End-of-day private check-in",
    ],
    backgroundContext: "Mid-November. The new student transferred from another district and looks nervous.",
    triggerBehaviors: ["normal", "engaged"],
    triggerProbability: 0.25,
    tags: ["new-student", "belonging", "community", "buddy-system"],
  },

  // ── Positive Behavior Support & Redirection (extra) ───────────────────────
  {
    id: "pbs_001_whole_class_reset",
    category: "Positive Behavior Support & Redirection",
    title: "Whole-Class Reset Using PBIS Routines",
    description:
      "The whole class has slid into off-task chatter during independent work. Use your PBIS class-wide system to reset without lecturing or punishing.",
    type: "behavioral",
    difficulty: "intermediate",
    subject: "Classroom Management",
    gradeLevel: "3",
    topic: "Class-wide PBIS",
    durationMinutes: 10,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    studentOverlays: [
      { name: "Marcus", initialState: { engagement: 0.3, energy: 0.7 } },
      { name: "Jamal", initialState: { engagement: 0.4 } },
    ],
    objectives: [
      { id: "obj_1", description: "Use the class signal calmly.", successCriteria: ["chime/clap signal", "wait for full quiet"], weight: 1.5 },
      { id: "obj_2", description: "Re-state the expectation positively.", successCriteria: ["names the expectation", "no lecture"], weight: 2.0 },
      { id: "obj_3", description: "Reinforce students who reset first.", successCriteria: ["specific praise", "names individuals"], weight: 1.5 },
    ],
    setupInstructions: [
      "Have your attention signal ready (chime/clap-back).",
      "Know your three classroom expectations cold.",
      "Have a token/point system visible.",
    ],
    teachingHints: [
      "Wait for 100% before speaking — even if it takes 20 seconds.",
      "Use a positive frame: 'Show me Level 1 voices' not 'Stop talking.'",
      "Award a class point for fast reset, narrated aloud.",
      "Don't repeat the lecture — just re-state and move on.",
    ],
    commonChallenges: [
      "Talking over students still chatting.",
      "Lecturing the whole class for one or two students.",
      "Skipping the reinforcement step.",
    ],
    recommendedStrategies: [
      "Wait for 100% attention",
      "Positive re-statement of expectation",
      "Specific positive narration",
      "Class-wide reinforcement",
    ],
    backgroundContext: "Mid-morning independent work. The chatter started small and snowballed.",
    triggerBehaviors: ["bored", "normal"],
    triggerProbability: 0.45,
    tags: ["pbis", "whole-class", "reset", "expectations"],
  },

  // ── De-escalation & Conflict Resolution (extra) ───────────────────────────
  {
    id: "dec_001_work_refusal",
    category: "De-escalation & Conflict Resolution",
    title: "Student Refusing to Work — Arms Crossed",
    description:
      "Marcus has put his head down and refuses to start the math assignment. Avoid a public power struggle and re-engage him within a few minutes.",
    type: "behavioral",
    difficulty: "advanced",
    subject: "Classroom Management",
    gradeLevel: "4",
    topic: "De-escalation",
    durationMinutes: 10,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    studentOverlays: [
      { name: "Marcus", initialState: { mood: 0.2, engagement: 0.1, frustration: 0.7, energy: 0.5 }, contextNote: "Marcus failed the last quiz and feels dumb in math." },
    ],
    objectives: [
      { id: "obj_1", description: "Approach privately without escalating.", successCriteria: ["proximity, not confrontation", "quiet voice"], weight: 2.0 },
      { id: "obj_2", description: "Validate the feeling before redirecting.", successCriteria: ["names the feeling", "no judgment"], weight: 2.0 },
      { id: "obj_3", description: "Offer a face-saving entry point.", successCriteria: ["choice or scaffold", "small first step"], weight: 1.5 },
    ],
    setupInstructions: [
      "Plan a small first-step (one problem, half the worksheet).",
      "Identify a private spot to talk if needed.",
      "Know the student's recent struggles in this subject.",
    ],
    teachingHints: [
      "Drop to eye level and keep your voice quiet.",
      "Validate first: 'This feels hard right now. I get it.'",
      "Offer two acceptable choices: 'Start with #1 or with the picture problem?'",
      "Don't demand eye contact or compliance in front of peers.",
    ],
    commonChallenges: [
      "Public confrontation that becomes a power struggle.",
      "Punishing instead of supporting.",
      "Demanding compliance the student literally cannot give right now.",
    ],
    recommendedStrategies: [
      "Private proximity",
      "Emotion validation",
      "Two-choice offer",
      "Face-saving small step",
    ],
    backgroundContext: "Math block, post-lunch. Marcus has had two work-refusals this week.",
    triggerBehaviors: ["frustrated", "tired"],
    triggerProbability: 0.6,
    tags: ["de-escalation", "refusal", "power-struggle", "trauma-informed"],
  },

  // ── Engagement & Active Participation (extra) ─────────────────────────────
  {
    id: "eng_001_equity_sticks",
    category: "Engagement & Active Participation",
    title: "Cold-Call vs. Equity Sticks",
    description:
      "You want to hear from every student during a science discussion — not just the same three hands. Practice equitable participation structures without singling anyone out.",
    type: "practice",
    difficulty: "intermediate",
    subject: "Science",
    gradeLevel: "4",
    topic: "Equitable Discussion",
    durationMinutes: 20,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    studentOverlays: [
      { name: "Emma", initialState: { engagement: 0.7 }, contextNote: "Emma has answers but never volunteers." },
      { name: "Jamal", initialState: { engagement: 0.9 }, contextNote: "Jamal raises his hand for every single question." },
    ],
    objectives: [
      { id: "obj_1", description: "Use think-time + turn-and-talk before any cold-call.", successCriteria: ["5-sec wait", "partner talk"], weight: 2.0 },
      { id: "obj_2", description: "Use equity sticks or no-opt-out structures.", successCriteria: ["random selection", "warm hand-off allowed"], weight: 1.5 },
      { id: "obj_3", description: "Distribute participation across the class.", successCriteria: ["multiple voices", "quieter students included"], weight: 2.0 },
    ],
    setupInstructions: [
      "Prepare equity sticks (or a digital random picker).",
      "Plan one open-ended discussion question.",
      "Decide your 'phone-a-friend' protocol for stuck students.",
    ],
    teachingHints: [
      "Always think-pair-share before calling on anyone cold.",
      "Use 'no opt-out' but allow 'phone a friend' as a face-saver.",
      "Track who has spoken on a simple grid.",
      "Praise the thinking, not just the right answer.",
    ],
    commonChallenges: [
      "Reverting to calling on raised hands only.",
      "Embarrassing a student who doesn't know.",
      "Letting Jamal answer every time because it's faster.",
    ],
    recommendedStrategies: [
      "Wait time (5+ seconds)",
      "Think-pair-share",
      "Equity sticks",
      "Phone-a-friend / warm hand-off",
    ],
    backgroundContext: "Science discussion about why leaves change color. Half the class is silent.",
    triggerBehaviors: ["engaged", "normal"],
    triggerProbability: 0.3,
    tags: ["equity", "discussion", "wait-time", "participation"],
  },
  {
    id: "eng_002_post_assembly",
    category: "Engagement & Active Participation",
    title: "Re-engaging After a Long Assembly",
    description:
      "The class just came back from a 45-minute pep rally. You have 20 minutes left for math practice. Re-engage their brains without fighting their bodies.",
    type: "practice",
    difficulty: "intermediate",
    subject: "Classroom Management",
    gradeLevel: "5",
    topic: "Re-engagement",
    durationMinutes: 20,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    studentOverlays: [
      { name: "Marcus", initialState: { energy: 0.95, attentionSpan: 0.2 } },
      { name: "Jamal", initialState: { energy: 0.85, engagement: 0.4 } },
    ],
    objectives: [
      { id: "obj_1", description: "Acknowledge the high energy with humor.", successCriteria: ["names the energy", "humor without sarcasm"], weight: 1.0 },
      { id: "obj_2", description: "Use a short brain-break before the cognitive task.", successCriteria: ["movement break", "transition signal"], weight: 2.0 },
      { id: "obj_3", description: "Shrink the cognitive task to fit the remaining attention.", successCriteria: ["scoped task", "clear stopping point"], weight: 1.5 },
    ],
    setupInstructions: [
      "Have a 2-minute brain-break planned (yoga, dance, stretch).",
      "Scope down the math task to 'just these 3 problems.'",
      "Have an exit ticket ready.",
    ],
    teachingHints: [
      "Don't fight the energy — channel it with a brain break.",
      "Promise a quick task with a real stopping point.",
      "Use a stand-and-share for the first problem to keep bodies moving.",
      "End with a quick exit ticket so they leave with closure.",
    ],
    commonChallenges: [
      "Trying to start the lesson cold.",
      "Lecturing about behavior instead of leveraging movement.",
      "Over-scoping the task and losing the class.",
    ],
    recommendedStrategies: [
      "Acknowledge + name the energy",
      "Movement brain-break",
      "Scoped task",
      "Stand-and-share",
    ],
    backgroundContext: "Friday afternoon, last block before dismissal.",
    triggerBehaviors: ["excited", "bored"],
    triggerProbability: 0.55,
    tags: ["energy-management", "brain-break", "re-engagement"],
  },

  // ── Social-Emotional Learning (extra) ─────────────────────────────────────
  {
    id: "sel_001_bullying_disclosure",
    category: "Social-Emotional Learning",
    title: "Student Privately Discloses Bullying",
    description:
      "At the end of the day, Emma quietly tells you another student has been calling her names on the bus. Respond with care, follow protocol, and don't make it worse.",
    type: "intervention",
    difficulty: "advanced",
    subject: "Classroom Management",
    gradeLevel: "4",
    topic: "Bullying Response",
    durationMinutes: 15,
    studentNames: ["Emma"],
    studentOverlays: [
      { name: "Emma", initialState: { mood: 0.2, engagement: 0.4, frustration: 0.7 }, contextNote: "Emma is on the verge of tears." },
    ],
    objectives: [
      { id: "obj_1", description: "Listen without interrupting or minimizing.", successCriteria: ["full attention", "no 'just ignore them'"], weight: 2.0 },
      { id: "obj_2", description: "Validate and thank the student for telling you.", successCriteria: ["names courage", "thanks them"], weight: 2.0 },
      { id: "obj_3", description: "Explain next steps and follow your school's protocol.", successCriteria: ["clear next steps", "involves counselor/admin"], weight: 2.0 },
    ],
    setupInstructions: [
      "Know your school's bullying-response protocol.",
      "Move to a private spot in the room.",
      "Have a notepad to capture details accurately.",
    ],
    teachingHints: [
      "Lead with: 'Thank you for telling me. I believe you.'",
      "Avoid 'are you sure?' or 'maybe they were just teasing.'",
      "Be honest: tell her what you will and won't do confidentially.",
      "Document immediately and contact the counselor before end of day.",
    ],
    commonChallenges: [
      "Minimizing ('kids will be kids').",
      "Promising confidentiality you can't keep.",
      "Pushing the student to confront the bully directly.",
    ],
    recommendedStrategies: [
      "Active listening",
      "Validation + thanks",
      "Transparent next steps",
      "Documentation + counselor referral",
    ],
    backgroundContext: "End of the day, students are packing up. Emma waits behind.",
    triggerBehaviors: ["frustrated"],
    triggerProbability: 0.2,
    tags: ["bullying", "sel", "mandated-reporter", "trauma-informed"],
  },
  {
    id: "sel_002_big_feelings_reset",
    category: "Social-Emotional Learning",
    title: "Helping a Student Self-Regulate Through Big Feelings",
    description:
      "Sophia is crying at her desk after losing a writing draft. Use SEL strategies to help her name the feeling, calm down, and re-engage.",
    type: "intervention",
    difficulty: "intermediate",
    subject: "Classroom Management",
    gradeLevel: "3",
    topic: "Self-Regulation",
    durationMinutes: 10,
    studentNames: ["Sophia"],
    studentOverlays: [
      { name: "Sophia", initialState: { mood: 0.2, engagement: 0.2, frustration: 0.8, energy: 0.4 }, contextNote: "Sophia takes pride in perfect work; she's devastated." },
    ],
    objectives: [
      { id: "obj_1", description: "Approach calmly and offer the feelings chart.", successCriteria: ["soft voice", "names tool"], weight: 1.5 },
      { id: "obj_2", description: "Help the student name the feeling.", successCriteria: ["uses feeling word", "validates"], weight: 2.0 },
      { id: "obj_3", description: "Use a calm-corner strategy (breathing, mindful jar, walk).", successCriteria: ["offers choice", "honors the strategy"], weight: 2.0 },
    ],
    setupInstructions: [
      "Have a feelings chart at student height.",
      "Have a designated calm corner with sensory tools.",
      "Brief peers in advance about respecting calm-corner privacy.",
    ],
    teachingHints: [
      "Don't try to solve the problem in the moment — solve the regulation first.",
      "Use 'I notice...' language: 'I notice your shoulders are tight.'",
      "Give 5–10 minutes to reset before re-engaging the task.",
      "Plan a make-good for the lost work after she's calm.",
    ],
    commonChallenges: [
      "Trying to talk her out of the feeling.",
      "Embarrassing her in front of peers.",
      "Rushing back to the task before she's regulated.",
    ],
    recommendedStrategies: [
      "Feelings chart",
      "Calm-corner with tools",
      "Validation language",
      "Time before task",
    ],
    backgroundContext: "Writing block, Sophia's draft is gone. Other students are still writing.",
    triggerBehaviors: ["frustrated"],
    triggerProbability: 0.4,
    tags: ["self-regulation", "calm-corner", "casel", "sel"],
  },

  // ── Cooperative Learning Structures (extra) ───────────────────────────────
  {
    id: "coop_001_jigsaw_reading",
    category: "Cooperative Learning Structures",
    title: "Running a Jigsaw Reading Activity",
    description:
      "Use the jigsaw cooperative structure for a non-fiction reading on ecosystems. Expert groups → home groups → whole-class debrief.",
    type: "collaborative",
    difficulty: "advanced",
    subject: "Science",
    gradeLevel: "5",
    topic: "Jigsaw Strategy",
    durationMinutes: 40,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    objectives: [
      { id: "obj_1", description: "Set up expert and home groups clearly.", successCriteria: ["assigned roles", "explained structure"], weight: 2.0 },
      { id: "obj_2", description: "Monitor expert groups for accurate understanding.", successCriteria: ["circulates", "corrects misconceptions"], weight: 2.0 },
      { id: "obj_3", description: "Hold every student accountable in the home group.", successCriteria: ["each teaches", "no passenger"], weight: 1.5 },
    ],
    setupInstructions: [
      "Prepare 4 reading passages, one per expert group.",
      "Print expert + home group cards.",
      "Have a graphic organizer for the home-group synthesis.",
    ],
    teachingHints: [
      "Explicitly teach the jigsaw structure on a slide before grouping.",
      "Time each phase tightly: expert (10), home teach (15), debrief (10).",
      "In expert groups, check understanding before they teach.",
      "In home groups, walk and listen — don't lecture.",
    ],
    commonChallenges: [
      "Students freezing when asked to teach peers.",
      "Expert groups misunderstanding and spreading errors.",
      "Time getting lost in the first phase.",
    ],
    recommendedStrategies: [
      "Explicit structure modeling",
      "Tight time limits",
      "Expert-group quality check",
      "Graphic organizer for synthesis",
    ],
    backgroundContext: "Fifth-grade science, ecosystems unit. Students have done think-pair-share but not jigsaw before.",
    triggerBehaviors: ["engaged", "confused"],
    triggerProbability: 0.4,
    tags: ["jigsaw", "kagan", "cooperative", "structures"],
  },

  // ── Differentiation & UDL (extra) ─────────────────────────────────────────
  {
    id: "udl_001_newcomer_ell",
    category: "Differentiation & UDL",
    title: "Supporting a Newcomer English Learner",
    description:
      "Luna joined the class 6 weeks ago from Mexico and speaks very little English. Run today's science lesson on the human body with comprehensible-input strategies so she can access content and participate alongside fluent-English peers.",
    type: "differentiated",
    difficulty: "advanced",
    subject: "Science",
    gradeLevel: "3",
    topic: "ELL Comprehensible Input",
    durationMinutes: 30,
    studentNames: ["Luna", "Emma", "Jamal", "Sophia"],
    studentOverlays: [
      {
        name: "Luna",
        initialState: { engagement: 0.45, comprehension: 0.3, mood: 0.5 },
        contextNote: "Luna is a newcomer EL — Spanish home language, ~6 weeks in US schools. Strong number sense but limited English. Watches peers closely and draws to communicate.",
        needs: ["ELL_newcomer"],
      },
      {
        name: "Emma",
        initialState: { engagement: 0.55 },
        contextNote: "Emma has been asked to partner with Luna and is trying to be helpful without knowing Spanish.",
      },
    ],
    objectives: [
      { id: "obj_1", description: "Use visuals, gestures, and realia throughout the lesson.", successCriteria: ["pictures used", "modeling shown", "TPR demonstrated"], weight: 2.0 },
      { id: "obj_2", description: "Pre-teach 4-5 key vocabulary words with visuals and cognates.", successCriteria: ["word wall posted", "visual + cognate paired", "student repeats"], weight: 1.5 },
      { id: "obj_3", description: "Give Luna multiple non-verbal ways to show understanding.", successCriteria: ["drawing option", "labeling option", "partner gesture share"], weight: 2.0 },
    ],
    setupInstructions: [
      "Print a labeled body diagram in English and Spanish.",
      "Prepare a bilingual science word wall (body parts).",
      "Pair Luna with Emma — prep Emma with one TPR phrase.",
    ],
    teachingHints: [
      "Speak slowly and clearly — but not louder.",
      "Use Total Physical Response (TPR): 'Point to your elbow' while pointing.",
      "Allow Luna to draw or label diagrams instead of writing sentences.",
      "Don't call on Luna to translate for the class — that's not her role.",
    ],
    commonChallenges: [
      "Speaking louder instead of slower or clearer.",
      "Skipping Luna in discussion turns to 'save' her.",
      "Assuming silence or drawing means no understanding.",
    ],
    recommendedStrategies: [
      "Visuals + realia + gestures (TPR)",
      "Pre-taught key vocabulary with bilingual cognates",
      "Multiple non-verbal output modalities",
      "Strategic pairing with a patient, kind partner",
    ],
    backgroundContext: "Third-grade science unit on the human body. Luna joined the class 6 weeks ago from Guadalajara, Mexico. Her family speaks Spanish at home.",
    triggerBehaviors: ["confused", "normal"],
    triggerProbability: 0.4,
    tags: ["ell", "newcomer", "udl", "comprehensible-input"],
  },

  // ── Culturally Responsive Practice ────────────────────────────────────────
  {
    id: "crp_001_name_mispronunciation",
    category: "Culturally Responsive Practice",
    title: "Realizing You've Been Mispronouncing a Student's Name",
    description:
      "Carlos's family emails to gently correct how you pronounce 'Carlos' and 'Rivera.' You've been anglicizing the pronunciation for two months. Repair the relationship with Carlos first, then recommit publicly.",
    type: "intervention",
    difficulty: "intermediate",
    subject: "Classroom Management",
    gradeLevel: "5",
    topic: "Identity & Belonging",
    durationMinutes: 10,
    studentNames: ["Carlos", "Emma", "Sophia"],
    studentOverlays: [
      {
        name: "Carlos",
        initialState: { mood: 0.5, engagement: 0.55 },
        contextNote: "Carlos has quietly accepted the mispronunciation because correcting adults felt risky. He lights up when his full name is said correctly.",
        needs: ["ELL_developing"],
      },
    ],
    objectives: [
      { id: "obj_1", description: "Apologize privately to Carlos — not defensively.", successCriteria: ["private setting", "sincere apology", "no excuses"], weight: 2.0 },
      { id: "obj_2", description: "Practice the correct pronunciation until Carlos confirms it.", successCriteria: ["asks Carlos to model", "repeats until accurate"], weight: 2.0 },
      { id: "obj_3", description: "Model the correct pronunciation publicly so peers follow.", successCriteria: ["uses correct name consistently", "peers hear and adopt"], weight: 1.5 },
    ],
    setupInstructions: [
      "Find a private moment before school or during transition.",
      "Practice saying 'CAR-los Ree-VEH-ra' aloud before approaching him.",
      "Reply to the family email thanking them for correcting you.",
    ],
    teachingHints: [
      "Lead with: 'I've been saying your name wrong. I'm sorry — will you teach me the right way?'",
      "Don't make it about your difficulty: 'It's hard for me' centers your feelings.",
      "Practice in front of Carlos until he nods that it's right.",
      "Introduce him by his full name correctly in the next class activity.",
    ],
    commonChallenges: [
      "Apologizing defensively or minimizing the impact.",
      "Half-correcting once, then reverting to the anglicized version.",
      "Offering a nickname as a 'solution' instead of learning the name.",
    ],
    recommendedStrategies: [
      "Private, student-centered apology",
      "Ask the student to teach you — then practice until correct",
      "Public recommitment to the correct name",
      "Reply to the family and thank them",
    ],
    backgroundContext: "Fifth-grade morning. Correct name pronunciation is a foundational act of identity-safe classrooms, especially for students from Spanish-speaking families.",
    triggerBehaviors: ["normal"],
    triggerProbability: 0.15,
    tags: ["names", "culturally-responsive", "identity", "repair", "ell"],
  },
  {
    id: "crp_002_holiday_inclusion",
    category: "Culturally Responsive Practice",
    title: "Inclusive Holiday & Tradition Conversation",
    description:
      "December is approaching. Plan how to honor multiple traditions in your class without forcing students to be 'cultural ambassadors' or defaulting to Christmas-only content.",
    type: "introduction",
    difficulty: "intermediate",
    subject: "Social Studies",
    gradeLevel: "3",
    topic: "Cultural Inclusion",
    durationMinutes: 25,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    objectives: [
      { id: "obj_1", description: "Frame traditions as something families share, not perform.", successCriteria: ["invitation, not requirement", "families optional"], weight: 2.0 },
      { id: "obj_2", description: "Include multiple traditions, not just majority ones.", successCriteria: ["multiple traditions named", "no hierarchy"], weight: 2.0 },
      { id: "obj_3", description: "Avoid tokenizing or 'tourist curriculum.'", successCriteria: ["depth over costume", "student-led when possible"], weight: 1.5 },
    ],
    setupInstructions: [
      "Survey families (optional) about traditions they'd like to share.",
      "Have multiple picture books representing diverse traditions.",
      "Pre-plan a unit lens (e.g., 'how families bring light into winter').",
    ],
    teachingHints: [
      "Don't ask the one Jewish student to 'explain Hanukkah.'",
      "Use a unifying lens (light, food, family) rather than holiday-by-holiday.",
      "Make participation by families purely opt-in.",
      "Center student voice when sharing.",
    ],
    commonChallenges: [
      "Tokenizing students from minoritized backgrounds.",
      "Defaulting to Christmas as the norm.",
      "'Tourist curriculum' — surface treatment of others' traditions.",
    ],
    recommendedStrategies: [
      "Unifying conceptual lens",
      "Opt-in family contributions",
      "Multiple high-quality texts",
      "Student-led sharing",
    ],
    backgroundContext: "Mid-November, planning December. The class has diverse home backgrounds.",
    triggerBehaviors: ["normal", "engaged"],
    triggerProbability: 0.15,
    tags: ["culturally-responsive", "holidays", "identity", "social-studies"],
  },

  // ── Formative Assessment & Feedback (extra) ───────────────────────────────
  {
    id: "fa_001_exit_ticket_fail",
    category: "Formative Assessment & Feedback",
    title: "Exit Ticket Reveals Most of Class Didn't Get It",
    description:
      "You taught fractions today. The exit ticket comes back and 70% of students missed the key question. Adjust tomorrow's plan instead of plowing ahead.",
    type: "assessment",
    difficulty: "intermediate",
    subject: "Mathematics",
    gradeLevel: "3",
    topic: "Data-Driven Re-teaching",
    durationMinutes: 15,
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    objectives: [
      { id: "obj_1", description: "Sort exit tickets by error type, not just right/wrong.", successCriteria: ["error categories", "patterns named"], weight: 2.0 },
      { id: "obj_2", description: "Plan a targeted re-teach for tomorrow.", successCriteria: ["new approach", "scaffolded"], weight: 2.0 },
      { id: "obj_3", description: "Plan small-group support for persistent misconceptions.", successCriteria: ["named students", "support plan"], weight: 1.5 },
    ],
    setupInstructions: [
      "Have exit tickets sorted into 3 piles (got it / partial / not yet).",
      "Identify the dominant misconception.",
      "Choose a new representation for tomorrow.",
    ],
    teachingHints: [
      "Resist the urge to move on because of pacing pressure.",
      "Frame the re-teach to students as 'let's look at this a different way.'",
      "Don't tell students who 'got it' that they're done — extend their thinking.",
      "Plan a quick re-assessment after the re-teach.",
    ],
    commonChallenges: [
      "Pushing forward with the pacing guide despite low mastery.",
      "Re-teaching the exact same way and expecting different results.",
      "Letting students who got it disengage during re-teaching.",
    ],
    recommendedStrategies: [
      "Sort by error type",
      "Choose new representation",
      "Small-group pull-out",
      "Quick re-assessment",
    ],
    backgroundContext: "End of day after a fractions lesson. Exit tickets in hand.",
    triggerBehaviors: ["normal"],
    triggerProbability: 0.1,
    tags: ["formative-assessment", "re-teaching", "exit-tickets", "data"],
  },
  {
    id: "fa_002_writing_conference",
    category: "Formative Assessment & Feedback",
    title: "Conferring with a Student About Their Writing",
    description:
      "Run a 5-minute one-on-one writing conference with Jamal. Use the 'compliment + teaching point' structure to give actionable feedback.",
    type: "assessment",
    difficulty: "intermediate",
    subject: "Literacy",
    gradeLevel: "4",
    topic: "Writing Conference",
    durationMinutes: 8,
    studentNames: ["Jamal"],
    studentOverlays: [
      { name: "Jamal", initialState: { engagement: 0.7, mood: 0.7 }, contextNote: "Jamal is proud of his draft and a little defensive about edits." },
    ],
    objectives: [
      { id: "obj_1", description: "Open with a specific, sincere compliment about the writing.", successCriteria: ["specific praise", "not generic"], weight: 1.5 },
      { id: "obj_2", description: "Identify ONE teaching point — not five.", successCriteria: ["one clear focus", "actionable"], weight: 2.0 },
      { id: "obj_3", description: "Have the student name their next step in their own words.", successCriteria: ["student articulates", "concrete action"], weight: 1.5 },
    ],
    setupInstructions: [
      "Sit beside the student, not across from them.",
      "Read a paragraph of their writing in advance.",
      "Pick the highest-leverage teaching point for THIS student.",
    ],
    teachingHints: [
      "Open with: 'Tell me what you're working on.'",
      "Compliment a specific craft move ('your dialogue tag here is strong').",
      "Limit yourself to one teaching point — write the others down for next time.",
      "End by having them restate what they'll try.",
    ],
    commonChallenges: [
      "Giving generic praise ('good job').",
      "Overwhelming with five corrections at once.",
      "Editing FOR the student instead of teaching them to edit.",
    ],
    recommendedStrategies: [
      "Sit beside, not across",
      "One teaching point",
      "Student restates next step",
      "Quick conference notes",
    ],
    backgroundContext: "Writing workshop, 30 minutes in. Other students are drafting independently.",
    triggerBehaviors: ["engaged"],
    triggerProbability: 0.2,
    tags: ["conferring", "writing-workshop", "feedback", "lucy-calkins"],
  },

  // ── Family & Caregiver Communication ──────────────────────────────────────
  {
    id: "fam_001_difficult_parent_email",
    category: "Family & Caregiver Communication",
    title: "Responding to a Difficult Parent Email",
    description:
      "A parent emails frustrated that their child got a C on a math test, claiming you didn't teach the material. Practice writing a professional, partnership-focused response.",
    type: "intervention",
    difficulty: "advanced",
    subject: "Classroom Management",
    gradeLevel: "5",
    topic: "Family Communication",
    durationMinutes: 15,
    studentNames: ["Marcus"],
    studentOverlays: [
      { name: "Marcus", initialState: { mood: 0.4 }, contextNote: "Marcus is feeling caught between his parent and you." },
    ],
    objectives: [
      { id: "obj_1", description: "Wait 24 hours before drafting if emotionally activated.", successCriteria: ["waits if needed", "calm tone"], weight: 1.5 },
      { id: "obj_2", description: "Acknowledge the concern without being defensive.", successCriteria: ["validates concern", "no excuses"], weight: 2.0 },
      { id: "obj_3", description: "Offer concrete next steps and a meeting.", successCriteria: ["specific support plan", "invite to talk"], weight: 2.0 },
    ],
    setupInstructions: [
      "Re-read the email twice before writing.",
      "Pull the relevant grade data and lesson artifacts.",
      "Draft, save, re-read, then send.",
    ],
    teachingHints: [
      "Open by thanking the parent for reaching out.",
      "Don't litigate the grade in writing — invite a conversation.",
      "Offer 2–3 concrete supports (re-take option, study guide, tutoring).",
      "Loop in admin if the tone is hostile.",
    ],
    commonChallenges: [
      "Replying defensively in the heat of the moment.",
      "Trying to win the argument in email.",
      "Failing to document the conversation.",
    ],
    recommendedStrategies: [
      "24-hour pause if activated",
      "Thank + acknowledge",
      "Invite to meet",
      "Document everything",
    ],
    backgroundContext: "Friday afternoon. The parent email arrived 30 minutes ago.",
    triggerBehaviors: ["normal"],
    triggerProbability: 0.1,
    tags: ["parent-communication", "email", "difficult-conversations"],
  },
  {
    id: "fam_002_positive_phone_call",
    category: "Family & Caregiver Communication",
    title: "Making a Positive Phone Call Home",
    description:
      "Marcus made significant progress this week on staying focused. Make a 2-minute positive phone call home that builds the family partnership.",
    type: "practice",
    difficulty: "beginner",
    subject: "Classroom Management",
    gradeLevel: "4",
    topic: "Family Communication",
    durationMinutes: 5,
    studentNames: ["Marcus"],
    studentOverlays: [
      { name: "Marcus", initialState: { mood: 0.7, engagement: 0.7 }, contextNote: "Marcus's family usually only hears bad news from school." },
    ],
    objectives: [
      { id: "obj_1", description: "Identify a specific, observable behavior to celebrate.", successCriteria: ["names behavior", "specific example"], weight: 2.0 },
      { id: "obj_2", description: "Keep the call short and positive.", successCriteria: ["~2 minutes", "no concerns added"], weight: 1.5 },
      { id: "obj_3", description: "Invite continued partnership warmly.", successCriteria: ["future-focused", "thanks the family"], weight: 1.5 },
    ],
    setupInstructions: [
      "Have a specific moment from the week to share.",
      "Confirm the family's preferred language and contact.",
      "Pick a quiet time to call.",
    ],
    teachingHints: [
      "Open with: 'I'm calling with good news about Marcus.'",
      "Tell ONE specific story (not a list).",
      "Don't sneak in a concern — keep it 100% positive.",
      "Mention you'll keep them posted.",
    ],
    commonChallenges: [
      "Defaulting to vague compliments.",
      "Adding 'but...' at the end.",
      "Only ever calling with bad news.",
    ],
    recommendedStrategies: [
      "Specific celebration",
      "Single story",
      "Pure positive (no 'but')",
      "Invitation to continued partnership",
    ],
    backgroundContext: "Thursday afternoon, prep period. You have 10 minutes for the call.",
    triggerBehaviors: ["normal"],
    triggerProbability: 0.05,
    tags: ["family-partnership", "positive-communication", "phone-call"],
  },

  // ── Tier 2/3 Interventions & IEP Coordination ────────────────────────────
  {
    id: "t23_001_check_in_check_out",
    category: "Tier 2/3 Interventions & IEP Coordination",
    title: "Running a Daily Check-In/Check-Out (CICO) for a Student with ADHD",
    description:
      "Diego has a 504 plan and is on a Tier 2 CICO plan for impulsive blurting and leaving his seat. Practice a morning check-in, midday feedback, and end-of-day reflection that preserves his dignity and builds self-monitoring skills.",
    type: "intervention",
    difficulty: "advanced",
    subject: "Classroom Management",
    gradeLevel: "4",
    topic: "PBIS Tier 2 CICO",
    durationMinutes: 20,
    timeOfDay: "morning_arrival",
    studentNames: ["Diego", "Emma", "Jamal", "Sophia"],
    studentOverlays: [
      {
        name: "Diego",
        initialState: { mood: 0.45, engagement: 0.55, frustration: 0.4, energy: 0.9, attentionSpan: 0.35 },
        contextNote: "Diego is worried the CICO plan means he is a 'bad kid.' He responds well to humor and quick, private conversations.",
        needs: ["ADHD", "504"],
      },
    ],
    objectives: [
      {
        id: "obj_1",
        description: "Run a private, strength-based morning check-in with 2-3 measurable behavior goals.",
        successCriteria: ["private tone", "2-3 concrete goals", "collaborative framing"],
        weight: 2.0,
      },
      {
        id: "obj_2",
        description: "Give neutral, specific midday feedback tied to observed behavior — not personality.",
        successCriteria: ["specific observed evidence", "no labels", "no sarcasm"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Close end-of-day check-out with Diego's self-reflection, not a lecture.",
        successCriteria: ["student voice", "concrete next-day goal", "encouragement"],
        weight: 1.5,
      },
    ],
    setupInstructions: [
      "Have Diego's daily point sheet ready before he arrives.",
      "Write his 2-3 target behaviors in student-friendly language (e.g., 'raise my hand before speaking').",
      "Set a phone reminder for the midday check-in.",
    ],
    teachingHints: [
      "Open with: 'Let's set today up for success — what's one thing you want to nail?'",
      "Tie midday feedback to a specific moment: 'I noticed you asked before getting up twice — that's the goal.'",
      "Keep every check-in under 90 seconds; Diego's attention is limited.",
      "End with a forward-looking encouragement, not a summary of failures.",
    ],
    commonChallenges: [
      "Discussing the plan in front of peers — Diego is self-conscious about his 504.",
      "Letting CICO become a shaming or punishment log rather than a support tool.",
      "Giving vague feedback that Diego can't act on ('You need to focus more').",
    ],
    recommendedStrategies: [
      "Private, brief check-ins (under 90 seconds)",
      "Observable, student-friendly behavior targets",
      "Specific observed evidence in feedback",
      "Student self-reflection prompt at check-out",
    ],
    backgroundContext:
      "Week 2 of Diego's Tier 2 CICO cycle. His 504 case manager and family review daily point trends each Friday.",
    triggerBehaviors: ["normal", "frustrated", "excited"],
    triggerProbability: 0.45,
    reflectionPrompts: [
      "Did your feedback language describe behavior without labeling Diego's character?",
      "Did your goals stay measurable and achievable for a student with ADHD?",
    ],
    tags: ["tier-2", "pbis", "cico", "adhd", "504", "intervention-plan"],
  },
  {
    id: "t23_002_iep_accommodations_in_action",
    category: "Tier 2/3 Interventions & IEP Coordination",
    title: "Implementing IEP Accommodations for a Twice-Exceptional Student",
    description:
      "Aisha is twice-exceptional — gifted conceptually but has dyslexia and an IEP for reading accommodations (extended time, read-aloud, reduced written output). Practice delivering a math quiz with her accommodations consistently and discreetly while not letting her strong verbal ability mask her decoding difficulties.",
    type: "differentiated",
    difficulty: "advanced",
    subject: "Mathematics",
    gradeLevel: "5",
    topic: "IEP Accommodation Fidelity",
    durationMinutes: 25,
    timeOfDay: "morning_block",
    studentNames: ["Aisha", "Emma", "Jamal", "Sophia"],
    studentOverlays: [
      {
        name: "Aisha",
        initialState: { mood: 0.5, engagement: 0.6, frustration: 0.45, comprehension: 0.7 },
        contextNote: "Aisha's ideas exceed her written output by a wide margin. She gets frustrated when testing format doesn't match her verbal strengths. Needs read-aloud and extended time without public attention.",
        needs: ["IEP", "twice_exceptional", "dyslexia"],
      },
    ],
    objectives: [
      {
        id: "obj_1",
        description: "Deliver accommodations without public spotlight.",
        successCriteria: ["discreet support", "privacy maintained"],
        weight: 2.0,
      },
      {
        id: "obj_2",
        description: "Chunk instructions and verify understanding.",
        successCriteria: ["chunked directions", "student restates"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Document implementation fidelity for the team.",
        successCriteria: ["brief log", "accommodation checklist"],
        weight: 1.5,
      },
    ],
    setupInstructions: [
      "Prepare an accommodation checklist before the quiz.",
      "Pre-highlight chunk boundaries on Emma's quiz copy.",
      "Plan an unobtrusive location for read-aloud support.",
    ],
    teachingHints: [
      "Use the exact accommodation language from the IEP.",
      "Avoid announcing accommodations to the whole class.",
      "Check understanding after each chunk before moving on.",
      "Record what was provided immediately after class.",
    ],
    commonChallenges: [
      "Inconsistent accommodation delivery when rushed.",
      "Accidentally disclosing private support in public.",
      "Confusing modification with accommodation.",
    ],
    recommendedStrategies: [
      "Accommodation checklist",
      "Chunk-and-check directions",
      "Private support station",
      "Post-lesson fidelity note",
    ],
    backgroundContext:
      "Quarterly math quiz day. Case manager will review implementation notes at Friday's team meeting.",
    triggerBehaviors: ["confused", "frustrated"],
    triggerProbability: 0.35,
    reflectionPrompts: [
      "Which accommodation had the biggest impact on access?",
      "Where did implementation fidelity drift under time pressure?",
    ],
    tags: ["iep", "accommodations", "fidelity", "math-assessment"],
  },
  {
    id: "t23_003_student_support_team_referral",
    category: "Tier 2/3 Interventions & IEP Coordination",
    title: "Preparing an SST Referral for a Student with Complex Needs",
    description:
      "Maya's attendance has been inconsistent for a month, she rarely completes independent work, and you've noticed she's often hungry and preoccupied. Prepare objective, strengths-based data and a welfare-informed referral for tomorrow's student support team meeting.",
    type: "assessment",
    difficulty: "advanced",
    subject: "Classroom Management",
    gradeLevel: "5",
    topic: "SST Referral Prep",
    durationMinutes: 30,
    timeOfDay: "afternoon",
    studentNames: ["Maya", "Emma", "Sophia", "Marcus"],
    studentOverlays: [
      {
        name: "Maya",
        initialState: { mood: 0.35, engagement: 0.35, frustration: 0.4, energy: 0.5 },
        contextNote: "Maya is bright and creative when present, but today she arrived late without breakfast and is visibly distracted. She has missed 8 days this month.",
        needs: ["foster_care", "food_insecurity", "trauma_history"],
      },
    ],
    objectives: [
      {
        id: "obj_1",
        description: "Document patterns using objective, non-judgmental language.",
        successCriteria: ["objective language", "attendance + completion data", "time-of-day patterns"],
        weight: 2.0,
      },
      {
        id: "obj_2",
        description: "Summarize Tier 1 and Tier 2 supports already attempted.",
        successCriteria: ["strategy list", "response-to-intervention notes"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Frame the referral around Maya's strengths alongside concerns.",
        successCriteria: ["strengths named first", "equity-informed framing", "one clear team question"],
        weight: 1.5,
      },
    ],
    setupInstructions: [
      "Pull 4 weeks of attendance and work-completion data for Maya.",
      "List Tier 1 supports tried (morning check-ins, snack access, flexible seating).",
      "Note any family communication attempts and the family's responses.",
    ],
    teachingHints: [
      "Use 'I observed...' not 'Maya is...' — describe behavior, not character.",
      "Name her strengths first: creative problem-solver, kind to peers, strong visual-spatial skills.",
      "Connect attendance patterns to possible basic-needs barriers without assuming.",
      "Bring one clear question: 'What additional supports can the team provide for basic needs?'",
    ],
    commonChallenges: [
      "Framing the referral as a deficit list rather than a support request.",
      "Omitting strengths that balance the picture.",
      "Making assumptions about home life without documented observation.",
    ],
    recommendedStrategies: [
      "ABC observation snapshots with timestamps",
      "Strengths-first referral framing",
      "Equity-informed, trauma-aware language",
      "Single focused question for the team",
    ],
    backgroundContext:
      "SST meeting is tomorrow morning. Maya is in foster care and her caseworker has been notified of attendance concerns. You have one prep period to finalize the referral.",
    triggerBehaviors: ["normal", "tired"],
    triggerProbability: 0.25,
    reflectionPrompts: [
      "Did your data description stay observational rather than interpretive?",
      "How did equity-informed framing change the way you described Maya's challenges?",
    ],
    tags: ["sst", "tier-3", "referral", "foster-care", "food-insecurity", "trauma-informed"],
  },

  // ── Crisis Response & Safety ───────────────────────────────────────────────
  {
    id: "saf_001_lockdown_drill_regulation",
    category: "Crisis Response & Safety",
    title: "Lockdown Drill While Maintaining Student Regulation",
    description:
      "A lockdown drill starts during reading. Implement safety protocol quickly while keeping students emotionally regulated, especially those with anxiety.",
    type: "behavioral",
    difficulty: "advanced",
    subject: "Classroom Management",
    gradeLevel: "4",
    topic: "Emergency Drill Protocol",
    durationMinutes: 12,
    timeOfDay: "morning_block",
    studentNames: ["Emma", "Jamal", "Sophia", "Marcus"],
    studentOverlays: [
      {
        name: "Emma",
        initialState: { mood: 0.3, engagement: 0.4, frustration: 0.55 },
        contextNote: "Emma had a panic response in last semester's drill.",
        needs: ["504", "trauma_history"],
      },
    ],
    objectives: [
      {
        id: "obj_1",
        description: "Execute classroom safety protocol accurately.",
        successCriteria: ["door/cover sequence", "attendance check"],
        weight: 2.0,
      },
      {
        id: "obj_2",
        description: "Use a calm, low-volume regulation script.",
        successCriteria: ["steady tone", "brief breathing cue"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Debrief briefly after all-clear.",
        successCriteria: ["normalize feelings", "reconnect to routine"],
        weight: 1.5,
      },
    ],
    setupInstructions: [
      "Review district lockdown procedure card.",
      "Pre-teach a 10-second quiet breathing script.",
      "Have a post-drill debrief sentence stem ready.",
    ],
    teachingHints: [
      "Keep directions short and procedural.",
      "Model calm physiology (voice, pace, posture).",
      "Do not add speculative commentary during the drill.",
      "After all-clear, validate emotions and return to routine.",
    ],
    commonChallenges: [
      "Over-talking during the drill.",
      "Skipping emotional debrief after all-clear.",
      "Forgetting attendance/status verification.",
    ],
    recommendedStrategies: [
      "Protocol card rehearsal",
      "Calm script",
      "Post-drill debrief",
      "Routine re-entry cue",
    ],
    backgroundContext:
      "Unannounced district drill during reading workshop. Students have varying prior experiences with drills.",
    triggerBehaviors: ["frustrated", "tired"],
    triggerProbability: 0.25,
    ambientEvents: [
      { id: "event_all_clear", description: "Intercom announces all-clear after 4 minutes.", probability: 1 },
    ],
    reflectionPrompts: [
      "Did your safety protocol stay precise under pressure?",
      "How effectively did you support anxious students after all-clear?",
    ],
    tags: ["safety", "lockdown", "drill", "regulation"],
  },
  {
    id: "saf_002_medical_allergy_response",
    category: "Crisis Response & Safety",
    title: "Suspected Allergy Reaction During Snack Time",
    description:
      "During snack, Sophia reports throat itchiness and hives after sharing food. Practice immediate response steps, nurse communication, and class management.",
    type: "behavioral",
    difficulty: "expert",
    subject: "Classroom Management",
    gradeLevel: "3",
    topic: "Medical Emergency Response",
    durationMinutes: 10,
    timeOfDay: "pre_lunch",
    studentNames: ["Sophia", "Emma", "Jamal", "Marcus"],
    studentOverlays: [
      {
        name: "Sophia",
        initialState: { mood: 0.2, engagement: 0.2, frustration: 0.7 },
        contextNote: "Sophia says her throat feels 'tight' and is breathing faster.",
        needs: ["504"],
      },
    ],
    objectives: [
      {
        id: "obj_1",
        description: "Activate emergency protocol immediately.",
        successCriteria: ["nurse called", "medication protocol followed"],
        weight: 2.0,
      },
      {
        id: "obj_2",
        description: "Assign classmates safe, calm roles.",
        successCriteria: ["clear student directions", "panic reduced"],
        weight: 1.5,
      },
      {
        id: "obj_3",
        description: "Document incident details accurately.",
        successCriteria: ["time/actions logged", "family/admin notified"],
        weight: 2.0,
      },
    ],
    setupInstructions: [
      "Know allergy action plans for all students.",
      "Keep nurse extension and emergency protocol card accessible.",
      "Predefine a buddy class transition plan if needed.",
    ],
    teachingHints: [
      "Treat symptoms seriously even if uncertain.",
      "Use direct commands with assigned helper roles.",
      "Keep the class physically calm and away from the incident area.",
      "Document timeline immediately afterward.",
    ],
    commonChallenges: [
      "Delaying response to 'double-check'.",
      "Leaving the rest of the class unmanaged.",
      "Incomplete incident documentation.",
    ],
    recommendedStrategies: [
      "Immediate protocol activation",
      "Role assignment for bystanders",
      "Nurse/admin communication chain",
      "Incident timeline log",
    ],
    backgroundContext:
      "Snack period. School nurse is in building but not in your hallway.",
    triggerBehaviors: ["frustrated", "confused"],
    triggerProbability: 0.2,
    ambientEvents: [
      { id: "event_nurse_arrival", description: "Nurse arrives at classroom door and asks for symptom timeline.", probability: 1 },
    ],
    reflectionPrompts: [
      "Did you follow emergency steps in the correct order?",
      "What would you improve in class role delegation during medical incidents?",
    ],
    tags: ["medical", "allergy", "epipen", "incident-response"],
  },
  {
    id: "saf_003_mandated_reporting_disclosure",
    category: "Crisis Response & Safety",
    title: "Student Makes a Potential Abuse Disclosure",
    description:
      "Tyler lingers after dismissal prep and — in a quiet, halting voice — says they are scared to go home and hints at being hurt. Tyler has a history of trauma and has rarely opened up to adults before. Practice trauma-informed, non-leading disclosure language and mandated-reporting protocol.",
    type: "intervention",
    difficulty: "expert",
    subject: "Classroom Management",
    gradeLevel: "3",
    topic: "Mandated Reporting",
    durationMinutes: 15,
    timeOfDay: "end_of_day",
    studentNames: ["Tyler"],
    studentOverlays: [
      {
        name: "Tyler",
        initialState: { mood: 0.15, engagement: 0.2, frustration: 0.55, energy: 0.45 },
        contextNote: "Tyler is hesitant, speaks just above a whisper, and repeatedly asks 'You won't tell anyone, right?' This is the most Tyler has spoken to an adult at school all year.",
        needs: ["trauma_history", "selective_mutism"],
      },
    ],
    objectives: [
      {
        id: "obj_1",
        description: "Use trauma-informed, non-leading listening language that keeps Tyler talking.",
        successCriteria: ["open-ended prompts", "no interrogation", "calm body language"],
        weight: 2.0,
      },
      {
        id: "obj_2",
        description: "Set confidentiality boundaries honestly and kindly — without promising secrecy.",
        successCriteria: ["explains safety role", "no false promises", "Tyler hears care, not threat"],
        weight: 2.0,
      },
      {
        id: "obj_3",
        description: "Initiate the reporting protocol before dismissal and document accurately.",
        successCriteria: ["counselor/admin reached", "verbatim notes completed", "timeline logged"],
        weight: 2.0,
      },
    ],
    setupInstructions: [
      "Know your state's mandated reporting timeline and legal chain.",
      "Have the school counselor's extension and admin contact saved.",
      "Keep a blank note-taking template for verbatim student statements.",
    ],
    teachingHints: [
      "Lower your voice and body — sit at Tyler's level if possible.",
      "Say: 'I'm really glad you're telling me this. My job is to help keep you safe.'",
      "Use open prompts: 'Can you tell me a little more about what happened?' — no leading.",
      "Do not investigate; gather factual statements and report. Contact counselor before Tyler leaves.",
    ],
    commonChallenges: [
      "Promising to keep the secret — this violates your legal duty and may put Tyler at greater risk.",
      "Asking leading or 'why' questions that could contaminate the disclosure.",
      "Waiting until tomorrow to report because you're unsure — mandatory reporters do not wait.",
    ],
    recommendedStrategies: [
      "Trauma-informed calm presence (quiet voice, low body)",
      "Supportive non-leading listening script",
      "Honest, care-centered confidentiality boundary",
      "Immediate reporting chain + verbatim documentation",
    ],
    backgroundContext:
      "End-of-day pack-up, third grade. Tyler's trauma history is documented in the cumulative file but rarely visible in class. This disclosure is unexpected and Tyler appears very fragile.",
    triggerBehaviors: ["frustrated", "normal"],
    triggerProbability: 0.15,
    reflectionPrompts: [
      "Did your language stay supportive and non-leading throughout?",
      "How did you balance Tyler's immediate emotional needs with your reporting obligation?",
    ],
    tags: ["mandated-reporting", "safety", "disclosure", "child-protection", "trauma-informed"],
  },
];

// ─── Combined library + public API ──────────────────────────────────────────

const ALL_SCENARIOS: Scenario[] = [
  ...mathScenarios,
  ...scienceScenarios,
  ...literacyScenarios,
  ...classroomManagementScenarios,
  ...professionalPracticeScenarios,
];

const SCENARIOS_BY_ID = new Map<string, Scenario>(
  ALL_SCENARIOS.map((s) => [s.id, s]),
);

export function listScenarios(filters?: {
  subject?: ScenarioSubject;
  difficulty?: ScenarioDifficulty;
  type?: ScenarioType;
  category?: ScenarioCategory;
  tag?: string;
}): Scenario[] {
  let results = ALL_SCENARIOS;
  if (filters?.subject) results = results.filter((s) => s.subject === filters.subject);
  if (filters?.difficulty) results = results.filter((s) => s.difficulty === filters.difficulty);
  if (filters?.type) results = results.filter((s) => s.type === filters.type);
  if (filters?.category) results = results.filter((s) => s.category === filters.category);
  if (filters?.tag) results = results.filter((s) => s.tags.includes(filters.tag as string));
  return results;
}

/**
 * Display order of management-focus categories on the picker.
 * Ordered from foundational (Day 1 routines) to advanced (Tier 2/3 and crisis).
 */
export const SCENARIO_CATEGORY_ORDER: ScenarioCategory[] = [
  "Routines, Procedures & Transitions",
  "Building Classroom Community",
  "Engagement & Active Participation",
  "Positive Behavior Support & Redirection",
  "De-escalation & Conflict Resolution",
  "Social-Emotional Learning",
  "Cooperative Learning Structures",
  "Differentiation & UDL",
  "Culturally Responsive Practice",
  "Formative Assessment & Feedback",
  "Family & Caregiver Communication",
  "Tier 2/3 Interventions & IEP Coordination",
  "Crisis Response & Safety",
];

/**
 * Group scenarios by their teacher-prep category, preserving the display
 * order above and skipping empty categories.
 */
export function groupScenariosByCategory(
  scenarios: Scenario[] = ALL_SCENARIOS,
): Array<{ category: ScenarioCategory; scenarios: Scenario[] }> {
  const byCategory = new Map<ScenarioCategory, Scenario[]>();
  for (const s of scenarios) {
    const bucket = byCategory.get(s.category) ?? [];
    bucket.push(s);
    byCategory.set(s.category, bucket);
  }
  return SCENARIO_CATEGORY_ORDER
    .filter((c) => byCategory.has(c))
    .map((c) => ({ category: c, scenarios: byCategory.get(c) as Scenario[] }));
}

export function getScenarioById(id: string): Scenario | undefined {
  return SCENARIOS_BY_ID.get(id);
}

export function searchScenarios(query: string): Scenario[] {
  const q = query.toLowerCase().trim();
  if (!q) return ALL_SCENARIOS;
  return ALL_SCENARIOS.filter(
    (s) =>
      s.title.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q) ||
      s.topic.toLowerCase().includes(q) ||
      s.subject.toLowerCase().includes(q) ||
      s.tags.some((t) => t.toLowerCase().includes(q)),
  );
}

export const SCENARIOS = ALL_SCENARIOS;
