const { useState, useEffect } = React;

const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
  ? 'http://localhost:3000/api'
  : '/api'; // Fallback for production

/**
 * Custom Hook to synchronise the frontend React state with the Express backend
 */
function useClinicAPI() {
  const [data, setData] = useState({
    pendingRequests: [],
    queue: [],
    currentToken: null,
    tokenCounter: 1,
    myAppointments: []
  });
  const [loading, setLoading] = useState(true);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("clinicToken");
    return {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
  };

  const fetchState = async () => {
    try {
      const res = await fetch(`${API_BASE}/state`, { headers: getAuthHeaders() });
      if (res.status === 401 || res.status === 403) return; // Silent fail if not authed
      const result = await res.json();
      if (res.ok) setData(result);
    } catch (err) {
      console.error("Failed to fetch clinic state:", err);
    } finally {
      setLoading(false);
    }
  };

  // Poll the API every 2 seconds to keep multiple tabs in sync automatically
  useEffect(() => {
    fetchState();
    const interval = setInterval(fetchState, 2000);
    return () => clearInterval(interval);
  }, []);

  const requestToken = async (patientData) => {
    await fetch(`${API_BASE}/request-token`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(patientData)
    });
    await fetchState();
  };

  const approveToken = async (id) => {
    await fetch(`${API_BASE}/approve-token`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ id })
    });
    await fetchState();
  };

  const rejectToken = async (id) => {
    await fetch(`${API_BASE}/reject-token`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ id })
    });
    await fetchState();
  };

  const cancelToken = async (id) => {
    await fetch(`${API_BASE}/cancel-token`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ id })
    });
    await fetchState();
  };

  const callNext = async () => {
    await fetch(`${API_BASE}/call-next`, { 
      method: 'POST',
      headers: getAuthHeaders()
    });
    await fetchState();
  };

  const completeConsultation = async (notes) => {
    await fetch(`${API_BASE}/complete-consultation`, { 
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ notes })
    });
    await fetchState();
  };

  const getClinics = async () => {
    const res = await fetch(`${API_BASE}/clinics`);
    return await res.json();
  };

  return { 
    ...data, 
    loading, 
    requestToken, 
    approveToken,
    rejectToken,
    cancelToken,
    callNext, 
    completeConsultation,
    getClinics,
    refresh: fetchState 
  };
}

/**
 * Reusable Queue Display Component
 */
function QueueDisplay({ queue, currentToken }) {
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)'}}>
        <div className="card">
            <h3 className="card-title">Current Token</h3>
            <div style={{marginTop: 'var(--spacing-3)'}}>
                {currentToken ? (
                    <div>
                        <div style={{fontSize: '2rem', fontWeight: 'bold', marginBottom: 'var(--spacing-2)'}}>#{currentToken.tokenNumber}</div>
                        <div className="item-title">{currentToken.name}</div>
                        <div className="item-subtitle">{currentToken.problem}</div>
                    </div>
                ) : (
                    <div className="empty-state">No active patient</div>
                )}
            </div>
        </div>

        <div className="card">
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-4)'}}>
                <h3 className="card-title" style={{margin: 0}}>Waiting Tokens</h3>
                <span style={{background: 'var(--color-primary)', color: 'white', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.875rem'}}>{queue.length}</span>
            </div>
            <div style={{display: 'flex', flexDirection: 'column', gap: 'var(--spacing-3)'}}>
                {queue.length === 0 ? (
                    <div className="empty-state">Queue is empty.</div>
                ) : (
                    queue.map((item, index) => {
                        const waitTime = (index + 1) * 10;
                        return (
                            <div key={item.tokenNumber} className="list-item" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                                <div style={{display: 'flex', alignItems: 'center', gap: 'var(--spacing-3)'}}>
                                    <strong style={{fontSize: '1.25rem'}}>#{item.tokenNumber}</strong>
                                    <div className="item-title">{item.name}</div>
                                </div>
                                <div className="item-subtitle" style={{background: 'var(--color-bg-secondary)', padding: 'var(--spacing-1) var(--spacing-2)', borderRadius: 'var(--border-radius)'}}>
                                    <span>~{waitTime}m</span>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    </div>
  );
}

// Make them globally available
window.useClinicAPI = useClinicAPI;
window.QueueDisplay = QueueDisplay;
