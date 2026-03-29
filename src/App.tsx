import { useEffect, useMemo, useState } from "react";
import "./styles.css";

const TOOTH_OPTIONS = [16, 20, 24, 32, 40];
const DEMO_STEP_DELAY = 10000;

function getGearRadius(teeth: number) {
  return teeth * 1.8;
}

function getSimpleGearLayout(activeTeeth: number[]) {
  const baseY = 180;
  const anchorX = 120;

  const raw = activeTeeth.map((toothCount) => ({
    teeth: toothCount,
    radius: getGearRadius(toothCount),
  }));

  const positioned = raw.map((gear, index) => {
    if (index === 0) {
      return {
        ...gear,
        x: anchorX,
        y: baseY,
        label: `Gear ${index + 1}`,
      };
    }

    return {
      ...gear,
      x: 0,
      y: baseY,
      label: `Gear ${index + 1}`,
    };
  });

  positioned[0].x = anchorX;

  for (let i = 1; i < positioned.length; i++) {
    positioned[i].x =
      positioned[i - 1].x + positioned[i - 1].radius + positioned[i].radius;
  }

  const leftEdge = positioned[0].x - positioned[0].radius;
  const rightEdge =
    positioned[positioned.length - 1].x +
    positioned[positioned.length - 1].radius;
  const totalWidth = rightEdge - leftEdge;

  const maxWidth = 430;
  const scale = totalWidth > maxWidth ? maxWidth / totalWidth : 1;

  const scaled = positioned.map((gear) => ({
    ...gear,
    x: anchorX + (gear.x - anchorX) * scale,
    y: gear.y,
    radius: gear.radius * scale,
  }));

  return scaled;
}

function getCompoundGearLayout(activeTeeth: number[]) {
  const sharedShaftX = 290;
  const lowerY = 220;
  const upperY = 120;

  const raw = activeTeeth.map((toothCount) => ({
    teeth: toothCount,
    radius: getGearRadius(toothCount),
  }));

  const g1 = {
    ...raw[0],
    x: sharedShaftX - (raw[0].radius + raw[1].radius),
    y: lowerY,
    label: "Gear 1",
  };

  const g2 = {
    ...raw[1],
    x: sharedShaftX,
    y: lowerY,
    label: "Gear 2",
  };

  const g3 = {
    ...raw[2],
    x: sharedShaftX,
    y: upperY,
    label: "Gear 3",
  };

  const g4 = {
    ...raw[3],
    x: sharedShaftX + raw[2].radius + raw[3].radius,
    y: upperY,
    label: "Gear 4",
  };

  const positioned = [g1, g2, g3, g4];

  const leftEdge = Math.min(...positioned.map((g) => g.x - g.radius));
  const rightEdge = Math.max(...positioned.map((g) => g.x + g.radius));
  const totalWidth = rightEdge - leftEdge;

  const maxWidth = 430;
  const scale = totalWidth > maxWidth ? maxWidth / totalWidth : 1;

  const scaled = positioned.map((gear) => ({
    ...gear,
    x: sharedShaftX + (gear.x - sharedShaftX) * scale,
    y: gear.y,
    radius: gear.radius * scale,
  }));

  return scaled;
}

function getActivePath(
  trainType: string,
  gearCount: number,
  driverIndex: number
) {
  if (trainType === "Simple") {
    return Array.from({ length: gearCount }, (_, i) => i);
  }

  if (trainType === "Compound" && gearCount === 4) {
    if (driverIndex === 0) return [0, 1, 2, 3];
    if (driverIndex === 1) return [1, 0, 2, 3];
    if (driverIndex === 2) return [2, 1, 0, 3];
    return [3, 2, 1, 0];
  }

  return Array.from({ length: gearCount }, (_, i) => i);
}

function isValidDriverIndex(gearCount: number, index: number) {
  return index === 0 || index === gearCount - 1;
}

function getOutputIndex(gearCount: number, driverIndex: number) {
  return driverIndex === 0 ? gearCount - 1 : 0;
}

function computeGearTrain(
  trainType: string,
  gearCount: number,
  teeth: number[],
  inputRPM: number,
  driverIndex: number
) {
  const activeTeeth = teeth.slice(0, gearCount);
  const rpmValues: number[] = new Array(gearCount).fill(0);
  const directionValues: string[] = new Array(gearCount).fill("--");

  rpmValues[driverIndex] = inputRPM;
  directionValues[driverIndex] = "CW";

  if (trainType === "Simple") {
    for (let i = driverIndex - 1; i >= 0; i--) {
      rpmValues[i] = rpmValues[i + 1] * (activeTeeth[i + 1] / activeTeeth[i]);
      directionValues[i] = directionValues[i + 1] === "CW" ? "CCW" : "CW";
    }

    for (let i = driverIndex + 1; i < gearCount; i++) {
      rpmValues[i] = rpmValues[i - 1] * (activeTeeth[i - 1] / activeTeeth[i]);
      directionValues[i] = directionValues[i - 1] === "CW" ? "CCW" : "CW";
    }
  }

  if (trainType === "Compound" && gearCount === 4) {
    if (driverIndex === 0) {
      rpmValues[1] = inputRPM * (activeTeeth[0] / activeTeeth[1]);
      directionValues[1] = "CCW";

      rpmValues[2] = rpmValues[1];
      directionValues[2] = directionValues[1];

      rpmValues[3] = rpmValues[2] * (activeTeeth[2] / activeTeeth[3]);
      directionValues[3] = directionValues[2] === "CW" ? "CCW" : "CW";
    }

    if (driverIndex === 1) {
      rpmValues[0] = inputRPM * (activeTeeth[1] / activeTeeth[0]);
      directionValues[0] = "CCW";

      rpmValues[2] = inputRPM;
      directionValues[2] = directionValues[1];

      rpmValues[3] = rpmValues[2] * (activeTeeth[2] / activeTeeth[3]);
      directionValues[3] = directionValues[2] === "CW" ? "CCW" : "CW";
    }

    if (driverIndex === 2) {
      rpmValues[1] = inputRPM;
      directionValues[1] = directionValues[2];

      rpmValues[0] = rpmValues[1] * (activeTeeth[1] / activeTeeth[0]);
      directionValues[0] = directionValues[1] === "CW" ? "CCW" : "CW";

      rpmValues[3] = rpmValues[2] * (activeTeeth[2] / activeTeeth[3]);
      directionValues[3] = directionValues[2] === "CW" ? "CCW" : "CW";
    }

    if (driverIndex === 3) {
      rpmValues[2] = inputRPM * (activeTeeth[3] / activeTeeth[2]);
      directionValues[2] = "CCW";

      rpmValues[1] = rpmValues[2];
      directionValues[1] = directionValues[2];

      rpmValues[0] = rpmValues[1] * (activeTeeth[1] / activeTeeth[0]);
      directionValues[0] = directionValues[1] === "CW" ? "CCW" : "CW";
    }
  }

  const outputIndex = getOutputIndex(gearCount, driverIndex);
  const outputRPM = rpmValues[outputIndex];
  const outputDirection = directionValues[outputIndex];
  const overallRatio = outputRPM !== 0 ? inputRPM / outputRPM : 0;

  return {
    rpmValues,
    directionValues,
    outputIndex,
    outputRPM,
    outputDirection,
    overallRatio,
  };
}

