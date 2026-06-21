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

function clamp(value, min = 0, max = 1) {
  return Math.min(Math.max(Number(value || 0), min), max);
}

function getBlendshapeScore(faceBlendshapes, name) {
  const categories = faceBlendshapes?.[0]?.categories || [];
  const item = categories.find((category) => category.categoryName === name);

  return item ? Number(item.score || 0) : 0;
}

export function getFacialCues(faceLandmarks, faceBlendshapes = []) {
  if (!faceLandmarks || faceLandmarks.length === 0) {
    return {
      smile: false,
      smileStrong: false,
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
      lowMovement: true,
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

  const faceLeft = l[234];
  const faceRight = l[454];

  const faceWidth = distance(faceLeft, faceRight) || 1;

  const mouthWidth = distance(leftMouth, rightMouth);
  const mouthOpenDistance = distance(upperLip, lowerLip);

  const eyeOpenDistance =
    (distance(leftEyeTop, leftEyeBottom) +
      distance(rightEyeTop, rightEyeBottom)) /
    2;

  const browEyeDistance =
    (Math.abs(leftBrowInner.y - leftEyeCenter.y) +
      Math.abs(rightBrowInner.y - rightEyeCenter.y)) /
    2;

  const browInnerDistance = distance(leftBrowInner, rightBrowInner);

  const mouthWidthRatio = clamp(mouthWidth / faceWidth);
  const mouthOpenRatio = clamp(mouthOpenDistance / faceWidth);
  const eyeOpenRatio = clamp(eyeOpenDistance / faceWidth);
  const eyebrowRaiseRatio = clamp(browEyeDistance / faceWidth);
  const browPinchRatio = clamp(browInnerDistance / faceWidth);

  const mouthCornersY = (leftMouth.y + rightMouth.y) / 2;
  const mouthCenterY = (upperLip.y + lowerLip.y) / 2;
  const mouthCornerDropRatio = clamp(
    (mouthCornersY - mouthCenterY) / faceWidth
  );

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
  const frownBlend = (mouthFrownLeft + mouthFrownRight) / 2;
  const angryBlend = (browDownLeft + browDownRight) / 2;
  const eyeWideBlend = (eyeWideLeft + eyeWideRight) / 2;

  const disgustBlend =
    (noseSneerLeft + noseSneerRight + upperLipRaiseLeft + upperLipRaiseRight) /
    4;

  const smile = smileBlend > 0.38;
  const smileStrong = smileBlend > 0.55;

  const mouthOpen = jawOpen > 0.45 || mouthOpenRatio > 0.09;

  const eyebrowsRaised =
    browInnerUp > 0.52 || eyebrowRaiseRatio > 0.18;

  const eyesWide =
    eyeWideBlend > 0.08 || eyeOpenRatio > 0.045;

  const eyebrowsLowered =
    angryBlend > 0.10 || browDownLeft > 0.10 || browDownRight > 0.10;

  const eyebrowsPinched =
    angryBlend > 0.10 && browPinchRatio < 0.28;

  const noseWrinkle =
    noseSneerLeft > 0.38 || noseSneerRight > 0.38;

  const upperLipRaised =
    upperLipRaiseLeft > 0.38 || upperLipRaiseRight > 0.38;

  const sadCue =
  !smile &&
  !mouthOpen &&
  !eyesWide &&
  !eyebrowsRaised &&
  !eyebrowsLowered &&
  !eyebrowsPinched &&
  (
    frownBlend > 0.12 ||
    mouthFrownLeft > 0.16 ||
    mouthFrownRight > 0.16 ||
    mouthCornerDropRatio > 0.04
  );

  const lipTightness =
    mouthOpenRatio < 0.026 &&
    smileBlend < 0.18 &&
    jawOpen < 0.18;

  const facialTension =
    lipTightness &&
    (angryBlend > 0.2 || browPinchRatio < 0.19);

  const lowMovement =
    !smile &&
    !mouthOpen &&
    smileBlend < 0.18 &&
    frownBlend < 0.12 &&
    angryBlend < 0.08 &&
    eyeWideBlend < 0.08 &&
    jawOpen < 0.18 &&
    disgustBlend < 0.15;

  const cues = [];

  if (smile) {
    cues.push({
      cue: "Visible smile",
      interpretation: "Associated with happiness",
      emotion: "happy",
    });
  }

  if (sadCue) {
    cues.push({
      cue: "Lowered mouth corners",
      interpretation: "Associated with sadness or low energy",
      emotion: "sad",
    });
  }

  if (eyebrowsLowered && eyebrowsPinched) {
    cues.push({
      cue: "Lowered and pinched eyebrows",
      interpretation: "Associated with anger or facial tension",
      emotion: "angry",
    });
  }

  if (!smile && (noseWrinkle || upperLipRaised)) {
    cues.push({
      cue: "Upper lip or nose tension",
      interpretation: "Associated with discomfort",
      emotion: "disgust",
    });
  }

  if (mouthOpen && eyebrowsRaised) {
    cues.push({
      cue: "Mouth open with raised brows",
      interpretation: "Associated with surprise",
      emotion: "surprise",
    });
  }

  if (eyesWide && eyebrowsRaised && !mouthOpen) {
    cues.push({
      cue: "Wide eyes with raised brows",
      interpretation: "Associated with fear or alertness",
      emotion: "fear",
    });
  }

  if (lowMovement) {
    cues.push({
      cue: "Relaxed expression",
      interpretation: "Associated with calm or neutral expression",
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
    smileStrong,
    sadCue,
    mouthOpen,
    eyesWide,
    eyebrowsRaised,
    eyebrowsLowered,
    eyebrowsPinched,
    noseWrinkle,
    upperLipRaised,
    lipTightness,
    facialTension,
    lowMovement,
    likelyEmotionFromCues,
    cues,
    metrics: {
      mouthWidthRatio: Number(mouthWidthRatio.toFixed(3)),
      mouthOpenRatio: Number(mouthOpenRatio.toFixed(3)),
      eyeOpenRatio: Number(eyeOpenRatio.toFixed(3)),
      eyebrowRaiseRatio: Number(eyebrowRaiseRatio.toFixed(3)),
      browPinchRatio: Number(browPinchRatio.toFixed(3)),
      mouthCornerDropRatio: Number(mouthCornerDropRatio.toFixed(3)),
      smileBlend: Number(smileBlend.toFixed(3)),
      sadBlend: Number(
        Math.max(frownBlend, mouthCornerDropRatio * 7).toFixed(3)
      ),
      angryBlend: Number(angryBlend.toFixed(3)),
      disgustBlend: Number(disgustBlend.toFixed(3)),
      eyeWideBlend: Number(eyeWideBlend.toFixed(3)),
      jawOpen: Number(jawOpen.toFixed(3)),
    },
  };
}