"use client";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { inr } from "@/lib/money";
export type Point = { label: string; full?: string; value: number };
const HUE = { bronze: "#8c6a3a", sage: "#4a7f6b" };
/** One series per chart on one axis, so the title names the series and no legend is needed. Each has a table for anyone who cannot use the drawing. */
export function Bars({ data, name, money, hue = "bronze", horizontal, height = 240 }: { data: Point[]; name: string; money?: boolean; hue?: keyof typeof HUE; horizontal?: boolean; height?: number }) {
  const [table, setTable] = useState(false), f = (v: number) => (money ? inr(v) : new Intl.NumberFormat("en-IN").format(v)), short = (v: number) => (money ? (v >= 1e7 ? `₹${+(v / 1e7).toFixed(1)}L` : v >= 1e5 ? `₹${Math.round(v / 1e5)}k` : inr(v)) : String(v));
  if (!data.some((d) => d.value)) return <p className="py-10 text-center text-ink-soft">No data for this period.</p>;
  const tick = { fill: "#4d5451", fontSize: 13 };
  return <div>{table ? <div className="max-h-72 overflow-auto"><table className="w-full text-left"><thead><tr className="border-b border-rule"><th scope="col" className="py-1.5">{horizontal ? "Item" : "Period"}</th><th scope="col" className="text-right">{name}</th></tr></thead><tbody>{data.map((d) => <tr key={d.label} className="border-b border-rule"><th scope="row" className="py-1.5 font-normal">{d.full ?? d.label}</th><td className="text-right tabular-nums">{f(d.value)}</td></tr>)}</tbody></table></div>
    : <div aria-hidden="true"><ResponsiveContainer width="100%" height={horizontal ? Math.max(120, data.length * 42 + 30) : height} initialDimension={{ width: 560, height }}><BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ top: 6, right: 12, left: 0, bottom: 0 }} accessibilityLayer={false}>
      <CartesianGrid stroke="#e7e5df" vertical={!!horizontal} horizontal={!horizontal} />
      {horizontal ? <><XAxis type="number" tick={tick} tickFormatter={short} axisLine={false} tickLine={false} allowDecimals={false} /><YAxis type="category" dataKey="label" width={150} tick={tick} axisLine={{ stroke: "#b5ae9e" }} tickLine={false} /></> : <><XAxis dataKey="label" tick={tick} axisLine={{ stroke: "#b5ae9e" }} tickLine={false} minTickGap={18} /><YAxis tick={tick} tickFormatter={short} axisLine={false} tickLine={false} width={52} allowDecimals={false} /></>}
      <Tooltip cursor={{ fill: "#8c705214" }} content={({ active, payload }) => { const d = payload?.[0]?.payload as Point | undefined; return active && d ? <div className="rounded-xl border border-rule bg-white px-3.5 py-2 shadow-lg"><p className="text-ink-soft">{d.full ?? d.label}</p><p className="font-semibold tabular-nums">{f(d.value)}</p></div> : null; }} />
      <Bar dataKey="value" name={name} fill={HUE[hue]} maxBarSize={22} radius={horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer></div>}
    <button type="button" className="link mt-3 text-[1rem]" aria-pressed={table} onClick={() => setTable(!table)}>{table ? "Show chart" : "Show as a table"}</button></div>;
}
