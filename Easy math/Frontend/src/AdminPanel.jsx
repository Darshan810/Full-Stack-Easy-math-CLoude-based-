import { useCallback, useEffect, useState } from 'react'
import { MathText } from './MathText'

export function AdminPanel({ apiBase, token }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedEntry, setSelectedEntry] = useState(null)
  const [busyId, setBusyId] = useState('')
  const [confirmTarget, setConfirmTarget] = useState(null)

  useEffect(() => {
    if (!selectedEntry && !confirmTarget) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (confirmTarget) setConfirmTarget(null)
        else setSelectedEntry(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedEntry, confirmTarget])

  async function handleConfirmDelete() {
    if (!confirmTarget) return
    const { type, id } = confirmTarget
    setBusyId(id)
    setError('')
    try {
      const endpoint = type === 'user' ? `/api/admin/users/${id}` : `/api/admin/problems/${id}`
      const response = await fetch(`${apiBase}${endpoint}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload.error || 'Delete failed.')

      setData((prev) => {
        if (!prev) return prev
        if (type === 'user') {
          const targetUser = prev.users.find((u) => u._id === id)
          const removedCount = targetUser?.problems?.length || 0
          return {
            ...prev,
            totalUsers: Math.max(0, prev.totalUsers - 1),
            totalProblems: Math.max(0, prev.totalProblems - removedCount),
            users: prev.users.filter((u) => u._id !== id),
          }
        }
        return {
          ...prev,
          totalProblems: Math.max(0, prev.totalProblems - 1),
          users: prev.users.map((u) => ({
            ...u,
            problems: u.problems.filter((p) => p._id !== id),
          })),
        }
      })

      if (type === 'problem' && selectedEntry?.problem?._id === id) {
        setSelectedEntry(null)
      }
      if (type === 'user' && selectedEntry?.user?._id === id) {
        setSelectedEntry(null)
      }
      setConfirmTarget(null)
    } catch (err) {
      setError(err.message || 'Could not delete record.')
    } finally {
      setBusyId('')
    }
  }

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
                  <div className="admin-user-actions">
                    <span className="mode-badge">{u.role === 'guest' ? `Guest (${u.guestCode || u.name})` : 'Gmail User'} · {u.problems.length} solved</span>
                    <button
                      type="button"
                      className="secondary-button admin-danger-btn"
                      disabled={busyId === u._id}
                      onClick={() => setConfirmTarget({
                        type: 'user',
                        id: u._id,
                        label: `${u.name} (${u.email}) and ${u.problems.length} solved problem(s)`,
                      })}
                    >
                      {busyId === u._id ? 'Deleting…' : 'Delete Account'}
                    </button>
                  </div>
                </div>
                {u.problems.length > 0 ? (
                  <ul className="admin-prob-list">
                    {u.problems.map((p) => (
                      <li key={p._id} onClick={() => setSelectedEntry({ user: u, problem: p })}>
                        <div className="admin-prob-main">
                          <span className="admin-prob-q">{p.problem}</span>
                          {p.finalAnswer && <span className="admin-prob-a">→ {p.finalAnswer}</span>}
                        </div>
                        <div className="admin-prob-actions">
                          <button
                            type="button"
                            className="secondary-button admin-prob-view-btn"
                            onClick={(event) => {
                              event.stopPropagation()
                              setSelectedEntry({ user: u, problem: p })
                            }}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            className="secondary-button admin-prob-view-btn admin-danger-btn"
                            disabled={busyId === p._id}
                            onClick={(event) => {
                              event.stopPropagation()
                              setConfirmTarget({
                                type: 'problem',
                                id: p._id,
                                label: p.problem.slice(0, 80),
                              })
                            }}
                          >
                            Delete
                          </button>
                        </div>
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

      {selectedEntry && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Solved Problem Details"
          onClick={() => setSelectedEntry(null)}
        >
          <div className="modal-card admin-modal-card" onClick={(event) => event.stopPropagation()}>
            <div className="popover-head">
              <div>
                <p className="eyebrow" style={{ marginBottom: '2px' }}>
                  {selectedEntry.user.name} · {selectedEntry.user.email}
                </p>
                <h3 style={{ margin: 0 }}>Stored Solution Record</h3>
              </div>
              <button
                type="button"
                className="secondary-button"
                onClick={() => setSelectedEntry(null)}
                aria-label="Close popup"
              >
                ✕ Close
              </button>
            </div>

            <div className="admin-modal-meta">
              <span className="mode-badge">{selectedEntry.problem.inputType || 'text'}</span>
              {selectedEntry.problem.status && <span className="mode-badge">{selectedEntry.problem.status}</span>}
              {selectedEntry.problem.method && <span className="mode-badge">{selectedEntry.problem.method}</span>}
              {selectedEntry.problem.createdAt && (
                <span className="muted-copy" style={{ marginLeft: 'auto', fontSize: '11.5px' }}>
                  {new Date(selectedEntry.problem.createdAt).toLocaleString()}
                </span>
              )}
            </div>

            <div className="admin-modal-body">
              <div className="admin-modal-section">
                <span className="field-label">Problem</span>
                <div className="admin-modal-box">
                  <MathText text={selectedEntry.problem.problem || selectedEntry.problem.originalInput} />
                </div>
              </div>

              {Array.isArray(selectedEntry.problem.steps) && selectedEntry.problem.steps.length > 0 && (
                <div className="admin-modal-section">
                  <span className="field-label">Steps ({selectedEntry.problem.steps.length})</span>
                  <ol className="admin-modal-steps">
                    {selectedEntry.problem.steps.map((step, idx) => (
                      <li key={idx}>
                        <MathText text={step} />
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              <div className="admin-modal-section">
                <span className="field-label">Final Answer</span>
                <div className="admin-modal-answer">
                  {selectedEntry.problem.finalAnswer ? (
                    <MathText text={selectedEntry.problem.finalAnswer} displayMath />
                  ) : (
                    <span className="muted-copy">No final answer stored.</span>
                  )}
                </div>
              </div>

              {selectedEntry.problem.verification && (
                <div className="admin-modal-section">
                  <span className="field-label">Verification & Metadata</span>
                  <div className="admin-modal-meta">
                    <span className="mode-badge">
                      Verify: {selectedEntry.problem.verification.status || 'not_run'}
                    </span>
                    {selectedEntry.problem.verification.cloudReview?.status && (
                      <span className="mode-badge">
                        Review: {selectedEntry.problem.verification.cloudReview.status}
                      </span>
                    )}
                    {selectedEntry.problem.model && (
                      <span className="mode-badge">{selectedEntry.problem.model}</span>
                    )}
                  </div>
                </div>
              )}

              <p className="muted-copy" style={{ margin: 0, fontSize: '11px' }}>
                MongoDB ID: {selectedEntry.problem._id}
              </p>
            </div>
          </div>
        </div>
      )}

      {confirmTarget && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Delete"
          onClick={() => !busyId && setConfirmTarget(null)}
        >
          <div className="modal-card admin-confirm-card" onClick={(event) => event.stopPropagation()}>
            <h3 style={{ margin: 0 }}>
              {confirmTarget.type === 'user' ? 'Delete Account?' : 'Delete Solved Problem?'}
            </h3>
            <p className="muted-copy" style={{ margin: 0 }}>
              This will permanently remove <strong>{confirmTarget.label}</strong> from MongoDB.
            </p>
            <div className="admin-confirm-actions">
              <button
                type="button"
                className="secondary-button"
                disabled={Boolean(busyId)}
                onClick={() => setConfirmTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="secondary-button admin-danger-btn"
                disabled={Boolean(busyId)}
                onClick={handleConfirmDelete}
              >
                {busyId ? 'Deleting…' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
