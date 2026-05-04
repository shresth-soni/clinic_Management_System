const { useState, useEffect } = React;

function DoctorApp() {
    const api = useClinicAPI();
    const [user, setUser] = useState(null);
    const [notes, setNotes] = useState("");

    useEffect(() => {
        const stored = localStorage.getItem("clinicUser");
        if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed.role !== 'doctor') {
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

    const handleComplete = () => {
        api.completeConsultation(notes);
        setNotes("");
    }

    if (!user) return null;

    return (
        <div className="app-container">
            <nav className="navbar">
                <span className="logo">ClinicCare Doctor Portal</span>
                <div style={{display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)'}}>
                    <span style={{fontSize: '0.875rem', color: 'var(--color-text-muted)'}}>{user.name}</span>
                    <button className="btn-secondary" onClick={logout}>Logout</button>
                </div>
            </nav>

            <main className="main-content">
                <div className="page-header">
                    <div>
                        <h1 className="page-title">Doctor Dashboard</h1>
                        <p className="page-subtitle">Manage your active consultations</p>
                    </div>
                </div>

                <div className="dashboard-grid">
                  <div className="card">
                     <h3 className="card-title">Consultation Status</h3>
                     {api.currentToken ? (
                         <div style={{marginTop: 'var(--spacing-4)'}}>
                            <div className="item-title" style={{fontSize: '1.25rem', marginBottom: 'var(--spacing-2)'}}>{api.currentToken.name}</div>
                            <div className="item-subtitle" style={{marginBottom: 'var(--spacing-4)'}}>📞 {api.currentToken.phone}</div>
                            
                            <div className="form-group" style={{background: 'var(--color-bg-secondary)', padding: 'var(--spacing-3)', borderRadius: 'var(--border-radius)', marginBottom: 'var(--spacing-4)'}}>
                                <label style={{color: 'var(--color-text-muted)'}}>Reason for Visit</label>
                                <p style={{marginTop: 'var(--spacing-1)'}}>{api.currentToken.problem}</p>
                            </div>
                            
                            <div className="form-group">
                                <label>Doctor's Notes (Optional)</label>
                                <textarea 
                                    value={notes} 
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Diagnosis, Prescriptions, Follow-up..."
                                    rows={4}
                                />
                            </div>
                            
                            <button 
                                className="btn-primary" 
                                style={{width: '100%', marginTop: 'var(--spacing-2)'}}
                                onClick={handleComplete}
                                disabled={api.loading}
                            >
                                Complete Consultation
                            </button>
                         </div>
                     ) : (
                         <div className="empty-state">
                             <div style={{fontSize: '2rem', marginBottom: 'var(--spacing-2)'}}>🩺</div>
                             <div>No active consultation.</div>
                             <div style={{fontSize: '0.875rem', marginTop: 'var(--spacing-1)'}}>Wait for the receptionist to call the next patient.</div>
                         </div>
                     )}
                  </div>

                  <div className="card">
                      <QueueDisplay queue={api.queue} currentToken={api.currentToken} />
                  </div>
                </div>
            </main>
        </div>
    );
}

ReactDOM.createRoot(document.getElementById("root")).render(<DoctorApp />);