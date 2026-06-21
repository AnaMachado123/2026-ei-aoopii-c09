import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function getTopItem(data, labelKey = "emotion") {
  if (!data?.length) return null;

  return data.reduce((max, item) =>
    Number(item.value) > Number(max.value) ? item : max
  );
}

function formatPercent(value) {
  return `${Math.round(Number(value || 0))}%`;
}

function getConfidenceLevel(value) {
  const confidence = Number(value || 0);

  if (confidence >= 70) return "High";
  if (confidence >= 40) return "Medium";
  if (confidence > 0) return "Low";

  return "Waiting";
}

function getSignalText(signal) {
  if (!signal) return "Waiting for expression";

  const map = {
    Smile: "Smile detected",
    "Soft expression": "Soft expression",
    "Brow tension": "Brow tension",
    "Nose / lip tension": "Nose or lip tension",
    "Eye openness": "Eye movement",
    "Mouth opening": "Mouth opening",
  };

  return map[signal] || signal;
}

function getWhyText(finalEmotion, mainSignal) {
  const emotion = String(finalEmotion || "").toLowerCase();
  const signal = mainSignal?.metric;

  if (!signal) {
    return "The mirror is still collecting facial signals. Keep your face visible for a few seconds.";
  }

  if (emotion === "happy") {
    return "The mirror noticed a stronger smile and raised mouth corners, which usually suggest a happier expression.";
  }

  if (emotion === "sad") {
    return "The mirror noticed a softer expression and lower facial movement, which can be associated with sadness or low energy.";
  }

  if (emotion === "angry") {
    return "The mirror noticed tension around the brows, which can suggest irritation or anger.";
  }

  if (emotion === "fear") {
    return "The mirror noticed more open eyes and facial alertness, which can be associated with fear or surprise.";
  }

  if (emotion === "surprised" || emotion === "surprise") {
    return "The mirror noticed mouth opening and raised facial movement, which often appears in surprised expressions.";
  }

  if (emotion === "disgust") {
    return "The mirror noticed tension around the nose or upper lip area, which can be associated with discomfort or disgust.";
  }

  return "The mirror noticed low facial tension and balanced movement, so it is reading your expression as calm.";
}

function EmotionChart({ radarData, finalEmotion, facialCues }) {
  const hasEmotionData = radarData?.some((item) => Number(item.value) > 0);
  const metrics = facialCues?.metrics || {};

  const expressionSignals = [
    {
      metric: "Smile",
      meaning: "Happy expression",
      value: Number((metrics.smileBlend || 0) * 100),
    },
    {
      metric: "Soft expression",
      meaning: "Sad or low-energy expression",
      value: Number((metrics.sadBlend || 0) * 100),
    },
    {
      metric: "Brow tension",
      meaning: "Anger or irritation",
      value: Number((metrics.angryBlend || 0) * 100),
    },
    {
      metric: "Nose / lip tension",
      meaning: "Discomfort or disgust",
      value: Number((metrics.disgustBlend || 0) * 100),
    },
    {
  metric: "Eye openness",
  meaning: "Eye movement / attention",
  value: Number((metrics.eyeWideBlend || 0) * 100),
},
    {
      metric: "Mouth opening",
      meaning: "Surprise",
      value: Number((metrics.jawOpen || 0) * 100),
    },
  ];

  const hasSignalData = expressionSignals.some((item) => item.value > 0);

  const topEmotion = getTopItem(radarData);
  const topSignal = getTopItem(expressionSignals, "metric");

  const confidence = topEmotion?.value || 0;
  const confidenceLevel = getConfidenceLevel(confidence);
  const mainSignal = getSignalText(topSignal?.metric);

  return (
    <section className="spider-card emotion-analysis-card">
      <div className="guide-header">
        <p className="panel-kicker">Emotion Analysis</p>
        <h3>How the mirror reads you</h3>
      </div>

      <div className="analysis-summary clean">
        <article>
          <span>Current emotion</span>
          <strong>{finalEmotion || "Observing"}</strong>
          <p>The emotion currently shown by the interface.</p>
        </article>

        <article>
          <span>Confidence</span>
          <strong>{hasEmotionData ? formatPercent(confidence) : "—"}</strong>
          <p>{confidenceLevel} confidence</p>
        </article>

        <article>
          <span>Main signal</span>
          <strong>{mainSignal}</strong>
          <p>{topSignal?.meaning || "Waiting for facial movement."}</p>
        </article>
      </div>

      <div className="analysis-explainer clean">
        <strong>Why this result?</strong>
        <p>{getWhyText(finalEmotion, topSignal)}</p>
      </div>

      <div className="analysis-grid">
        <div className="analysis-block">
          <div className="analysis-block-header">
            <span>Emotion confidence</span>
            <p>Which emotion the mirror is leaning towards.</p>
          </div>

          {hasEmotionData ? (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart
                data={radarData}
                layout="vertical"
                margin={{ top: 8, right: 20, left: 8, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.16} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickFormatter={(value) => `${value}%`}
                />
                <YAxis type="category" dataKey="emotion" width={82} />
                <Tooltip
                  formatter={(value) => [
                    `${Number(value).toFixed(1)}%`,
                    "Confidence",
                  ]}
                />
                <Bar
                  dataKey="value"
                  fill="var(--accent)"
                  radius={[0, 10, 10, 0]}
                  minPointSize={3}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty-state small">
              <strong>Waiting for emotion data</strong>
              <p>Keep your face visible for a few seconds.</p>
            </div>
          )}
        </div>

        <div className="analysis-block">
          <div className="analysis-block-header">
            <span>Expression signals</span>
            <p>Facial movements detected in real time.</p>
          </div>

          {hasSignalData ? (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart
                data={expressionSignals}
                layout="vertical"
                margin={{ top: 8, right: 20, left: 8, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.16} />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tickFormatter={(value) => `${value}%`}
                />
                <YAxis type="category" dataKey="metric" width={118} />
                <Tooltip
                  formatter={(value, name, item) => [
                    `${Number(value).toFixed(1)}%`,
                    item?.payload?.meaning || "Expression signal",
                  ]}
                />
                <Bar
                  dataKey="value"
                  fill="var(--accent)"
                  radius={[0, 10, 10, 0]}
                  minPointSize={3}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty-state small">
              <strong>Waiting for expression signals</strong>
              <p>The mirror is still reading your facial movement.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default EmotionChart;