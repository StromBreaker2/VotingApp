const state = {
  token: localStorage.getItem('votingAppToken') || '',
  user: null,
  candidates: [],
  results: [],
  view: 'vote',
};

const viewMeta = {
  vote: ['Ballot', 'Choose your candidate'],
  results: ['Results', 'Live vote count'],
  profile: ['Profile', 'Your voter details'],
  admin: ['Admin', 'Candidate management'],
};

const authView = document.querySelector('#authView');
const appView = document.querySelector('#appView');
const alertRegion = document.querySelector('#alertRegion');
const authAlertRegion = document.querySelector('#authAlertRegion');
const candidateGrid = document.querySelector('#candidateGrid');
const resultsList = document.querySelector('#resultsList');
const totalVotes = document.querySelector('#totalVotes');
const profileDetails = document.querySelector('#profileDetails');
const adminCandidateList = document.querySelector('#adminCandidateList');
const sessionName = document.querySelector('#sessionName');
const sessionRole = document.querySelector('#sessionRole');
const logoutBtn = document.querySelector('#logoutBtn');
const refreshBtn = document.querySelector('#refreshBtn');
const candidateForm = document.querySelector('#candidateForm');
const candidateFormTitle = document.querySelector('#candidateFormTitle');

const request = async (path, options = {}) => {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }

  const response = await fetch(path, {
    ...options,
    headers,
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : {};

  if (!response.ok) {
    throw new Error(data.error || data.message || 'Request failed');
  }

  return data;
};

const formToObject = (form) => {
  const data = Object.fromEntries(new FormData(form));

  Object.keys(data).forEach((key) => {
    if (data[key] === '') {
      delete data[key];
    }
  });

  if (data.age) {
    data.age = Number(data.age);
  }

  return data;
};

const showAlert = (message, type = 'info') => {
  clearAlert();
  const target = authView.classList.contains('hidden') ? alertRegion : authAlertRegion;
  target.textContent = message;
  target.classList.toggle('is-error', type === 'error');
  target.classList.remove('hidden');
};

const clearAlert = () => {
  [alertRegion, authAlertRegion].forEach((target) => {
    target.textContent = '';
    target.classList.add('hidden');
    target.classList.remove('is-error');
  });
};

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'VA';

const setLoading = (button, isLoading, label) => {
  if (!button) return;
  button.disabled = isLoading;
  if (isLoading) {
    button.dataset.label = button.textContent;
    button.textContent = label;
  } else if (button.dataset.label) {
    button.textContent = button.dataset.label;
    delete button.dataset.label;
  }
};

const setAuthMode = (mode) => {
  document.querySelectorAll('[data-auth-mode]').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.authMode === mode);
  });

  document.querySelector('#loginForm').classList.toggle('hidden', mode !== 'login');
  document.querySelector('#signupForm').classList.toggle('hidden', mode !== 'signup');
};

const renderShell = () => {
  const isSignedIn = Boolean(state.token && state.user);
  authView.classList.toggle('hidden', isSignedIn);
  appView.classList.toggle('hidden', !isSignedIn);
  logoutBtn.classList.toggle('hidden', !isSignedIn);

  sessionName.textContent = state.user?.name || 'Guest';
  sessionRole.textContent = state.user?.role || 'Not connected';
  document.querySelector('.brand-mark').textContent = initials(state.user?.name);

  const isAdmin = state.user?.role === 'admin';
  document.querySelectorAll('.admin-only').forEach((item) => {
    item.classList.toggle('hidden', !isAdmin);
  });

  if (!isAdmin && state.view === 'admin') {
    state.view = 'vote';
  }

  renderView();
};

const renderView = () => {
  const [eyebrow, title] = viewMeta[state.view];
  document.querySelector('#viewEyebrow').textContent = eyebrow;
  document.querySelector('#viewTitle').textContent = title;

  document.querySelectorAll('.nav-item').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.view === state.view);
  });

  document.querySelectorAll('.view-pane').forEach((pane) => {
    pane.classList.add('hidden');
  });

  document.querySelector(`#${state.view}View`).classList.remove('hidden');
};

