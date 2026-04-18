import fs from "fs";
import path from "path";

const root = process.cwd();
const inputPath = path.join(root, "parsed-data.txt");
const outputPath = path.join(root, "src", "data", "questions.json");

const text = fs.readFileSync(inputPath, "utf8");
const lines = text
  .split(/\r?\n/)
  .map((line) => line.replace(/\t+/g, " ").replace(/\s+/g, " ").trim())
  .filter((line) => line.length > 0)
  .filter((line) => !/^\d+\s*\|\s*P\s*a\s*g\s*e$/i.test(line))
  .filter((line) => !/^-- \d+ of \d+ --$/i.test(line))
  .filter((line) => !/^\*+ End of the Page \*+$/i.test(line));

function normalizeText(value) {
  return value
    .toLowerCase()
    .replace(/^[a-d]\)\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function stripOptionPrefix(value) {
  return value.replace(/^[a-d]\)\s*/i, "").trim();
}

function parseWeek(line) {
  const direct = line.match(/^WEEK\s*(\d+)$/i) || line.match(/^Week\s*(\d+)$/i);
  if (direct) return Number(direct[1]);

  const assignment =
    line.match(/^WEEK\s*(\d+)\s*:\s*ASSIGNMENT\s*\d+$/i) ||
    line.match(/^Week\s*(\d+)\s*:\s*Assignment\s*\d+$/i);
  if (assignment) return Number(assignment[1]);

  const header = line.match(/WEEK\s*(\d+)/i);
  if (header && /DATA ANALYTICS WITH PYTHON/i.test(line)) {
    return Number(header[1]);
  }

  return null;
}

function pushLine(target, line) {
  if (!line) return;
  target.push(line);
}

const rawQuestions = [];
let currentWeek = null;
let currentQuestionNumber = 0;
let current = null;
let section = null;
let currentOptionIndex = -1;

function flushQuestion() {
  if (!current) return;

  const questionText = current.question.join(" ").replace(/\s+/g, " ").trim();
  const theory = current.theory.join(" ").replace(/\s+/g, " ").trim();
  const explanation = current.explanation.join(" ").replace(/\s+/g, " ").trim();
  const answerRaw = current.answer.join(" ").replace(/\s+/g, " ").trim();
  const options = current.options.map((opt) => opt.replace(/\s+/g, " ").trim()).filter(Boolean);

  if (current.week && questionText && options.length === 4 && answerRaw) {
    rawQuestions.push({
      week: current.week,
      qNo: current.qNo,
      question: questionText,
      options,
      answerRaw,
      theory,
      explanation,
    });
  }

  current = null;
  section = null;
  currentOptionIndex = -1;
}

for (const line of lines) {
  const week = parseWeek(line);
  if (week !== null) {
    flushQuestion();
    currentWeek = week;
    currentQuestionNumber = 0;
    continue;
  }

  if (/^Question\s+\d+/i.test(line)) {
    flushQuestion();
    const qNoMatch = line.match(/^Question\s+(\d+)/i);
    currentQuestionNumber = qNoMatch ? Number(qNoMatch[1]) : currentQuestionNumber + 1;
    current = {
      week: currentWeek,
      qNo: currentQuestionNumber,
      question: [],
      options: [],
      answer: [],
      theory: [],
      explanation: [],
    };
    section = null;
    currentOptionIndex = -1;
    continue;
  }

  if (!current) {
    continue;
  }

  if (/^question\s*:-$/i.test(line)) {
    section = "question";
    currentOptionIndex = -1;
    continue;
  }

  if (/^options\s*:-$/i.test(line)) {
    section = "options";
    currentOptionIndex = -1;
    continue;
  }

  if (/^answer\s*:-$/i.test(line)) {
    section = "answer";
    currentOptionIndex = -1;
    continue;
  }

  if (/^theory\s*:-$/i.test(line)) {
    section = "theory";
    currentOptionIndex = -1;
    continue;
  }

  if (/^solution\s*\/\s*explanation\s*:-$/i.test(line)) {
    section = "explanation";
    currentOptionIndex = -1;
    continue;
  }

  if (section === "options") {
    const optionMatch = line.match(/^([a-d])\)\s*(.*)$/i);
    if (optionMatch) {
      current.options.push(optionMatch[2].trim());
      currentOptionIndex = current.options.length - 1;
      continue;
    }

    if (currentOptionIndex >= 0) {
      current.options[currentOptionIndex] = `${current.options[currentOptionIndex]} ${line}`.trim();
      continue;
    }
  }

  if (section === "question") {
    pushLine(current.question, line);
    continue;
  }

  if (section === "answer") {
    pushLine(current.answer, line);
    continue;
  }

  if (section === "theory") {
    pushLine(current.theory, line);
    continue;
  }

  if (section === "explanation") {
    pushLine(current.explanation, line);
    continue;
  }
}

flushQuestion();

const uniqueQuestions = [];
const seen = new Set();

for (const item of rawQuestions) {
  const key = `${item.week}::${normalizeText(item.question)}`;
  if (seen.has(key)) continue;
  seen.add(key);

  const answerText = stripOptionPrefix(item.answerRaw);
  const answerLetterMatch = item.answerRaw.match(/^([a-d])\)/i);
  let correctIndex = -1;

  if (answerLetterMatch) {
    correctIndex = answerLetterMatch[1].toLowerCase().charCodeAt(0) - 97;
  }

  if (correctIndex < 0 || correctIndex > 3) {
    const normalizedAnswer = normalizeText(answerText);
    correctIndex = item.options.findIndex((opt) => normalizeText(opt) === normalizedAnswer);
  }

  uniqueQuestions.push({
    id: `w${item.week}-q${item.qNo}`,
    week: item.week,
    question: item.question,
    options: item.options,
    correctAnswer: answerText,
    correctIndex: correctIndex >= 0 ? correctIndex : null,
    theory: item.theory,
    explanation: item.explanation,
  });
}

const filtered = uniqueQuestions
  .filter((q) => q.week !== null && q.week >= 1 && q.week <= 12)
  .sort((a, b) => a.week - b.week || a.qNo - b.qNo || a.question.localeCompare(b.question));

const counters = new Map();
const allQuestions = filtered.map((q) => {
  const nextCount = (counters.get(q.week) ?? 0) + 1;
  counters.set(q.week, nextCount);

  return {
    ...q,
    id: `w${q.week}-q${nextCount}`,
  };
});

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(allQuestions, null, 2) + "\n", "utf8");

const byWeek = allQuestions.reduce((acc, q) => {
  acc[q.week] = (acc[q.week] ?? 0) + 1;
  return acc;
}, {});

const graded = allQuestions.filter((q) => q.correctIndex !== null).length;
console.log("Generated", allQuestions.length, "questions.");
console.log("Graded questions:", graded, "Ungraded:", allQuestions.length - graded);
console.log("By week:", byWeek);
