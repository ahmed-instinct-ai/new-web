function createTextElement(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

function createQuestionBadge(question) {
  const importance = question.importance ?? 0;
  const { examBadge } = question;
  if (!examBadge && !question.pastExam && importance === 0) return null;

  const text = examBadge?.text ?? (question.pastExam ? "past exam👑" : `imp${"⭐".repeat(importance)}`);
  const badge = createTextElement("span", text);
  badge.className = "mcq-badge";
  badge.setAttribute("role", "img");
  badge.setAttribute("aria-label", examBadge?.label ?? (question.pastExam ? "Past exam" : `Importance ${importance} out of 3`));
  return badge;
}

function createCitations(question) {
  if (!Array.isArray(question.citations) || question.citations.length === 0) return null;
  const box = document.createElement("div");
  box.className = "mcq-citations";
  box.hidden = true;
  for (const citation of question.citations) {
    const item = document.createElement("blockquote");
    item.className = "mcq-citation";
    const link = document.createElement("a");
    link.href = `lecture.html?id=${encodeURIComponent(citation.lectureId)}&block=${citation.blockIndex}`;
    link.textContent = `From the lecture: ${citation.lectureTitle} (open in lecture)`;
    item.append(createTextElement("p", citation.excerpt), link);
    box.append(item);
  }
  return box;
}

function renderQuestion(question, index) {
  const fieldset = document.createElement("fieldset");
  const legend = createTextElement("legend", `${index + 1}. ${question.question}`);
  const feedback = document.createElement("p");
  fieldset.className = "mcq-question";
  feedback.className = "mcq-feedback";
  feedback.setAttribute("role", "status");
  fieldset.append(legend);
  const badge = createQuestionBadge(question);
  if (badge) fieldset.append(badge);

  for (const option of question.options) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = `question-${index}`;
    input.value = option.id;
    input.addEventListener("change", () => {
      const result = input.value === question.correctOptionId ? "Correct." : "Incorrect.";
      feedback.textContent = `${result} ${question.explanation}`;
      const box = fieldset.querySelector(".mcq-citations");
      if (box) box.hidden = false;
    });
    label.append(input, createTextElement("span", option.text));
    fieldset.append(label);
  }

  fieldset.append(feedback);
  const citations = createCitations(question);
  if (citations) fieldset.append(citations);
  return fieldset;
}

function renderWrittenQuestion(question, index) {
  const card = document.createElement("article");
  card.className = "mcq-question written-question";
  const prompt = createTextElement("p", `${index + 1}. ${question.question}`);
  prompt.className = "written-prompt";
  card.append(prompt);
  if (question.examBadge) card.append(createQuestionBadge(question));

  const reveal = document.createElement("details");
  const summary = createTextElement("summary", "Show answer");
  const savedOption = question.options.find(option => option.id === question.correctOptionId);
  const answer = question.writtenAnswer ?? savedOption?.text ?? "Answer unavailable.";
  reveal.append(summary, createTextElement("p", answer));
  reveal.addEventListener("toggle", () => {
    summary.textContent = reveal.open ? "Hide answer" : "Show answer";
  });
  card.append(reveal);
  return card;
}

function loadPracticeQuestions(semester) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `content/${semester}/mcqs.js`;
    script.addEventListener("load", () => {
      if (Array.isArray(window.practiceQuestions)) {
        resolve(window.practiceQuestions);
        return;
      }

      const legacyBank = window.lectureMcqs;
      if (!legacyBank || typeof legacyBank !== "object" || Array.isArray(legacyBank)) {
        reject(new Error("Invalid MCQ bank."));
        return;
      }

      resolve(Object.entries(legacyBank).flatMap(([lectureId, questions]) =>
        questions.map(question => ({ ...question, lectureIds: [lectureId] }))
      ));
    });
    script.addEventListener("error", reject);
    document.head.append(script);
  });
}
