# MeetingFlow AI

**Meeting Notes to Action Items Agent** — a beginner-friendly Generative AI project for turning meeting conversations into organized next steps.

MeetingFlow AI reads a meeting transcript and prepares a meeting summary, key points, decisions, action items, and a follow-up email. The user reviews the suggested tasks and chooses which ones to approve. The browser saves approved tasks and mock calendar reminders in localStorage.

## Features

- Analyze a pasted meeting transcript with the Gemini API.
- Generate a meeting title, summary, key points, decisions, action items, and follow-up email.
- Identify task owners, deadlines, and priorities.
- Review and select action items before saving.
- Save approved tasks and reminders in browser localStorage.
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
| Local storage | Browser localStorage |

No database is required for this project.

## Project structure

```text
MeetingFlow_AI/
│
├── app.py                  # Flask page and Gemini analysis route
├── requirements.txt        # Python packages needed by the project
├── .env.example            # Example environment settings
├── .gitignore              # Files that should not be uploaded to GitHub
├── sample_meeting.txt      # Sample transcript for testing
│
├── data/
│   ├── tasks.json          # Legacy JSON file; not used for task saving
│   └── events.json         # Legacy JSON file; not used for task saving
│
├── templates/
│   └── index.html          # Dashboard structure
│
├── static/
│   ├── css/
│   │   └── style.css       # Dashboard design and responsive styles
│   └── js/
│       └── app.js          # Browser actions, localStorage, and Gemini request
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
7. JavaScript saves the selected tasks and any dated reminders together in browser localStorage.
8. The dashboard reads the saved tasks and reminders from localStorage when it opens or refreshes.
9. When a task status changes, JavaScript updates localStorage directly.

## Task and reminder storage

JavaScript stores tasks and reminders together under the `meetingflow_workspace_data` localStorage key. Task IDs, approval IDs, source indexes, titles, owners, deadlines, priorities, and statuses are saved. A reminder is created for a dated task and uses its task ID to prevent duplicates.

## API routes

| Route | Method | Purpose |
|---|---|---|
| `/` | GET | Open the dashboard |
| `/api/analyze` | POST | Analyze a transcript with Gemini |

## Important project notes

- The AI suggests tasks; the user must approve them before they are saved.
- Tasks and reminders are stored in the current browser using localStorage; Flask does not save them.
- Calendar reminders are local mock records, not real calendar invitations.
- AI can misunderstand a transcript, so users should review task details before approval.
- Gemini analysis requires a valid API key and an internet connection.
- Do not commit `.env`, virtual environment folders, or private API keys to GitHub.

## GitHub and hosting

GitHub is suitable for storing and submitting the source code. GitHub Pages can only host the static overview page in `docs/`; it cannot run the Flask backend or securely use the Gemini API key. To publish the complete working application, use a Python-capable hosting service and add the Gemini key through that service's environment-variable settings.

### Deploying the Flask app to Vercel

The Flask application is exposed as `app` in the root `app.py` file, which Vercel detects as a Flask entrypoint. No custom `vercel.json` routing is needed. Vercel installs packages from `requirements.txt` and serves Flask routes, templates, and static assets.

Approved tasks, task statuses, and reminders are saved in the browser using localStorage on both local and deployed versions. This keeps persistence independent of Vercel serverless files and requires no database or storage SDK.

No storage service setup is needed. In Vercel Project Settings, configure `GEMINI_API_KEY` and `GEMINI_MODEL` for transcript analysis. The dashboard and localStorage task features can open without Gemini credentials, but transcript analysis requires them. localStorage belongs to the browser and deployed website origin; it does not sync tasks between different browsers or devices.
