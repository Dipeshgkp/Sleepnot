import React from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';

export default function ResponseTimeChart({ pings = [] }) {
  if (!pings || pings.length === 0) {
    return (
      <div className="h-28 flex items-center justify-center text-xs text-slate-500 italic bg-slate-900/40 rounded-lg border border-slate-800/60">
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

  return (
    <div className="h-28 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
          <defs>
            <linearGradient id="latencyGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="time"
            stroke="#475569"
            fontSize={10}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#475569"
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
                  <div className="bg-slate-900 border border-slate-700 px-2.5 py-1.5 rounded shadow-lg text-xs">
                    <p className="font-semibold text-slate-200">{data.time}</p>
                    <p className="text-indigo-400 font-mono">Response: {data.ms} ms</p>
                    <p className={data.ok ? 'text-emerald-400' : 'text-rose-400'}>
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
            stroke="#6366f1"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#latencyGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
