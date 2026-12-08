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
const WORKSPACE_STORAGE_KEY = 'meetingflow_workspace_data';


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
  if (await loadDashboard()) {
    showToast('Dashboard refreshed.');
  }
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

function readWorkspaceData() {
  let savedData;

  try {
    savedData = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
  } catch (_error) {
    throw new Error('Browser storage is unavailable. Check your browser privacy settings.');
  }

  if (savedData === null) {
    return { tasks: [], events: [] };
  }

  try {
    const data = JSON.parse(savedData);
    const validRecords = function (records) {
      return Array.isArray(records) && records.every(function (record) {
        return record && typeof record === 'object' && !Array.isArray(record);
      });
    };

    if (!data || !validRecords(data.tasks) || !validRecords(data.events)) {
      throw new Error('Invalid saved workspace data.');
    }
    return data;
  } catch (_error) {
    throw new Error('Saved workspace data could not be read. It was left unchanged.');
  }
}

function saveWorkspaceData(data) {
  try {
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    if (error && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
      throw new Error('Browser storage is full. Remove some saved website data and try again.');
    }
    throw new Error('Could not save to browser storage. Check your browser privacy settings.');
  }
}

function makeId() {
  if (window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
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

function getReminderDate(value) {
  if (!value || /^(not specified|none|n\/a|unknown)$/i.test(String(value).trim())) {
    return null;
  }

  const rawDate = String(value).trim();
  const isoMatch = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const date = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    return date.getFullYear() === Number(isoMatch[1]) &&
      date.getMonth() === Number(isoMatch[2]) - 1 &&
      date.getDate() === Number(isoMatch[3]) ? rawDate : null;
  }

  const hasYear = /\b\d{4}\b/.test(rawDate);
  const dateText = hasYear ? rawDate : `${rawDate}, ${new Date().getFullYear()}`;
  const parsedDate = new Date(dateText);
  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  const year = parsedDate.getFullYear();
  const month = String(parsedDate.getMonth() + 1).padStart(2, '0');
  const day = String(parsedDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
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
    const workspaceData = readWorkspaceData();
    const newlySavedIndexes = [];
    let newTaskCount = 0;
    let newReminderCount = 0;

    selectedItems.forEach(function (item) {
      const existingTask = workspaceData.tasks.find(function (task) {
        return task.approval_id === currentApprovalId &&
          task.source_index === item._source_index;
      });

      const task = existingTask || {
        id: makeId(),
        task: String(item.task || '').trim(),
        owner: String(item.owner || 'Unassigned'),
        deadline: String(item.deadline || 'Not specified'),
        priority: ['High', 'Medium', 'Low'].includes(item.priority) ? item.priority : 'Medium',
        status: 'Pending',
        created_at: new Date().toLocaleString(),
        approval_id: currentApprovalId,
        source_index: item._source_index
      };

      if (!task.task) {
        return;
      }

      if (!existingTask) {
        workspaceData.tasks.push(task);
        newTaskCount += 1;
      }

      const reminderDate = getReminderDate(task.deadline);
      const reminderExists = workspaceData.events.some(function (event) {
        return event.task_id === task.id;
      });

      if (reminderDate && !reminderExists) {
        workspaceData.events.push({
          id: makeId(),
          task_id: task.id,
          title: task.task,
          date: reminderDate,
          owner: task.owner,
          type: 'Mock calendar reminder'
        });
        newReminderCount += 1;
      }

      newlySavedIndexes.push(item._source_index);
    });

    if (newlySavedIndexes.length === 0) {
      throw new Error('No valid selected action items could be saved.');
    }

    // Save tasks and reminders together so they stay in sync.
    saveWorkspaceData(workspaceData);
    newlySavedIndexes.forEach(function (index) {
      savedActionIndexes.add(index);
    });

    const totalActionItems = allItems.length;
    approvalSaved = savedActionIndexes.size === totalActionItems;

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
      approveBtn.textContent = 'Save remaining actions \u2192';
      approveBtn.disabled = false;
    }

    document.getElementById('successMessage').textContent =
      `${newTaskCount} new task${newTaskCount === 1 ? '' : 's'} saved; ${newReminderCount} reminders created.`;

    showToast('Your approved actions are saved.');
    await loadDashboard();
  } catch (error) {
    showToast(error.message || 'Could not save actions in this browser.');

    document.querySelectorAll('.approve-check').forEach(function (checkbox) {
      const itemIndex = Number(checkbox.dataset.index);
      checkbox.disabled = savedActionIndexes.has(itemIndex);
    });

    approveBtn.disabled = false;
    approveBtn.innerHTML = 'Approve & save actions <span>\u2192</span>';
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
    const workspaceData = readWorkspaceData();
    const task = workspaceData.tasks.find(function (savedTask) {
      return savedTask.id === taskId;
    });

    if (!task) {
      throw new Error('Could not find this saved task.');
    }

    task.status = newStatus;
    saveWorkspaceData(workspaceData);
    statusSelect.dataset.previousStatus = newStatus;

    const completedCount = workspaceData.tasks.filter(function (savedTask) {
      return savedTask.status === 'Completed';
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
    const workspaceData = readWorkspaceData();
    const tasks = workspaceData.tasks.slice().sort(function (first, second) {
      const firstDate = getReminderDate(first.deadline);
      const secondDate = getReminderDate(second.deadline);
      if (!firstDate && !secondDate) return 0;
      if (!firstDate) return 1;
      if (!secondDate) return -1;
      return firstDate.localeCompare(secondDate);
    });
    const events = workspaceData.events.slice().sort(function (first, second) {
      return String(first.date || '').localeCompare(String(second.date || ''));
    });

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
    return true;
  } catch (error) {
    showToast(error.message || 'Could not load your workspace data.');
    return false;
  }
}


// Load saved workspace information when the page opens.
loadDashboard();
