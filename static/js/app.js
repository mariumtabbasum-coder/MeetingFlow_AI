// MeetingFlow AI - frontend interactions

const transcriptInput = document.getElementById('transcript');
const analyzeBtn = document.getElementById('analyzeBtn');
const errorMessage = document.getElementById('errorMessage');
const resultsSection = document.getElementById('resultsSection');
const approveBtn = document.getElementById('approveBtn');

let currentAnalysis = null;
let currentApprovalId = null;
let approvalSaved = false;
let savedActionIndexes = new Set();
let analysisRunning = false;
let approvalRunning = false;


// -------------------- Transcript character counter --------------------
transcriptInput.addEventListener('input', function () {
  document.getElementById('charCount').textContent =
    `${this.value.length.toLocaleString()} / 30,000`;
});


// -------------------- Sidebar navigation --------------------
const sidebar = document.getElementById('sidebar');
const menuToggle = document.getElementById('menuToggle');

menuToggle.addEventListener('click', function () {
  const isOpen = sidebar.classList.toggle('open');
  this.setAttribute('aria-expanded', String(isOpen));
});

document.querySelectorAll('.nav-link').forEach(function (link) {
  link.addEventListener('click', function () {
    sidebar.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');

    document.querySelectorAll('.nav-link').forEach(function (item) {
      item.classList.toggle('active', item === link);
    });
  });
});


// -------------------- Workspace profile menu --------------------
const profileMenuToggle = document.getElementById('profileMenuToggle');
const profileMenu = document.getElementById('profileMenu');

profileMenuToggle.addEventListener('click', function () {
  const isOpen = profileMenu.classList.toggle('hidden') === false;
  this.setAttribute('aria-expanded', String(isOpen));
});

profileMenu.querySelectorAll('[data-target]').forEach(function (button) {
  button.addEventListener('click', function () {
    const target = document.getElementById(button.dataset.target);
    target.scrollIntoView({ behavior: 'smooth' });
    window.location.hash = button.dataset.target;
    profileMenu.classList.add('hidden');
    profileMenuToggle.setAttribute('aria-expanded', 'false');
  });
});

document.getElementById('refreshDashboard').addEventListener('click', async function () {
  profileMenu.classList.add('hidden');
  profileMenuToggle.setAttribute('aria-expanded', 'false');
  await loadDashboard();
  showToast('Dashboard refreshed.');
});

// Close open menus when the user clicks outside them or presses Escape.
document.addEventListener('click', function (event) {
  if (!event.target.closest('.profile')) {
    profileMenu.classList.add('hidden');
    profileMenuToggle.setAttribute('aria-expanded', 'false');
  }

  if (window.innerWidth <= 900 && !event.target.closest('#sidebar, #menuToggle')) {
    sidebar.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }
});

document.addEventListener('keydown', function (event) {
  if (event.key === 'Escape') {
    profileMenu.classList.add('hidden');
    profileMenuToggle.setAttribute('aria-expanded', 'false');
    sidebar.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }
});


// -------------------- Small helper functions --------------------
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');

  setTimeout(function () {
    toast.classList.remove('show');
  }, 2600);
}

async function readApiResponse(response, fallbackMessage) {
  // Some hosting errors are HTML instead of JSON, so keep those readable too.
  let data = {};

  try {
    data = await response.json();
  } catch (_error) {
    throw new Error(fallbackMessage);
  }

  if (!response.ok) {
    throw new Error(data.error || fallbackMessage);
  }

  return data;
}

function safeText(value) {
  // Escape text before placing it inside HTML templates.
  return String(value ?? '').replace(/[&<>"']/g, function (character) {
    const replacements = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };

    return replacements[character];
  });
}

