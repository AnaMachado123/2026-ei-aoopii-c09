import { useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import { detectEmotionFromImage } from "./services/api";
import { initializeFaceLandmarker, getFaceBox } from "./services/faceTracking";
import "./App.css";

const emotionThemes = {
  happy: {
    label: "Happy",
    className: "theme-happy",
    status: "Positive energy detected",
    description: "You seem lighter right now.",
    quote: "Keep that lightness. Let the moment stay with you.",
    response: "The atmosphere becomes warmer and more open.",
  },
  sad: {
    label: "Sad",
    className: "theme-sad",
    status: "Soft response active",
    description: "You seem a little low right now.",
    quote: "It is okay to feel this way. Take a slow breath.",
    response: "The interface softens to create a calmer space.",
  },
  angry: {
    label: "Angry",
    className: "theme-angry",
    status: "High intensity detected",
    description: "You seem to be carrying a stronger emotion.",
    quote: "Pause for a moment. You do not have to react immediately.",
    response: "The atmosphere slows down and reduces visual intensity.",
  },
  surprise: {
    label: "Surprised",
    className: "theme-surprise",
    status: "Sudden reaction detected",
    description: "Something seems to have caught your attention.",
    quote: "The mirror noticed a shift in your expression.",
    response: "The interface becomes more vivid and responsive.",
  },
  fear: {
    label: "Fear",
    className: "theme-fear",
    status: "Alert expression detected",
    description: "You seem more alert right now.",
    quote: "Take your time. The space around you can become softer.",
    response: "The atmosphere becomes quieter and less stimulating.",
  },
  disgust: {
    label: "Uneasy",
    className: "theme-disgust",
    status: "Discomfort detected",
    description: "You seem slightly uncomfortable.",
    quote: "The mirror senses tension and gives the space back to you.",
    response: "The interface becomes more neutral and balanced.",
  },
  neutral: {
    label: "Calm",
    className: "theme-neutral",
    status: "Observing expression",
    description: "Your expression seems balanced at the moment.",
    quote: "The mirror is listening quietly.",
    response: "The atmosphere remains soft and stable.",
  },
};

function App() {
  const webcamRef = useRef(null);
  const faceBoxOriginalRef = useRef(null);

  const [emotion, setEmotion] = useState("neutral");
  const [isDetecting, setIsDetecting] = useState(false);
  const [faceBox, setFaceBox] = useState(null);
  const [faceTrackingReady, setFaceTrackingReady] = useState(false);
  const [debugEmotion, setDebugEmotion] = useState("neutral");

  const theme = emotionThemes[emotion] || emotionThemes.neutral;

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

              if (box) {
                faceBoxOriginalRef.current = box;

                const displayWidth = video.clientWidth;
                const displayHeight = video.clientHeight;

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
              setFaceBox(null);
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

        const detectedEmotion = String(result?.emotion || "neutral")
          .toLowerCase()
          .trim();

        console.log("Backend emotion:", result);
        console.log("UI emotion:", detectedEmotion);

        setDebugEmotion(detectedEmotion);

        if (emotionThemes[detectedEmotion]) {
          setEmotion(detectedEmotion);
        }
      } catch (error) {
        console.error("Emotion detection error:", error);
      } finally {
        isRequestRunning = false;
        setIsDetecting(false);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <main className={`app ${theme.className}`}>
      <header className="header">
        <div>
          <p className="eyebrow">COMPUTER VISION · AFFECTIVE INTERACTION</p>
          <h1>Emotion Mirror</h1>
          <p className="subtitle">
            A real-time mirror that reads facial expression and changes the
            atmosphere around the user.
          </p>
          <p>Debug emotion: {debugEmotion}</p>
        </div>

        <div className="system-status">
          <span
            className={isDetecting ? "status-dot detecting" : "status-dot"}
          ></span>
          {theme.status}
        </div>
      </header>

      <section className="workspace">
        <div className="camera-panel">
          <div className="panel-header">
            <span>Live mirror</span>
            <strong>
              {faceTrackingReady
                ? "Face tracking active"
                : "Preparing face tracking"}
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
                <span></span>
                <span></span>
                <span></span>
                <span></span>
              </div>
            )}

            <div className="camera-caption">
              <strong>The mirror is reading you</strong>
              <p>Your expression is shaping the atmosphere in real time.</p>
            </div>
          </div>
        </div>

        <aside className="state-panel">
          <p className="panel-kicker">HOW YOU SEEM RIGHT NOW</p>
          <h2>{theme.label}</h2>

          <p className="state-description">{theme.description}</p>

          <div className="info-block">
            <span>For you</span>
            <p>{theme.quote}</p>
          </div>

          <div className="info-block">
            <span>The atmosphere changes</span>
            <p>{theme.response}</p>
          </div>
        </aside>
      </section>
    </main>
  );
}

export default App;