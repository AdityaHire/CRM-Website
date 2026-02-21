import { useEffect, useState, useCallback } from 'react'
import { notesAPI, contactsAPI, dealsAPI, companiesAPI } from '../services/api'
import Modal from '../components/Modal'

const EMPTY_FORM = { content: '', contact: '', deal: '', company: '' }

const fmt = (iso) => new Date(iso).toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric',
  hour: '2-digit', minute: '2-digit',
})

export default function Notes() {
  const [notes, setNotes]       = useState([])
  const [contacts, setContacts] = useState([])
  const [deals, setDeals]       = useState([])
  const [companies, setCompanies] = useState([])
  const [loading, setLoading]   = useState(true)
  const [modal, setModal]       = useState(false)
  const [editing, setEditing]   = useState(null)
  const [form, setForm]         = useState(EMPTY_FORM)
  const [saving, setSaving]     = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    notesAPI.list()
      .then(({ data }) => setNotes(data.results ?? data))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    contactsAPI.list().then(({ data }) => setContacts(data.results ?? data))
    dealsAPI.list().then(({ data }) => setDeals(data.results ?? data))
    companiesAPI.list().then(({ data }) => setCompanies(data.results ?? data))
  }, [])

  const openAdd  = ()  => { setForm(EMPTY_FORM); setEditing(null); setModal(true) }
  const openEdit = (n) => {
    setEditing(n)
    setForm({
      content: n.content,
      contact: n.contact || '',
      deal:    n.deal    || '',
      company: n.company || '',
    })
    setModal(true)
  }
  const closeModal = () => { setModal(false); setEditing(null) }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const save = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      const payload = {
        ...form,
        contact: form.contact || null,
        deal:    form.deal    || null,
        company: form.company || null,
      }
      if (editing) await notesAPI.update(editing.id, payload)
      else          await notesAPI.create(payload)
      closeModal(); load()
    } finally { setSaving(false) }
  }

  const remove = async (id) => {
    if (!confirm('Delete this note?')) return
    await notesAPI.delete(id); load()
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notes</h1>
          <p className="page-subtitle">{notes.length} note{notes.length !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Note
        </button>
      </div>

      {loading ? (
        <div className="loader-wrap"><div className="spinner" /></div>
      ) : notes.length === 0 ? (
        <div className="empty-state">
          <svg className="empty-icon" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
          </svg>
          <p className="empty-title">No notes yet</p>
          <p className="empty-sub">Capture important information about your contacts, deals, and companies.</p>
          <button className="btn btn-primary btn-sm" style={{ marginTop: 16 }} onClick={openAdd}>Add Note</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
          {notes.map((n) => (
            <div key={n.id} className="note-card">
              <p className="note-content">{n.content}</p>
              <div className="note-meta">
                <span>{fmt(n.created_at)}</span>
                {n.contact_name && (
                  <>
                    <span style={{ opacity: .4 }}>·</span>
                    <span>
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ marginRight: 3 }}>
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                      </svg>
                      {n.contact_name}
                    </span>
                  </>
                )}
                {n.deal_title && (
                  <>
                    <span style={{ opacity: .4 }}>·</span>
                    <span>{n.deal_title}</span>
                  </>
                )}
                {n.company_name && (
                  <>
                    <span style={{ opacity: .4 }}>·</span>
                    <span>{n.company_name}</span>
                  </>
                )}
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 12 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => openEdit(n)}>Edit</button>
                <button className="btn btn-ghost btn-sm" style={{ color: 'var(--red)' }} onClick={() => remove(n.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <Modal
          title={editing ? 'Edit Note' : 'New Note'}
          onClose={closeModal}
          footer={
            <>
              <button className="btn btn-outline" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Note'}
              </button>
            </>
          }
        >
          <form className="form-grid" onSubmit={save}>
            <div className="input-group">
              <label className="input-label">Note Content *</label>
              <textarea
                className="input"
                placeholder="Write your note here…"
                value={form.content}
                onChange={set('content')}
                required
                style={{ minHeight: 120 }}
              />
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
                <label className="input-label">Deal</label>
                <select className="select" value={form.deal} onChange={set('deal')}>
                  <option value="">— None —</option>
                  {deals.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
                </select>
              </div>
            </div>
            <div className="input-group">
              <label className="input-label">Company</label>
              <select className="select" value={form.company} onChange={set('company')}>
                <option value="">— None —</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
