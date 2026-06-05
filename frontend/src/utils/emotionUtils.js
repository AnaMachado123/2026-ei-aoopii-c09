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
  const emotions = Object.keys(EMPTY_SCORES);
  const averaged = {};

  emotions.forEach((emotion) => {
    const total = history.reduce(
      (sum, item) => sum + Number(item?.[emotion] || 0),
      0
    );

    averaged[emotion] = Number((total / history.length).toFixed(2));
  });

  return averaged;
}

export function getStableEmotion(history) {
  const votes = {};

  history.forEach((emotion) => {
    votes[emotion] = (votes[emotion] || 0) + 1;
  });

  return Object.keys(votes).reduce((a, b) => (votes[a] >= votes[b] ? a : b));
}

export function getConfidenceLevel(confidence) {
  if (confidence >= 70) return "high";
  if (confidence >= 35) return "medium";
  return "low";
}

export function buildCueMessage(currentEmotion, facialCues) {
  if (!facialCues?.cues?.length) {
    return emotionThemes[currentEmotion]?.quote || emotionThemes.neutral.quote;
  }

  const firstCue = facialCues.cues[0];

  const messages = {
    happy: `You seem lighter right now. ${firstCue.cue} was detected, which is usually linked to a positive expression.`,
    sad: `You seem a little low right now. The expression appears softer, so the interface responds gently.`,
    angry: `Your expression shows more intensity. ${firstCue.cue} was detected, which can suggest anger, irritation, or tension.`,
    surprise: `Something seems to have caught your attention. ${firstCue.cue} was detected, suggesting a sudden emotional shift.`,
    fear: `You seem more alert right now. ${firstCue.cue} can be associated with alertness, fear, or concern.`,
    disgust: `You seem slightly uncomfortable. ${firstCue.cue} was detected, which can be associated with disgust or discomfort.`,
    neutral:
      "You seem calm and relaxed. Low facial intensity suggests a more balanced expression.",
  };

  return messages[currentEmotion] || emotionThemes.neutral.quote;
}

export function refineEmotionWithCues(
  deepFaceEmotion,
  scores,
  facialCues,
  confidence
) {
  if (!facialCues) return deepFaceEmotion;

  const cueEmotion = facialCues.likelyEmotionFromCues;
  const hasAngryCue = facialCues.eyebrowsLowered && facialCues.eyebrowsPinched;
  const hasDisgustCue = facialCues.noseWrinkle || facialCues.upperLipRaised;
  const hasSmileCue = facialCues.smile;
  const hasSurpriseCue = facialCues.mouthOpen && facialCues.eyebrowsRaised;
  const hasFearCue = facialCues.eyesWide && facialCues.eyebrowsRaised;

  const deepFaceConfidence = Number(confidence || 0);
  const neutralScore = Number(scores?.neutral || 0);
  const angryScore = Number(scores?.angry || 0);
  const disgustScore = Number(scores?.disgust || 0);
  const happyScore = Number(scores?.happy || 0);
  const surpriseScore = Number(scores?.surprise || 0);
  const fearScore = Number(scores?.fear || 0);

  if (hasSmileCue && (happyScore >= 35 || deepFaceEmotion === "happy")) {
    return "happy";
  }

  if (
    hasAngryCue &&
    (deepFaceConfidence < 60 || angryScore >= 5 || neutralScore > 40)
  ) {
    return "angry";
  }

  if (
    hasDisgustCue &&
    (deepFaceConfidence < 60 || disgustScore >= 2 || neutralScore > 40)
  ) {
    return "disgust";
  }

  if (hasSurpriseCue && surpriseScore >= 10) {
    return "surprise";
  }

  if (hasFearCue && fearScore >= 10) {
    return "fear";
  }

  if (cueEmotion && cueEmotion !== "neutral" && deepFaceConfidence < 45) {
    return cueEmotion;
  }

  return deepFaceEmotion;
}

export function buildEmotionRadarData(scores) {
  return [
    { emotion: "Happy", value: Number(scores?.happy || 0) },
    { emotion: "Sad", value: Number(scores?.sad || 0) },
    { emotion: "Angry", value: Number(scores?.angry || 0) },
    { emotion: "Fear", value: Number(scores?.fear || 0) },
    { emotion: "Surprise", value: Number(scores?.surprise || 0) },
    { emotion: "Disgust", value: Number(scores?.disgust || 0) },
    { emotion: "Calm", value: Number(scores?.neutral || 0) },
  ];
}