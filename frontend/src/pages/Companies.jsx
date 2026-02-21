import { useEffect, useState, useCallback } from 'react'
import { companiesAPI } from '../services/api'
import Modal from '../components/Modal'

const EMPTY_FORM = {
  name: '', industry: '', website: '', phone: '', email: '', address: '', notes: '',
}

export default function Companies() {
  const [companies, setCompanies] = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [modal, setModal]         = useState(false)
  const [editing, setEditing]     = useState(null)
  const [form, setForm]           = useState(EMPTY_FORM)
  const [saving, setSaving]       = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    const params = search ? { search } : {}
    companiesAPI.list(params)
      .then(({ data }) => setCompanies(data.results ?? data))
      .finally(() => setLoading(false))
  }, [search])

  useEffect(() => { load() }, [load])

  const openAdd = () => { setForm(EMPTY_FORM); setEditing(null); setModal(true) }
  const openEdit = (c) => { setEditing(c); setForm({ ...EMPTY_FORM, ...c }); setModal(true) }
  const closeModal = () => { setModal(false); setEditing(null) }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) await companiesAPI.update(editing.id, form)
      else          await companiesAPI.create(form)
      closeModal(); load()
    } finally { setSaving(false) }
  }

  const remove = async (id) => {
    if (!confirm('Delete this company?')) return
    await companiesAPI.delete(id); load()
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Companies</h1>
          <p className="page-subtitle">{companies.length} compan{companies.length !== 1 ? 'ies' : 'y'}</p>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Company
        </button>
      </div>

      <div className="toolbar">
        <div className="search-wrap" style={{ maxWidth: 300, width: '100%' }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input className="input" placeholder="Search companies…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <div className="loader-wrap"><div className="spinner" /></div>
      ) : companies.length === 0 ? (
        <div className="table-wrap">
          <div className="empty-state">
            <svg className="empty-icon" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="4" y="2" width="16" height="20" rx="2" ry="2"/>
              <path d="M9 22V12h6v10"/><path d="M8 7h.01M12 7h.01M16 7h.01M8 11h.01M12 11h.01M16 11h.01"/>
            </svg>
            <p className="empty-title">No companies yet</p>
            <p className="empty-sub">Add companies to track accounts and their contacts.</p>
            <button className="btn btn-primary btn-sm" style={{ marginTop: 16 }} onClick={openAdd}>Add Company</button>
          </div>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Industry</th><th>Email</th><th>Phone</th><th>Contacts</th><th>Deals</th><th></th></tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="avatar" style={{ width: 30, height: 30, fontSize: 11, borderRadius: 6, background: 'var(--primary-bg)', color: 'var(--primary)' }}>
                        {c.name?.[0]?.toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 500 }}>{c.name}</span>
                    </div>
                  </td>
                  <td className="td-muted">{c.industry || '—'}</td>
                  <td className="td-muted">{c.email || '—'}</td>
                  <td className="td-muted">{c.phone || '—'}</td>
                  <td><span className="badge badge-blue">{c.contact_count}</span></td>
                  <td><span className="badge badge-purple">{c.deal_count}</span></td>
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

      {modal && (
        <Modal
          title={editing ? 'Edit Company' : 'New Company'}
          onClose={closeModal}
          footer={
            <>
              <button className="btn btn-outline" onClick={closeModal}>Cancel</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Company'}
              </button>
            </>
          }
        >
          <form className="form-grid" onSubmit={save}>
            <div className="input-group">
              <label className="input-label">Company Name *</label>
              <input className="input" placeholder="Acme Corp" value={form.name} onChange={set('name')} required />
            </div>
            <div className="form-row">
              <div className="input-group">
                <label className="input-label">Industry</label>
                <input className="input" placeholder="Technology" value={form.industry} onChange={set('industry')} />
              </div>
              <div className="input-group">
                <label className="input-label">Website</label>
                <input className="input" placeholder="https://acme.com" value={form.website} onChange={set('website')} />
              </div>
            </div>
            <div className="form-row">
              <div className="input-group">
                <label className="input-label">Email</label>
                <input className="input" type="email" placeholder="info@acme.com" value={form.email} onChange={set('email')} />
              </div>
              <div className="input-group">
                <label className="input-label">Phone</label>
                <input className="input" placeholder="+1 555 000 0000" value={form.phone} onChange={set('phone')} />
              </div>
            </div>
            <div className="input-group">
              <label className="input-label">Address</label>
              <input className="input" placeholder="123 Main St, City" value={form.address} onChange={set('address')} />
            </div>
            <div className="input-group">
              <label className="input-label">Notes</label>
              <textarea className="input" placeholder="Notes about this company…" value={form.notes} onChange={set('notes')} />
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
