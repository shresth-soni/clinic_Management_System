const { useState, useEffect } = React;

function DoctorApp() {
    const api = useClinicAPI();
    const [user, setUser] = useState(null);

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

    if (!user) return null;

    return (
        <main className="app-shell slide-in-right">
            <header className="dashboard-header">
                <div>
                   <h2 style={{color: "#8B5CF6"}}>Doctor Portal</h2>
                   <p className="subtitle">Logged in as: {user.email}</p>
                </div>
                <button className="btn-text" onClick={logout}>Logout 👋</button>
            </header>

            <div className="dashboard-grid">
              <section className="card doctor-card flex-col-center">
                 <h3>Consultation Status</h3>
                 {api.currentToken ? (
                     <div className="consultation-active zoom-in">
                        <div className="patient-avatar">👤</div>
                        <h4>{api.currentToken.name}</h4>
                        <p className="phone">📞 {api.currentToken.phone}</p>
                        <div className="problem-box">
                            <strong>Reason for Visit:</strong>
                            <p>{api.currentToken.problem}</p>
                        </div>
                        <button 
                            className="btn-complete w-full mt-4" 
                            onClick={api.completeConsultation}
                            disabled={api.loading}
                        >
                            ✅ Complete Consultation
                        </button>
                     </div>
                 ) : (
                     <div className="empty-state">
                         <div className="success-icon" style={{filter: 'grayscale(1)', opacity: 0.5}}>🩺</div>
                         <p>No active consultation.</p>
                         <p style={{fontSize: '0.85rem', marginTop: '0.5rem'}}>Wait for the receptionist to call the next patient.</p>
                     </div>
                 )}
              </section>

              <section className="queue-section">
                  <QueueDisplay queue={api.queue} currentToken={api.currentToken} />
              </section>
            </div>
        </main>
    );
}

ReactDOM.createRoot(document.getElementById("root")).render(<DoctorApp />);
