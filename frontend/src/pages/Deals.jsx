import { useEffect, useState, useCallback } from 'react'
import { dealsAPI, contactsAPI, companiesAPI } from '../services/api'
import Modal from '../components/Modal'

const STAGES = [
  { key: 'lead',        label: 'Lead',        color: '#6366f1' },
  { key: 'qualified',   label: 'Qualified',   color: '#3b82f6' },
  { key: 'proposal',    label: 'Proposal',    color: '#f59e0b' },
  { key: 'negotiation', label: 'Negotiation', color: '#8b5cf6' },
  { key: 'closed_won',  label: 'Closed Won',  color: '#22c55e' },
  { key: 'closed_lost', label: 'Closed Lost', color: '#ef4444' },
]

const EMPTY_FORM = {
  title: '', value: '', stage: 'lead',
  contact: '', company: '', expected_close_date: '', notes: '',
}

const fmt = (n) =>
  n >= 10000000 ? `₹${(n / 10000000).toFixed(2)}Cr`
  : n >= 100000  ? `₹${(n / 100000).toFixed(2)}L`
  : n >= 1000    ? `₹${(n / 1000).toFixed(1)}K`
  : `₹${Number(n).toFixed(0)}`

export default function Deals() {
  const [deals, setDeals]       = useState([])
  const [contacts, setContacts] = useState([])
  const [companies, setCompanies] = useState([])
  const [loading, setLoading]   = useState(true)
  const [view, setView]         = useState('kanban') // 'kanban' | 'list'
  const [modal, setModal]       = useState(false)
  const [editing, setEditing]   = useState(null)
  const [form, setForm]         = useState(EMPTY_FORM)
  const [saving, setSaving]     = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    dealsAPI.list()
      .then(({ data }) => setDeals(data.results ?? data))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    contactsAPI.list().then(({ data }) => setContacts(data.results ?? data))
    companiesAPI.list().then(({ data }) => setCompanies(data.results ?? data))
  }, [])

  const openAdd = (stage = 'lead') => {
    setForm({ ...EMPTY_FORM, stage }); setEditing(null); setModal(true)
  }
  const openEdit = (d) => {
    setEditing(d)
    setForm({
      title: d.title, value: d.value, stage: d.stage,
      contact: d.contact || '', company: d.company || '',
      expected_close_date: d.expected_close_date || '', notes: d.notes,
    })
    setModal(true)
  }
  const closeModal = () => { setModal(false); setEditing(null) }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        ...form,
        contact: form.contact || null,
        company: form.company || null,
        expected_close_date: form.expected_close_date || null,
      }
      if (editing) await dealsAPI.update(editing.id, payload)
      else          await dealsAPI.create(payload)
      closeModal(); load()
    } finally { setSaving(false) }
  }

  const remove = async (id) => {
    if (!confirm('Delete this deal?')) return
    await dealsAPI.delete(id); load()
  }

  const moveStage = async (deal, stageKey) => {
    await dealsAPI.update(deal.id, { stage: stageKey })
    load()
  }

  const dealsByStage = (stageKey) => deals.filter((d) => d.stage === stageKey)

  const stageTotal = (stageKey) => {
    const total = dealsByStage(stageKey).reduce((s, d) => s + parseFloat(d.value || 0), 0)
    return total > 0 ? fmt(total) : null
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Deals</h1>
          <p className="page-subtitle">{deals.length} deal{deals.length !== 1 ? 's' : ''} · {fmt(deals.reduce((s, d) => s + parseFloat(d.value || 0), 0))} total</p>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div style={{ display: 'flex', gap: 4, background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', padding: 3 }}>
            {['kanban', 'list'].map((v) => (
              <button
                key={v} onClick={() => setView(v)}
                className="btn btn-sm"
                style={{
                  background: view === v ? 'var(--surface)' : 'transparent',
                  border: view === v ? '1px solid var(--border)' : '1px solid transparent',
                  boxShadow: view === v ? 'var(--shadow)' : 'none',
                  color: view === v ? 'var(--text)' : 'var(--text-muted)',
                  padding: '4px 12px',
                }}
              >
                {v === 'kanban' ? 'Kanban' : 'List'}
              </button>
            ))}
          </div>
          <button className="btn btn-primary" onClick={() => openAdd()}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Add Deal
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loader-wrap"><div className="spinner" /></div>
      ) : view === 'kanban' ? (
        /* ── Kanban ─────────────────────────────────────────────────────── */
        <div className="kanban-board">
          {STAGES.map((stage) => {
            const cards = dealsByStage(stage.key)
            return (
              <div key={stage.key} className="kanban-col">
                <div className="kanban-col-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: stage.color }} />
                    <span className="kanban-col-title">{stage.label}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {stageTotal(stage.key) && (
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 500 }}>{stageTotal(stage.key)}</span>
                    )}
                    <span className="kanban-col-count">{cards.length}</span>
                  </div>
                </div>
                <div className="kanban-cards">
                  {cards.map((deal) => (
                    <div key={deal.id} className="kanban-card" onClick={() => openEdit(deal)}>
                      <div className="kanban-card-title">{deal.title}</div>
                      <div className="kanban-card-meta">
                        <span className="kanban-card-value">{fmt(deal.value)}</span>
                        <span className="kanban-card-company">{deal.company_name || deal.contact_name || ''}</span>
                      </div>
                      {deal.expected_close_date && (
                        <div style={{ fontSize: 11, color: 'var(--text-light)', marginTop: 6 }}>
                          Close: {deal.expected_close_date}
                        </div>
                      )}
                    </div>
                  ))}
                  <button
                    className="btn btn-ghost btn-sm w-full"
                    style={{ justifyContent: 'center', marginTop: 4, color: 'var(--text-muted)' }}
                    onClick={() => openAdd(stage.key)}
                  >+ Add</button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* ── List ───────────────────────────────────────────────────────── */
        deals.length === 0 ? (
          <div className="table-wrap">
            <div className="empty-state">
              <p className="empty-title">No deals yet</p>
              <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }} onClick={() => openAdd()}>Add Deal</button>
            </div>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Title</th><th>Value</th><th>Stage</th><th>Contact</th><th>Company</th><th>Close Date</th><th></th></tr>
              </thead>
              <tbody>
                {deals.map((d) => {
                  const stage = STAGES.find((s) => s.key === d.stage)
                  return (
                    <tr key={d.id}>
                      <td style={{ fontWeight: 500 }}>{d.title}</td>
                      <td style={{ fontWeight: 600, color: 'var(--primary)' }}>{fmt(d.value)}</td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 500, padding: '3px 10px', borderRadius: 50, background: `${stage?.color}18`, color: stage?.color }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: stage?.color }} />
                          {stage?.label}
                        </span>
                      </td>
                      <td className="td-muted">{d.contact_name || '—'}</td>
                      <td className="td-muted">{d.company_name || '—'}</td>
                      <td className="td-muted">{d.expected_close_date || '—'}</td>
                      <td>
                        <div className="row-actions">
                          <button className="btn btn-ghost btn-sm" onClick={() => openEdit(d)}>Edit</button>
                          <button className="btn btn-ghost btn-sm" style={{ color: 'var(--red)' }} onClick={() => remove(d.id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Modal */}
      {modal && (
        <Modal
          title={editing ? 'Edit Deal' : 'New Deal'}
          onClose={closeModal}
          footer={
            <>
              {editing && (
                <button className="btn btn-ghost btn-sm" style={{ color: 'var(--red)', marginRight: 'auto' }} onClick={() => { remove(editing.id); closeModal() }}>
                  Delete
                </button>
              )}
              <button className="btn btn-outline" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Deal'}
              </button>
            </>
          }
        >
          <form className="form-grid" onSubmit={save}>
            <div className="input-group">
              <label className="input-label">Deal Title *</label>
              <input className="input" placeholder="Enterprise subscription upgrade" value={form.title} onChange={set('title')} required />
            </div>
            <div className="form-row">
              <div className="input-group">
                <label className="input-label">Value (₹)</label>
                <input className="input" type="number" placeholder="0" value={form.value} onChange={set('value')} />
              </div>
              <div className="input-group">
                <label className="input-label">Stage</label>
                <select className="select" value={form.stage} onChange={set('stage')}>
                  {STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="input-group">
                <label className="input-label">Contact</label>
                <select className="select" value={form.contact} onChange={set('contact')}>
                  <option value="">— None —</option>
                  {contacts.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Company</label>
                <select className="select" value={form.company} onChange={set('company')}>
                  <option value="">— None —</option>
                  {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
            <div className="input-group">
              <label className="input-label">Expected Close Date</label>
              <input className="input" type="date" value={form.expected_close_date} onChange={set('expected_close_date')} />
            </div>
            <div className="input-group">
              <label className="input-label">Notes</label>
              <textarea className="input" placeholder="Notes about this deal…" value={form.notes} onChange={set('notes')} />
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