function getActiveConnections(trainType: string, gearCount: number) {
  if (trainType === "Simple") {
    return Array.from({ length: gearCount - 1 }, (_, i) => [i, i + 1]);
  }

  if (trainType === "Compound" && gearCount === 4) {
    return [
      [0, 1], // lower mesh
      [1, 2], // shared shaft
      [2, 3], // upper mesh
    ];
  }

  return [];
}

function getRotationDuration(rpm: number) {
  const safeRpm = Math.max(Math.abs(rpm), 1);
  const secondsPerRevolution = 60 / safeRpm;

  return Math.min(Math.max(secondsPerRevolution, 0.4), 12);
}

function connectionMatches(a: [number, number], b: [number, number]): boolean {
  return (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);
}

type AppMode = "Demonstration" | "Practice" | "Quiz";

type QuestionType =
  | "output-rpm"
  | "output-direction"
  | "overall-ratio"
  | "output-gear"
  | "speed-compare";

type AssessmentQuestion = {
  prompt: string;
  type: QuestionType;
  correctAnswer: string;
  submitted: boolean;
  studentAnswer: string;
  isCorrect: boolean | null;
};

type QuizState = {
  active: boolean;
  questionNumber: number;
  totalQuestions: number;
  correctCount: number;
  usedQuestionKeys: string[];
  lastQuestionType: QuestionType | null;
  complete: boolean;
};

type GearTrainType = "Simple" | "Compound";

type QuizSetup = {
  trainType: GearTrainType;
  gearCount: number;
  inputRPM: number;
  teeth: number[];
  driverIndex: number;
};

type QuizScenario = {
  setup: QuizSetup;
  question: AssessmentQuestion;
  questionKey: string;
};

type DemoWalkthroughStep = {
  id: string;
  text: string;
  highlightedGears?: number[];
  highlightedConnections?: Array<[number, number]>;
  highlightSharedShaft?: boolean;
  highlightOutputDirection?: boolean;
};

function randomFromList<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)];
}

function getSpeedCompareLabelFromValues(outputRPM: number, inputRPM: number) {
  if (outputRPM < inputRPM) return "Slower";
  if (outputRPM > inputRPM) return "Faster";
  return "Same Speed";
}

function buildQuestionByType(
  questionType: QuestionType,
  trainType: string,
  gearCount: number,
  teeth: number[],
  inputRPM: number,
  driverIndex: number
): AssessmentQuestion {
  const results = computeGearTrain(
    trainType,
    gearCount,
    teeth,
    inputRPM,
    driverIndex
  );

  const outputGearNumber = results.outputIndex + 1;
  const speedCompareLabel = getSpeedCompareLabelFromValues(
    results.outputRPM,
    inputRPM
  );

  switch (questionType) {
    case "output-rpm":
      return {
        prompt: "What is the output RPM? (Round to a whole number.)",
        type: "output-rpm",
        correctAnswer: String(Math.round(results.outputRPM)),
        submitted: false,
        studentAnswer: "",
        isCorrect: null,
      };

    case "output-direction":
      return {
        prompt: "What is the output direction? (CW or CCW)",
        type: "output-direction",
        correctAnswer: results.outputDirection,
        submitted: false,
        studentAnswer: "",
        isCorrect: null,
      };

    case "overall-ratio":
      return {
        prompt: "What is the overall ratio? (Use 2 decimal places.)",
        type: "overall-ratio",
        correctAnswer: results.overallRatio.toFixed(2),
        submitted: false,
        studentAnswer: "",
        isCorrect: null,
      };

    case "output-gear":
      return {
        prompt: "Which gear is the output gear?",
        type: "output-gear",
        correctAnswer: String(outputGearNumber),
        submitted: false,
        studentAnswer: "",
        isCorrect: null,
      };

    case "speed-compare":
    default:
      return {
        prompt:
          "Is the output turning faster, slower, or the same speed as the driver?",
        type: "speed-compare",
        correctAnswer: speedCompareLabel,
        submitted: false,
        studentAnswer: "",
        isCorrect: null,
      };
  }
}

function buildRandomQuestionFromResults(
  trainType: string,
  gearCount: number,
  teeth: number[],
  inputRPM: number,
  driverIndex: number,
  excludedType?: QuestionType | null
) {
  const questionTypes: QuestionType[] = [
    "output-rpm",
    "output-direction",
    "overall-ratio",
    "output-gear",
    "speed-compare",
  ];

  const preferred =
    excludedType == null
      ? questionTypes
      : questionTypes.filter((type) => type !== excludedType);

  const pool = preferred.length > 0 ? preferred : questionTypes;
  const selectedType = randomFromList(pool);

  return buildQuestionByType(
    selectedType,
    trainType,
    gearCount,
    teeth,
    inputRPM,
    driverIndex
  );
}

function buildQuestionKey(setup: QuizSetup, questionType: QuestionType) {
  return [
    setup.trainType,
    setup.gearCount,
    setup.inputRPM,
    setup.driverIndex,
    setup.teeth.slice(0, setup.gearCount).join("-"),
    questionType,
  ].join("|");
}

function generateRandomQuizSetup(): QuizSetup {
  const trainType = randomFromList<GearTrainType>(["Simple", "Compound"]);
  const rpmOptions = [
    10, 15, 20, 25, 30, 40, 50, 60, 75, 90, 100, 120, 150, 180, 200,
  ];

  if (trainType === "Compound") {
    return {
      trainType: "Compound",
      gearCount: 4,
      inputRPM: randomFromList(rpmOptions),
      teeth: [
        randomFromList(TOOTH_OPTIONS),
        randomFromList(TOOTH_OPTIONS),
        randomFromList(TOOTH_OPTIONS),
        randomFromList(TOOTH_OPTIONS),
      ],
      driverIndex: randomFromList([0, 3]),
    };
  }

  const gearCount = randomFromList([2, 3, 4]);

  return {
    trainType: "Simple",
    gearCount,
    inputRPM: randomFromList(rpmOptions),
    teeth: [
      randomFromList(TOOTH_OPTIONS),
      randomFromList(TOOTH_OPTIONS),
      randomFromList(TOOTH_OPTIONS),
      randomFromList(TOOTH_OPTIONS),
    ],
    driverIndex: randomFromList([0, gearCount - 1]),
  };
}

