const { useState } = React;

const API_BASE = 'http://localhost:3000/api';

function LoginApp() {
    const [selectedRole, setSelectedRole] = useState("patient");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    // Role -> redirect mapping
    const REDIRECT = {
        patient: "patient.html",
        receptionist: "receptionist.html",
        doctor: "doctor.html"
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await fetch(`${API_BASE}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password, role: selectedRole })
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "Cannot find user.");
            } else {
                localStorage.setItem("clinicUser", JSON.stringify(data.user));
                localStorage.setItem("clinicToken", data.token); // Store JWT
                window.location.href = REDIRECT[data.user.role];
            }
        } catch (err) {
            setError("Server error. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="app-shell home-view">
            <nav className="top-nav">
                <span className="badge" style={{marginBottom: 0}}>Clinic System</span>
                <a href="register-clinic.html" className="btn-register-clinic">+ Register Your Clinic</a>
            </nav>

            <header className="hero fade-in-up">
              <h1>Clinic Token Management System</h1>
              <p>Login to access your personalized portal.</p>
            </header>

            <section className="card login-card fade-in-up delay-1">
                <h2>Welcome Back 👋</h2>

                <div className="role-selector">
                    {['patient', 'receptionist', 'doctor'].map(role => (
                        <button
                            key={role}
                            type="button"
                            className={`role-tab ${selectedRole === role ? 'active' : ''}`}
                            onClick={() => { setSelectedRole(role); setError(""); }}
                        >
                            {role.charAt(0).toUpperCase() + role.slice(1)}
                        </button>
                    ))}
                </div>

                <form onSubmit={handleSubmit} className="auth-form mt-6">
                    <label>
                        Email Address
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@domain.com"
                          required
                        />
                    </label>

                    <label>
                        Password
                        <input
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          required
                        />
                    </label>

                    {error && <p className="error-text slide-in-bottom">{error}</p>}

                    <button type="submit" className="btn-primary w-full" disabled={loading}>
                        {loading ? 'Signing in...' : 'Sign In'}
                    </button>

                    {selectedRole === 'patient' && (
                        <a href="signup.html" className="btn-signup-link">
                            Don't have an account? <strong>Sign Up as Patient</strong>
                        </a>
                    )}
                </form>
            </section>
        </main>
    );
}

ReactDOM.createRoot(document.getElementById("root")).render(<LoginApp />);
