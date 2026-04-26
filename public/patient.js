const { useState, useEffect } = React;

function PatientApp() {
    const api = useClinicAPI();
    
    const [user, setUser] = useState(null);
    const [clinics, setClinics] = useState([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedClinic, setSelectedClinic] = useState("");
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [problem, setProblem] = useState("");
    const [submitted, setSubmitted] = useState(false);
    const [printData, setPrintData] = useState(null); // Used for rendering the print template

    useEffect(() => {
        const stored = localStorage.getItem("clinicUser");
        if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed.role !== 'patient') {
                 window.location.href = "index.html"; 
            }
            setUser(parsed);
            
            setName(parsed.name || "");
            setPhone(parsed.phone || "");
        } else {
            window.location.href = "index.html";
        }
        
        api.getClinics().then(data => {
            setClinics(data);
        });
    }, []);

    const logout = () => {
        localStorage.removeItem("clinicUser");
        localStorage.removeItem("clinicToken");
        window.location.href = "index.html";
    };

    const handlePrint = (appt) => {
        setPrintData(appt);
        setTimeout(() => {
            window.print();
            setPrintData(null);
        }, 100);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!name || !phone || !problem || !selectedClinic) return;
        
        await api.requestToken({ clinicId: selectedClinic, name, phone, problem, requester: user.email });
        setSubmitted(true);
        setProblem("");
    };

    const activeAppt = (api.myAppointments || []).find(a => a.status === 'approved' || a.status === 'active' || a.status === 'pending');

    const getWaitTime = (appt) => {
        if (!appt.tokenNumber) return "Pending Approval";
        if (appt.status === 'active') return "Currently Serving";
        // Calculate approx queue position based on tokenNumber and active token
        const activeTknNumber = api.currentToken ? api.currentToken.tokenNumber : 1;
        const position = Math.max(0, appt.tokenNumber - activeTknNumber);
        return position === 0 ? "You are next!" : `Est. ${position * 15} mins`;
    };

    const filteredClinics = clinics.filter(c => 
        (c.name || "").toLowerCase().includes(searchQuery.toLowerCase()) || 
        (c.address || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.doctorName || "").toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (!user) return null;

    return (
        <div className="app-container">
            <nav className="navbar">
                <span className="logo">ClinicCare Patient Portal</span>
                <div style={{display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)'}}>
                    <span style={{fontSize: '0.875rem', color: 'var(--color-text-muted)'}}>{user.name}</span>
                    <button className="btn-secondary" onClick={logout}>Logout</button>
                </div>
            </nav>

            <main className="main-content">
                {printData && (
                    <div id="prescription-print" style={{background: 'white', padding: '2rem'}}>
                        <h1 style={{color: '#333'}}>{printData.clinicName}</h1>
                        <hr />
                        <h3>Patient: {printData.name}</h3>
                        <p><strong>Date:</strong> {new Date(printData.createdAt).toLocaleDateString()}</p>
                        <p><strong>Diagnosis / Notes:</strong></p>
                        <p style={{whiteSpace: 'pre-wrap'}}>{printData.notes}</p>
                        <div style={{marginTop: '5rem', borderTop: '1px solid black', width: '200px'}}>
                            <p style={{textAlign: 'center', margin: 0}}>Doctor Signature</p>
                        </div>
                    </div>
                )}
                
                <div className="page-header">
                    <div>
                        <h1 className="page-title">Patient Dashboard</h1>
                        <p className="page-subtitle">Welcome back, {user.name}</p>
                    </div>
                </div>

                {activeAppt && (
                    <div className="card" style={{marginBottom: 'var(--spacing-6)'}}>
                        <h3 className="card-title">Your Current Appointment Status</h3>
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--spacing-4)'}}>
                            <div className="item-info">
                                <p style={{margin: '0'}}><strong>Clinic:</strong> {activeAppt.clinicName}</p>
                                <p style={{margin: '0'}}><strong>Status:</strong> {activeAppt.status.toUpperCase()}</p>
                                {activeAppt.status === 'pending' && <p style={{fontSize: '0.85rem', margin: '0', color: 'var(--color-text-muted)'}}>Waiting for receptionist to approve.</p>}
                            </div>
                            <div style={{display: 'flex', gap: 'var(--spacing-5)'}}>
                                {activeAppt.tokenNumber && (
                                    <div style={{textAlign: 'center'}}>
                                        <strong style={{fontSize: '1.5rem', display: 'block'}}>{activeAppt.tokenNumber}</strong>
                                        <span style={{fontSize: '0.85rem', color: 'var(--color-text-muted)'}}>Your Token</span>
                                    </div>
                                )}
                                <div style={{textAlign: 'center'}}>
                                    <strong style={{fontSize: '1.5rem', display: 'block'}}>{getWaitTime(activeAppt)}</strong>
                                    <span style={{fontSize: '0.85rem', color: 'var(--color-text-muted)'}}>Wait Time</span>
                                </div>
                            </div>
                            <div>
                                <button className="btn-secondary" style={{color: 'var(--color-error)'}} onClick={() => api.cancelToken(activeAppt.id)}>Cancel Request</button>
                            </div>
                        </div>
                    </div>
                )}
                
                <div className="dashboard-grid">
                  
                  {!selectedClinic ? (
                      <div className="card" style={{gridColumn: '1 / -1'}}>
                          <h2 className="card-title">Find a Clinic</h2>
                          <p className="page-subtitle" style={{marginBottom: 'var(--spacing-4)'}}>Select a clinic below to request an appointment.</p>
                          
                          <div className="form-group" style={{ marginBottom: 'var(--spacing-5)' }}>
                              <input 
                                  type="text" 
                                  placeholder="Search clinics by name, address, or doctor..." 
                                  value={searchQuery}
                                  onChange={e => setSearchQuery(e.target.value)}
                                  style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--border-radius)', border: '1px solid var(--color-border)' }}
                              />
                          </div>
                          
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--spacing-4)' }}>
                              {filteredClinics.map(c => (
                                  <div key={c._id} className="card" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', height: '100%' }} onClick={() => setSelectedClinic(c._id)}>
                                      <div className="item-info" style={{marginBottom: 'var(--spacing-3)'}}>
                                          <h3 className="item-title">{c.name}</h3>
                                          <p className="item-subtitle">📍 {c.address}</p>
                                      </div>
                                      <div style={{display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)', marginBottom: 'var(--spacing-4)'}}>
                                          <div style={{fontSize: '1.5rem'}}>🩺</div>
                                          <div className="item-info">
                                              <strong className="item-title">{c.doctorName}</strong>
                                              <span className="item-subtitle">{c.specialty || 'General Practitioner'}</span>
                                          </div>
                                      </div>
                                      <div style={{display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--color-border)', paddingTop: 'var(--spacing-3)', marginTop: 'auto'}}>
                                          <div style={{textAlign: 'center'}}>
                                              <span className="item-subtitle" style={{display: 'block'}}>Serving</span>
                                              <strong>#{c.currentTokenNumber || '--'}</strong>
                                          </div>
                                          <div style={{textAlign: 'center'}}>
                                              <span className="item-subtitle" style={{display: 'block'}}>Queue</span>
                                              <strong>{c.queueLength} waiting</strong>
                                          </div>
                                      </div>
                                  </div>
                              ))}
                              {filteredClinics.length === 0 && (
                                  <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
                                      No clinics found matching "{searchQuery}"
                                  </div>
                              )}
                          </div>
                      </div>
                  ) : (
                      <div className="card">
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-4)'}}>
                            <h2 className="card-title">Request Token</h2>
                            <button className="btn-secondary" onClick={() => setSelectedClinic(null)}>← Back</button>
                        </div>
                        <p className="page-subtitle" style={{marginBottom: 'var(--spacing-4)'}}>Booking at {clinics.find(c => c._id === selectedClinic)?.name}.</p>
                        
                        {submitted ? (
                          <div style={{textAlign: 'center', padding: 'var(--spacing-5)'}}>
                            <div style={{fontSize: '2rem', marginBottom: 'var(--spacing-3)'}}>✅</div>
                            <h3 className="card-title">Request Submitted!</h3>
                            <p className="page-subtitle" style={{marginTop: 'var(--spacing-2)'}}>The receptionist will review and approve your token shortly.</p>
                            <button className="btn-secondary" style={{marginTop: 'var(--spacing-4)'}} onClick={() => setSubmitted(false)}>Book Another</button>
                          </div>
                        ) : (
                          <form onSubmit={handleSubmit}>
                            <div className="form-group">
                              <label>Patient Name</label>
                              <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. John Doe" required />
                            </div>
                            
                            <div className="form-group">
                              <label>Phone Number</label>
                              <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="e.g. 9876543210" required />
                            </div>
    
                            <div className="form-group">
                              <label>Reason for Visit</label>
                              <textarea value={problem} onChange={e => setProblem(e.target.value)} placeholder="Briefly describe your issue..." rows={3} required></textarea>
                            </div>
                            
                            <button type="submit" className="btn-primary" style={{width: '100%'}} disabled={api.loading || !!activeAppt}>
                                {activeAppt ? 'You already have an active token' : (api.loading ? 'Submitting...' : 'Submit Request')}
                            </button>
                          </form>
                        )}
                      </div>
                  )}
    
                  <div className="card">
                      <h3 className="card-title" style={{marginBottom: 'var(--spacing-4)'}}>My Appointment History</h3>
                      <div style={{maxHeight: '400px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)'}}>
                        {(api.myAppointments || []).length === 0 ? (
                            <div className="empty-state">No appointments found.</div>
                        ) : (
                            (api.myAppointments || []).map(appt => (
                                <div key={appt.id} style={{padding: 'var(--spacing-3)', border: '1px solid var(--color-border)', borderRadius: 'var(--border-radius)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)'}}>
                                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                                        <div>
                                            <strong style={{marginRight: 'var(--spacing-2)'}}>{appt.clinicName}</strong>
                                            <span style={{fontSize: '0.75rem', padding: '0.2rem 0.5rem', background: '#eee', borderRadius: '4px'}}>{appt.status.toUpperCase()}</span>
                                            {appt.tokenNumber && <span style={{marginLeft: 'var(--spacing-2)', fontSize: '0.75rem'}}>TKN: {appt.tokenNumber}</span>}
                                        </div>
                                        {appt.status === 'completed' && appt.notes && (
                                            <button className="btn-secondary" style={{padding: '0.25rem 0.5rem', fontSize: '0.75rem'}} onClick={() => handlePrint(appt)}>🖨️ Print</button>
                                        )}
                                    </div>
                                    <div className="item-subtitle">Date: {new Date(appt.createdAt).toLocaleDateString()}</div>
                                    <div style={{fontSize: '0.875rem'}}><strong>Issue:</strong> {appt.problem}</div>
                                    {appt.notes && <div style={{fontSize: '0.875rem', padding: 'var(--spacing-2)', backgroundColor: 'var(--color-bg-secondary)', borderRadius: 'var(--border-radius)'}}><strong>Dr. Notes:</strong> {appt.notes}</div>}
                                </div>
                            ))
                        )}
                      </div>
                  </div>
                </div>
            </main>
        </div>
    );
}

ReactDOM.createRoot(document.getElementById("root")).render(<PatientApp />);
