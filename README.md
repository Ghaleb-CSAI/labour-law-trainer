# Lebanese Labour Law Trainer

Exam practice app for the Labour Law course (Lebanese University, Faculty of Engineering): definitions, true/false with corrections, enumerate, matching, case studies, multiple choice, key numbers and a timed mock exam.

Live site: https://ghaleb-csai.github.io/labour-law-trainer/

## How it is built

| File | What it holds |
| --- | --- |
| `index.html` | Page shell: cover band, sign-in gate, account dialog |
| `css/app.css` | All styles (light and dark themes) |
| `js/data.js` | Course content. Progress keys are `type:index`, so keep the order of existing items and add new ones at the end |
| `js/app.js` | Practice engine (rounds of 10, smart order: unseen, then mistakes, then known), the chapter cedar, XP, ranks, daily goal, every mode |
| `js/cloud.js` | Firebase accounts, progress sync and the owner-only Members page |
| `admin.html` | Owner-only live members dashboard |

Accounts and progress are stored in Firebase (project `labour-law-trainer`), shared with the CDM app and the [Turbomachinery lab](https://ghaleb-csai.github.io/turbomachinery-lab/): one account works in all three. Each app records its visits on the member's own record (`visits` for this app, `cdm` for CDM, `turbo` for the Turbomachinery lab), and the Members page and `admin.html` show all three. Access is controlled by Firestore security rules: each user reads and writes only their own record; only the app owner can list members. The rules list the fields a record may hold, so `cdm` and `turbo` must be in that list for those apps' visits to be saved.