function formatDate(value) {
  if (!value || /^not specified$/i.test(String(value))) {
    return 'Not specified';
  }

  const rawDate = String(value).trim();
  const hasYear = /\b\d{4}\b/.test(rawDate);
  const dateText = hasYear ? rawDate : `${rawDate}, ${new Date().getFullYear()}`;
  const parsedDate = new Date(dateText);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'Not specified';
  }

  return parsedDate.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}


// -------------------- Analyze a meeting --------------------
analyzeBtn.addEventListener('click', async function () {
  if (analysisRunning) {
    return;
  }

  const transcript = transcriptInput.value.trim();
  errorMessage.textContent = '';

  if (transcript.length < 30) {
    errorMessage.textContent = 'Please add a little more meeting detail before analyzing.';
    return;
  }

  if (transcript.length > 30000) {
    errorMessage.textContent = 'Please keep the transcript under 30,000 characters.';
    return;
  }

  analysisRunning = true;
  analyzeBtn.disabled = true;
  analyzeBtn.textContent = 'Analyzing meeting...';

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: transcript })
    });

    const data = await readApiResponse(response, 'Meeting analysis is temporarily unavailable.');

    currentAnalysis = data.result;
    currentApprovalId = window.crypto && window.crypto.randomUUID
      ? window.crypto.randomUUID()
      : `${Date.now()}-${Math.random()}`;

    approvalSaved = false;
    savedActionIndexes = new Set();
    document.getElementById('successMessage').textContent = '';

    showAnalysis(currentAnalysis);
    resultsSection.classList.remove('hidden');
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (error) {
    errorMessage.textContent = error.message || 'Could not reach the server. Please try again.';
  } finally {
    analysisRunning = false;
    analyzeBtn.disabled = false;
    analyzeBtn.innerHTML = '<span>✦</span> Analyze meeting <span class="button-arrow">→</span>';
  }
});


// -------------------- Display AI meeting results --------------------
function showAnalysis(result) {
  document.getElementById('meetingTitle').textContent = result.meeting_title || 'Meeting insights';
  document.getElementById('meetingSummary').textContent = result.meeting_summary || 'No summary was returned.';

  const keyPoints = Array.isArray(result.key_points) ? result.key_points : [];
  const decisions = Array.isArray(result.decisions) ? result.decisions : [];
  const actionItems = Array.isArray(result.action_items) ? result.action_items : [];

  document.getElementById('keyPoints').innerHTML = keyPoints
    .map(function (point) {
      return `<li>${safeText(point)}</li>`;
    })
    .join('');

  document.getElementById('decisionsList').innerHTML = decisions
    .map(function (decision) {
      return `<li>${safeText(decision)}</li>`;
    })
    .join('') || '<li>No decisions were identified.</li>';

  document.getElementById('followUpEmail').value = result.follow_up_email || '';
  document.getElementById('actionCount').textContent =
    `${actionItems.length} task${actionItems.length === 1 ? '' : 's'}`;

  document.getElementById('reviewTasks').innerHTML = actionItems
    .map(function (item, index) {
      const allowedPriorities = ['High', 'Medium', 'Low'];
      const priority = allowedPriorities.includes(item.priority) ? item.priority : 'Medium';

      return `
        <label class="review-task">
          <input type="checkbox" class="approve-check" data-index="${index}" checked>
          <span>
            <strong>${safeText(item.task)}</strong>
            <small>${safeText(item.owner || 'Unassigned')} · ${safeText(item.deadline || 'Not specified')}</small>
          </span>
          <span class="priority ${priority.toLowerCase()}">${priority}</span>
        </label>
      `;
    })
    .join('') || '<div class="empty-state"><strong>No action items found</strong><small>The transcript did not contain clear tasks.</small></div>';

  document.getElementById('reviewStatus').textContent = 'REVIEW REQUIRED';
  document.getElementById('reviewStatus').classList.remove('approved-label');
  document.getElementById('reviewTasks').classList.remove('saved-review-tasks');

  approveBtn.disabled = actionItems.length === 0;
  approveBtn.innerHTML = 'Approve & save actions <span>→</span>';
}


