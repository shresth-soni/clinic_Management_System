const { useState, useEffect } = React;

function PatientApp() {
    const api = useClinicAPI();
    
    const [user, setUser] = useState(null);
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [problem, setProblem] = useState("");
    const [submitted, setSubmitted] = useState(false);

    useEffect(() => {
        const stored = localStorage.getItem("clinicUser");
        if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed.role !== 'patient') {
                 window.location.href = "index.html"; // Invalid access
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

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name || !phone || !problem) return;
        
        await api.requestToken({ name, phone, problem, requester: user.email });
        setSubmitted(true);
        
        setName("");
        setPhone("");
        setProblem("");
    };

    if (!user) return null;

    return (
        <main className="app-shell slide-in-right">
            <header className="dashboard-header">
                <div>
                   <h2 style={{color: "var(--primary)"}}>Patient Portal</h2>
                   <p className="subtitle">Logged in as: {user.email}</p>
                </div>
                <button className="btn-text" onClick={logout}>Logout 👋</button>
            </header>
            
            <div className="dashboard-grid patient-grid">
              <section className="card form-card">
                <h2>Request Token</h2>
                <p className="subtitle">Fill the details to get your token.</p>
                
                {submitted ? (
                  <div className="success-message fade-in">
                    <div className="success-icon">✅</div>
                    <h3>Request Submitted!</h3>
                    <p>The receptionist will review and approve your token shortly.</p>
                    <button className="btn-secondary mt-4" onClick={() => setSubmitted(false)}>Book Another</button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="booking-form">
                    <label>
                      Patient Name
                      <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. John Doe" required />
                    </label>
                    
                    <label>
                      Phone Number
                      <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="e.g. 9876543210" required />
                    </label>

                    <label>
                      Problem / Reason for Visit
                      <textarea value={problem} onChange={e => setProblem(e.target.value)} placeholder="Briefly describe your issue..." rows={3} required></textarea>
                    </label>
                    
                    <button type="submit" className="btn-primary w-full" disabled={api.loading}>
                        {api.loading ? 'Submitting...' : 'Submit Request'}
                    </button>
                  </form>
                )}
              </section>

              <section className="queue-section">
                  <QueueDisplay queue={api.queue} currentToken={api.currentToken} />
              </section>
            </div>
        </main>
    );
}

ReactDOM.createRoot(document.getElementById("root")).render(<PatientApp />);
