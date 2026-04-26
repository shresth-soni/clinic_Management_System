const state = {
  currentUser: JSON.parse(localStorage.getItem('clinicUser')) || null,
  pendingRequests: [],
  queue: [],
  currentToken: null,
  tokenCounter: 1
};

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const role = document.getElementById('role').value;
  const submitBtn = document.getElementById('loginBtn');
  
  submitBtn.disabled = true;
  submitBtn.innerText = "Signing in...";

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
      state.currentUser = data.user;
      renderApp();
    } else {
      alert(data.error || 'Login failed');
    }
  } catch (err) {
    console.error(err);
    alert('Login error');
  } finally {
    if(submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerText = "Sign In";
    }
  }
}

function handleLogout() {
  localStorage.removeItem('clinicToken');
  localStorage.removeItem('clinicUser');
  state.currentUser = null;
  renderApp();
}

function approveRequest(id) {
  const requestIndex = state.pendingRequests.findIndex((req) => req.id === id);
  if (requestIndex === -1) return;

  const request = state.pendingRequests[requestIndex];
  const newToken = { ...request, tokenNumber: state.tokenCounter };
  
  state.queue.push(newToken);
  state.pendingRequests.splice(requestIndex, 1);
  state.tokenCounter++;
  
  renderApp();
}

function callNextPatient() {
  if (state.queue.length === 0) return;
  state.currentToken = state.queue.shift();
  renderApp();
}

function clearCurrentToken() {
  state.currentToken = null;
  renderApp();
}

function handlePatientSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('pName').value;
  const problem = document.getElementById('pProblem').value;
  
  state.pendingRequests.push({ id: Date.now(), name, problem });
  alert("Request submitted to receptionist!");
  renderApp();
}