const renderCandidates = () => {
  if (!state.candidates.length) {
    candidateGrid.innerHTML = '<div class="empty-state">No candidates are available yet.</div>';
    adminCandidateList.innerHTML = '<div class="empty-state">No candidates are available yet.</div>';
    return;
  }

  candidateGrid.innerHTML = state.candidates
    .map((candidate) => {
      const alreadyVoted = Boolean(state.user?.isVoted);
      const disabled = alreadyVoted || state.user?.role === 'admin';
      const label = state.user?.role === 'admin'
        ? 'Admins cannot vote'
        : alreadyVoted
          ? 'Vote submitted'
          : 'Vote';

      return `
        <article class="candidate-card">
          <header>
            <div>
              <h3>${escapeHtml(candidate.name)}</h3>
              <span class="party-pill">${escapeHtml(candidate.party)}</span>
            </div>
          </header>
          <div class="candidate-meta">
            <span>Age ${candidate.age || '-'}</span>
            <span>${candidate.voteCount || 0} votes</span>
          </div>
          <button class="primary-button" type="button" data-vote-id="${candidate._id}" ${disabled ? 'disabled' : ''}>
            ${label}
          </button>
        </article>
      `;
    })
    .join('');

  adminCandidateList.innerHTML = state.candidates
    .map((candidate) => `
      <div class="admin-row">
        <div>
          <strong>${escapeHtml(candidate.name)}</strong>
          <span>${escapeHtml(candidate.party)} · Age ${candidate.age || '-'} · ${candidate.voteCount || 0} votes</span>
        </div>
        <div class="admin-actions">
          <button class="ghost-button" type="button" data-edit-id="${candidate._id}">Edit</button>
          <button class="ghost-button danger-button" type="button" data-delete-id="${candidate._id}">Delete</button>
        </div>
      </div>
    `)
    .join('');
};

const renderResults = () => {
  const total = state.results.reduce((sum, item) => sum + Number(item.count || 0), 0);
  totalVotes.textContent = total;

  if (!state.results.length) {
    resultsList.innerHTML = '<div class="empty-state">No vote results are available yet.</div>';
    return;
  }

  resultsList.innerHTML = state.results
    .map((item) => {
      const count = Number(item.count || 0);
      const percent = total ? Math.round((count / total) * 100) : 0;

      return `
        <article class="result-row">
          <header>
            <span>${escapeHtml(item.party)}</span>
            <span>${count} (${percent}%)</span>
          </header>
          <div class="bar-track">
            <div class="bar-fill" style="width: ${percent}%"></div>
          </div>
        </article>
      `;
    })
    .join('');
};

const renderProfile = () => {
  const user = state.user || {};
  const details = [
    ['Name', user.name],
    ['Role', user.role],
    ['Age', user.age],
    ['Aadhar', user.aadharCardNumber],
    ['Email', user.email || '-'],
    ['Mobile', user.mobile || '-'],
    ['Address', user.address],
    ['Vote status', user.isVoted ? 'Voted' : 'Not voted'],
  ];

  profileDetails.innerHTML = details
    .map(([label, value]) => `<dt>${label}</dt><dd>${escapeHtml(String(value ?? '-'))}</dd>`)
    .join('');
};

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');

const loadProfile = async () => {
  const data = await request('/user/profile');
  state.user = data.user;
  renderProfile();
};

const loadCandidates = async () => {
  state.candidates = await request('/candidate');
  renderCandidates();
};

const loadResults = async () => {
  state.results = await request('/candidate/vote/count');
  renderResults();
};

const refreshAll = async () => {
  clearAlert();
  await Promise.all([
    loadProfile(),
    loadCandidates(),
    loadResults(),
  ]);
  renderShell();
};

const saveToken = (token) => {
  state.token = token;
  localStorage.setItem('votingAppToken', token);
};

const logout = () => {
  state.token = '';
  state.user = null;
  state.candidates = [];
  state.results = [];
  localStorage.removeItem('votingAppToken');
  clearAlert();
  renderShell();
};

document.querySelectorAll('[data-auth-mode]').forEach((button) => {
  button.addEventListener('click', () => setAuthMode(button.dataset.authMode));
});

document.querySelector('#loginForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = event.submitter;

  try {
    setLoading(button, true, 'Signing in...');
    const data = await request('/user/login', {
      method: 'POST',
      body: JSON.stringify(formToObject(event.currentTarget)),
    });
    saveToken(data.token);
    await refreshAll();
    showAlert('Login successful.');
  } catch (error) {
    showAlert(error.message, 'error');
  } finally {
    setLoading(button, false);
  }
});

