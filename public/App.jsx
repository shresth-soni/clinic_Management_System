const { useState, useEffect } = React;

const App = () => {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('clinicUser');
    return saved ? JSON.parse(saved) : null;
  });
  const [pendingRequests, setPendingRequests] = useState([]);
  const [queue, setQueue] = useState([]);
  const [currentToken, setCurrentToken] = useState(null);
  const [tokenCounter, setTokenCounter] = useState(1);

  const handleLogin = async (email, password, role) => {
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role })
      });
      const data = await res.json();
      
      if (res.ok) {
        localStorage.setItem('clinicToken', data.token);
        localStorage.setItem('clinicUser', JSON.stringify(data.user));
        setCurrentUser(data.user);
        return true;
      } else {
        throw new Error(data.error || 'Login failed');
      }
    } catch (err) {
      console.error(err);
      return false;
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('clinicToken');
    localStorage.removeItem('clinicUser');
    setCurrentUser(null);
  };

  const addPendingRequest = (requestData) => {
    const newRequest = { id: Date.now(), ...requestData };
    setPendingRequests([...pendingRequests, newRequest]);
  };

  const approveRequest = (id) => {
    const request = pendingRequests.find((req) => req.id === id);
    if (!request) return;

    const newToken = { ...request, tokenNumber: tokenCounter };
    setQueue([...queue, newToken]);
    setPendingRequests(pendingRequests.filter((req) => req.id !== id));
    setTokenCounter(tokenCounter + 1);
  };

  const callNextPatient = () => {
    if (queue.length === 0) return;
    setCurrentToken(queue[0]);
    setQueue(queue.slice(1));
  };

  const clearCurrentToken = () => {
    setCurrentToken(null);
  };

  if (!currentUser) {
    return <LoginView onLogin={handleLogin} />;
  }

  const roleTitle = currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1);

  return (
    <div className="app-container">
      <header className="navbar">
        <div className="logo">ClinicCare</div>
        <button onClick={handleLogout} className="btn-secondary btn-auto">Log out</button>
      </header>

      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">{roleTitle} Dashboard</h1>
            <p className="page-subtitle">Welcome back, {currentUser.name}</p>
          </div>
        </div>

        {currentUser.role === "patient" && (
          <PatientView 
            onSubmitRequest={addPendingRequest} 
            queue={queue} 
            currentToken={currentToken} 
          />
        )}

        {currentUser.role === "receptionist" && (
          <ReceptionistView 
            pendingRequests={pendingRequests} 
            queue={queue} 
            currentToken={currentToken} 
            onApprove={approveRequest} 
            onCallNext={callNextPatient} 
          />
        )}

        {currentUser.role === "doctor" && (
          <DoctorView 
            queue={queue} 
            currentToken={currentToken} 
            onComplete={clearCurrentToken} 
          />
        )}
      </main>
    </div>
  );
};

function LoginView({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("patient");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const success = await onLogin(email, password, role);
    if (!success) {
      setError("Invalid credentials or role. Please try again.");
    }
    setLoading(false);
  };

  return (
    <div className="app-container" style={{backgroundColor: "var(--color-bg-secondary)"}}>
      <div className="login-wrapper">
        <div style={{textAlign: "center", marginBottom: "var(--spacing-6)"}}>
          <h1 className="page-title">ClinicCare</h1>
          <p className="page-subtitle">Log in to your account</p>
        </div>
        <div className="card">
          <form onSubmit={handleSubmit}>
            <div className="form-group" style={{marginBottom: "var(--spacing-4)"}}>
              <label>Select Your Role</label>
              <select value={role} onChange={(e) => setRole(e.target.value)} required style={{width: "100%", padding: "0.75rem", borderRadius: "var(--radius-md)", border: "1px solid var(--color-border)", outline: "none", fontSize: "1rem"}}>
                <option value="patient">Patient</option>
                <option value="receptionist">Receptionist</option>
                <option value="doctor">Doctor</option>
              </select>
            </div>
            <div className="form-group">
              <label>Email Address</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            {error && <div className="error-text">{error}</div>}
            <button type="submit" className="btn-primary" disabled={loading} style={{width: "100%", marginTop: "var(--spacing-2)"}}>
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
          <div style={{marginTop: "var(--spacing-6)", paddingTop: "var(--spacing-4)", borderTop: "1px solid var(--color-border)", display: "flex", flexDirection: "column", gap: "var(--spacing-3)", textAlign: "center"}}>
            <a href="signup.html" style={{color: "var(--color-primary)", textDecoration: "none", fontWeight: "600"}}>Sign up as a new Patient</a>
            <a href="register-clinic.html" style={{color: "var(--color-text-secondary)", textDecoration: "none", fontSize: "0.875rem"}}>Register a new Clinic</a>
          </div>
        </div>
      </div>
    </div>
  );
}

