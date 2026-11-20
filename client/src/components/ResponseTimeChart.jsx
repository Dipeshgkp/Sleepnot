import React from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { useTheme } from '../context/ThemeContext';

export default function ResponseTimeChart({ pings = [] }) {
  const { isDark } = useTheme();

  if (!pings || pings.length === 0) {
    return (
      <div className="h-24 flex items-center justify-center text-xs text-[var(--text-muted)] bg-[var(--surface-hover)] rounded-lg border border-[var(--border)]">
        No ping data recorded yet
      </div>
    );
  }

  const chartData = pings.map((p, idx) => {
    let timeLabel = '';
    try {
      const d = new Date(p.created_at + (p.created_at.includes('Z') ? '' : 'Z'));
      timeLabel = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      timeLabel = `#${idx + 1}`;
    }

    return {
      index: idx + 1,
      time: timeLabel,
      ms: p.response_ms,
      status: p.status_code,
      ok: p.ok === 1,
    };
  });

  const axisStroke = isDark ? '#52525B' : '#A1A1AA';

  return (
    <div className="h-24 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 4, right: 0, left: -28, bottom: 0 }}>
          <defs>
            <linearGradient id="latencyGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10B981" stopOpacity={isDark ? 0.2 : 0.12} />
              <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="time"
            stroke={axisStroke}
            fontSize={10}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke={axisStroke}
            fontSize={10}
            tickLine={false}
            axisLine={false}
            tickFormatter={(val) => `${val}ms`}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload;
                return (
                  <div className="bg-[var(--surface)] border border-[var(--border)] px-3 py-2 rounded-lg shadow-sm text-xs">
                    <p className="text-[var(--text-muted)] text-[10px] mb-0.5">{data.time}</p>
                    <p className="text-[var(--text)] font-mono font-medium">{data.ms} ms</p>
                    <p className={data.ok ? 'text-emerald-500 font-mono text-[11px]' : 'text-rose-500 font-mono text-[11px]'}>
                      HTTP {data.status} ({data.ok ? 'OK' : 'FAIL'})
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Area
            type="monotone"
            dataKey="ms"
            stroke="#10B981"
            strokeWidth={1.5}
            fillOpacity={1}
            fill="url(#latencyGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
