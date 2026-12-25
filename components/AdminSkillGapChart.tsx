'use client'

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

type SummaryRow = { skill: string; average: number; students: number }

export default function AdminSkillGapChart({ summary }: { summary: SummaryRow[] }) {
  return (
    <div className="min-h-80">
      <h2 className="font-semibold">Average score by skill</h2>
      <ResponsiveContainer width="100%" height={340}>
        <BarChart data={summary} margin={{ top: 20, right: 12, bottom: 50, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="skill" angle={-25} textAnchor="end" interval={0} height={70} tick={{ fontSize: 11 }} />
          <YAxis domain={[0, 5]} />
          <Tooltip />
          <Bar dataKey="average" name="Average score" fill="#0f766e" maxBarSize={52} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}