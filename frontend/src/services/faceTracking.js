import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

let faceLandmarker = null;

export async function initializeFaceLandmarker() {
  if (faceLandmarker) return faceLandmarker;

  const filesetResolver = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
  );

  faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task",
      delegate: "GPU",
    },
    runningMode: "VIDEO",
    numFaces: 1,
    outputFaceBlendshapes: true,
  });

  return faceLandmarker;
}

export function getFaceBox(faceLandmarks, videoWidth, videoHeight) {
  if (!faceLandmarks || faceLandmarks.length === 0) return null;

  const landmarks = faceLandmarks[0];

  const xs = landmarks.map((point) => point.x * videoWidth);
  const ys = landmarks.map((point) => point.y * videoHeight);

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const boxWidth = maxX - minX;
  const boxHeight = maxY - minY;

  const paddingX = boxWidth * 0.14;
  const paddingY = boxHeight * 0.16;

  const x = Math.max(minX - paddingX, 0);
  const y = Math.max(minY - paddingY, 0);

  const width = Math.min(boxWidth + paddingX * 2, videoWidth - x);
  const height = Math.min(boxHeight + paddingY * 2, videoHeight - y);

  return { x, y, width, height };
}

function distance(a, b) {
  if (!a || !b) return 0;

  const dx = a.x - b.x;
  const dy = a.y - b.y;

  return Math.sqrt(dx * dx + dy * dy);
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getBlendshapeScore(faceBlendshapes, name) {
  const categories = faceBlendshapes?.[0]?.categories || [];
  const item = categories.find((category) => category.categoryName === name);

  return item ? item.score : 0;
}

export function getFacialCues(faceLandmarks, faceBlendshapes = []) {
  if (!faceLandmarks || faceLandmarks.length === 0) {
    return {
      smile: false,
      sadCue: false,
      mouthOpen: false,
      eyesWide: false,
      eyebrowsRaised: false,
      eyebrowsLowered: false,
      eyebrowsPinched: false,
      noseWrinkle: false,
      upperLipRaised: false,
      lipTightness: false,
      facialTension: false,
      likelyEmotionFromCues: "neutral",
      cues: [],
      metrics: {},
    };
  }

  const l = faceLandmarks[0];

  const leftMouth = l[61];
  const rightMouth = l[291];
  const upperLip = l[13];
  const lowerLip = l[14];

  const leftEyeTop = l[159];
  const leftEyeBottom = l[145];
  const rightEyeTop = l[386];
  const rightEyeBottom = l[374];

  const leftBrowInner = l[105];
  const rightBrowInner = l[334];

  const leftEyeCenter = l[33];
  const rightEyeCenter = l[263];

  const noseTop = l[6];
  const noseBottom = l[2];
  const upperNose = l[168];

  const faceLeft = l[234];
  const faceRight = l[454];

  const faceWidth = distance(faceLeft, faceRight) || 1;

  const mouthWidth = distance(leftMouth, rightMouth);
  const mouthOpen = distance(upperLip, lowerLip);

  const eyeOpen =
    (distance(leftEyeTop, leftEyeBottom) +
      distance(rightEyeTop, rightEyeBottom)) /
    2;

  const browEyeDistance =
    (Math.abs(leftBrowInner.y - leftEyeCenter.y) +
      Math.abs(rightBrowInner.y - rightEyeCenter.y)) /
    2;

  const browInnerDistance = distance(leftBrowInner, rightBrowInner);
  const noseCompression = distance(noseTop, noseBottom);
  const upperLipNoseDistance = distance(upperLip, upperNose);

  const smileRatio = clamp(mouthWidth / faceWidth, 0, 1);
  const mouthOpenRatio = clamp(mouthOpen / faceWidth, 0, 1);
  const eyeOpenRatio = clamp(eyeOpen / faceWidth, 0, 1);
  const eyebrowRaiseRatio = clamp(browEyeDistance / faceWidth, 0, 1);
  const browPinchRatio = clamp(browInnerDistance / faceWidth, 0, 1);
  const noseCompressionRatio = clamp(noseCompression / faceWidth, 0, 1);
  const upperLipRaiseRatio = clamp(upperLipNoseDistance / faceWidth, 0, 1);

  const mouthSmileLeft = getBlendshapeScore(faceBlendshapes, "mouthSmileLeft");
  const mouthSmileRight = getBlendshapeScore(faceBlendshapes, "mouthSmileRight");
  const mouthFrownLeft = getBlendshapeScore(faceBlendshapes, "mouthFrownLeft");
  const mouthFrownRight = getBlendshapeScore(faceBlendshapes, "mouthFrownRight");

  const browDownLeft = getBlendshapeScore(faceBlendshapes, "browDownLeft");
  const browDownRight = getBlendshapeScore(faceBlendshapes, "browDownRight");
  const browInnerUp = getBlendshapeScore(faceBlendshapes, "browInnerUp");

  const noseSneerLeft = getBlendshapeScore(faceBlendshapes, "noseSneerLeft");
  const noseSneerRight = getBlendshapeScore(faceBlendshapes, "noseSneerRight");
  const upperLipRaiseLeft = getBlendshapeScore(
    faceBlendshapes,
    "mouthUpperUpLeft"
  );
  const upperLipRaiseRight = getBlendshapeScore(
    faceBlendshapes,
    "mouthUpperUpRight"
  );

  const jawOpen = getBlendshapeScore(faceBlendshapes, "jawOpen");
  const eyeWideLeft = getBlendshapeScore(faceBlendshapes, "eyeWideLeft");
  const eyeWideRight = getBlendshapeScore(faceBlendshapes, "eyeWideRight");

  const smileBlend = (mouthSmileLeft + mouthSmileRight) / 2;
  const sadBlend = (mouthFrownLeft + mouthFrownRight + browInnerUp) / 3;
  const angryBlend = (browDownLeft + browDownRight) / 2;
  const disgustBlend =
    (noseSneerLeft + noseSneerRight + upperLipRaiseLeft + upperLipRaiseRight) /
    4;
  const eyeWideBlend = (eyeWideLeft + eyeWideRight) / 2;

  const smile = smileBlend > 0.35 && smileRatio > 0.35;
  const sadCue = sadBlend > 0.2;
  const mouthOpenDetected = mouthOpenRatio > 0.055 || jawOpen > 0.25;
  const eyesWide = eyeOpenRatio > 0.035 || eyeWideBlend > 0.25;

  const eyebrowsRaised = eyebrowRaiseRatio > 0.13 || browInnerUp > 0.22;
  const eyebrowsLowered = eyebrowRaiseRatio < 0.095 || angryBlend > 0.22;
  const eyebrowsPinched = browPinchRatio < 0.17 || angryBlend > 0.22;

  const noseWrinkle = noseCompressionRatio < 0.17 || disgustBlend > 0.16;
  const upperLipRaised = upperLipRaiseRatio < 0.105 || disgustBlend > 0.16;

  const lipTightness = mouthOpenRatio < 0.022 && smileBlend < 0.15;
  const facialTension = lipTightness && eyeOpenRatio < 0.03;

  const cues = [];

  if (sadCue) {
    cues.push({
      cue: "Mouth corners lowered or inner brows raised",
      interpretation: "Often associated with sadness or low emotional energy",
      emotion: "sad",
    });
  }

  if (noseWrinkle || upperLipRaised) {
    cues.push({
      cue: "Nose sneer or upper lip raised",
      interpretation: "Often associated with disgust or discomfort",
      emotion: "disgust",
    });
  }

  if (eyebrowsLowered && eyebrowsPinched) {
    cues.push({
      cue: "Lowered and pinched eyebrows",
      interpretation: "Often associated with anger or facial tension",
      emotion: "angry",
    });
  }

  if (smile) {
    cues.push({
      cue: "Visible smile",
      interpretation: "Associated with happiness or positive affect",
      emotion: "happy",
    });
  }

  if (mouthOpenDetected) {
    cues.push({
      cue: "Mouth slightly open",
      interpretation: "Can indicate surprise, fear, or strong reaction",
      emotion: "surprise",
    });
  }

  if (eyesWide) {
    cues.push({
      cue: "Eyes more open",
      interpretation: "Often associated with alertness, surprise, or fear",
      emotion: "fear",
    });
  }

  if (eyebrowsRaised && !sadCue) {
    cues.push({
      cue: "Eyebrows raised",
      interpretation: "Often associated with surprise or alertness",
      emotion: "surprise",
    });
  }

  if (facialTension) {
    cues.push({
      cue: "Low facial movement with tension",
      interpretation: "Can indicate calm, anger, or discomfort depending on context",
      emotion: "neutral",
    });
  }

  if (cues.length === 0) {
    cues.push({
      cue: "Subtle expression",
      interpretation: "No strong facial cue detected",
      emotion: "neutral",
    });
  }

  const emotionVotes = cues.reduce((acc, item) => {
    acc[item.emotion] = (acc[item.emotion] || 0) + 1;
    return acc;
  }, {});

  const likelyEmotionFromCues = Object.keys(emotionVotes).reduce((a, b) =>
    emotionVotes[a] >= emotionVotes[b] ? a : b
  );

  return {
    smile,
    sadCue,
    mouthOpen: mouthOpenDetected,
    eyesWide,
    eyebrowsRaised,
    eyebrowsLowered,
    eyebrowsPinched,
    noseWrinkle,
    upperLipRaised,
    lipTightness,
    facialTension,
    likelyEmotionFromCues,
    cues,
    metrics: {
      smileRatio: Number(smileRatio.toFixed(3)),
      mouthOpenRatio: Number(mouthOpenRatio.toFixed(3)),
      eyeOpenRatio: Number(eyeOpenRatio.toFixed(3)),
      eyebrowRaiseRatio: Number(eyebrowRaiseRatio.toFixed(3)),
      browPinchRatio: Number(browPinchRatio.toFixed(3)),
      noseCompressionRatio: Number(noseCompressionRatio.toFixed(3)),
      upperLipRaiseRatio: Number(upperLipRaiseRatio.toFixed(3)),
      smileBlend: Number(smileBlend.toFixed(3)),
      sadBlend: Number(sadBlend.toFixed(3)),
      angryBlend: Number(angryBlend.toFixed(3)),
      disgustBlend: Number(disgustBlend.toFixed(3)),
      eyeWideBlend: Number(eyeWideBlend.toFixed(3)),
      jawOpen: Number(jawOpen.toFixed(3)),
    },
  };
}