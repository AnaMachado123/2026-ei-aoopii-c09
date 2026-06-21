import { useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import { detectEmotionFromImage } from "./services/api";
import {
  initializeFaceLandmarker,
  getFaceBox,
  getFacialCues,
} from "./services/faceTracking";
import "./App.css";

import { emotionThemes } from "./data/emotionThemes";
import {
  EMPTY_SCORES,
  normalizeScores,
  averageScoreHistory,
  buildCueMessage,
  buildEmotionRadarData,
  createEmotionEngineState,
  updateEmotionEngine,
} from "./utils/emotionUtils";

import EmotionGuide from "./components/EmotionGuide";
import EmotionChart from "./components/EmotionChart";
import EmotionPanel from "./components/EmotionPanel";

function buildFaceOverlay(faceLandmarks, displayWidth, displayHeight) {
  if (!faceLandmarks || faceLandmarks.length === 0) return null;

  const landmarks = faceLandmarks[0];

  function p(index) {
    const point = landmarks[index];
    if (!point) return { x: 0, y: 0 };

    return {
      x: displayWidth - point.x * displayWidth,
      y: point.y * displayHeight,
    };
  }

  function line(indices) {
    return indices.map((index) => p(index));
  }

  return {
    points: [
      61, 291, 13, 14, 33, 263, 159, 145, 386, 374, 105, 334, 70, 300,
      168, 2, 6,
    ].map((index) => p(index)),
    lines: [
      line([61, 13, 291, 14, 61]),
      line([33, 159, 263, 386]),
      line([145, 33]),
      line([374, 263]),
      line([70, 105, 334, 300]),
      line([168, 6, 2]),
    ],
  };
}

function App() {
  const webcamRef = useRef(null);
  const faceBoxOriginalRef = useRef(null);
  const latestFacialCuesRef = useRef(null);
  const scoreHistoryRef = useRef([]);
  const emotionEngineRef = useRef(createEmotionEngineState());
  const audioRef = useRef(null);

  const [emotion, setEmotion] = useState("neutral");
  const [scores, setScores] = useState(EMPTY_SCORES);
  const [facialCues, setFacialCues] = useState(null);
  const [faceOverlay, setFaceOverlay] = useState(null);
  const [faceBox, setFaceBox] = useState(null);
  const [faceTrackingReady, setFaceTrackingReady] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [volume, setVolume] = useState(0.35);
  const [isMusicEnabled, setIsMusicEnabled] = useState(false);

  const theme = emotionThemes[emotion] || emotionThemes.neutral;
  const cueMessage = buildCueMessage(emotion);

  
  const radarData = buildEmotionRadarData(scores);

  function getMusicForEmotion(currentEmotion) {
  const musicMap = {
    happy: "/audio/happy.mp3",
    sad: "/audio/sad.mp3",
    angry: "/audio/angry.mp3",
    fear: "/audio/fear.mp3",
    surprise: "/audio/surprised.mp3",
    disgust: "/audio/disgust.mp3",
    neutral: "/audio/neutral.mp3",
  };

  return musicMap[currentEmotion] || musicMap.neutral;
}

function getMusicStartTime(currentEmotion) {
  const startMap = {
    happy: 0,
    sad: 67, 
    angry: 0,
    fear: 0,
    surprise: 73,
    disgust: 0,
    neutral: 0,
  };

  return startMap[currentEmotion] || 0;
}

  function handleToggleMusic() {
  const audio = audioRef.current;
  if (!audio) return;

  if (isMusicEnabled) {
    audio.pause();
    setIsMusicEnabled(false);
    return;
  }

  audio.volume = volume;
  audio.loop = true;
  audio.src = getMusicForEmotion(emotion);

  audio.onloadedmetadata = () => {
    audio.currentTime = getMusicStartTime(emotion);
  };

  audio
    .play()
    .then(() => setIsMusicEnabled(true))
    .catch(() => {
      console.log("Autoplay blocked. User interaction required.");
    });
}

  useEffect(() => {
    let animationFrameId;
    let landmarker = null;

    async function startFaceTracking() {
      try {
        landmarker = await initializeFaceLandmarker();
        setFaceTrackingReady(true);

        const track = () => {
          const video = webcamRef.current?.video;

          if (video && video.readyState >= 2 && landmarker) {
            const result = landmarker.detectForVideo(video, performance.now());

            if (result.faceLandmarks?.length > 0) {
              const box = getFaceBox(
                result.faceLandmarks,
                video.videoWidth,
                video.videoHeight
              );

              const cues = getFacialCues(
                result.faceLandmarks,
                result.faceBlendshapes
              );

              latestFacialCuesRef.current = cues;
              setFacialCues(cues);

              const displayWidth = video.clientWidth;
              const displayHeight = video.clientHeight;

              setFaceOverlay(
                buildFaceOverlay(
                  result.faceLandmarks,
                  displayWidth,
                  displayHeight
                )
              );

              if (box) {
                faceBoxOriginalRef.current = box;

                const scaleX = displayWidth / video.videoWidth;
                const scaleY = displayHeight / video.videoHeight;

                const scaledWidth = box.width * scaleX;
                const scaledHeight = box.height * scaleY;

                setFaceBox({
                  x: displayWidth - box.x * scaleX - scaledWidth,
                  y: box.y * scaleY,
                  width: scaledWidth,
                  height: scaledHeight,
                });
              }
            } else {
              faceBoxOriginalRef.current = null;
              latestFacialCuesRef.current = null;
              scoreHistoryRef.current = [];
              emotionEngineRef.current = createEmotionEngineState();

              setFacialCues(null);
              setFaceOverlay(null);
              setFaceBox(null);
              setScores(EMPTY_SCORES);
              setEmotion("neutral");
            }
          }

          animationFrameId = requestAnimationFrame(track);
        };

        track();
      } catch (error) {
        console.error("MediaPipe Face Tracking error:", error);
        setFaceTrackingReady(false);
      }
    }

    startFaceTracking();

    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  useEffect(() => {
    let isRequestRunning = false;

    const interval = setInterval(async () => {
      if (!webcamRef.current || isRequestRunning) return;

      const video = webcamRef.current.video;
      const box = faceBoxOriginalRef.current;

      if (!video || video.readyState < 2 || !box) return;

      try {
        isRequestRunning = true;
        setIsDetecting(true);

        const canvas = document.createElement("canvas");
        canvas.width = 224;
        canvas.height = 224;

        const ctx = canvas.getContext("2d");

        ctx.drawImage(
          video,
          box.x,
          box.y,
          box.width,
          box.height,
          0,
          0,
          224,
          224
        );

        const faceImage = canvas.toDataURL("image/jpeg", 0.95);
        const result = await detectEmotionFromImage(faceImage);

        const backendEmotion = String(result?.emotion || "neutral")
          .toLowerCase()
          .trim();

        const backendScores = normalizeScores(result?.scores || {});
        const currentCues = latestFacialCuesRef.current;

        scoreHistoryRef.current = [
          ...scoreHistoryRef.current,
          backendScores,
        ].slice(-8);

        const averagedScores = averageScoreHistory(scoreHistoryRef.current);

        const engineResult = updateEmotionEngine(emotionEngineRef.current, {
          deepFaceEmotion: backendEmotion,
          scores: averagedScores,
          facialCues: currentCues,
        });

        emotionEngineRef.current = engineResult.state;

        setScores(engineResult.fusionScores);

        if (emotionThemes[engineResult.stableEmotion]) {
          setEmotion(engineResult.stableEmotion);
        }
      } catch (error) {
        console.error("Emotion detection error:", error);
      } finally {
        isRequestRunning = false;
        setIsDetecting(false);
      }
    }, 850);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !isMusicEnabled) return;

    const nextMusic = getMusicForEmotion(emotion);

    if (!audio.src.includes(nextMusic)) {
      audio.src = nextMusic;
      audio.volume = volume;
      audio.loop = true;

      audio.play().catch(() => {
        console.log("Autoplay blocked. User interaction required.");
      });
    }
  }, [emotion, isMusicEnabled, volume]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  return (
    <main className={`app ${theme.className}`}>
      <audio ref={audioRef} />

      <header className="header">
        <div>
          <p className="eyebrow">Computer Vision · Affective Interaction</p>
          <h1>Emotion Mirror</h1>
          <p className="subtitle">
            A real-time emotional mirror that reacts softly to your facial
            expression.
          </p>
        </div>

        <div className="system-status">
          <span className={isDetecting ? "status-dot detecting" : "status-dot"} />
          <span>{faceTrackingReady ? theme.status : "Preparing mirror"}</span>
        </div>
      </header>

      <section className="workspace">
        <div className="camera-panel">
          <div className="panel-header">
            <span>Live mirror</span>
            <strong>
              {faceTrackingReady ? "Face tracking active" : "Starting camera"}
            </strong>
          </div>

          <div className="camera-frame">
            <Webcam
              ref={webcamRef}
              mirrored
              audio={false}
              screenshotFormat="image/jpeg"
              className="webcam"
              videoConstraints={{
                width: 1280,
                height: 720,
                facingMode: "user",
              }}
            />

            {faceOverlay && (
              <svg className="landmark-overlay">
                {faceOverlay.lines.map((line, lineIndex) => (
                  <polyline
                    key={`line-${lineIndex}`}
                    points={line.map((point) => `${point.x},${point.y}`).join(" ")}
                  />
                ))}

                {faceOverlay.points.map((point, pointIndex) => (
                  <circle
                    key={`point-${pointIndex}`}
                    cx={point.x}
                    cy={point.y}
                    r="2.4"
                  />
                ))}
              </svg>
            )}

            {faceBox && (
              <div
                className="dynamic-face-box"
                style={{
                  left: `${faceBox.x}px`,
                  top: `${faceBox.y}px`,
                  width: `${faceBox.width}px`,
                  height: `${faceBox.height}px`,
                }}
              >
                <span />
                <span />
                <span />
                <span />
              </div>
            )}

            <div className="camera-caption">
              <strong>Reading your expression</strong>
              <p>The mirror combines facial landmarks and emotion prediction.</p>
            </div>
          </div>
        </div>

        <EmotionPanel
          theme={theme}
          cueMessage={cueMessage}
          volume={volume}
          setVolume={setVolume}
          isMusicEnabled={isMusicEnabled}
          handleToggleMusic={handleToggleMusic}
        />
      </section>

      <section className="lower-dashboard clean-dashboard">
        <EmotionGuide activeEmotion={theme.label} />

        <EmotionChart
          radarData={radarData}
          finalEmotion={theme.label}
          facialCues={facialCues}
        />
      </section>
  
    </main>
  );
}

export default App;