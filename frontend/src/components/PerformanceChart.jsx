
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from "recharts";

export default function PerformanceChart({ data = [] }) {
  return (
    <div className="chart-container">
      <div className="section-heading">
        <div>
          <h3>Performance history</h3>
          <p>Recorded benchmark experiments</p>
        </div>
        <span className="chart-tag">HIT RATIO</span>
      </div>

      {data.length === 0 ? (
        <div className="empty-chart">
          <span>No benchmark experiments yet</span>
          <p>Run an experiment to see performance data here.</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={270}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="hitGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#60a5fa" stopOpacity={0.25} />
                <stop offset="100%" stopColor="#60a5fa" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid stroke="#202c3d" strokeDasharray="3 5" />
            <XAxis
              dataKey="label"
              stroke="#64748b"
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              domain={[0, 100]}
              stroke="#64748b"
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `${value}%`}
            />
            <Tooltip
              contentStyle={{
                background: "#111c2d",
                border: "1px solid #29384d",
                borderRadius: "10px",
                color: "#fff"
              }}
              formatter={(value) => [`${value}%`, "Hit ratio"]}
            />
            <Area
              type="monotone"
              dataKey="hitRatio"
              stroke="#60a5fa"
              strokeWidth={2.5}
              fill="url(#hitGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
