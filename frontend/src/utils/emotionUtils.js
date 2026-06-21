import { emotionThemes } from "../data/emotionThemes";

export const EMPTY_SCORES = {
  happy: 0,
  sad: 0,
  angry: 0,
  fear: 0,
  surprise: 0,
  disgust: 0,
  neutral: 0,
};

export function normalizeScores(scores) {
  return {
    happy: Number(scores?.happy || 0),
    sad: Number(scores?.sad || 0),
    angry: Number(scores?.angry || 0),
    fear: Number(scores?.fear || 0),
    surprise: Number(scores?.surprise || 0),
    disgust: Number(scores?.disgust || 0),
    neutral: Number(scores?.neutral || 0),
  };
}

export function averageScoreHistory(history) {
  if (!history?.length) return EMPTY_SCORES;

  const averaged = {};

  Object.keys(EMPTY_SCORES).forEach((emotion) => {
    const total = history.reduce(
      (sum, item) => sum + Number(item?.[emotion] || 0),
      0
    );

    averaged[emotion] = Number((total / history.length).toFixed(2));
  });

  return averaged;
}

export function getConfidenceLevel(confidence) {
  if (confidence >= 70) return "high";
  if (confidence >= 35) return "medium";
  return "low";
}

function clamp(value, min = 0, max = 100) {
  return Math.min(Math.max(Number(value || 0), min), max);
}

function add(scoreMap, emotion, points) {
  scoreMap[emotion] = clamp((scoreMap[emotion] || 0) + points);
}

function reduce(scoreMap, emotion, factor) {
  scoreMap[emotion] = clamp((scoreMap[emotion] || 0) * factor);
}

function getCueValues(facialCues) {
  const metrics = facialCues?.metrics || {};

  return {
    smile: clamp((metrics.smileBlend || 0) * 100),
    sad: clamp((metrics.sadBlend || 0) * 100),
    angry: clamp((metrics.angryBlend || 0) * 100),
    fear: clamp((metrics.eyeWideBlend || 0) * 100),
    mouth: clamp((metrics.jawOpen || 0) * 100),

    smileCue: Boolean(facialCues?.smile),
    smileStrong: Boolean(facialCues?.smileStrong),
    sadCue: Boolean(facialCues?.sadCue),
    mouthOpen: Boolean(facialCues?.mouthOpen),
    eyesWide: Boolean(facialCues?.eyesWide),
    browsRaised: Boolean(facialCues?.eyebrowsRaised),
    browsLowered: Boolean(facialCues?.eyebrowsLowered),
    browsPinched: Boolean(facialCues?.eyebrowsPinched),
    lowMovement: Boolean(facialCues?.lowMovement),
  };
}

export function fuseEmotionScores(deepFaceScores, facialCues) {
  const base = normalizeScores(deepFaceScores);
  const cues = getCueValues(facialCues);

  const fusion = {
    happy: base.happy * 0.45,
    sad: base.sad * 0.35,
    angry: base.angry * 0.35,
    fear: base.fear * 0.35,
    surprise: base.surprise * 0.4,
    disgust: 0,
    neutral: base.neutral * 0.45,
  };

  const hasSmile = cues.smile >= 20 || cues.smileCue;
  const hasStrongSmile = cues.smile >= 55 || cues.smileStrong;
  const hasMouthOpen = cues.mouth >= 45 || cues.mouthOpen;

  const hasAngrySignal =
    !hasSmile &&
    (cues.angry >= 8 || cues.browsLowered || cues.browsPinched);

  const hasFearSignal =
    !hasSmile &&
    !hasMouthOpen &&
    !hasAngrySignal &&
    (cues.fear >= 8 || cues.eyesWide) &&
    cues.browsRaised &&
    cues.mouth < 35;

  const hasSurpriseSignal =
    !hasSmile &&
    hasMouthOpen &&
    (cues.browsRaised || cues.fear >= 12);

  const hasSadSignal =
    !hasSmile &&
    !hasMouthOpen &&
    !hasAngrySignal &&
    !hasFearSignal &&
    (cues.sad >= 18 || cues.sadCue || base.sad >= 38);

  const hasCalmSignal =
    cues.lowMovement ||
    (
      !hasSmile &&
      !hasMouthOpen &&
      !hasAngrySignal &&
      !hasFearSignal &&
      !hasSurpriseSignal &&
      !hasSadSignal &&
      cues.smile < 35 &&
      cues.sad < 35 &&
      cues.angry < 25 &&
      cues.fear < 65 &&
      cues.mouth < 35
    );

  if (hasSmile) {
    add(fusion, "happy", hasStrongSmile ? 65 : 55);
    reduce(fusion, "sad", 0.15);
    reduce(fusion, "angry", 0.15);
    reduce(fusion, "fear", 0.2);
    reduce(fusion, "surprise", 0.3);
    reduce(fusion, "neutral", 0.35);
  }

  if (hasSurpriseSignal) {
    add(fusion, "surprise", 65);
    reduce(fusion, "sad", 0.15);
    reduce(fusion, "neutral", 0.2);
    reduce(fusion, "angry", 0.45);
    reduce(fusion, "fear", 0.35);
  }

  if (hasAngrySignal) {
    add(fusion, "angry", 74);
    reduce(fusion, "sad", 0.08);
    reduce(fusion, "neutral", 0.1);
    reduce(fusion, "fear", 0.3);
    reduce(fusion, "surprise", 0.35);
  }

  if (hasFearSignal) {
    add(fusion, "fear", 78);
    reduce(fusion, "neutral", 0.08);
    reduce(fusion, "sad", 0.18);
    reduce(fusion, "angry", 0.3);
    reduce(fusion, "surprise", 0.35);
  }

  if (hasSadSignal) {
    add(fusion, "sad", 58);
    reduce(fusion, "neutral", 0.25);
    reduce(fusion, "fear", 0.25);
    reduce(fusion, "surprise", 0.25);
    reduce(fusion, "angry", 0.15);
  }

  if (hasCalmSignal) {
    add(fusion, "neutral", 82);
    reduce(fusion, "sad", 0.2);
    reduce(fusion, "angry", 0.12);
    reduce(fusion, "fear", 0.08);
    reduce(fusion, "surprise", 0.15);
  }

  Object.keys(fusion).forEach((emotion) => {
    fusion[emotion] = Number(clamp(fusion[emotion]).toFixed(2));
  });

  return fusion;
}

