const { useState, useEffect } = React;

function ReceptionistApp() {
    const api = useClinicAPI();
    const [user, setUser] = useState(null);

    useEffect(() => {
        const stored = localStorage.getItem("clinicUser");
        if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed.role !== 'receptionist') {
                 window.location.href = "index.html"; 
            }
            setUser(parsed);
        } else {
            window.location.href = "index.html";
        }
    }, []);

    const logout = () => {
        localStorage.removeItem("clinicUser");
        localStorage.removeItem("clinicToken");
        window.location.href = "index.html";
    };

    if (!user) return null;

    return (
        <div className="app-container">
            <nav className="navbar">
                <span className="logo">ClinicCare Receptionist Portal</span>
                <div style={{display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)'}}>
                    <span style={{fontSize: '0.875rem', color: 'var(--color-text-muted)'}}>{user.name}</span>
                    <button className="btn-secondary" style={{ width: 'auto', padding: '0.4rem 1rem' }} onClick={logout}>Logout</button>
                </div>
            </nav>

            <main className="main-content">
                <div className="page-header">
                    <div>
                        <h1 className="page-title">Receptionist Dashboard</h1>
                        <p className="page-title" style={{fontSize: '1rem', color: 'var(--color-text-muted)'}}>Manage tokens and requests</p>
                    </div>
                    <div style={{display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)'}}>
                        <button 
                          className="btn-primary" 
                          onClick={api.callNext} 
                          disabled={api.queue.length === 0 || api.loading}
                          style={{ width: 'auto', padding: '0.75rem 1.5rem' }}
                        >
                          Call Next Patient
                        </button>
                    </div>
                </div>

                <div className="dashboard-grid">
                  <div className="card">
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-4)'}}>
                      <h3 className="card-title" style={{margin: 0}}>Pending Requests</h3>
                      <span style={{background: 'var(--color-primary)', color: 'white', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.875rem'}}>{api.pendingRequests.length}</span>
                    </div>
                    
                    <div style={{display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)'}}>
                      {api.pendingRequests.length === 0 ? (
                        <div className="empty-state">No pending requests at the moment.</div>
                      ) : (
                        api.pendingRequests.map(req => (
                          <div key={req.id} className="list-item" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid var(--color-border)', borderRadius: 'var(--border-radius)', padding: 'var(--spacing-3)'}}>
                            <div className="item-info">
                              <h4 className="item-title">{req.name}</h4>
                              <p className="item-subtitle">📞 {req.phone}</p>
                              <p className="item-subtitle" style={{marginTop: 'var(--spacing-1)'}}><strong>Reason:</strong> {req.problem}</p>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)' }}>
                              <button 
                                className="btn-primary" 
                                onClick={() => api.approveToken(req.id)}
                                disabled={api.loading}
                                style={{ width: 'auto', padding: '0.25rem 1rem', minWidth: '100px' }}
                              >
                                Approve
                              </button>
                              <button 
                                className="btn-secondary" 
                                onClick={() => api.rejectToken(req.id)}
                                disabled={api.loading}
                                style={{color: 'var(--color-error)', width: 'auto', padding: '0.25rem 1rem', minWidth: '100px'}}
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  <div>
                      <QueueDisplay queue={api.queue} currentToken={api.currentToken} />
                  </div>
                </div>
            </main>
        </div>
    );
}

ReactDOM.createRoot(document.getElementById("root")).render(<ReceptionistApp />);
