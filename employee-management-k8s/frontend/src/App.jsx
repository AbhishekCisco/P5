import { useEffect, useState } from "react";

const emptyForm = { name: "", email: "", department: "", salary: "" };

async function request(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      message = body.detail ?? message;
    } catch {
      message = response.statusText || message;
    }
    throw new Error(message);
  }
  return response.status === 204 ? null : response.json();
}

function App() {
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadEmployees() {
    try {
      setEmployees(await request("/employees"));
      setError("");
    } catch (loadError) {
      setError(`Could not load employees: ${loadError.message}`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEmployees();
  }, []);

  function handleChange(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditId(null);
  }

  async function saveEmployee(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await request(editId ? `/employees/${editId}` : "/employees", {
        method: editId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, salary: Number(form.salary) }),
      });
      setNotice(editId ? "Employee updated." : "Employee added.");
      resetForm();
      await loadEmployees();
    } catch (saveError) {
      setError(`Could not save employee: ${saveError.message}`);
    } finally {
      setSaving(false);
    }
  }

  function editEmployee(employee) {
    setForm({
      name: employee.name,
      email: employee.email,
      department: employee.department,
      salary: employee.salary,
    });
    setEditId(employee.id);
    setNotice("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteEmployee(employee) {
    if (!window.confirm(`Delete ${employee.name} from the directory?`)) return;
    setError("");
    setNotice("");
    try {
      await request(`/employees/${employee.id}`, { method: "DELETE" });
      if (editId === employee.id) resetForm();
      setNotice(`${employee.name} was removed.`);
      await loadEmployees();
    } catch (deleteError) {
      setError(`Could not delete employee: ${deleteError.message}`);
    }
  }

  const departments = new Set(employees.map((employee) => employee.department));

  return (
    <main className="shell">
      <header className="topbar">
        <a className="wordmark" href="/" aria-label="Fieldnotes home">
          <span className="wordmark-mark">F</span>
          <span>FIELDNOTES<span className="wordmark-light"> / PEOPLE</span></span>
        </a>
        <span className="system-status"><span /> LOCAL WORKSPACE</span>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <div>
          <p className="eyebrow">PEOPLE OPERATIONS <span>—</span> DIRECTORY</p>
          <h1 id="page-title">The people<br />behind the work.</h1>
          <p className="intro-copy">A clear view of your team, one record at a time.</p>
        </div>
        <div className="intro-stamp" aria-hidden="true">
          <span>TEAM<br />REGISTER</span>
          <strong>01</strong>
          <span>INTERNAL<br />RECORDS</span>
        </div>
      </section>

      <section className="metrics" aria-label="Directory summary">
        <div><span className="metric-label">PEOPLE</span><strong>{employees.length.toString().padStart(2, "0")}</strong></div>
        <div><span className="metric-label">DEPARTMENTS</span><strong>{departments.size.toString().padStart(2, "0")}</strong></div>
        <div><span className="metric-label">DIRECTORY STATUS</span><strong className="status-value">{loading ? "SYNCING" : error ? "ATTENTION" : "CONNECTED"}</strong></div>
      </section>

      <div className="workspace">
        <section className="form-panel" aria-labelledby="form-title">
          <div className="section-heading">
            <div><p className="eyebrow">RECORD ENTRY <span>01</span></p><h2 id="form-title">{editId ? "Edit employee" : "Add someone"}</h2></div>
            <span className="heading-rule" />
          </div>
          <form onSubmit={saveEmployee}>
            <label>
              <span>FULL NAME</span>
              <input name="name" value={form.name} onChange={handleChange} placeholder="e.g. Jordan Lee" maxLength="100" required />
            </label>
            <label>
              <span>WORK EMAIL</span>
              <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="jordan@company.com" maxLength="150" required />
            </label>
            <div className="field-row">
              <label>
                <span>DEPARTMENT</span>
                <input name="department" value={form.department} onChange={handleChange} placeholder="Engineering" maxLength="100" required />
              </label>
              <label>
                <span>ANNUAL SALARY</span>
                <div className="salary-input"><span>$</span><input name="salary" type="number" min="0.01" step="0.01" value={form.salary} onChange={handleChange} placeholder="75,000" required /></div>
              </label>
            </div>
            {error && <p className="feedback error" role="alert">{error}</p>}
            {notice && <p className="feedback success" role="status">{notice}</p>}
            <div className="form-actions">
              <button className="primary-button" type="submit" disabled={saving}>
                <span>{saving ? "SAVING..." : editId ? "SAVE CHANGES" : "ADD TO DIRECTORY"}</span><span aria-hidden="true">↗</span>
              </button>
              {editId && <button className="text-button" type="button" onClick={resetForm}>CANCEL EDIT</button>}
            </div>
          </form>
          <p className="form-footnote"><span aria-hidden="true">✳</span> Changes are saved to the local employee database.</p>
        </section>

        <section className="directory" aria-labelledby="directory-title">
          <div className="section-heading directory-heading">
            <div><p className="eyebrow">CURRENT ROSTER <span>02</span></p><h2 id="directory-title">Team directory</h2></div>
            <span className="record-count">{employees.length} {employees.length === 1 ? "RECORD" : "RECORDS"}</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>PERSON</th><th>DEPARTMENT</th><th>ANNUAL SALARY</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {loading && <tr><td className="table-message" colSpan="4">Connecting to the directory…</td></tr>}
                {!loading && !error && employees.length === 0 && <tr><td className="table-message" colSpan="4">No people yet. Add the first record using the form.</td></tr>}
                {!loading && employees.map((employee, index) => (
                  <tr key={employee.id}>
                    <td><div className="person-cell"><span className={`avatar avatar-${index % 4}`}>{employee.name.trim().charAt(0).toUpperCase()}</span><span><strong>{employee.name}</strong><small>{employee.email}</small></span></div></td>
                    <td><span className="department-cell">{employee.department}</span></td>
                    <td className="salary-cell">{new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(employee.salary)}</td>
                    <td><div className="row-actions"><button type="button" title={`Edit ${employee.name}`} aria-label={`Edit ${employee.name}`} onClick={() => editEmployee(employee)}>EDIT</button><button type="button" className="delete-action" title={`Delete ${employee.name}`} aria-label={`Delete ${employee.name}`} onClick={() => deleteEmployee(employee)}>REMOVE</button></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <footer className="directory-foot"><span>EMPLOYEE RECORDS</span><span>ORDERED BY ID <span aria-hidden="true">↗</span></span></footer>
        </section>
      </div>

      <footer className="page-footer"><span>FIELDNOTES PEOPLE DIRECTORY</span><span>LOCAL DEVELOPMENT ENVIRONMENT <i /></span></footer>
    </main>
  );
}

export default App;