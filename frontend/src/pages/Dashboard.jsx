import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import { dashboardAPI } from '../services/api'
import { useAuth } from '../context/AuthContext'

const fmt = (n) =>
  n >= 10000000 ? `₹${(n / 10000000).toFixed(2)}Cr`
  : n >= 100000  ? `₹${(n / 100000).toFixed(2)}L`
  : n >= 1000    ? `₹${(n / 1000).toFixed(1)}K`
  : `₹${Number(n).toFixed(0)}`

const STAGE_COLORS = {
  lead:        '#6366f1',
  qualified:   '#3b82f6',
  proposal:    '#f59e0b',
  negotiation: '#8b5cf6',
  closed_won:  '#22c55e',
  closed_lost: '#ef4444',
}

const STATUS_BADGE = {
  new:       'badge-blue',
  contacted: 'badge-yellow',
  qualified: 'badge-green',
  lost:      'badge-red',
  converted: 'badge-purple',
}

function StatCard({ label, value, sub, color = 'var(--primary)' }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={{ color }}>{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData]     = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashboardAPI.get()
      .then(({ data }) => setData(data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="loader-wrap"><div className="spinner" /></div>

  const stageChartData = data
    ? Object.entries(data.deals_by_stage).map(([k, v]) => ({
        name: v.label, value: v.value, count: v.count, fill: STAGE_COLORS[k],
      }))
    : []

  const pieData = stageChartData.filter((d) => d.count > 0)

  const today = new Date().toISOString().slice(0, 10)

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Good {getGreeting()},{' '}
            {user?.first_name || user?.username} 👋
          </h1>
          <p className="page-subtitle">Here's what's happening with your pipeline today.</p>
        </div>
        <Link to="/contacts" className="btn btn-primary">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Add Contact
        </Link>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <StatCard label="Total Contacts"  value={data?.total_contacts}  sub="All leads & clients" />
        <StatCard label="Total Companies" value={data?.total_companies} sub="Accounts tracked" />
        <StatCard label="Open Deals"      value={data?.total_deals}     sub={fmt(data?.total_deal_value) + ' pipeline'} />
        <StatCard label="Won Revenue"     value={fmt(data?.won_deal_value)} color="var(--green)" sub="Closed won" />
        <StatCard label="Open Tasks"      value={data?.open_tasks}      sub="Pending actions" />
      </div>

      {/* Charts */}
      <div className="two-col-grid" style={{ marginBottom: 20 }}>
        {/* Bar chart – deal value by stage */}
        <div className="card">
          <h3 className="section-title">Pipeline by Stage</h3>
          {stageChartData.some(d => d.value > 0) ? (
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={stageChartData} barSize={24}>
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tickFormatter={(v) => fmt(v)} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v) => fmt(v)} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {stageChartData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: 32 }}>
              <div className="empty-title">No deal data yet</div>
              <div className="empty-sub">Add deals to see pipeline analytics.</div>
            </div>
          )}
        </div>

        {/* Pie chart – deal count by stage */}
        <div className="card">
          <h3 className="section-title">Deals Distribution</h3>
          {pieData.length ? (
            <ResponsiveContainer width="100%" height={190}>
              <PieChart>
                <Pie data={pieData} dataKey="count" nameKey="name" cx="50%" cy="50%" innerRadius={52} outerRadius={80} paddingAngle={3}>
                  {pieData.map((e, i) => <Cell key={i} fill={e.fill} />)}
                </Pie>
                <Tooltip />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state" style={{ padding: 32 }}>
              <div className="empty-title">No deals yet</div>
              <div className="empty-sub">Create your first deal to see distribution.</div>
            </div>
          )}
        </div>
      </div>

      {/* Recent + Tasks */}
      <div className="two-col-grid">
        {/* Recent Contacts */}
        <div className="card">
          <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
            <h3 className="section-title" style={{ marginBottom: 0 }}>Recent Contacts</h3>
            <Link to="/contacts" className="btn btn-ghost btn-sm">View all →</Link>
          </div>
          {data?.recent_contacts?.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {data.recent_contacts.map((c) => (
                <div key={c.id} className="flex items-center gap-2" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="avatar" style={{ width: 34, height: 34, fontSize: 12 }}>
                    {c.first_name?.[0]}{c.last_name?.[0]}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 13 }}>{c.full_name}</div>
                    <div className="text-muted text-sm">{c.company_name || c.job_title || c.email}</div>
                  </div>
                  <span className={`badge ${STATUS_BADGE[c.status] || 'badge-gray'}`}>{c.status}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: 24 }}>
              <div className="empty-title">No contacts yet</div>
              <Link to="/contacts" className="btn btn-primary btn-sm" style={{ marginTop: 10 }}>Add contact</Link>
            </div>
          )}
        </div>

        {/* Tasks due soon */}
        <div className="card">
          <div className="flex items-center justify-between" style={{ marginBottom: 14 }}>
            <h3 className="section-title" style={{ marginBottom: 0 }}>Upcoming Tasks</h3>
            <Link to="/tasks" className="btn btn-ghost btn-sm">View all →</Link>
          </div>
          {data?.tasks_due_soon?.length ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {data.tasks_due_soon.map((t) => {
                const isOverdue = t.due_date && t.due_date < today
                return (
                  <div key={t.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ marginTop: 2, width: 8, height: 8, borderRadius: '50%', background: PRIORITY_COLOR[t.priority], flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{t.title}</div>
                      {t.due_date && (
                        <div style={{ fontSize: 11.5, color: isOverdue ? 'var(--red)' : 'var(--text-muted)' }}>
                          {isOverdue ? 'Overdue · ' : 'Due · '}{t.due_date}
                        </div>
                      )}
                    </div>
                    <span className={`badge ${PRIORITY_BADGE[t.priority]}`}>{t.priority}</span>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: 24 }}>
              <div className="empty-title">No upcoming tasks</div>
              <Link to="/tasks" className="btn btn-primary btn-sm" style={{ marginTop: 10 }}>Add task</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const PRIORITY_COLOR = { low: 'var(--green)', medium: 'var(--yellow)', high: 'var(--red)' }
const PRIORITY_BADGE = { low: 'badge-green', medium: 'badge-yellow', high: 'badge-red' }

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 18) return 'afternoon'
  return 'evening'
}