document.querySelector('#signupForm').addEventListener('submit', async (event) => {
  event.preventDefault();

  const button = event.submitter;
  const form = event.currentTarget;

  try {
    setLoading(button, true, 'Creating...');

    const data = await request('/user/signup', {
      method: 'POST',
      body: JSON.stringify(formToObject(form)),
    });

    if (form) {
      form.reset();
    }

    saveToken(data.token);
    await refreshAll();

    showAlert('Account created successfully.');
  } catch (error) {
    console.error(error);
    showAlert(error.message, 'error');
  } finally {
    setLoading(button, false);
  }
});

document.querySelectorAll('.nav-item').forEach((button) => {
  button.addEventListener('click', () => {
    state.view = button.dataset.view;
    clearAlert();
    renderView();
  });
});

candidateGrid.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-vote-id]');
  if (!button) return;

  try {
    setLoading(button, true, 'Submitting...');
    await request(`/candidate/vote/${button.dataset.voteId}`, { method: 'POST' });
    await refreshAll();
    showAlert('Vote recorded successfully.');
  } catch (error) {
    showAlert(error.message, 'error');
  } finally {
    setLoading(button, false);
  }
});

adminCandidateList.addEventListener('click', async (event) => {
  const editButton = event.target.closest('[data-edit-id]');
  const deleteButton = event.target.closest('[data-delete-id]');

  if (editButton) {
    const candidate = state.candidates.find((item) => item._id === editButton.dataset.editId);
    if (!candidate) return;

    candidateForm.elements.candidateId.value = candidate._id;
    candidateForm.elements.name.value = candidate.name || '';
    candidateForm.elements.party.value = candidate.party || '';
    candidateForm.elements.age.value = candidate.age || '';
    candidateFormTitle.textContent = 'Edit candidate';
    candidateForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  if (deleteButton) {
    const candidate = state.candidates.find((item) => item._id === deleteButton.dataset.deleteId);
    if (!candidate || !confirm(`Delete ${candidate.name}?`)) return;

    try {
      await request(`/candidate/${candidate._id}`, { method: 'DELETE' });
      await refreshAll();
      showAlert('Candidate deleted.');
    } catch (error) {
      showAlert(error.message, 'error');
    }
  }
});

candidateForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = event.submitter;
  const data = formToObject(event.currentTarget);
  const candidateId = data.candidateId;
  delete data.candidateId;

  try {
    setLoading(button, true, 'Saving...');
    await request(candidateId ? `/candidate/${candidateId}` : '/candidate', {
      method: candidateId ? 'PUT' : 'POST',
      body: JSON.stringify(data),
    });
    resetCandidateForm();
    await refreshAll();
    showAlert(candidateId ? 'Candidate updated.' : 'Candidate added.');
  } catch (error) {
    showAlert(error.message, 'error');
  } finally {
    setLoading(button, false);
  }
});

const resetCandidateForm = () => {
  candidateForm.reset();
  candidateForm.elements.candidateId.value = '';
  candidateFormTitle.textContent = 'Add candidate';
};

document.querySelector('#resetCandidateForm').addEventListener('click', resetCandidateForm);

document.querySelector('#passwordForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = event.submitter;

  try {
    setLoading(button, true, 'Updating...');
    const data = formToObject(event.currentTarget);
    await request('/user/profile/password', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    event.currentTarget.reset();
    showAlert('Password updated.');
  } catch (error) {
    showAlert(error.message, 'error');
  } finally {
    setLoading(button, false);
  }
});

refreshBtn.addEventListener('click', async () => {
  try {
    setLoading(refreshBtn, true, 'Refreshing...');
    await refreshAll();
  } catch (error) {
    showAlert(error.message, 'error');
  } finally {
    setLoading(refreshBtn, false);
  }
});

logoutBtn.addEventListener('click', logout);

const boot = async () => {
  renderShell();

  if (!state.token) return;

  try {
    await refreshAll();
  } catch (error) {
    logout();
    showAlert('Please sign in again.', 'error');
  }
};

boot();
