import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import type { SeverityCounts } from '@/types'
import {
  SEVERITIES,
  SEVERITY_COLORS,
  SEVERITY_LABELS,
  totalCount,
} from '@/utils/severity'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'

export function SeverityChart({ counts }: { counts: SeverityCounts }) {
  const total = totalCount(counts)
  const data = SEVERITIES.map((severity) => ({
    name: SEVERITY_LABELS[severity],
    value: counts[severity],
    fill: SEVERITY_COLORS[severity],
  }))

  return (
    <Card className="h-full">
      <CardHeader>
        <div>
          <CardTitle>Severity distribution</CardTitle>
          <CardDescription>All scanner-detected findings in the workspace.</CardDescription>
        </div>
        <Badge variant="neutral">{total} total</Badge>
      </CardHeader>
      <CardContent>
        <div className="relative mx-auto h-[196px] w-full max-w-[240px]" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={58}
                outerRadius={82}
                paddingAngle={2}
                stroke="var(--color-surface)"
                strokeWidth={2}
                animationDuration={500}
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: 'var(--color-surface)',
                  border: '1px solid var(--color-line)',
                  borderRadius: '8px',
                  boxShadow: 'var(--shadow-raised)',
                  fontSize: '12px',
                  color: 'var(--color-ink)',
                  padding: '6px 10px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-semibold tracking-tight text-ink">{total}</span>
            <span className="text-[11px] font-medium text-muted">findings</span>
          </div>
        </div>

        <ul className="mt-2 space-y-2" aria-label="Findings by severity">
          {SEVERITIES.map((severity) => {
            const value = counts[severity]
            const percentage = total > 0 ? Math.round((value / total) * 100) : 0
            return (
              <li key={severity} className="flex items-center gap-2 text-xs">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: SEVERITY_COLORS[severity] }}
                  aria-hidden="true"
                />
                <span className="flex-1 text-muted">{SEVERITY_LABELS[severity]}</span>
                <span className="font-medium text-ink">{value}</span>
                <span className="w-9 text-right text-[11px] text-subtle">{percentage}%</span>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