// -------------------- Approve and save selected tasks --------------------
approveBtn.addEventListener('click', async function () {
  if (!currentAnalysis || approvalSaved || approvalRunning) {
    return;
  }

  const selectedIndexes = Array.from(document.querySelectorAll('.approve-check:checked'))
    .map(function (checkbox) {
      return Number(checkbox.dataset.index);
    });

  const allItems = Array.isArray(currentAnalysis.action_items)
    ? currentAnalysis.action_items
    : [];

  const selectedItems = allItems
    .map(function (item, index) {
      return { ...item, _source_index: index };
    })
    .filter(function (_item, index) {
      return selectedIndexes.includes(index) && !savedActionIndexes.has(index);
    });

  if (selectedItems.length === 0) {
    showToast('Select at least one action item first.');
    return;
  }

  approvalRunning = true;
  approveBtn.disabled = true;
  document.querySelectorAll('.approve-check').forEach(function (checkbox) {
    checkbox.disabled = true;
  });
  approveBtn.textContent = 'Saving approved actions...';

  try {
    const response = await fetch('/api/approve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action_items: selectedItems,
        approval_id: currentApprovalId
      })
    });

    const data = await readApiResponse(response, 'Could not save actions.');

    // Remember which action items have already been saved in this analysis.
    selectedItems.forEach(function (item) {
      savedActionIndexes.add(item._source_index);
    });

    const totalActionItems = allItems.length;
    approvalSaved = savedActionIndexes.size === totalActionItems;

    // Lock the saved checkboxes, but keep remaining items available for approval.
    document.querySelectorAll('.approve-check').forEach(function (checkbox) {
      const itemIndex = Number(checkbox.dataset.index);
      if (savedActionIndexes.has(itemIndex)) {
        checkbox.checked = true;
        checkbox.disabled = true;
      }
    });

    const reviewStatus = document.getElementById('reviewStatus');
    reviewStatus.textContent = approvalSaved ? 'APPROVED / SAVED' : 'PARTIALLY SAVED';
    reviewStatus.classList.add('approved-label');
    document.getElementById('reviewTasks').classList.add('saved-review-tasks');

    if (approvalSaved) {
      approveBtn.textContent = 'Actions saved';
      approveBtn.disabled = true;
    } else {
      approveBtn.textContent = 'Save remaining actions →';
      approveBtn.disabled = false;
    }

    const newTaskCount = Number(data.new_task_count || 0);
    const reminderCount = data.created_events ? data.created_events.length : 0;
    document.getElementById('successMessage').textContent =
      `✓ ${newTaskCount} new tasks saved · ${reminderCount} mock reminders created.`;

    showToast('Your approved actions are saved.');
    await loadDashboard();
  } catch (error) {
    showToast(error.message);

    document.querySelectorAll('.approve-check').forEach(function (checkbox) {
      const itemIndex = Number(checkbox.dataset.index);
      checkbox.disabled = savedActionIndexes.has(itemIndex);
    });

    approveBtn.disabled = false;
    approveBtn.innerHTML = 'Approve & save actions <span>→</span>';
  } finally {
    approvalRunning = false;
  }
});


// -------------------- Copy the follow-up email --------------------
document.getElementById('copyEmailBtn').addEventListener('click', async function () {
  const emailField = document.getElementById('followUpEmail');
  const emailText = emailField.value;

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(emailText);
    } else {
      emailField.focus();
      emailField.select();

      if (!document.execCommand('copy')) {
        throw new Error('Copy failed');
      }
    }

    showToast('Follow-up email copied.');
  } catch (_error) {
    showToast('Select and copy the email text manually.');
  }
});


