import { useEffect, useState, useCallback } from 'react'
import { contactsAPI, companiesAPI } from '../services/api'
import Modal from '../components/Modal'

const STATUS_CHOICES = ['new', 'contacted', 'qualified', 'lost', 'converted']
const STATUS_BADGE   = {
  new: 'badge-blue', contacted: 'badge-yellow',
  qualified: 'badge-green', lost: 'badge-red', converted: 'badge-purple',
}

const EMPTY_FORM = {
  first_name: '', last_name: '', email: '', phone: '',
  job_title: '', status: 'new', company: '', notes: '',
}

export default function Contacts() {
  const [contacts, setContacts]     = useState([])
  const [companies, setCompanies]   = useState([])
  const [loading, setLoading]       = useState(true)
  const [search, setSearch]         = useState('')
  const [statusFilter, setStatus]   = useState('')
  const [modal, setModal]           = useState(null) // null | 'add' | 'edit'
  const [editing, setEditing]       = useState(null)
  const [form, setForm]             = useState(EMPTY_FORM)
  const [saving, setSaving]         = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    const params = {}
    if (search) params.search = search
    if (statusFilter) params.status = statusFilter
    contactsAPI.list(params)
      .then(({ data }) => setContacts(data.results ?? data))
      .finally(() => setLoading(false))
  }, [search, statusFilter])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    companiesAPI.list().then(({ data }) => setCompanies(data.results ?? data))
  }, [])

  const openAdd = () => { setForm(EMPTY_FORM); setEditing(null); setModal('form') }
  const openEdit = (c) => {
    setEditing(c)
    setForm({
      first_name: c.first_name, last_name: c.last_name, email: c.email,
      phone: c.phone, job_title: c.job_title, status: c.status,
      company: c.company || '', notes: c.notes,
    })
    setModal('form')
  }
  const closeModal = () => { setModal(null); setEditing(null) }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = { ...form, company: form.company || null }
      if (editing) await contactsAPI.update(editing.id, payload)
      else          await contactsAPI.create(payload)
      closeModal()
      load()
    } finally { setSaving(false) }
  }

  const remove = async (id) => {
    if (!confirm('Delete this contact?')) return
    await contactsAPI.delete(id)
    load()
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Contacts</h1>
          <p className="page-subtitle">{contacts.length} contact{contacts.length !== 1 ? 's' : ''}</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Contact
        </button>
      </div>

      {/* Toolbar */}
      <div className="toolbar">
        <div className="toolbar-left">
          <div className="search-wrap" style={{ maxWidth: 280, width: '100%' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input className="input" placeholder="Search contacts…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="chips">
            <span className={`chip ${!statusFilter ? 'active' : ''}`} onClick={() => setStatus('')}>All</span>
            {STATUS_CHOICES.map((s) => (
              <span key={s} className={`chip ${statusFilter === s ? 'active' : ''}`} onClick={() => setStatus(s)}>
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="loader-wrap"><div className="spinner" /></div>
      ) : contacts.length === 0 ? (
        <div className="table-wrap">
          <div className="empty-state">
            <svg className="empty-icon" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            <p className="empty-title">No contacts found</p>
            <p className="empty-sub">Add your first contact to get started.</p>
            <button className="btn btn-primary btn-sm" style={{ marginTop: 16 }} onClick={openAdd}>Add Contact</button>
          </div>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th><th>Email</th><th>Phone</th>
                <th>Company</th><th>Status</th><th>Title</th><th></th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="avatar" style={{ width: 30, height: 30, fontSize: 11 }}>
                        {c.first_name?.[0]}{c.last_name?.[0]}
                      </div>
                      <span style={{ fontWeight: 500 }}>{c.full_name}</span>
                    </div>
                  </td>
                  <td className="td-muted">{c.email || '—'}</td>
                  <td className="td-muted">{c.phone || '—'}</td>
                  <td className="td-muted">{c.company_name || '—'}</td>
                  <td><span className={`badge ${STATUS_BADGE[c.status] || 'badge-gray'}`}>{c.status}</span></td>
                  <td className="td-muted">{c.job_title || '—'}</td>
                  <td>
                    <div className="row-actions">
                      <button className="btn btn-ghost btn-sm" onClick={() => openEdit(c)}>Edit</button>
                      <button className="btn btn-ghost btn-sm" style={{ color: 'var(--red)' }} onClick={() => remove(c.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {modal === 'form' && (
        <Modal
          title={editing ? 'Edit Contact' : 'New Contact'}
          onClose={closeModal}
          footer={
            <>
              <button className="btn btn-outline" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Contact'}
              </button>
            </>
          }
        >
          <form className="form-grid" onSubmit={save}>
            <div className="form-row">
              <div className="input-group">
                <label className="input-label">First Name *</label>
                <input className="input" placeholder="Jane" value={form.first_name} onChange={set('first_name')} required />
              </div>
              <div className="input-group">
                <label className="input-label">Last Name *</label>
                <input className="input" placeholder="Doe" value={form.last_name} onChange={set('last_name')} required />
              </div>
            </div>
            <div className="form-row">
              <div className="input-group">
                <label className="input-label">Email</label>
                <input className="input" type="email" placeholder="jane@example.com" value={form.email} onChange={set('email')} />
              </div>
              <div className="input-group">
                <label className="input-label">Phone</label>
                <input className="input" placeholder="+1 555 000 0000" value={form.phone} onChange={set('phone')} />
              </div>
            </div>
            <div className="form-row">
              <div className="input-group">
                <label className="input-label">Job Title</label>
                <input className="input" placeholder="CEO" value={form.job_title} onChange={set('job_title')} />
              </div>
              <div className="input-group">
                <label className="input-label">Status</label>
                <select className="select" value={form.status} onChange={set('status')}>
                  {STATUS_CHOICES.map((s) => (
                    <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="input-group">
              <label className="input-label">Company</label>
              <select className="select" value={form.company} onChange={set('company')}>
                <option value="">— No company —</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Notes</label>
              <textarea className="input" placeholder="Any notes about this contact…" value={form.notes} onChange={set('notes')} />
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
