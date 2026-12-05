import { useCallback, useEffect, useState } from 'react'

export function AdminPanel({ apiBase, token }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadOverview = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch(`${apiBase}/api/admin/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload.error || 'Failed to load admin overview.')
      setData(payload)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [apiBase, token])

  useEffect(() => {
    let active = true
    fetch(`${apiBase}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json().then((payload) => ({ ok: res.ok, payload })))
      .then(({ ok, payload }) => {
        if (!active) return
        if (!ok) throw new Error(payload.error || 'Failed to load admin overview.')
        setData(payload)
      })
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [apiBase, token])

  return (
    <section className="solution-card" aria-label="Admin Overview">
      <div className="popover-head" style={{ marginBottom: '14px' }}>
        <div>
          <p className="eyebrow">Master Admin</p>
          <h2 style={{ margin: 0 }}>All Users & Solved Problems</h2>
        </div>
        <button type="button" className="secondary-button" onClick={loadOverview} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {error && <div className="notice error-notice">{error}</div>}

      {data && (
        <>
          <div className="admin-stats-row">
            <div className="admin-stat-box">
              <span className="field-label">Total Accounts</span>
              <strong>{data.totalUsers}</strong>
            </div>
            <div className="admin-stat-box">
              <span className="field-label">Total Problems Solved</span>
              <strong>{data.totalProblems}</strong>
            </div>
          </div>

          <div className="admin-users-list">
            {data.users.map((u) => (
              <div key={u._id} className="admin-user-card">
                <div className="admin-user-head">
                  <div>
                    <strong>{u.name}</strong>
                    <span className="admin-user-email">{u.email}</span>
                  </div>
                  <span className="mode-badge">{u.role === 'guest' ? `Guest (${u.guestCode || u.name})` : 'Gmail User'} · {u.problems.length} solved</span>
                </div>
                {u.problems.length > 0 ? (
                  <ul className="admin-prob-list">
                    {u.problems.map((p) => (
                      <li key={p._id}>
                        <span className="admin-prob-q">{p.problem}</span>
                        {p.finalAnswer && <span className="admin-prob-a">→ {p.finalAnswer}</span>}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted-copy">No problems solved yet.</p>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
