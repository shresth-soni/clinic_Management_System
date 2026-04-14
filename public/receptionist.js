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
        <main className="app-shell slide-in-left">
            <header className="dashboard-header">
                <div>
                   <h2 style={{color: "var(--secondary)"}}>Receptionist Portal</h2>
                   <p className="subtitle">Logged in as: {user.email}</p>
                </div>
                <div className="flex gap-4 items-center">
                    <div className="controls">
                        <button 
                          className="btn-call-next" 
                          onClick={api.callNext} 
                          disabled={api.queue.length === 0 || api.loading}
                        >
                          🔊 Call Next Patient
                        </button>
                    </div>
                    <button className="btn-text" style={{margin: 0, padding: 0}} onClick={logout}>Logout 👋</button>
                </div>
            </header>

            <div className="dashboard-grid">
              <section className="card pending-card">
                <div className="card-header">
                  <h3>Pending Requests</h3>
                  <span className="count-badge">{api.pendingRequests.length}</span>
                </div>
                
                <div className="list-container">
                  {api.pendingRequests.length === 0 ? (
                    <p className="empty-state">No pending requests at the moment.</p>
                  ) : (
                    api.pendingRequests.map(req => (
                      <div key={req.id} className="list-item fade-in-up">
                        <div className="item-details">
                          <h4>{req.name}</h4>
                          <p className="phone">📞 {req.phone}</p>
                          <p className="problem">{req.problem}</p>
                        </div>
                        <button 
                          className="btn-approve" 
                          onClick={() => api.approveToken(req.id)}
                          disabled={api.loading}
                        >
                          Approve
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className="queue-section">
                  <QueueDisplay queue={api.queue} currentToken={api.currentToken} />
              </section>
            </div>
        </main>
    );
}

ReactDOM.createRoot(document.getElementById("root")).render(<ReceptionistApp />);
