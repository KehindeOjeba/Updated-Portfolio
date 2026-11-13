"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

/**
 * Thin wrappers around Recharts with the design system's palette. Every chart
 * takes an `ariaLabel` describing what it shows; the surrounding page also
 * renders the key numbers as text so the data is never chart-only.
 */
const AXIS = { stroke: "rgba(239,233,221,0.25)", fontSize: 11, tickLine: false, axisLine: false } as const;
const GRID = "rgba(239,233,221,0.07)";
const TOOLTIP = {
  contentStyle: { background: "#121210", border: "1px solid rgba(239,233,221,0.2)", borderRadius: 8, fontSize: 12, color: "#efe9dd" },
  labelStyle: { color: "#9a9488" },
  cursor: { stroke: "rgba(239,233,221,0.2)", fill: "rgba(239,233,221,0.04)" },
} as const;

export type Series = { key: string; label: string; color: string };

function Frame({ ariaLabel, height, children }: { ariaLabel: string; height: number; children: React.ReactElement }) {
  return (
    <div role="img" aria-label={ariaLabel} style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        {children}
      </ResponsiveContainer>
    </div>
  );
}

export function TrendChart({ data, xKey, series, ariaLabel, height = 260, yDomain, area = false, valueFormat }: { data: Record<string, unknown>[]; xKey: string; series: Series[]; ariaLabel: string; height?: number; yDomain?: [number, number]; area?: boolean; valueFormat?: "currency" | "percent" }) {
  const fmt = (v: number) => (valueFormat === "currency" ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact" }).format(v) : valueFormat === "percent" ? `${v}%` : String(v));
  if (area) {
    return (
      <Frame ariaLabel={ariaLabel} height={height}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`g-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.35} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey={xKey} {...AXIS} />
          <YAxis {...AXIS} width={56} domain={yDomain} tickFormatter={fmt} />
          <Tooltip {...TOOLTIP} formatter={(v) => fmt(Number(v))} />
          {series.map((s) => (
            <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} fill={`url(#g-${s.key})`} />
          ))}
          {series.length > 1 ? <Legend wrapperStyle={{ fontSize: 12 }} /> : null}
        </AreaChart>
      </Frame>
    );
  }
  return (
    <Frame ariaLabel={ariaLabel} height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey={xKey} {...AXIS} />
        <YAxis {...AXIS} width={44} domain={yDomain} tickFormatter={fmt} />
        <Tooltip {...TOOLTIP} formatter={(v) => fmt(Number(v))} />
        {series.map((s) => (
          <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} dot={{ r: 3, fill: "#0b0b0a", strokeWidth: 2 }} activeDot={{ r: 5 }} />
        ))}
        {series.length > 1 ? <Legend wrapperStyle={{ fontSize: 12 }} /> : null}
      </LineChart>
    </Frame>
  );
}

export function BarsChart({ data, xKey, series, ariaLabel, height = 260, stacked = false, valueFormat, layout = "horizontal" }: { data: Record<string, unknown>[]; xKey: string; series: Series[]; ariaLabel: string; height?: number; stacked?: boolean; valueFormat?: "currency"; layout?: "horizontal" | "vertical" }) {
  const fmt = (v: number) => (valueFormat === "currency" ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact" }).format(v) : String(v));
  return (
    <Frame ariaLabel={ariaLabel} height={height}>
      <BarChart data={data} layout={layout} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
        <CartesianGrid stroke={GRID} vertical={layout === "vertical"} horizontal={layout === "horizontal"} />
        {layout === "horizontal" ? (
          <>
            <XAxis dataKey={xKey} {...AXIS} />
            <YAxis {...AXIS} width={56} tickFormatter={fmt} />
          </>
        ) : (
          <>
            <XAxis type="number" {...AXIS} tickFormatter={fmt} />
            <YAxis type="category" dataKey={xKey} {...AXIS} width={110} />
          </>
        )}
        <Tooltip {...TOOLTIP} formatter={(v) => fmt(Number(v))} />
        {series.map((s) => (
          <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={stacked ? 0 : [3, 3, 0, 0]} stackId={stacked ? "a" : undefined} maxBarSize={36} />
        ))}
        {series.length > 1 ? <Legend wrapperStyle={{ fontSize: 12 }} /> : null}
      </BarChart>
    </Frame>
  );
}

export function DonutChart({ data, ariaLabel, height = 220, valueFormat }: { data: { name: string; value: number; color: string }[]; ariaLabel: string; height?: number; valueFormat?: "currency" }) {
  const fmt = (v: number) => (valueFormat === "currency" ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(v) : String(v));
  return (
    <Frame ariaLabel={ariaLabel} height={height}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={2} stroke="none">
          {data.map((d) => (
            <Cell key={d.name} fill={d.color} />
          ))}
        </Pie>
        <Tooltip {...TOOLTIP} formatter={(v) => fmt(Number(v))} />
      </PieChart>
    </Frame>
  );
}

export function SkillRadar({ data, ariaLabel, color, height = 300 }: { data: { skill: string; current: number; required: number }[]; ariaLabel: string; color: string; height?: number }) {
  return (
    <Frame ariaLabel={ariaLabel} height={height}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke={GRID} />
        <PolarAngleAxis dataKey="skill" tick={{ fill: "#9a9488", fontSize: 11 }} />
        <Radar name="Required" dataKey="required" stroke="rgba(239,233,221,0.5)" fill="rgba(239,233,221,0.05)" strokeDasharray="4 4" />
        <Radar name="Current" dataKey="current" stroke={color} fill={color} fillOpacity={0.25} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Tooltip {...TOOLTIP} />
      </RadarChart>
    </Frame>
  );
}
