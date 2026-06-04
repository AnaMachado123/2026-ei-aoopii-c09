import {
  FaceLandmarker,
  FilesetResolver,
} from "@mediapipe/tasks-vision";

let faceLandmarker = null;

export async function initializeFaceLandmarker() {
  if (faceLandmarker) {
    return faceLandmarker;
  }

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
  });

  return faceLandmarker;
}

export function getFaceBox(faceLandmarks, videoWidth, videoHeight) {
  if (!faceLandmarks || faceLandmarks.length === 0) {
    return null;
  }

  const landmarks = faceLandmarks[0];

  const xs = landmarks.map((point) => point.x * videoWidth);
  const ys = landmarks.map((point) => point.y * videoHeight);

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const boxWidth = maxX - minX;
  const boxHeight = maxY - minY;

  const paddingX = boxWidth * 0.3;
  const paddingY = boxHeight * 0.35;

  const x = Math.max(minX - paddingX, 0);
  const y = Math.max(minY - paddingY, 0);

  const width = Math.min(boxWidth + paddingX * 2, videoWidth - x);
  const height = Math.min(boxHeight + paddingY * 2, videoHeight - y);

  return {
    x,
    y,
    width,
    height,
  };
}