function generateQuizScenario(
  usedQuestionKeys: string[],
  lastQuestionType: QuestionType | null
): QuizScenario {
  const maxAttempts = 120;
  let fallbackScenario: QuizScenario | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const setup = generateRandomQuizSetup();

    const question = buildRandomQuestionFromResults(
      setup.trainType,
      setup.gearCount,
      setup.teeth,
      setup.inputRPM,
      setup.driverIndex,
      lastQuestionType
    );

    const questionKey = buildQuestionKey(setup, question.type);

    const scenario: QuizScenario = {
      setup,
      question,
      questionKey,
    };

    if (!fallbackScenario) {
      fallbackScenario = scenario;
    }

    if (usedQuestionKeys.indexOf(questionKey) === -1) {
      return scenario;
    }
  }

  return (
    fallbackScenario ?? {
      setup: generateRandomQuizSetup(),
      question: buildQuestionByType(
        "output-rpm",
        "Simple",
        2,
        [20, 40, 20, 24],
        120,
        0
      ),
      questionKey: `fallback-${Date.now()}`,
    }
  );
}

export default function App() {
  const [mode, setMode] = useState<AppMode>("Demonstration");
  const [trainType, setTrainType] = useState("Simple");
  const [gearCount, setGearCount] = useState(3);
  const [inputRPM, setInputRPM] = useState(120);
  const [teeth, setTeeth] = useState([20, 40, 20, 24]);
  const [driverIndex, setDriverIndex] = useState(0);

  const [currentQuestion, setCurrentQuestion] =
    useState<AssessmentQuestion | null>(null);

  const [quizState, setQuizState] = useState<QuizState>({
    active: false,
    questionNumber: 0,
    totalQuestions: 10,
    correctCount: 0,
    usedQuestionKeys: [],
    lastQuestionType: null,
    complete: false,
  });
  const [demoStepIndex, setDemoStepIndex] = useState(0);
  const activeTeeth = teeth.slice(0, gearCount);

  const gearData = useMemo(() => {
    if (trainType === "Simple") {
      return getSimpleGearLayout(activeTeeth);
    }

    return getCompoundGearLayout(activeTeeth);
  }, [trainType, activeTeeth]);

  const activePath = getActivePath(trainType, gearCount, driverIndex);
  const gearResults = computeGearTrain(
    trainType,
    gearCount,
    teeth,
    inputRPM,
    driverIndex
  );

  const activeConnections = getActiveConnections(trainType, gearCount);

  const flowDirection = driverIndex === 0 ? "right" : "left";

  const isPracticeMode = mode === "Practice";
  const isQuizMode = mode === "Quiz";

  const answersVisible =
    mode === "Demonstration" || currentQuestion?.submitted === true;

  function clearAssessmentQuestion() {
    setCurrentQuestion(null);
  }

  function resetQuizState() {
    setQuizState({
      active: false,
      questionNumber: 0,
      totalQuestions: 10,
      correctCount: 0,
      usedQuestionKeys: [],
      lastQuestionType: null,
      complete: false,
    });
  }

  function applyQuizSetup(setup: QuizSetup) {
    setTrainType(setup.trainType);
    setGearCount(setup.gearCount);
    setInputRPM(setup.inputRPM);
    setTeeth(setup.teeth);
    setDriverIndex(setup.driverIndex);
  }

  function startQuiz() {
    const freshState: QuizState = {
      active: true,
      questionNumber: 1,
      totalQuestions: 10,
      correctCount: 0,
      usedQuestionKeys: [],
      lastQuestionType: null,
      complete: false,
    };

    const firstScenario = generateQuizScenario(
      freshState.usedQuestionKeys,
      freshState.lastQuestionType
    );

    applyQuizSetup(firstScenario.setup);
    setCurrentQuestion(firstScenario.question);

    setQuizState({
      ...freshState,
      usedQuestionKeys: [firstScenario.questionKey],
      lastQuestionType: firstScenario.question.type,
    });
  }

  function submitCurrentAnswer() {
    if (!currentQuestion) return;
    if (currentQuestion.submitted) return;

    const student = normalizeAnswer(
      currentQuestion.type,
      currentQuestion.studentAnswer
    );
    const correct = normalizeAnswer(
      currentQuestion.type,
      currentQuestion.correctAnswer
    );

    const isCorrect = student === correct;

    setCurrentQuestion({
      ...currentQuestion,
      submitted: true,
      isCorrect,
    });

    if (isQuizMode) {
      setQuizState((prev) => ({
        ...prev,
        correctCount: isCorrect ? prev.correctCount + 1 : prev.correctCount,
      }));
    }
  }

  function goToNextQuestion() {
    if (isPracticeMode) {
      generatePracticeQuestion();
      return;
    }

    if (!isQuizMode) return;
    if (!currentQuestion?.submitted) return;
    if (quizState.complete) return;

    if (quizState.questionNumber >= quizState.totalQuestions) {
      setCurrentQuestion(null);
      setQuizState((prev) => ({
        ...prev,
        active: false,
        complete: true,
      }));
      return;
    }

    const nextScenario = generateQuizScenario(
      quizState.usedQuestionKeys,
      quizState.lastQuestionType
    );

    applyQuizSetup(nextScenario.setup);
    setCurrentQuestion(nextScenario.question);

    setQuizState((prev) => ({
      ...prev,
      active: true,
      questionNumber: prev.questionNumber + 1,
      usedQuestionKeys: [...prev.usedQuestionKeys, nextScenario.questionKey],
      lastQuestionType: nextScenario.question.type,
    }));
  }

  function handleModeChange(nextMode: AppMode) {
    setMode(nextMode);
    clearAssessmentQuestion();
    resetQuizState();
  }

  function handleControlChange(action: () => void) {
    action();

    if (mode === "Practice") {
      clearAssessmentQuestion();
    }
  }

  function maskValue(value: string | number) {
    return answersVisible ? value : "---";
  }

  function getStatusLine1() {
    if (gearResults.outputRPM < inputRPM) {
      return `Output is slower than input (${gearResults.outputRPM.toFixed(
        2
      )} RPM). This is an underdrive condition.`;
    }

    if (gearResults.outputRPM > inputRPM) {
      return `Output is faster than input (${gearResults.outputRPM.toFixed(
        2
      )} RPM). This is an overdrive condition.`;
    }

    return `Output speed matches input (${gearResults.outputRPM.toFixed(
      2
    )} RPM). This is a 1:1 condition.`;
  }

  function getStatusLine2() {
    const driverTeeth = teeth[driverIndex];
    const outputTeeth = teeth[gearResults.outputIndex];

    if (outputTeeth > driverTeeth) {
      return "The output gear is larger than the driver, so speed drops and torque increases.";
    }

    if (outputTeeth < driverTeeth) {
      return "The output gear is smaller than the driver, so speed increases and torque decreases.";
    }

    return "The driver and output gears are effectively the same size relationship, so speed stays the same.";
  }

  function getStatusLine3() {
    if (trainType === "Simple") {
      if (gearCount >= 3) {
        return "Middle gears act as idlers: they pass motion along and change direction, but do not change the overall ratio by themselves.";
      }

      return "Each gear mesh reverses direction, so the output direction depends on how many times the motion changes hands.";
    }

    return "Direction reverses at each mesh, but it does not reverse across the shared shaft between Gear 2 and Gear 3.";
  }

  function getConceptLine1() {
    if (gearResults.outputRPM < inputRPM) {
      return "This setup slows the output down. In gear terms, that is underdrive.";
    }

    if (gearResults.outputRPM > inputRPM) {
      return "This setup speeds the output up. In gear terms, that is overdrive.";
    }

    return "This setup keeps input and output speed the same. That is a 1:1 drive.";
  }

  function getConceptLine2() {
    const driverTeeth = teeth[driverIndex];
    const outputTeeth = teeth[gearResults.outputIndex];

    if (outputTeeth > driverTeeth) {
      return "A smaller driver turning a larger output gives up speed to gain torque.";
    }

    if (outputTeeth < driverTeeth) {
      return "A larger driver turning a smaller output gains speed but gives up torque.";
    }

    return "When the driver and output are effectively matched, the train stays at the same speed ratio overall.";
  }

  function getConceptLine3() {
    if (trainType === "Simple") {
      if (gearCount >= 3) {
        return "In a simple gear train, middle gears mainly change direction and carry motion across the train.";
      }

      return "With a simple two-gear mesh, one gear turns opposite the other.";
    }

    return "In a compound train, one stage affects the next, so the final result comes from both ratio stages working together.";
  }

  function getFormulaLines() {
    if (trainType === "Simple") {
      return [
        "Overall Ratio = Output Teeth ÷ Driver Teeth",
        "Output RPM = Input RPM ÷ Overall Ratio",
        "Direction: flips at each gear mesh",
        "",
        "Reduction (>1): more torque, lower speed",
        "Overdrive (<1): higher speed, less torque",
        "1:1: same speed and torque",
      ];
    }

    return [
      "Stage Ratio = Driven Teeth ÷ Driver Teeth",
      "Overall Ratio = Stage 1 × Stage 2",
      "Output RPM = Input RPM ÷ Overall Ratio",
      "Shared Shaft: Gear 2 and Gear 3 stay at same RPM",
      "Direction: flips at each mesh, not across shaft",
      "",
      "Reduction (>1): more torque, lower speed",
      "Overdrive (<1): higher speed, less torque",
      "1:1: same speed and torque",
    ];
  }

  function normalizeAnswer(type: QuestionType, value: string) {
    const raw = value.trim();

    switch (type) {
      case "output-rpm":
        return raw.replace(/[^0-9-]/g, "");

      case "overall-ratio": {
        const cleaned = raw.replace(/\s/g, "").replace(/:1$/i, "");
        const numeric = Number(cleaned);
        return Number.isFinite(numeric) ? numeric.toFixed(2) : cleaned;
      }

      case "output-direction":
        return raw.toUpperCase();

      case "output-gear":
        return raw.toUpperCase().replace(/^GEAR\s*/i, "");

      case "speed-compare": {
        const cleaned = raw.toLowerCase().replace(/\s+/g, " ").trim();
        if (cleaned === "same") return "same speed";
        return cleaned;
      }

      default:
        return raw;
    }
  }

  function buildPracticeQuestion(): AssessmentQuestion {
    return buildRandomQuestionFromResults(
      trainType,
      gearCount,
      teeth,
      inputRPM,
      driverIndex
    );
  }

  function generatePracticeQuestion() {
    setCurrentQuestion(buildPracticeQuestion());
  }

  function updateTooth(index: number, value: number) {
    const updated = [...teeth];
    updated[index] = value;
    setTeeth(updated);
  }

  function handleTrainType(nextType: string) {
    setTrainType(nextType);
    setDriverIndex(0);

    if (nextType === "Compound") {
      setGearCount(4);
      setTeeth([20, 40, 16, 32]);
    } else {
      setGearCount(3);
      setTeeth([20, 40, 20, 24]);
    }
  }

  function resetExample() {
    setMode("Demonstration");
    setTrainType("Simple");
    setGearCount(3);
    setInputRPM(120);
    setTeeth([20, 40, 20, 24]);
    setDriverIndex(0);
    clearAssessmentQuestion();
    resetQuizState();
  }

  function renderCompoundStageGroups() {
    if (trainType !== "Compound" || gearData.length !== 4) return null;

    const paddingX = 24;
    const paddingY = 24;

    const stage1Gears = [gearData[0], gearData[1]];
    const stage2Gears = [gearData[2], gearData[3]];

    function getGroupBox(group: typeof stage1Gears) {
      const minX = Math.min(...group.map((g) => g.x - g.radius)) - paddingX;
      const maxX = Math.max(...group.map((g) => g.x + g.radius)) + paddingX;
      const minY = Math.min(...group.map((g) => g.y - g.radius)) - paddingY;
      const maxY = Math.max(...group.map((g) => g.y + g.radius)) + paddingY;

      return {
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY,
      };
    }

    const stage1Box = getGroupBox(stage1Gears);
    const stage2Box = getGroupBox(stage2Gears);

    return (
      <>
        <g className="compound-stage-group">
          <rect
            x={stage1Box.x}
            y={stage1Box.y}
            width={stage1Box.width}
            height={stage1Box.height}
            rx="18"
            ry="18"
            className="compound-stage-rect"
          />
          <text
            x={stage1Box.x + 14}
            y={stage1Box.y + 22}
            className="compound-stage-label"
          >
            Stage 1
          </text>
        </g>

        <g className="compound-stage-group">
          <rect
            x={stage2Box.x}
            y={stage2Box.y}
            width={stage2Box.width}
            height={stage2Box.height}
            rx="18"
            ry="18"
            className="compound-stage-rect"
          />
          <text
            x={stage2Box.x + 14}
            y={stage2Box.y + 22}
            className="compound-stage-label"
          >
            Stage 2
          </text>
        </g>
      </>
    );
  }

  function renderGearTeeth(
    gearX: number,
    gearY: number,
    radius: number,
    toothCount: number
  ) {
    const visualTeeth = Math.max(10, Math.min(18, Math.round(toothCount / 2)));
    const toothWidth = Math.max(4, radius * 0.08);
    const toothHeight = Math.max(4, radius * 0.1);

    return Array.from({ length: visualTeeth }).map((_, index) => {
      const angle = (index / visualTeeth) * Math.PI * 2;
      const degrees = (angle * 180) / Math.PI;
      const x = gearX + Math.cos(angle) * (radius - toothHeight * 0.45);
      const y = gearY + Math.sin(angle) * (radius - toothHeight * 0.45);

      return (
        <rect
          key={`tooth-${index}`}
          x={x - toothWidth / 2}
          y={y - toothHeight / 2}
          width={toothWidth}
          height={toothHeight}
          rx={1.5}
          ry={1.5}
          className="gear-tooth"
          transform={`rotate(${degrees} ${x} ${y})`}
        />
      );
    });
  }

  function renderGear(gear: (typeof gearData)[number], index: number) {
    const r = gear.radius;
    const outputIndex = getOutputIndex(gearCount, driverIndex);
    const isDriver = index === driverIndex;
    const isOutput = index === outputIndex;
    const isActive = activePath.indexOf(index) !== -1;
    const isWalkthroughHighlighted = isGearWalkthroughHighlighted(index);
    const isDirectionHighlighted =
      isOutputDirectionWalkthroughHighlighted(index);
    const direction = gearResults.directionValues[index] ?? "CW";
    const arrowOffset = r * 0.72;
    const arrowLength = r * 0.22;
    const rpm = gearResults.rpmValues[index] ?? 0;
    const rotationDuration = getRotationDuration(rpm);
    const rotationClass =
      direction === "CW" ? "gear-rotate-cw" : "gear-rotate-ccw";

    return (
      <g
        key={index}
        className={isWalkthroughHighlighted ? "walkthrough-gear-group" : ""}
        onClick={() => {
          if (isQuizMode) return;
          if (!isValidDriverIndex(gearCount, index)) return;

          handleControlChange(() => setDriverIndex(index));
        }}
        style={{ cursor: isQuizMode ? "default" : "pointer" }}
      >
        <g
          className={rotationClass}
          style={{
            transformOrigin: `${gear.x}px ${gear.y}px`,
            animationDuration: `${rotationDuration}s`,
          }}
        >
          {renderGearTeeth(gear.x, gear.y, r, gear.teeth)}

          <circle
            cx={gear.x}
            cy={gear.y}
            r={r}
            className={
              isWalkthroughHighlighted ? "walkthrough-gear-outline" : undefined
            }
            fill={
              isDriver
                ? "rgba(34, 197, 94, 0.22)"
                : isOutput
                ? "rgba(249, 115, 22, 0.20)"
                : isActive
                ? "rgba(212, 166, 42, 0.12)"
                : "rgba(255,255,255,0.05)"
            }
            stroke={
              isDriver
                ? "#4ade80"
                : isOutput
                ? "#f97316"
                : isActive
                ? "#d4a62a"
                : "#6e86a8"
            }
            strokeWidth={isDriver || isOutput ? 5 : isActive ? 3 : 2}
          />
          <circle
            cx={gear.x}
            cy={gear.y}
            r={r * 0.28}
            fill="#08111f"
            stroke={isDriver ? "#86efac" : isOutput ? "#fdba74" : "#86b7ff"}
            strokeWidth="2"
          />

          <line
            x1={
              direction === "CW" ? gear.x - arrowLength : gear.x + arrowLength
            }
            y1={gear.y - arrowOffset}
            x2={
              direction === "CW" ? gear.x + arrowLength : gear.x - arrowLength
            }
            y2={gear.y - arrowOffset}
            className={
              isDirectionHighlighted ? "walkthrough-direction-arrow" : undefined
            }
            stroke={isDirectionHighlighted ? "#ffe08a" : "#9ea8b0"}
            strokeWidth={isDirectionHighlighted ? 4 : 2}
            strokeLinecap="round"
          />

          <polygon
            className={
              isDirectionHighlighted ? "walkthrough-direction-arrow" : undefined
            }
            points={
              direction === "CW"
                ? `${gear.x + arrowLength},${gear.y - arrowOffset}
         ${gear.x + arrowLength - 8},${gear.y - arrowOffset - 4}
         ${gear.x + arrowLength - 8},${gear.y - arrowOffset + 4}`
                : `${gear.x - arrowLength},${gear.y - arrowOffset}
         ${gear.x - arrowLength + 8},${gear.y - arrowOffset - 4}
         ${gear.x - arrowLength + 8},${gear.y - arrowOffset + 4}`
            }
            fill={isDirectionHighlighted ? "#ffe08a" : "#9ea8b0"}
          />
        </g>
        <text
          x={gear.x}
          y={gear.y + 5}
          textAnchor="middle"
          fill="#f3f7ff"
          fontSize="12"
          fontWeight="bold"
        >
          {gear.teeth}T
        </text>
        <text
          x={gear.x}
          y={gear.y < 150 ? gear.y - r - 12 : gear.y + r + 18}
          textAnchor="middle"
          fill={isDriver ? "#bbf7d0" : isOutput ? "#fdba74" : "#cfe2ff"}
          fontSize="12"
          fontWeight="600"
        >
          {gear.label}
        </text>
      </g>
    );
  }

  const outputIndex = gearResults.outputIndex;
  const outputGearNumber = outputIndex + 1;
  const driverGearNumber = driverIndex + 1;
  const rpm0 = (gearResults.rpmValues[0] ?? 0).toFixed(2);
  const rpm1 = (gearResults.rpmValues[1] ?? 0).toFixed(2);
  const rpm2 = (gearResults.rpmValues[2] ?? 0).toFixed(2);
  const rpm3 = (gearResults.rpmValues[3] ?? 0).toFixed(2);

  const simpleFlowText =
    driverIndex === 0
      ? `Flow path: Gear 1 → Gear 2${gearCount >= 3 ? " → Gear 3" : ""}${
          gearCount >= 4 ? " → Gear 4" : ""
        }`
      : gearCount === 2
      ? "Flow path: Gear 2 → Gear 1"
      : gearCount === 3
      ? "Flow path: Gear 3 → Gear 2 → Gear 1"
      : "Flow path: Gear 4 → Gear 3 → Gear 2 → Gear 1";

  const simpleRatioMathText = `Rule: Overall Ratio = Output Teeth ÷ Driver Teeth → ${
    teeth[outputIndex]
  } ÷ ${teeth[driverIndex]} = ${gearResults.overallRatio.toFixed(2)}:1`;

  const simpleOutputMathText = `Rule: Output RPM = Input RPM ÷ Overall Ratio → ${inputRPM.toFixed(
    2
  )} ÷ ${gearResults.overallRatio.toFixed(2)} = ${gearResults.outputRPM.toFixed(
    2
  )} RPM`;

  const compoundFlowText =
    driverIndex === 0
      ? "Flow path: Gear 1 → Gear 2 || Gear 3 → Gear 4"
      : "Flow path: Gear 4 → Gear 3 || Gear 2 → Gear 1";

  const compoundStage1Ratio =
    driverIndex === 0 ? teeth[1] / teeth[0] : teeth[2] / teeth[3];

  const compoundStage2Ratio =
    driverIndex === 0 ? teeth[3] / teeth[2] : teeth[0] / teeth[1];

  const compoundStage1Text =
    driverIndex === 0
      ? `Rule: Stage 1 Ratio = Driven Teeth ÷ Driver Teeth → ${teeth[1]} ÷ ${
          teeth[0]
        } = ${compoundStage1Ratio.toFixed(2)}`
      : `Rule: Stage 1 Ratio = Driven Teeth ÷ Driver Teeth → ${teeth[2]} ÷ ${
          teeth[3]
        } = ${compoundStage1Ratio.toFixed(2)}`;

  const compoundSharedShaftText =
    driverIndex === 0
      ? `Rule: Shared shaft means same RPM → Gear 2 = Gear 3 = ${rpm2} RPM`
      : `Rule: Shared shaft means same RPM → Gear 3 = Gear 2 = ${rpm1} RPM`;

  const compoundStage2Text =
    driverIndex === 0
      ? `Rule: Stage 2 Ratio = Driven Teeth ÷ Driver Teeth → ${teeth[3]} ÷ ${
          teeth[2]
        } = ${compoundStage2Ratio.toFixed(2)}`
      : `Rule: Stage 2 Ratio = Driven Teeth ÷ Driver Teeth → ${teeth[0]} ÷ ${
          teeth[1]
        } = ${compoundStage2Ratio.toFixed(2)}`;

  const compoundOverallRatioText = `Rule: Overall Ratio = Stage 1 × Stage 2 → ${compoundStage1Ratio.toFixed(
    2
  )} × ${compoundStage2Ratio.toFixed(2)} = ${gearResults.overallRatio.toFixed(
    2
  )}:1`;

  const compoundOutputMathText = `Rule: Output RPM = Input RPM ÷ Overall Ratio → ${inputRPM.toFixed(
    2
  )} ÷ ${gearResults.overallRatio.toFixed(2)} = ${gearResults.outputRPM.toFixed(
    2
  )} RPM`;

  const directionResultText = `Rule: Direction flips at each mesh${
    trainType === "Compound" ? ", not across the shared shaft" : ""
  } → Output = ${gearResults.outputDirection}`;

  const demoWalkthroughSteps: DemoWalkthroughStep[] =
    trainType === "Simple"
      ? [
          {
            id: "simple-step-1",
            text: `Step 1: Driver = Gear ${driverGearNumber} at ${inputRPM.toFixed(
              2
            )} RPM.`,
            highlightedGears: [driverIndex],
          },
          {
            id: "simple-step-2",
            text: `Step 2: ${simpleFlowText}`,
            highlightedGears: activePath,
            highlightedConnections: activeConnections as Array<
              [number, number]
            >,
          },
          {
            id: "simple-step-3",
            text: `Step 3: ${simpleRatioMathText}`,
            highlightedGears: [driverIndex, outputIndex],
          },
          {
            id: "simple-step-4",
            text: `Step 4: ${simpleOutputMathText}`,
            highlightedGears: [outputIndex],
          },
          {
            id: "simple-step-5",
            text: `Step 5: ${directionResultText}`,
            highlightedGears: [outputIndex],
            highlightOutputDirection: true,
          },
        ]
      : [
          {
            id: "compound-step-1",
            text: `Step 1: Driver = Gear ${driverGearNumber} at ${inputRPM.toFixed(
              2
            )} RPM.`,
            highlightedGears: [driverIndex],
          },
          {
            id: "compound-step-2",
            text: `Step 2: ${compoundFlowText}`,
            highlightedGears: activePath,
            highlightedConnections: activeConnections as Array<
              [number, number]
            >,
            highlightSharedShaft: true,
          },
          {
            id: "compound-step-3",
            text: `Step 3: ${compoundStage1Text}`,
            highlightedGears: driverIndex === 0 ? [0, 1] : [2, 3],
            highlightedConnections: driverIndex === 0 ? [[0, 1]] : [[2, 3]],
          },
          {
            id: "compound-step-4",
            text: `Step 4: ${compoundSharedShaftText}`,
            highlightedGears: [1, 2],
            highlightSharedShaft: true,
          },
          {
            id: "compound-step-5",
            text: `Step 5: ${compoundStage2Text}`,
            highlightedGears: driverIndex === 0 ? [2, 3] : [0, 1],
            highlightedConnections: driverIndex === 0 ? [[2, 3]] : [[0, 1]],
          },
          {
            id: "compound-step-6",
            text: `Step 6: ${compoundOverallRatioText}`,
            highlightedGears: [driverIndex, outputIndex],
          },
          {
            id: "compound-step-7",
            text: `Step 7: ${compoundOutputMathText}`,
            highlightedGears: [outputIndex],
          },
          {
            id: "compound-step-8",
            text: `Step 8: ${directionResultText}`,
            highlightedGears: [outputIndex],
            highlightOutputDirection: true,
          },
        ];

  useEffect(() => {
    setDemoStepIndex(0);

    if (mode !== "Demonstration") return;
    if (demoWalkthroughSteps.length === 0) return;

    const intervalId = window.setInterval(() => {
      setDemoStepIndex((prev) => (prev + 1) % demoWalkthroughSteps.length);
    }, DEMO_STEP_DELAY);

    return () => window.clearInterval(intervalId);
  }, [
    mode,
    trainType,
    gearCount,
    inputRPM,
    teeth,
    driverIndex,
    demoWalkthroughSteps.length,
  ]);
  const activeDemoStep =
    mode === "Demonstration" ? demoWalkthroughSteps[demoStepIndex] : null;

  function isGearWalkthroughHighlighted(index: number) {
    if (mode !== "Demonstration") return false;
    return activeDemoStep?.highlightedGears?.indexOf(index) !== -1;
  }

  function isConnectionWalkthroughHighlighted(
    fromIndex: number,
    toIndex: number
  ) {
    if (mode !== "Demonstration") return false;

    const pair: [number, number] = [fromIndex, toIndex];
    return (
      activeDemoStep?.highlightedConnections?.some((connection) =>
        connectionMatches(connection, pair)
      ) ?? false
    );
  }

  function isSharedShaftWalkthroughHighlighted() {
    if (mode !== "Demonstration") return false;
    return activeDemoStep?.highlightSharedShaft === true;
  }

  function isOutputDirectionWalkthroughHighlighted(index: number) {
    if (mode !== "Demonstration") return false;
    if (!activeDemoStep?.highlightOutputDirection) return false;
    return index === outputIndex;
  }
  return (
    <div className="app-shell">
      <header className="top-panel">
        <div>
          <h1>GearSim v1.0 – Student Edition</h1>
          <p className="status">System Online</p>
        </div>

        <button className="foreman-btn" disabled>
          Foreman Console
        </button>
      </header>

      <main className="layout-grid">
        <aside className="panel left-panel">
          <h2>Controls</h2>

          <div className="control-group">
            <h3>Mode</h3>
            <div className="button-row">
              <button
                className={`mode-btn ${
                  mode === "Demonstration" ? "active" : ""
                }`}
                onClick={() => handleModeChange("Demonstration")}
              >
                Demonstration
              </button>
              <button
                className={`mode-btn ${mode === "Practice" ? "active" : ""}`}
                onClick={() => handleModeChange("Practice")}
              >
                Practice
              </button>
              <button
                className={`mode-btn ${mode === "Quiz" ? "active" : ""}`}
                onClick={() => handleModeChange("Quiz")}
              >
                Quiz
              </button>
            </div>
          </div>

          <div className="control-group">
            <h3>Gear Train Type</h3>
            <div className="button-row">
              <button
                className={`type-btn ${
                  trainType === "Simple" ? "active-green" : "inactive-red"
                }`}
                onClick={() => {
                  if (isQuizMode) return;
                  handleControlChange(() => handleTrainType("Simple"));
                }}
              >
                Simple
              </button>
              <button
                className={`type-btn ${
                  trainType === "Compound" ? "active-green" : "inactive-red"
                }`}
                onClick={() => {
                  if (isQuizMode) return;
                  handleControlChange(() => handleTrainType("Compound"));
                }}
              >
                Compound
              </button>
            </div>
          </div>

          <div className="control-group">
            <h3>Gear Count</h3>
            <div className="button-row">
              {[2, 3, 4].map((count) => (
                <button
                  key={count}
                  className={`count-btn ${gearCount === count ? "active" : ""}`}
                  onClick={() => {
                    if (trainType === "Compound" || isQuizMode) return;

                    handleControlChange(() => {
                      setGearCount(count);
                      setDriverIndex(0);
                    });
                  }}
                  disabled={isQuizMode}
                >
                  {count} Gears
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <h3>Input RPM</h3>
            <input
              type="range"
              min="10"
              max="200"
              step="5"
              value={inputRPM}
              onChange={(e) => {
                if (isQuizMode) return;
                handleControlChange(() => setInputRPM(Number(e.target.value)));
              }}
              disabled={isQuizMode}
            />
            <div className="rpm-readout">{inputRPM} RPM</div>
          </div>

          <div className="control-group">
            <h3>Gear Tooth Count Selection</h3>

            {Array.from({ length: gearCount }).map((_, index) => (
              <label key={index}>
                Gear {index + 1} Teeth
                <select
                  value={teeth[index]}
                  onChange={(e) => {
                    if (isQuizMode) return;
                    handleControlChange(() =>
                      updateTooth(index, Number(e.target.value))
                    );
                  }}
                  disabled={isQuizMode}
                >
                  {TOOTH_OPTIONS.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>

          <button
            className="reset-btn"
            onClick={() => {
              if (isQuizMode) return;
              resetExample();
            }}
            disabled={isQuizMode}
          >
            Reset Example
          </button>
        </aside>

        <section
          className={`panel center-panel ${
            trainType === "Simple" ? "simple-mode" : "compound-mode"
          }`}
        >
          <h2>Gear Visualization</h2>
          <p className="instruction-line">
            Click an end gear to choose the driver. Only Gear 1 or the last gear
            may drive the train. Middle gears transmit motion but cannot be
            selected as drivers.
          </p>

          <div className="sim-box">
            <div className="sim-note-badge">
              Driver selection: end gears only
            </div>
            <div className="sim-legend">
              <div className="sim-legend-row">
                <span className="legend-swatch legend-driver" />
                <span>Drive Gear</span>
              </div>
              <div className="sim-legend-row">
                <span className="legend-swatch legend-output" />
                <span>Output Gear</span>
              </div>
              <div className="sim-legend-row">
                <span className="legend-swatch legend-idler" />
                <span>Idler / Intermediate</span>
              </div>
              <div className="sim-legend-row">
                <span className="legend-swatch legend-flow" />
                <span>Flow Path</span>
              </div>
            </div>

            <div className={`flow-direction-arrow ${flowDirection}`}>
              {flowDirection === "right" ? "Flow →" : "← Flow"}
            </div>

            <svg viewBox="0 0 580 360" className="gear-svg">
              {trainType === "Compound" && renderCompoundStageGroups()}

              {activeConnections.map(([fromIndex, toIndex], index) => {
                const fromGear = gearData[fromIndex];
                const toGear = gearData[toIndex];

                if (!fromGear || !toGear) return null;

                const isSharedShaft =
                  trainType === "Compound" &&
                  ((fromIndex === 1 && toIndex === 2) ||
                    (fromIndex === 2 && toIndex === 1));

                if (isSharedShaft) return null;

                const isWalkthroughConnection =
                  isConnectionWalkthroughHighlighted(fromIndex, toIndex);

                return (
                  <line
                    key={`connection-${index}`}
                    x1={fromGear.x}
                    y1={fromGear.y}
                    x2={toGear.x}
                    y2={toGear.y}
                    className={
                      isWalkthroughConnection
                        ? "flow-line mesh-flow walkthrough-flow-line"
                        : "flow-line mesh-flow"
                    }
                  />
                );
              })}

              {trainType === "Compound" && gearData.length === 4 ? (
                <>
                  {renderGear(gearData[2], 2)}
                  {renderGear(gearData[3], 3)}

                  <line
                    x1={gearData[1].x}
                    y1={gearData[2].y}
                    x2={gearData[1].x}
                    y2={gearData[1].y}
                    className={
                      isSharedShaftWalkthroughHighlighted()
                        ? "flow-line shaft-flow walkthrough-shaft-line"
                        : "flow-line shaft-flow"
                    }
                  />

                  <text
                    x={gearData[1].x + 18}
                    y={(gearData[1].y + gearData[2].y) / 2 + 4}
                    className={
                      isSharedShaftWalkthroughHighlighted()
                        ? "walkthrough-shaft-text"
                        : undefined
                    }
                    fill={
                      isSharedShaftWalkthroughHighlighted()
                        ? "#ffe08a"
                        : "rgba(42, 131, 172, 0.68)"
                    }
                    fontSize="12"
                    fontWeight="600"
                    pointerEvents="none"
                  >
                    Shared Shaft
                  </text>

                  {renderGear(gearData[1], 1)}
                  {renderGear(gearData[0], 0)}
                </>
              ) : (
                gearData.map((gear, index) => renderGear(gear, index))
              )}
            </svg>
          </div>
        </section>

        <aside className="panel right-panel">
          <h2>Outputs</h2>

          <div className="output-box">
            <div>Driver Gear</div>
            <div>{maskValue(`Gear ${driverIndex + 1}`)}</div>

            <div>Input RPM</div>
            <div>{maskValue(inputRPM)}</div>

            <div>Output RPM</div>
            <div>{maskValue(gearResults.outputRPM.toFixed(2))}</div>

            <div>Overall Ratio</div>
            <div>{maskValue(`${gearResults.overallRatio.toFixed(2)}:1`)}</div>

            <div>Output Direction</div>
            <div>{maskValue(gearResults.outputDirection)}</div>
          </div>

          <div className="table-box">
            <h3>Per-Gear Table</h3>
            <table>
              <thead>
                <tr>
                  <th>Gear</th>
                  <th>Teeth</th>
                  <th>RPM</th>
                  <th>Direction</th>
                  <th>Shaft</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: gearCount }).map((_, index) => (
                  <tr key={index}>
                    <td>
                      {index === driverIndex
                        ? `Gear ${index + 1} (Driver)`
                        : index === getOutputIndex(gearCount, driverIndex)
                        ? `Gear ${index + 1} (Output)`
                        : `Gear ${index + 1}`}
                    </td>
                    <td>{teeth[index]}</td>
                    <td>
                      {maskValue(gearResults.rpmValues[index].toFixed(2))}
                    </td>
                    <td>{maskValue(gearResults.directionValues[index])}</td>
                    <td>
                      {trainType === "Compound"
                        ? index === 0
                          ? "S1"
                          : index === 1 || index === 2
                          ? "S2"
                          : "S3"
                        : `S${index + 1}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="status-box">
            <h3>Status</h3>

            {answersVisible ? (
              <>
                <p>{getStatusLine1()}</p>
                <p>{getStatusLine2()}</p>
                <p>{getStatusLine3()}</p>
              </>
            ) : (
              <>
                <p>---</p>
                <p>---</p>
                <p>---</p>
              </>
            )}
          </div>
          <div className="formula-box">
            <h3>Formulas</h3>

            {getFormulaLines().map((line, index) =>
              line === "" ? (
                <div key={index} className="formula-spacer" />
              ) : (
                <p
                  key={index}
                  className={`formula-line ${
                    index >= getFormulaLines().length - 3 ? "formula-note" : ""
                  }`}
                >
                  {line}
                </p>
              )
            )}
          </div>
        </aside>
      </main>

      <section className="panel bottom-panel">
        <h2>
          {mode === "Demonstration"
            ? "Teaching / Math / Questions"
            : mode === "Practice"
            ? "Practice Mode"
            : "Quiz Mode"}
        </h2>

        {mode === "Demonstration" ? (
          <div className="bottom-grid">
            <div className="teaching-box">
              <h3>Live Step-by-Step Math</h3>

              {demoWalkthroughSteps.map((step, index) => (
                <p
                  key={step.id}
                  className={
                    index === demoStepIndex
                      ? "demo-step demo-step-active"
                      : "demo-step"
                  }
                >
                  {step.text}
                </p>
              ))}
            </div>

            <div className="teaching-box">
              <h3>Concept Notes</h3>
              <p>{getConceptLine1()}</p>
              <p>{getConceptLine2()}</p>
              <p>{getConceptLine3()}</p>
            </div>
          </div>
        ) : (
          <div className="assessment-shell">
            <div className="assessment-box">
              <h3>
                {isPracticeMode
                  ? "Practice Question"
                  : quizState.complete
                  ? "Quiz Complete"
                  : `Quiz Progress: ${quizState.questionNumber}/${quizState.totalQuestions}`}
              </h3>

              {isPracticeMode ? (
                <>
                  <p>
                    Set the simulator the way you want, then generate one
                    question from the current visible setup.
                  </p>

                  <p>
                    Answer format: RPM = rounded whole number. Ratio = 2 decimal
                    places.
                  </p>
                </>
              ) : quizState.complete ? (
                <p>
                  Final Score: {quizState.correctCount}/
                  {quizState.totalQuestions} (
                  {Math.round(
                    (quizState.correctCount / quizState.totalQuestions) * 100
                  )}
                  %)
                </p>
              ) : (
                <>
                  <p>
                    Controls are locked during Quiz mode. Each question will use
                    a random valid setup already shown in the simulator.
                  </p>
                  <p>
                    Answer format: RPM = rounded whole number. Ratio = 2 decimal
                    places.
                  </p>
                </>
              )}

              {currentQuestion ? (
                <>
                  <div className="question-card">
                    <div className="question-prompt">
                      {currentQuestion.prompt}
                    </div>

                    <input
                      className="answer-input"
                      type="text"
                      value={currentQuestion.studentAnswer}
                      onChange={(e) => {
                        if (currentQuestion.submitted) return;
                        setCurrentQuestion({
                          ...currentQuestion,
                          studentAnswer: e.target.value,
                        });
                      }}
                      disabled={currentQuestion.submitted}
                      placeholder="Enter your answer"
                    />

                    <div className="assessment-button-row">
                      <button
                        className="mode-btn"
                        onClick={submitCurrentAnswer}
                        disabled={
                          currentQuestion.submitted ||
                          !currentQuestion.studentAnswer.trim()
                        }
                      >
                        Submit Answer
                      </button>

                      <button
                        className="mode-btn"
                        onClick={goToNextQuestion}
                        disabled={!currentQuestion.submitted}
                      >
                        Next Question
                      </button>
                    </div>

                    {currentQuestion.submitted && (
                      <div className="question-feedback">
                        <p>
                          {currentQuestion.isCorrect ? "Correct" : "Incorrect"}
                        </p>
                        <p>
                          Correct Answer:{" "}
                          {currentQuestion.type === "output-gear"
                            ? `Gear ${currentQuestion.correctAnswer}`
                            : currentQuestion.type === "overall-ratio"
                            ? `${currentQuestion.correctAnswer}:1`
                            : currentQuestion.correctAnswer}
                        </p>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="question-card">
                  <p>
                    {isPracticeMode
                      ? "No question generated yet."
                      : "Click Start Quiz to begin."}
                  </p>

                  <div className="assessment-button-row">
                    {isPracticeMode ? (
                      <button
                        className="mode-btn"
                        onClick={generatePracticeQuestion}
                      >
                        Generate Question
                      </button>
                    ) : (
                      <button className="mode-btn" onClick={startQuiz}>
                        Start Quiz
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
