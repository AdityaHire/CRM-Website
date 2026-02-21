import { useEffect, useState, useCallback } from 'react'
import { tasksAPI, contactsAPI, dealsAPI } from '../services/api'
import Modal from '../components/Modal'

const PRIORITIES = ['low', 'medium', 'high']
const STATUSES   = ['todo', 'in_progress', 'done']

const PRIORITY_BADGE = { low: 'badge-green', medium: 'badge-yellow', high: 'badge-red' }
const STATUS_BADGE   = { todo: 'badge-gray', in_progress: 'badge-blue', done: 'badge-green' }
const STATUS_LABELS  = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' }

const EMPTY_FORM = {
  title: '', description: '', due_date: '', priority: 'medium', status: 'todo',
  contact: '', deal: '',
}

export default function Tasks() {
  const [tasks, setTasks]       = useState([])
  const [contacts, setContacts] = useState([])
  const [deals, setDeals]       = useState([])
  const [loading, setLoading]   = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [priorityFilter, setPriority]   = useState('')
  const [modal, setModal]       = useState(false)
  const [editing, setEditing]   = useState(null)
  const [form, setForm]         = useState(EMPTY_FORM)
  const [saving, setSaving]     = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    const params = {}
    if (statusFilter) params.status = statusFilter
    if (priorityFilter) params.priority = priorityFilter
    tasksAPI.list(params)
      .then(({ data }) => setTasks(data.results ?? data))
      .finally(() => setLoading(false))
  }, [statusFilter, priorityFilter])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    contactsAPI.list().then(({ data }) => setContacts(data.results ?? data))
    dealsAPI.list().then(({ data }) => setDeals(data.results ?? data))
  }, [])

  const openAdd = ()  => { setForm(EMPTY_FORM); setEditing(null); setModal(true) }
  const openEdit = (t) => {
    setEditing(t)
    setForm({
      title: t.title, description: t.description || '', due_date: t.due_date || '',
      priority: t.priority, status: t.status,
      contact: t.contact || '', deal: t.deal || '',
    })
    setModal(true)
  }
  const closeModal = () => { setModal(false); setEditing(null) }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const save = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      const payload = { ...form, contact: form.contact || null, deal: form.deal || null, due_date: form.due_date || null }
      if (editing) await tasksAPI.update(editing.id, payload)
      else          await tasksAPI.create(payload)
      closeModal(); load()
    } finally { setSaving(false) }
  }

  const toggle = async (task) => {
    const newStatus = task.status === 'done' ? 'todo' : 'done'
    await tasksAPI.update(task.id, { status: newStatus })
    load()
  }

  const remove = async (id) => {
    if (!confirm('Delete this task?')) return
    await tasksAPI.delete(id); load()
  }

  const today = new Date().toISOString().slice(0, 10)

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tasks</h1>
          <p className="page-subtitle">{tasks.filter((t) => t.status !== 'done').length} open · {tasks.filter((t) => t.status === 'done').length} done</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Task
        </button>
      </div>

      <div className="toolbar">
        <div className="toolbar-left">
          <div className="chips">
            <span className={`chip ${!statusFilter ? 'active' : ''}`} onClick={() => setStatusFilter('')}>All Status</span>
            {STATUSES.map((s) => (
              <span key={s} className={`chip ${statusFilter === s ? 'active' : ''}`} onClick={() => setStatusFilter(s)}>
                {STATUS_LABELS[s]}
              </span>
            ))}
          </div>
          <div className="chips">
            <span className={`chip ${!priorityFilter ? 'active' : ''}`} onClick={() => setPriority('')}>All Priority</span>
            {PRIORITIES.map((p) => (
              <span key={p} className={`chip ${priorityFilter === p ? 'active' : ''}`} onClick={() => setPriority(p)}>
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </span>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="loader-wrap"><div className="spinner" /></div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <svg className="empty-icon" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <polyline points="9 11 12 14 22 4"/>
            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
          </svg>
          <p className="empty-title">No tasks found</p>
          <p className="empty-sub">Stay organised by adding tasks to your pipeline.</p>
          <button className="btn btn-primary btn-sm" style={{ marginTop: 16 }} onClick={openAdd}>Add Task</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {tasks.map((t) => {
            const isOverdue = t.due_date && t.due_date < today && t.status !== 'done'
            return (
              <div key={t.id} className="task-item">
                <div className="task-check">
                  <input type="checkbox" checked={t.status === 'done'} onChange={() => toggle(t)} />
                </div>
                <div className="task-body">
                  <div className={`task-title ${t.status === 'done' ? 'done' : ''}`}>{t.title}</div>
                  {t.description && (
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 4 }}>{t.description}</div>
                  )}
                  <div className="task-meta-row">
                    {t.due_date && (
                      <span className={`task-due ${isOverdue ? 'overdue' : ''}`}>
                        {isOverdue ? '⚠ ' : ''}Due {t.due_date}
                      </span>
                    )}
                    <span className={`badge ${PRIORITY_BADGE[t.priority]}`}>{t.priority}</span>
                    <span className={`badge ${STATUS_BADGE[t.status]}`}>{STATUS_LABELS[t.status]}</span>
                    {t.contact_name && <span className="text-sm text-muted">Contact: {t.contact_name}</span>}
                    {t.deal_title && <span className="text-sm text-muted">Deal: {t.deal_title}</span>}
                  </div>
                </div>
                <div className="row-actions" style={{ opacity: 1 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => openEdit(t)}>Edit</button>
                  <button className="btn btn-ghost btn-sm" style={{ color: 'var(--red)' }} onClick={() => remove(t.id)}>×</button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {modal && (
        <Modal
          title={editing ? 'Edit Task' : 'New Task'}
          onClose={closeModal}
          footer={
            <>
              <button className="btn btn-outline" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Task'}
              </button>
            </>
          }
        >
          <form className="form-grid" onSubmit={save}>
            <div className="input-group">
              <label className="input-label">Task Title *</label>
              <input className="input" placeholder="Follow up with client" value={form.title} onChange={set('title')} required />
            </div>
            <div className="input-group">
              <label className="input-label">Description</label>
              <textarea className="input" placeholder="Additional details…" value={form.description} onChange={set('description')} />
            </div>
            <div className="form-row">
              <div className="input-group">
                <label className="input-label">Due Date</label>
                <input className="input" type="date" value={form.due_date} onChange={set('due_date')} />
              </div>
              <div className="input-group">
                <label className="input-label">Priority</label>
                <select className="select" value={form.priority} onChange={set('priority')}>
                  {PRIORITIES.map((p) => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="input-group">
                <label className="input-label">Status</label>
                <select className="select" value={form.status} onChange={set('status')}>
                  {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Contact</label>
                <select className="select" value={form.contact} onChange={set('contact')}>
                  <option value="">— None —</option>
                  {contacts.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
                </select>
              </div>
            </div>
            <div className="input-group">
              <label className="input-label">Deal</label>
              <select className="select" value={form.deal} onChange={set('deal')}>
                <option value="">— None —</option>
                {deals.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
              </select>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
