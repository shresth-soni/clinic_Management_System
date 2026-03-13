const { useState } = React;

const API_BASE = 'http://localhost:3000/api';

function RegisterClinicApp() {
    // Clinic details
    const [clinicName, setClinicName] = useState("");
    const [address, setAddress] = useState("");
    const [phone, setPhone] = useState("");
    const [doctorName, setDoctorName] = useState("");

    // Admin (Receptionist) account
    const [adminName, setAdminName] = useState("");
    const [adminEmail, setAdminEmail] = useState("");
    const [adminPassword, setAdminPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (adminPassword !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }
        if (adminPassword.length < 4) {
            setError("Password must be at least 4 characters.");
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(`${API_BASE}/register-clinic`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ clinicName, address, phone, doctorName, adminName, adminEmail, adminPassword })
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "Registration failed.");
            } else {
                setSuccess(data);
                setTimeout(() => { window.location.href = 'index.html'; }, 3000);
            }
        } catch (err) {
            setError("Server error. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="app-shell register-view">
            <nav className="top-nav">
                <span className="badge" style={{marginBottom: 0}}>Clinic System</span>
                <a href="index.html" className="btn-register-clinic" style={{background: 'white', color: 'var(--primary)', border: '2px solid var(--primary)'}}>← Back to Login</a>
            </nav>

            <header className="hero fade-in-up" style={{textAlign: 'left', marginBottom: '2rem'}}>
                <p className="badge">For Clinics</p>
                <h1>Register Your Clinic 🏥</h1>
                <p>Set up your clinic's token management system in minutes.</p>
            </header>

            <section className="card clinic-reg-card fade-in-up delay-1">
                {success ? (
                    <div className="success-message">
                        <div className="success-icon">🏥</div>
                        <h3>Clinic Registered Successfully!</h3>
                        <p><strong>{success.clinic.name}</strong> is now live on the system.</p>
                        <p style={{marginTop: '0.5rem', fontSize: '0.9rem', color: 'var(--text-muted)'}}>
                            Your receptionist account: <strong>{success.admin.email}</strong><br/>
                            Redirecting to login...
                        </p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="clinic-form">
                        <div className="form-section">
                            <h3 className="section-title">🏥 Clinic Details</h3>
                            <div className="form-grid-2">
                                <label>
                                    Clinic Name *
                                    <input type="text" value={clinicName} onChange={e => setClinicName(e.target.value)} placeholder="e.g. City Wellness Clinic" required />
                                </label>
                                <label>
                                    Contact Phone *
                                    <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="e.g. 9876543210" required />
                                </label>
                                <label className="span-2">
                                    Clinic Address *
                                    <input type="text" value={address} onChange={e => setAddress(e.target.value)} placeholder="e.g. 12, MG Road, Indore" required />
                                </label>
                                <label className="span-2">
                                    Doctor's Name *
                                    <input type="text" value={doctorName} onChange={e => setDoctorName(e.target.value)} placeholder="e.g. Dr. Raj Kumar" required />
                                </label>
                            </div>
                        </div>

                        <div className="form-section">
                            <h3 className="section-title">👤 Receptionist Account</h3>
                            <p className="section-desc">This will be the admin login for your clinic's receptionist.</p>
                            <div className="form-grid-2">
                                <label>
                                    Receptionist Name *
                                    <input type="text" value={adminName} onChange={e => setAdminName(e.target.value)} placeholder="e.g. Priya Sharma" required />
                                </label>
                                <label>
                                    Email Address *
                                    <input type="email" value={adminEmail} onChange={e => setAdminEmail(e.target.value)} placeholder="name@domain.com" required />
                                </label>
                                <label>
                                    Password *
                                    <input type="password" value={adminPassword} onChange={e => setAdminPassword(e.target.value)} placeholder="Choose a password" required />
                                </label>
                                <label>
                                    Confirm Password *
                                    <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Re-enter password" required />
                                </label>
                            </div>
                        </div>

                        {error && <p className="error-text slide-in-bottom">{error}</p>}

                        <button type="submit" className="btn-primary w-full" style={{marginTop: '0.5rem'}} disabled={loading}>
                            {loading ? 'Registering Clinic...' : '🏥 Register Clinic'}
                        </button>
                    </form>
                )}
            </section>
        </main>
    );
}

ReactDOM.createRoot(document.getElementById("root")).render(<RegisterClinicApp />);
