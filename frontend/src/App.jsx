import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  ChevronRight,
  Mail,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_URL || '/api'
const avatarColors = ['clay', 'forest', 'blue', 'gold']

async function requestEmployees(path = '/employees', options) {
  const response = await fetch(`${API_BASE}${path}`, options)
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    const validationMessage = body.detail?.[0]?.msg
    throw new Error(validationMessage || body.detail || (response.status === 404 ? 'Employee not found.' : 'Could not reach the employee service.'))
  }
  return response.status === 204 ? null : response.json()
}

function App() {
  const [employees, setEmployees] = useState([])
  const [selected, setSelected] = useState(null)
  const [query, setQuery] = useState('')
  const [listLoading, setListLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [showAddEmployee, setShowAddEmployee] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    requestEmployees()
      .then((data) => {
        if (active) {
          setEmployees(data)
          setError('')
        }
      })
      .catch((requestError) => active && setError(requestError.message))
      .finally(() => active && setListLoading(false))

    return () => {
      active = false
    }
  }, [])

  async function selectEmployee(employee) {
    setDetailLoading(true)
    setSelected(employee)
    setError('')

    try {
      const detail = await requestEmployees(`/employees/${employee.id}`)
      setSelected(detail)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setDetailLoading(false)
    }
  }

  async function addEmployee(formValues) {
    const employee = await requestEmployees('/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formValues),
    })
    setEmployees((current) => [...current, employee])
    setSelected(employee)
    setShowAddEmployee(false)
    setError('')
  }

  const filteredEmployees = employees.filter((employee) => {
    const searchable = `${employee.name} ${employee.role} ${employee.department}`.toLowerCase()
    return searchable.includes(query.trim().toLowerCase())
  })

  const departments = new Set(employees.map((employee) => employee.department))

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-mark" aria-hidden="true">N</div>
        <div className="brand-copy">
          <strong>Northstar</strong>
          <span>People operations</span>
        </div>
        <nav aria-label="Primary navigation">
          <a className="nav-item active" href="#directory">
            <Users size={18} />
            Directory
          </a>
        </nav>
        <div className="sidebar-footer">
          <span>Workspace</span>
          <strong>Acme & Co.</strong>
        </div>
      </aside>

      <main className="main-content" id="directory">
        <header className="page-header">
          <div>
            <p className="eyebrow">People / Directory</p>
            <h1>Employee directory</h1>
            <p className="page-subtitle">Find the people, roles, and teams moving Northstar forward.</p>
          </div>
          <div className="header-actions">
            <div className="team-count"><Users size={17} /> {employees.length} people</div>
            <button className="primary-button" onClick={() => setShowAddEmployee(true)}>
              <Plus size={17} /> Add employee
            </button>
          </div>
        </header>

        <section className="summary-strip" aria-label="Directory summary">
          <div><strong>{employees.length}</strong><span>Employees</span></div>
          <div><strong>{departments.size}</strong><span>Departments</span></div>
          <div><strong>100%</strong><span>Profiles available</span></div>
        </section>

        <section className="directory-panel">
          <div className="roster-column">
            <div className="roster-toolbar">
              <div className="search-field">
                <Search size={18} aria-hidden="true" />
                <input
                  aria-label="Search employees"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search name, role, or team"
                />
                {query && (
                  <button className="icon-button" onClick={() => setQuery('')} aria-label="Clear search">
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>

            {error && !selected && (
              <div className="error-message" role="alert"><AlertCircle size={18} /> {error}</div>
            )}

            <div className="list-heading">
              <span>Team member</span>
              <span>{filteredEmployees.length} results</span>
            </div>

            <div className="employee-list" aria-live="polite">
              {listLoading ? (
                <LoadingRows />
              ) : filteredEmployees.length ? (
                filteredEmployees.map((employee) => (
                  <button
                    className={`employee-row ${selected?.id === employee.id ? 'selected' : ''}`}
                    key={employee.id}
                    onClick={() => selectEmployee(employee)}
                  >
                    <Avatar employee={employee} />
                    <span className="employee-copy">
                      <strong>{employee.name}</strong>
                      <span>{employee.role}</span>
                    </span>
                    <span className={`department department-${employee.id % 3}`}>{employee.department}</span>
                    <ChevronRight className="row-arrow" size={18} />
                  </button>
                ))
              ) : (
                <div className="empty-state">
                  <Search size={24} />
                  <strong>No employees found</strong>
                  <span>Try a different name, role, or team.</span>
                </div>
              )}
            </div>
          </div>

          <aside className={`detail-column ${selected ? 'has-selection' : ''}`} aria-live="polite">
            {selected ? (
              <EmployeeDetail
                employee={selected}
                loading={detailLoading}
                error={error}
                onClose={() => {
                  setSelected(null)
                  setError('')
                }}
              />
            ) : (
              <div className="detail-placeholder">
                <div className="placeholder-icon"><Users size={28} /></div>
                <h2>Select a team member</h2>
                <p>Choose someone from the directory to view their profile.</p>
              </div>
            )}
          </aside>
        </section>
      </main>

      {showAddEmployee && (
        <AddEmployeeModal
          onClose={() => setShowAddEmployee(false)}
          onSubmit={addEmployee}
        />
      )}
    </div>
  )
}