function renderLoginView() {
  return `
    <div class="app-container" style="background-color: var(--color-bg-secondary)">
      <div class="login-wrapper">
        <div style="text-align: center; margin-bottom: var(--spacing-6)">
          <h1 class="page-title">ClinicCare</h1>
          <p class="page-subtitle">Log in to your account</p>
        </div>
        <div class="card">
          <form id="loginForm">
            <div class="form-group" style="margin-bottom: var(--spacing-4)">
              <label>Select Your Role</label>
              <select id="role" required style="width: 100%; padding: 0.75rem; border-radius: var(--radius-md); border: 1px solid var(--color-border); outline: none; font-size: 1rem">
                <option value="patient">Patient</option>
                <option value="receptionist">Receptionist</option>
                <option value="doctor">Doctor</option>
              </select>
            </div>
            <div class="form-group">
              <label>Email Address</label>
              <input type="email" id="email" required />
            </div>
            <div class="form-group">
              <label>Password</label>
              <input type="password" id="password" required />
            </div>
            <button type="submit" id="loginBtn" class="btn-primary" style="width: 100%; margin-top: var(--spacing-2)">Sign In</button>
          </form>
          <div style="margin-top: var(--spacing-6); padding-top: var(--spacing-4); border-top: 1px solid var(--color-border); display: flex; flex-direction: column; gap: var(--spacing-3); text-align: center">
            <a href="signup.html" style="color: var(--color-primary); text-decoration: none; font-weight: 600">Sign up as a new Patient</a>
            <a href="register-clinic.html" style="color: var(--color-text-secondary); text-decoration: none; font-size: 0.875rem">Register a new Clinic</a>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderQueueDisplay() {
  const currentHtml = state.currentToken ? `
    <div>
      <div style="font-size: 2rem; font-weight: bold; margin-bottom: var(--spacing-2)">#${state.currentToken.tokenNumber}</div>
      <div class="item-title">${state.currentToken.name}</div>
      <div class="item-subtitle">${state.currentToken.problem}</div>
    </div>
  ` : `<div class="empty-state">No patient currently being served</div>`;

  const queueHtml = state.queue.length === 0 ? `
    <div class="empty-state">Queue is currently empty</div>
  ` : state.queue.map(p => `
    <div class="list-item">
      <div class="item-info">
        <span class="item-title">#${p.tokenNumber} - ${p.name}</span>
      </div>
    </div>
  `).join('');

  return `
    <div style="display: flex; flex-direction: column; gap: var(--spacing-4)">
      <div class="card">
        <h3 class="card-title">Currently Serving</h3>
        ${currentHtml}
      </div>
      <div class="card">
        <h3 class="card-title">Waiting Queue (${state.queue.length})</h3>
        ${queueHtml}
      </div>
    </div>
  `;
}

function renderPatientView() {
  const queueDisplay = renderQueueDisplay();
  return `
    <div class="dashboard-grid">
      <div class="card">
        <h3 class="card-title">Request Appointment</h3>
        <form id="patientForm">
          <div class="form-group">
            <label>Patient Name</label>
            <input type="text" id="pName" required />
          </div>
          <div class="form-group">
            <label>Reason for Visit</label>
            <textarea id="pProblem" required rows="3"></textarea>
          </div>
          <button type="submit" class="btn-primary btn-auto">Submit Request</button>
        </form>
      </div>
      ${queueDisplay}
    </div>
  `;
}

function renderReceptionistView() {
  const queueDisplay = renderQueueDisplay();
  const pendingHtml = state.pendingRequests.length === 0 ? `
    <div class="empty-state">No pending requests at the moment</div>
  ` : state.pendingRequests.map(req => `
    <div class="list-item">
      <div class="item-info">
        <span class="item-title">${req.name}</span>
        <span class="item-subtitle">${req.problem}</span>
      </div>
      <button onclick="approveRequest(${req.id})" class="btn-secondary btn-auto">Approve Token</button>
    </div>
  `).join('');

  return `
    <div class="dashboard-grid">
      <div class="card">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--spacing-4)">
          <h3 class="card-title" style="margin: 0">Pending Requests</h3>
          <button id="callNextBtn" ${state.queue.length === 0 ? 'disabled' : ''} class="btn-secondary btn-auto">Call Next Patient</button>
        </div>
        ${pendingHtml}
      </div>
      ${queueDisplay}
    </div>
  `;
}

function renderDoctorView() {
  const queueDisplay = renderQueueDisplay();
  const currentHtml = state.currentToken ? `
    <div>
      <div style="margin-bottom: var(--spacing-4)">
        <div style="font-size: 1.5rem; font-weight: bold">#${state.currentToken.tokenNumber} - ${state.currentToken.name}</div>
        <div class="item-subtitle mt-2">Reason: ${state.currentToken.problem}</div>
      </div>
      <button id="completeBtn" class="btn-primary btn-auto">Complete Consultation</button>
    </div>
  ` : `<div class="empty-state">Waiting for receptionist to call next patient.</div>`;

  return `
    <div class="dashboard-grid">
      <div class="card">
        <h3 class="card-title">Consultation</h3>
        ${currentHtml}
      </div>
      ${queueDisplay}
    </div>
  `;
}

function renderApp() {
  const root = document.getElementById("root");
  if (!root) return;

  if (!state.currentUser) {
    root.innerHTML = renderLoginView();
    // Attach listener
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    return;
  }

  const roleTitle = state.currentUser.role.charAt(0).toUpperCase() + state.currentUser.role.slice(1);
  let viewHtml = '';
  
  if (state.currentUser.role === 'patient') {
    viewHtml = renderPatientView();
  } else if (state.currentUser.role === 'receptionist') {
    viewHtml = renderReceptionistView();
  } else if (state.currentUser.role === 'doctor') {
    viewHtml = renderDoctorView();
  }

  root.innerHTML = `
    <div class="app-container">
      <header class="navbar">
        <div class="logo">ClinicCare</div>
        <button id="logoutBtn" class="btn-secondary btn-auto">Log out</button>
      </header>

      <main class="main-content">
        <div class="page-header">
          <div>
            <h1 class="page-title">${roleTitle} Dashboard</h1>
            <p class="page-subtitle">Welcome back, ${state.currentUser.name}</p>
          </div>
        </div>
        ${viewHtml}
      </main>
    </div>
  `;

  // Attach listeners
  document.getElementById('logoutBtn').addEventListener('click', handleLogout);
  
  if (state.currentUser.role === 'patient') {
    document.getElementById('patientForm').addEventListener('submit', handlePatientSubmit);
  } else if (state.currentUser.role === 'receptionist') {
    const callNextBtn = document.getElementById('callNextBtn');
    if (callNextBtn) callNextBtn.addEventListener('click', callNextPatient);
  } else if (state.currentUser.role === 'doctor') {
    const completeBtn = document.getElementById('completeBtn');
    if (completeBtn) completeBtn.addEventListener('click', clearCurrentToken);
  }
}

// Initial render
document.addEventListener('DOMContentLoaded', renderApp);