function QueueDisplay({ queue, currentToken }) {
  return (
    <div style={{display: "flex", flexDirection: "column", gap: "var(--spacing-4)"}}>
      <div className="card">
        <h3 className="card-title">Currently Serving</h3>
        {currentToken ? (
          <div>
            <div style={{fontSize: "2rem", fontWeight: "bold", marginBottom: "var(--spacing-2)"}}>#{currentToken.tokenNumber}</div>
            <div className="item-title">{currentToken.name}</div>
            <div className="item-subtitle">{currentToken.problem}</div>
          </div>
        ) : (
          <div className="empty-state">No patient currently being served</div>
        )}
      </div>

      <div className="card">
        <h3 className="card-title">Waiting Queue ({queue.length})</h3>
        {queue.length === 0 ? (
          <div className="empty-state">Queue is currently empty</div>
        ) : (
          <div>
            {queue.map(p => (
              <div key={p.tokenNumber} className="list-item">
                <div className="item-info">
                  <span className="item-title">#{p.tokenNumber} - {p.name}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PatientView({ onSubmitRequest, queue, currentToken }) {
  const [formData, setFormData] = useState({ name: "", problem: "" });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmitRequest(formData);
    setFormData({ name: "", problem: "" });
    alert("Request submitted to receptionist!");
  };

  return (
    <div className="dashboard-grid">
      <div className="card">
        <h3 className="card-title">Request Appointment</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Patient Name</label>
            <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
          </div>
          <div className="form-group">
            <label>Reason for Visit</label>
            <textarea required rows={3} value={formData.problem} onChange={e => setFormData({...formData, problem: e.target.value})}></textarea>
          </div>
          <button type="submit" className="btn-primary btn-auto">Submit Request</button>
        </form>
      </div>
      <QueueDisplay queue={queue} currentToken={currentToken} />
    </div>
  );
}

function ReceptionistView({ pendingRequests, queue, currentToken, onApprove, onCallNext }) {
  return (
    <div className="dashboard-grid">
      <div className="card">
        <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "var(--spacing-4)"}}>
          <h3 className="card-title" style={{margin: 0}}>Pending Requests</h3>
          <button onClick={onCallNext} disabled={queue.length === 0} className="btn-secondary btn-auto">Call Next Patient</button>
        </div>
        
        {pendingRequests.length === 0 ? (
          <div className="empty-state">No pending requests at the moment</div>
        ) : (
          <div>
            {pendingRequests.map(req => (
              <div key={req.id} className="list-item">
                <div className="item-info">
                  <span className="item-title">{req.name}</span>
                  <span className="item-subtitle">{req.problem}</span>
                </div>
                <button onClick={() => onApprove(req.id)} className="btn-secondary btn-auto">Approve Token</button>
              </div>
            ))}
          </div>
        )}
      </div>
      <QueueDisplay queue={queue} currentToken={currentToken} />
    </div>
  );
}

function DoctorView({ queue, currentToken, onComplete }) {
  return (
    <div className="dashboard-grid">
      <div className="card">
        <h3 className="card-title">Consultation</h3>
        {currentToken ? (
          <div>
            <div style={{marginBottom: "var(--spacing-4)"}}>
              <div style={{fontSize: "1.5rem", fontWeight: "bold"}}>#{currentToken.tokenNumber} - {currentToken.name}</div>
              <div className="item-subtitle mt-2">Reason: {currentToken.problem}</div>
            </div>
            <button onClick={onComplete} className="btn-primary btn-auto">Complete Consultation</button>
          </div>
        ) : (
          <div className="empty-state">Waiting for receptionist to call next patient.</div>
        )}
      </div>
      <QueueDisplay queue={queue} currentToken={currentToken} />
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);