export function getDominantEmotion(scores) {
  return Object.keys(scores).reduce((a, b) =>
    scores[a] >= scores[b] ? a : b
  );
}

export function createEmotionEngineState() {
  return {
    stableEmotion: "neutral",
    candidateEmotion: null,
    candidateCount: 0,
    stableCount: 0,
  };
}

export function updateEmotionEngine(previousState, payload) {
  const {
    deepFaceEmotion = "neutral",
    scores = EMPTY_SCORES,
    facialCues = null,
  } = payload || {};

  const fusionScores = fuseEmotionScores(scores, facialCues);
  const metrics = facialCues?.metrics || {};
const sadValue = Number(metrics.sadBlend || 0);
const smileValue = Number(metrics.smileBlend || 0);
const angryValue = Number(metrics.angryBlend || 0);
const jawValue = Number(metrics.jawOpen || 0);

const directSad =
  sadValue >= 0.18 &&
  smileValue < 0.18 &&
  angryValue < 0.12 &&
  jawValue < 0.18 &&
  !facialCues?.mouthOpen;

if (directSad) {
  fusionScores.sad = 96;
  fusionScores.neutral = 4;
  fusionScores.angry = 3;
  fusionScores.fear = 3;
  fusionScores.surprise = 3;
}
  const candidate = getDominantEmotion(fusionScores);

  const stableEmotion = previousState?.stableEmotion || "neutral";
  const previousCandidate = previousState?.candidateEmotion;

  let candidateEmotion = previousCandidate;
  let candidateCount = previousState?.candidateCount || 0;
  let nextStableEmotion = stableEmotion;
  let stableCount = previousState?.stableCount || 0;

  const candidateConfidence = fusionScores[candidate] || 0;
  const stableConfidence = fusionScores[stableEmotion] || 0;

  if (candidate === stableEmotion) {
    candidateEmotion = null;
    candidateCount = 0;
    stableCount += 1;
  } else {
    if (candidate === previousCandidate) {
      candidateCount += 1;
    } else {
      candidateEmotion = candidate;
      candidateCount = 1;
    }

    const requiredConfirmations =
      candidate === "happy" ? 1 :
      candidate === "surprise" ? 1 :
      candidate === "angry" ? 1 :
      candidate === "fear" ? 1 :
      candidate === "sad" ? 2 :
      candidate === "neutral" ? 6 :
      2;

    const strongEnough = candidateConfidence >= 35;

    const priorityEmotion =
      candidate === "angry" ||
      candidate === "fear" ||
      candidate === "surprise" ||
      candidate === "happy";

    const marginEnough = priorityEmotion
  ? true
  : candidateConfidence >= stableConfidence + 2;

    if (candidateCount >= requiredConfirmations && strongEnough && marginEnough) {
      nextStableEmotion = candidate;
      stableCount = 1;
      candidateEmotion = null;
      candidateCount = 0;
    }
  }

  const confidence = Number((fusionScores[nextStableEmotion] || 0).toFixed(1));

  return {
    stableEmotion: nextStableEmotion,
    candidateEmotion,
    candidateCount,
    confidence,
    confidenceLevel: getConfidenceLevel(confidence),
    fusionScores,
    rawEmotion: deepFaceEmotion,
    state: {
      stableEmotion: nextStableEmotion,
      candidateEmotion,
      candidateCount,
      stableCount,
    },
  };
}

export function buildCueMessage(currentEmotion) {
  return emotionThemes[currentEmotion]?.quote || emotionThemes.neutral.quote;
}

export function buildEmotionRadarData(scores) {
  return [
    { emotion: "Happy", value: Number(scores?.happy || 0) },
    { emotion: "Sad", value: Number(scores?.sad || 0) },
    { emotion: "Angry", value: Number(scores?.angry || 0) },
    { emotion: "Fear", value: Number(scores?.fear || 0) },
    { emotion: "Surprise", value: Number(scores?.surprise || 0) },
    { emotion: "Calm", value: Number(scores?.neutral || 0) },
  ];
}