// -------------------- Update a saved task status --------------------
async function updateTask(taskId, newStatus, statusSelect) {
  if (statusSelect.dataset.updating === 'true') {
    return;
  }

  const previousStatus = statusSelect.dataset.previousStatus;
  statusSelect.dataset.updating = 'true';
  statusSelect.disabled = true;

  try {
    const response = await fetch(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });

    const data = await readApiResponse(response, 'Could not update task.');

    statusSelect.dataset.previousStatus = data.task.status;

    const completedCount = Array.from(document.querySelectorAll('[data-task-id]'))
      .filter(function (select) {
        return select.value === 'Completed';
      }).length;

    document.getElementById('completedTasks').textContent = completedCount;
  } catch (error) {
    statusSelect.value = previousStatus;
    showToast(error.message);
  } finally {
    statusSelect.disabled = false;
    statusSelect.dataset.updating = 'false';
  }
}


// -------------------- Load saved tasks and reminders --------------------
async function loadDashboard() {
  try {
    const response = await fetch('/api/dashboard');
    const data = await readApiResponse(response, 'Could not load data.');

    const tasks = Array.isArray(data.tasks) ? data.tasks : [];
    const events = Array.isArray(data.events) ? data.events : [];

    document.getElementById('totalTasks').textContent = tasks.length;
    document.getElementById('completedTasks').textContent =
      tasks.filter(function (task) {
        return task.status === 'Completed';
      }).length;
    document.getElementById('totalEvents').textContent = events.length;

    const taskList = document.getElementById('taskList');

    if (tasks.length === 0) {
      taskList.innerHTML = `
        <div class="empty-state">
          <span>☷</span>
          <strong>No saved tasks yet</strong>
          <small>Analyze a meeting and approve its action items to get started.</small>
        </div>
      `;
    } else {
      taskList.innerHTML = tasks.map(function (task) {
        const priority = task.priority || 'Medium';
        const status = task.status || 'Pending';
        const savedDate = task.created_at || 'Unknown';

        return `
          <div class="task-row">
            <div>
              <div class="task-name">${safeText(task.task)}</div>
              <div class="task-meta">${safeText(task.owner)} · Due ${safeText(formatDate(task.deadline))}</div>
            </div>
            <div class="task-owner">
              <span class="priority ${safeText(priority.toLowerCase())}">${safeText(priority)}</span>
            </div>
            <div class="task-dates">
              <div class="task-meta"><b>Saved on</b> ${safeText(savedDate)}</div>
              <div class="task-meta"><b>Deadline</b> ${safeText(formatDate(task.deadline))}</div>
            </div>
            <select aria-label="Update task status" data-task-id="${safeText(task.id)}">
              <option ${status === 'Pending' ? 'selected' : ''}>Pending</option>
              <option ${status === 'In Progress' ? 'selected' : ''}>In Progress</option>
              <option ${status === 'Completed' ? 'selected' : ''}>Completed</option>
            </select>
          </div>
        `;
      }).join('');
    }

    // Add a change listener to every task status dropdown.
    document.querySelectorAll('[data-task-id]').forEach(function (select) {
      select.dataset.previousStatus = select.value;
      select.addEventListener('change', function () {
        updateTask(this.dataset.taskId, this.value, this);
      });
    });

    const calendarList = document.getElementById('calendarList');

    if (events.length === 0) {
      calendarList.innerHTML = `
        <div class="empty-state">
          <span>▦</span>
          <strong>No reminders yet</strong>
          <small>Deadlines from approved action items will appear here.</small>
        </div>
      `;
    } else {
      calendarList.innerHTML = events.map(function (event) {
        return `
          <article class="calendar-item">
            <div class="calendar-date">▦<br>${safeText(formatDate(event.date))}</div>
            <div>
              <strong>${safeText(event.title)}</strong>
              <small>${safeText(event.owner)} · Mock calendar reminder</small>
            </div>
          </article>
        `;
      }).join('');
    }
  } catch (error) {
    showToast(error.message || 'Could not load your workspace data.');
  }
}


// Load saved workspace information when the page opens.
loadDashboard();
