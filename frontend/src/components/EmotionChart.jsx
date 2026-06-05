import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function EmotionChart({ radarData }) {
  return (
    <section className="spider-card">
      <div className="guide-header">
        <p className="panel-kicker">EMOTION PROBABILITIES</p>
        <h3>DeepFace confidence distribution</h3>
      </div>

      <div className="spider-chart">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart
            data={radarData}
            layout="vertical"
            margin={{ top: 10, right: 28, left: 18, bottom: 10 }}
          >
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis
              type="number"
              domain={[0, 100]}
              tickFormatter={(value) => `${value}%`}
            />
            <YAxis type="category" dataKey="emotion" width={78} />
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
              minPointSize={4}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export default EmotionChart;

/*import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";

function EmotionChart({ radarData }) {
  return (
    <section className="spider-card">
      <div className="guide-header">
        <p className="panel-kicker">EMOTION PROBABILITIES</p>
        <h3>DeepFace confidence scores</h3>
      </div>

      <div className="spider-chart">
        <ResponsiveContainer width="100%" height={280}>
          <RadarChart data={radarData}>
            <PolarGrid />
            <PolarAngleAxis dataKey="emotion" />
            <PolarRadiusAxis angle={90} domain={[0, 100]} tickCount={5} />
            <Radar
              name="Confidence"
              dataKey="value"
              stroke="var(--accent)"
              fill="var(--accent)"
              fillOpacity={0.28}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

export default EmotionChart;*/