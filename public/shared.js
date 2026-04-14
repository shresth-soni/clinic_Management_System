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
    tokenCounter: 1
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

  const callNext = async () => {
    await fetch(`${API_BASE}/call-next`, { 
      method: 'POST',
      headers: getAuthHeaders()
    });
    await fetchState();
  };

  const completeConsultation = async () => {
    await fetch(`${API_BASE}/complete-consultation`, { 
      method: 'POST',
      headers: getAuthHeaders()
    });
    await fetchState();
  };

  return { 
    ...data, 
    loading, 
    requestToken, 
    approveToken, 
    callNext, 
    completeConsultation,
    refresh: fetchState 
  };
}

/**
 * Reusable Queue Display Component
 */
function QueueDisplay({ queue, currentToken }) {
  return (
    <div className="queue-components">
        <div className="card current-token-card">
            <h3>Current Token</h3>
            <div className="token-display">
                {currentToken ? (
                    <div className="active-token zoom-in">
                        <span className="token-number">{currentToken.tokenNumber}</span>
                        <div className="token-info">
                            <h4>{currentToken.name}</h4>
                            <p>{currentToken.problem}</p>
                        </div>
                    </div>
                ) : (
                    <p className="empty-state">No active patient</p>
                )}
            </div>
        </div>

        <div className="card waiting-card">
            <div className="card-header">
                <h3>Waiting Tokens</h3>
                <span className="count-badge">{queue.length}</span>
            </div>
            <div className="list-container queue-list">
                {queue.length === 0 ? (
                    <p className="empty-state">Queue is empty.</p>
                ) : (
                    queue.map((item, index) => {
                        const waitTime = (index + 1) * 10;
                        return (
                            <div key={item.tokenNumber} className="list-item queue-item fade-in-up" style={{ animationDelay: `${index * 0.05}s` }}>
                                <div className="queue-item-left">
                                    <span className="queue-number">#{item.tokenNumber}</span>
                                    <div className="item-details">
                                        <h4>{item.name}</h4>
                                    </div>
                                </div>
                                <div className="wait-time">
                                    <span className="time-icon">⏳</span>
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
