function EmotionGuide({ activeEmotion }) {
  const emotions = [
    { name: "Happy", icon: "🙂", cues: ["Visible smile", "Raised mouth corners"] },
    { name: "Sad", icon: "😔", cues: ["Mouth corners lowered", "Softer eyes"] },
    { name: "Angry", icon: "😠", cues: ["Brows lowered", "Brows pulled together"] },
    { name: "Disgust", icon: "🤢", cues: ["Nose tension", "Upper lip raised"] },
    { name: "Fear", icon: "😨", cues: ["Eyes wide open", "Raised brows"] },
    { name: "Surprised", icon: "😮", cues: ["Mouth open", "Raised eyebrows"] },
    { name: "Calm", icon: "😌", cues: ["Relaxed expression", "Low facial tension"] },
  ];

  return (
    <section className="emotion-guide">
      <div className="guide-header">
        <p className="panel-kicker">EMOTION GUIDE</p>
        <h3>How the mirror reads expressions</h3>
      </div>

      <div className="guide-grid">
        {emotions.map((emotion) => (
          <article
            key={emotion.name}
            className={`guide-card ${
              activeEmotion === emotion.name ? "guide-card-active" : ""
            }`}
          >
            <div className="guide-title">
              <span className="guide-emoji">{emotion.icon}</span>
              <strong>{emotion.name}</strong>
            </div>

            <p className="guide-cue">{emotion.cues[0]}</p>
            <p className="guide-cue">{emotion.cues[1]}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default EmotionGuide;