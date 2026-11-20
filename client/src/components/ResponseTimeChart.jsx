import React from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { useTheme } from '../context/ThemeContext';

export default function ResponseTimeChart({ pings = [] }) {
  const { isDark } = useTheme();

  if (!pings || pings.length === 0) {
    return (
      <div className="h-28 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 italic bg-slate-100/70 dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-800/60">
        No ping data recorded yet
      </div>
    );
  }

  const chartData = (pings || []).map((p, idx) => {
    let timeLabel = '';
    try {
      const createdAt = p.created_at || p.createdAt;
      if (createdAt) {
        const d = new Date(createdAt + (String(createdAt).includes('Z') ? '' : 'Z'));
        timeLabel = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      } else {
        timeLabel = `#${idx + 1}`;
      }
    } catch (e) {
      timeLabel = `#${idx + 1}`;
    }

    return {
      index: idx + 1,
      time: timeLabel,
      ms: p.response_ms !== undefined ? p.response_ms : (p.responseMs || 0),
      status: p.status_code !== undefined ? p.status_code : (p.statusCode || 200),
      ok: p.ok === 1 || p.ok === true,
    };
  });

  const axisStroke = isDark ? '#64748b' : '#94a3b8';

  return (
    <div className="h-28 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
          <defs>
            <linearGradient id="latencyGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={isDark ? 0.45 : 0.25} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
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
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 rounded-xl shadow-xl text-xs">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">{data.time}</p>
                    <p className="text-emerald-600 dark:text-emerald-400 font-mono font-medium">Response: {data.ms} ms</p>
                    <p className={data.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                      Status: {data.status} ({data.ok ? 'OK' : 'FAIL'})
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
            stroke="#10b981"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#latencyGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
