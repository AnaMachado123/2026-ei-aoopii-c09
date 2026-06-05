function EmotionPanel({
  theme,
  cueMessage,
  volume,
  setVolume,
  isMusicEnabled,
  handleToggleMusic,
}) {
  return (
    <aside className="state-panel">
      <p className="panel-kicker">HOW YOU SEEM RIGHT NOW</p>

      <div className="emotion-hero no-icon">
        <h2>{theme.label}</h2>
        <p className="state-description">{theme.description}</p>
      </div>

      <div className="soft-message-card">
        <span>FOR YOU</span>
        <p>{cueMessage}</p>
      </div>

      <div className="music-panel-card">
        <div className="music-header">
          <div>
            <span>MUSIC</span>
            <strong>{theme.musicName}</strong>
          </div>

          <button type="button" className="music-button" onClick={handleToggleMusic}>
            {isMusicEnabled ? "Pause" : "Play"}
          </button>
        </div>

        <div className={`audio-wave ${isMusicEnabled ? "audio-wave-playing" : ""}`}>
          <i></i><i></i><i></i><i></i><i></i><i></i>
          <i></i><i></i><i></i><i></i><i></i><i></i>
        </div>

        <input
          className="music-volume"
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volume}
          onChange={(event) => setVolume(Number(event.target.value))}
        />
      </div>
    </aside>
  );
}

export default EmotionPanel;