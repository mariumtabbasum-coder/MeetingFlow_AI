# MeetingFlow AI

**Meeting Notes to Action Items Agent** — a beginner-friendly Generative AI project for turning meeting conversations into organized next steps.

MeetingFlow AI reads a meeting transcript and prepares a meeting summary, key points, decisions, action items, and a follow-up email. The user reviews the suggested tasks and chooses which ones to approve. Python then saves the approved tasks and creates local mock calendar reminders.

## Features

- Analyze a pasted meeting transcript with the Gemini API.
- Generate a meeting title, summary, key points, decisions, action items, and follow-up email.
- Identify task owners, deadlines, and priorities.
- Review and select action items before saving.
- Save approved tasks in a local JSON file.
- Create one mock reminder for each approved task that has a valid deadline.
- Update task status: Pending, In Progress, or Completed.
- Show saved tasks and reminders on the dashboard.
- Responsive dashboard built with HTML, CSS, and JavaScript.

## Technology used

| Part | Technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Python, Flask |
| AI | Gemini API (`google-genai`) |
| Environment variables | `python-dotenv` |
| Local storage | JSON files |

No database is required for this project.

## Project structure

```text
MeetingFlow_AI/
│
├── app.py                  # Flask routes, Gemini calls, and Python tools
├── requirements.txt        # Python packages needed by the project
├── .env.example            # Example environment settings
├── .gitignore              # Files that should not be uploaded to GitHub
├── sample_meeting.txt      # Sample transcript for testing
│
├── data/
│   ├── tasks.json          # Saved action items
│   └── events.json         # Local mock calendar reminders
│
├── templates/
│   └── index.html          # Dashboard structure
│
├── static/
│   ├── css/
│   │   └── style.css       # Dashboard design and responsive styles
│   └── js/
│       └── app.js          # Browser actions and API requests
│
├── docs/
│   └── index.html          # Static project overview for GitHub Pages
│
├── VIVA_GUIDE.md
├── PROJECT_REPORT.md
├── SUBMISSION_CHECKLIST.md
└── DEPLOYMENT_NOTES.md
```

## Run the project locally

### 1. Open the project

Extract the ZIP file and open the `MeetingFlow_AI` folder in VS Code.

### 2. Create a virtual environment

On Windows:

```bash
python -m venv venv
venv\Scripts\activate
```

On macOS or Linux:

```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. Install the required packages

```bash
pip install -r requirements.txt
```

### 4. Add the Gemini API key

1. Make a copy of `.env.example` in the same folder.
2. Rename the copy to `.env`.
3. Open `.env` and replace the example value with your own Gemini API key.
4. Save the file.

Never upload `.env` to GitHub or share screenshots that show the API key.

### 5. Start Flask

```bash
python app.py
```

### 6. Open the application

Open this address in your browser:

```text
http://127.0.0.1:5000
```

Paste the transcript from `sample_meeting.txt` into the Meeting Analyzer and click **Analyze meeting**.

## How the application works

1. The user pastes a meeting transcript into the dashboard.
2. JavaScript sends the transcript to the Flask `/api/analyze` route.
3. Flask sends the transcript and instructions to Gemini.
4. Gemini returns structured JSON with the meeting information.
5. JavaScript displays the summary, decisions, action items, and email.
6. The user selects the action items that should be saved.
7. Flask calls `save_action_items()` to save the selected tasks in `data/tasks.json`.
8. Flask calls `create_calendar_events()` to create mock reminders for tasks with valid deadlines.
9. The dashboard loads the saved tasks and reminders from the JSON files.
10. When a task status changes, JavaScript sends the update to Flask and Flask saves it in the JSON file.

## Custom Python tools

### `save_action_items()`

Saves the action items approved by the user. Each task receives a unique ID and starts with the `Pending` status. The function also checks whether the same approval item has already been saved.

### `create_calendar_events()`

Creates a local reminder for an approved task when it has a valid deadline. It checks the task ID so the same task does not receive duplicate reminders.

These are Python functions used as tools in the approval-based workflow. The project does not connect to Google Calendar or Outlook.

## API routes

| Route | Method | Purpose |
|---|---|---|
| `/` | GET | Open the dashboard |
| `/api/analyze` | POST | Analyze a transcript with Gemini |
| `/api/approve` | POST | Save selected action items and create mock reminders |
| `/api/dashboard` | GET | Load saved tasks and reminders |
| `/api/tasks/<task_id>` | PATCH | Update a task status |

## Important project notes

- The AI suggests tasks; the user must approve them before they are saved.
- Tasks are stored in JSON files, not in a database.
- Calendar reminders are local mock records, not real calendar invitations.
- AI can misunderstand a transcript, so users should review task details before approval.
- Gemini analysis requires a valid API key and an internet connection.
- Do not commit `.env`, virtual environment folders, or private API keys to GitHub.

## GitHub and hosting

GitHub is suitable for storing and submitting the source code. GitHub Pages can only host the static overview page in `docs/`; it cannot run the Flask backend or securely use the Gemini API key. To publish the complete working application, use a Python-capable hosting service and add the Gemini key through that service's environment-variable settings.

### Deploying the Flask app to Vercel

The Flask application is exposed as `app` in the root `app.py` file, which Vercel detects as a Flask entrypoint. No custom `vercel.json` routing is needed. Vercel installs packages from `requirements.txt` and serves Flask routes, templates, and static assets.

Local runs use `data/tasks.json` and `data/events.json`. Vercel runs use a private Vercel Blob file at `meetingflow/data.json`, which stores both lists together. Vercel's deployment filesystem is not used for persistent task data.

To configure storage:

1. Open the Vercel project **Storage** tab and create a **private Blob** store.
2. Connect the store to this project and select the environments to use (Production, Preview, and Development as needed).
3. Redeploy after connecting the store.

The connection provides `BLOB_STORE_ID` and `VERCEL_OIDC_TOKEN` to Vercel Functions. The Vercel SDK reads these automatically; do not add the OIDC token manually or expose it in frontend code. If using a read-write token instead, connect the store with `BLOB_READ_WRITE_TOKEN` enabled. Do not commit any Blob credential.

The application uses the official synchronous Python API, `from vercel.blob import sync as blob`, from the `vercel` package in `requirements.txt`. Flask calls `get_blob` and `put_blob` directly and lets the SDK resolve the connected OIDC credentials.

In **Project Settings -> Environment Variables**, also configure `GEMINI_API_KEY` and `GEMINI_MODEL` for transcript analysis. The dashboard can open without Gemini credentials, but analysis requires them. If Blob configuration is missing, task and dashboard API requests return a clear error instead of using temporary local storage.