function AddEmployeeModal({ onClose, onSubmit }) {
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [formValues, setFormValues] = useState({
    name: '',
    email: '',
    role: '',
    department: '',
  })

  function updateField(event) {
    setFormValues((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSubmitting(true)
    setFormError('')

    try {
      await onSubmit(formValues)
    } catch (requestError) {
      setFormError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="employee-modal" role="dialog" aria-modal="true" aria-labelledby="add-employee-title">
        <div className="modal-header">
          <div>
            <p className="eyebrow">People / Directory</p>
            <h2 id="add-employee-title">Add employee</h2>
            <p>Create a new employee profile for the team directory.</p>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close add employee form">
            <X size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <label>
              Full name
              <input name="name" value={formValues.name} onChange={updateField} minLength="2" required autoFocus placeholder="e.g. Jordan Lee" />
            </label>
            <label>
              Email address
              <input name="email" type="email" value={formValues.email} onChange={updateField} required placeholder="jordan.lee@example.com" />
            </label>
            <label>
              Position
              <input name="role" value={formValues.role} onChange={updateField} minLength="2" required placeholder="e.g. Product Manager" />
            </label>
            <label>
              Department
              <input name="department" value={formValues.department} onChange={updateField} minLength="2" required placeholder="e.g. Product" />
            </label>
          </div>
          {formError && <div className="error-message" role="alert"><AlertCircle size={18} /> {formError}</div>}
          <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onClose} disabled={submitting}>Cancel</button>
            <button type="submit" className="primary-button" disabled={submitting}>
              <Plus size={17} /> {submitting ? 'Adding...' : 'Add employee'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function Avatar({ employee, large = false }) {
  const initials = employee.name.split(' ').map((part) => part[0]).join('').slice(0, 2)
  return (
    <span className={`avatar ${avatarColors[(employee.id - 1) % avatarColors.length]} ${large ? 'large' : ''}`}>
      {initials}
    </span>
  )
}

function EmployeeDetail({ employee, loading, error, onClose }) {
  return (
    <div className={`detail-content ${loading ? 'is-loading' : ''}`}>
      <button className="icon-button detail-close" onClick={onClose} aria-label="Close employee details">
        <X size={18} />
      </button>
      <div className="detail-identity">
        <Avatar employee={employee} large />
        <span className="availability"><i /> Available</span>
        <h2>{employee.name}</h2>
        <p>{employee.role}</p>
      </div>
      <div className="detail-fields">
        <div className="detail-field">
          <Mail size={17} />
          <span><small>Email address</small><a href={`mailto:${employee.email}`}>{employee.email}</a></span>
          <ArrowUpRight size={15} />
        </div>
        <div className="detail-field">
          <Building2 size={17} />
          <span><small>Department</small><strong>{employee.department}</strong></span>
        </div>
        <div className="detail-field">
          <BriefcaseBusiness size={17} />
          <span><small>Position</small><strong>{employee.role}</strong></span>
        </div>
      </div>
      {error && <div className="error-message" role="alert"><AlertCircle size={18} /> {error}</div>}
      <div className="detail-meta">Employee ID <strong>NS-{String(employee.id).padStart(4, '0')}</strong></div>
    </div>
  )
}

function LoadingRows() {
  return Array.from({ length: 4 }, (_, index) => (
    <div className="employee-row skeleton" key={index} aria-hidden="true">
      <span className="avatar" />
      <span className="employee-copy"><i /><i /></span>
    </div>
  ))
}

export default App
