function getMovementMappings(facialCues) {
  const metrics = facialCues?.metrics || {};

  return [
    {
      movement: "Smile detected",
      emotion: "Happy",
      value: Number((metrics.smileBlend || 0) * 100),
      active: facialCues?.smile,
    },
    {
      movement: "Soft expression",
      emotion: "Sad",
      value: Number((metrics.sadBlend || 0) * 100),
      active: facialCues?.sadCue,
    },
    {
      movement: "Brow tension",
      emotion: "Angry",
      value: Number((metrics.angryBlend || 0) * 100),
      active: facialCues?.eyebrowsLowered && facialCues?.eyebrowsPinched,
    },
    {
      movement: "Nose / upper lip tension",
      emotion: "Disgust",
      value: Number((metrics.disgustBlend || 0) * 100),
      active: facialCues?.noseWrinkle || facialCues?.upperLipRaised,
    },
    {
      movement: "Eyes more open",
      emotion: "Fear",
      value: Number((metrics.eyeWideBlend || 0) * 100),
      active: facialCues?.eyesWide,
    },
    {
      movement: "Mouth opening",
      emotion: "Surprise",
      value: Number((metrics.jawOpen || 0) * 100),
      active: facialCues?.mouthOpen,
    },
    {
      movement: "Low facial movement",
      emotion: "Calm",
      value: facialCues?.facialTension ? 65 : 25,
      active: facialCues?.facialTension || !facialCues,
    },
  ];
}

function ExpressionMapping({ facialCues }) {
  const mappings = getMovementMappings(facialCues);

  return (
    <section className="expression-mapping-card">
      <div className="guide-header">
        <p className="panel-kicker">EXPRESSION MAPPING</p>
        <h3>Movement → emotion</h3>
      </div>

      <p className="mapping-description">
        The mirror links facial movements to possible emotional states. Active
        cues are highlighted in real time.
      </p>

      <div className="mapping-list">
        {mappings.map((item) => (
          <article
            key={item.movement}
            className={`mapping-row ${item.active ? "mapping-row-active" : ""}`}
          >
            <div>
              <span>{item.movement}</span>
              <strong>{item.emotion}</strong>
            </div>

            <div className="mapping-meter">
              <i style={{ width: `${Math.min(item.value, 100)}%` }}></i>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default ExpressionMapping;