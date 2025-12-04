# Automation Anywhere – UI & API Automation (Playwright + POM)

This project contains automation for the three required use cases using  
**Playwright**, **TypeScript**, and the **Page Object Model (POM)** design pattern.

Automation includes:
- UI Automation for Task Bot creation (Message Box Task)
- UI Automation for Form Builder (Text input + File Upload)
- API Automation for Learning Instance creation

---

## 📁 Project Structure

AA-Automation/
│
├── pages/ # Page Object Model (POM) classes
│ ├── loginPage.ts
│ ├── automationMenuPage.ts
│ ├── taskBotPage.ts
│ ├── formBuilderPage.ts
│
├── tests/
│ ├── ui/
│ │ ├── messageBox.spec.ts # Use Case 1
│ │ ├── formUpload.spec.ts # Use Case 2
│ │ └── api/
│ │ └── learningInstance.api.spec.ts # Use Case 3 (API)
│
├── fixtures/
│ └── users.json # Test credentials
│
├── .env # Environment variables (optional)
├── package.json
├── playwright.config.ts
└── README.md

yaml
Copy code

---

# 🚀 **Tech Stack**

- **Playwright** (UI + API automation)
- **TypeScript**
- **Page Object Model (POM)**
- **dotenv** for environment variables

---

# 🔐 Environment Setup

1. Install node modules:
```bash
npm install
Install Playwright browsers:

bash
Copy code
npx playwright install
Add environment variables (optional) in .env:

ini
Copy code
AA_USERNAME=<your-email>
AA_PASSWORD=<your-password>
AA_BASE_URL=https://community.cloud.automationanywhere.digital
Credentials are only needed for UI login.
API login cannot be performed using username/password on AA Community Edition.

🧪 How to Run Tests
Run ALL tests
bash
Copy code
npm test
Run UI tests only
bash
Copy code
npm run test:ui
Run API test only
bash
Copy code
npx playwright test tests/ui/api/learningInstance.api.spec.ts
Run tests with browser visible
bash
Copy code
npm run test:headed
Open Playwright Test Report
bash
Copy code
npx playwright show-report
📝 Use Case Coverage

✅ Use Case 1: Message Box Task (UI Automation)
Flow Automated:

Login to Control Room
Navigate → Automation → Create → Task Bot
Enter Task Bot name
Add Message Box action from Actions panel
Fill message text
Save the Task Bot

Assert:
All UI elements visible
Interaction works
Successful save message

Files:

pages/loginPage.ts
pages/taskBotPage.ts
tests/ui/messageBox.spec.ts

<img width="1859" height="882" alt="Screenshot 2025-12-05 010723" src="https://github.com/user-attachments/assets/1db5d83f-bf74-4208-aa8e-3b7e7c057075" />


✅ Use Case 2: Form Builder With Upload (UI Automation)
Flow Automated:

Login

Navigate → Automation → Create Form
Drag & drop:
Text Box
File Upload
Enter text
Upload a file (PDF/Image)
Save

Validate:
UI elements visible
File upload success
Form saved successfully

Files:
pages/formBuilderPage.ts
tests/ui/formUpload.spec.ts

<img width="1848" height="878" alt="Screenshot 2025-12-05 010817" src="https://github.com/user-attachments/assets/9a1ca02f-e8de-463e-8528-9c2563b71ab5" />
<img width="1217" height="703" alt="Screenshot 2025-12-03 113637" src="https://github.com/user-attachments/assets/29ddf2ea-61bc-4853-be22-6f7a9b0debc7" />

🛠 Use Case 3: Learning Instance (API Automation)
⚠ Important Note About AA Community Edition
API authentication using:

bash
Copy code
POST /v2/authenticate
POST /api/v1/auth/login
returns:

pgsql
Copy code
401 - Access token expected in the 'X-Authorization' header
This is because Community Edition does NOT allow programmatic login via API.

✔ Correct Approach for API Testing
Log in manually in browser

Open DevTools > Network
Create a Learning Instance in UI
Capture the API call and copy X-Authorization token
Use that token in Playwright API test to validate Learning Instance creation

API Validations Performed:
HTTP response code (200/201)

JSON body fields:
id
name
status
Schema validation
Correct payload structure
Functional correctness

File:
tests/ui/api/learningInstance.api.spec.ts

💡 Key Design Choices
✔ Page Object Model
All UI tests use POM to keep selectors, actions, and flows reusable.

✔ Test Assertions
Visibility checks
Functional flow assertions
API status + body verification

✔ Environment Configurable
Base URL, username, and password managed via .env.

✔ Playwright APIRequestContext
Used for backend API calls with token authentication.

🧹 How to Add New Tests
Create a new file inside tests/ui or tests/api
Add a new Page Object inside pages/
Import POM class and write test using Playwright test runner
Use fixtures for test data

🏁 Final Notes
The project demonstrates a full UI + API automation solution using Playwright.
All test cases follow clean coding and a modular POM structure.
API authentication constraints of AA Community Edition are handled correctly.
Suitable for interview, assignment submission, or portfolio project.

👨‍💻 Author
Automation Project by Pratham Gera
