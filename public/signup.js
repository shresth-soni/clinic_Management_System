const { useState } = React;

const API_BASE = 'http://localhost:3000/api';

function SignUpApp() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }
        if (password.length < 4) {
            setError("Password must be at least 4 characters.");
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(`${API_BASE}/register-patient`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password, phone })
            });
            const data = await res.json();

            if (!res.ok) {
                setError(data.error || "Registration failed.");
            } else {
                setSuccess(true);
                // Auto-redirect after 2 seconds
                setTimeout(() => { window.location.href = 'index.html'; }, 2000);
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
                <h1>Create Patient Account</h1>
                <p>Sign up to book your clinic tokens online.</p>
            </header>

            <section className="card login-card fade-in-up delay-1">
                {success ? (
                    <div className="success-message">
                        <div className="success-icon">✅</div>
                        <h3>Account Created!</h3>
                        <p>Redirecting you to login...</p>
                    </div>
                ) : (
                    <>
                        <h2>Patient Sign Up</h2>
                        <form onSubmit={handleSubmit} className="auth-form mt-6">
                            <label>
                                Full Name
                                <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Ayush Sharma" required />
                            </label>
                            <label>
                                Email Address
                                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@domain.com" required />
                            </label>
                            <label>
                                Phone Number
                                <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="e.g. 9876543210" required />
                            </label>
                            <label>
                                Password
                                <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Choose a password" required />
                            </label>
                            <label>
                                Confirm Password
                                <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Re-enter password" required />
                            </label>

                            {error && <p className="error-text slide-in-bottom">{error}</p>}

                            <button type="submit" className="btn-primary w-full" disabled={loading}>
                                {loading ? 'Creating Account...' : 'Create Account'}
                            </button>

                            <a href="index.html" className="btn-signup-link">
                                Already have an account? <strong>Sign In</strong>
                            </a>
                        </form>
                    </>
                )}
            </section>
        </main>
    );
}

ReactDOM.createRoot(document.getElementById("root")).render(<SignUpApp />);
