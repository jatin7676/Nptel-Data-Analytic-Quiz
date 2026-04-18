# NPTEL Quiz Trainer

This project is a Next.js quiz app built from your `data.pdf` question file.

It supports:
- Week selection (1 to 12)
- Ordered questions by week
- Mixed (shuffled) question mode
- Submit test anytime during attempt
- End-of-quiz result with correct, incorrect, and unmarked counts
- Post-submit history for correct, wrong, and unmarked questions with explanation/reason

## Run App

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Question Data Source

Questions are generated from `data.pdf` into:
- `src/data/questions.json`

Scripts:
- `scripts/extract-data-text.mjs`
- `scripts/build-question-bank.mjs`

Rebuild question bank from `data.pdf`:

```bash
npm run build:questions
```

This command extracts text from `data.pdf` and rebuilds the JSON question bank with options, answer, theory, and explanation.

## Build For Production

```bash
npm run build
npm run start
```
