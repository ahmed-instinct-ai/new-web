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

let lecturePanel = null;
let lecturePanelFrame = null;
let lecturePanelCitation = null;
let lecturePanelOpenedFromHistory = false;

function closeLecturePanel() {
  if (lecturePanel?.open) lecturePanel.close();
}

function createLecturePanel() {
  const panel = document.createElement("dialog");
  const close = createTextElement("button", "X");
  const frame = document.createElement("iframe");
  panel.id = "lecture-panel";
  panel.className = "lecture-panel";
  close.type = "button";
  close.className = "lecture-panel-close";
  close.setAttribute("aria-label", "Close lecture");
  frame.title = "Lecture";
  panel.append(close, frame);

  // X button and Escape both just close the dialog; the "close" event below tidies up.
  close.addEventListener("click", closeLecturePanel);
  panel.addEventListener("close", () => {
    frame.contentWindow.location.replace("about:blank");
    document.body.style.overflow = "";
    // Remove the history entry we added on open, so Back does not land on a dead step.
    if (lecturePanelOpenedFromHistory) {
      lecturePanelOpenedFromHistory = false;
      history.back();
    }
  });
  // Escape pressed while the lecture inside the frame has focus: the frame sends us a message.
  // The frame is identified by its window, not by origin: on file:// every origin is "null",
  // so an origin check either passes for anything or fails for the real frame.
  window.addEventListener("message", event => {
    if (event.source !== frame.contentWindow) return;
    if (event.data?.lecturePanel === "close") close.click();
  });
  // Back button: the history entry is already gone, so just close the panel.
  // Forward button: the entry comes back, so bring the same passage up again. The passage
  // travels in the history state, so Forward still works after a reload empties memory.
  window.addEventListener("popstate", event => {
    if (event.state?.lecturePanel) {
      const citation = event.state.citation ?? lecturePanelCitation;
      if (citation) openLecturePanel(citation, { fromHistory: true });
      return;
    }
    lecturePanelOpenedFromHistory = false;
    closeLecturePanel();
  });
  document.body.append(panel);
  lecturePanel = panel;
  lecturePanelFrame = frame;
}

function openLecturePanel(citation, { fromHistory = false } = {}) {
  if (!lecturePanel) createLecturePanel();
  lecturePanelCitation = citation;
  // A name the screen reader can announce when the dialog opens.
  lecturePanel.setAttribute("aria-label", `Lecture passage from ${citation.lectureTitle}`);
  // replace() loads the page without adding a browser-history step, so Back stays simple.
  lecturePanelFrame.contentWindow.location.replace(`lecture.html?id=${encodeURIComponent(citation.lectureId)}&block=${citation.blockIndex}&embed=1`);
  document.body.style.overflow = "hidden";
  if (!lecturePanel.open) lecturePanel.showModal();
  if (fromHistory) {
    lecturePanelOpenedFromHistory = true;
    return;
  }
  if (!lecturePanelOpenedFromHistory) {
    // Keep the passage itself in the entry: memory alone loses it on reload.
    history.pushState({
      lecturePanel: true,
      citation: {
        lectureId: citation.lectureId,
        blockIndex: citation.blockIndex,
        lectureTitle: citation.lectureTitle
      }
    }, "");
    lecturePanelOpenedFromHistory = true;
  }
}

// A reload keeps the history entry but not the open dialog, so land on the passage again
// when the current entry is a panel entry: that is what makes Forward work after a reload.
const restoredLecturePanel = history.state?.lecturePanel ? history.state.citation : null;
if (restoredLecturePanel) openLecturePanel(restoredLecturePanel, { fromHistory: true });

function createCitations(question) {
  if (!Array.isArray(question.citations) || question.citations.length === 0) return null;
  const box = document.createElement("div");
  box.className = "mcq-citations";
  box.hidden = true;
  for (const citation of question.citations) {
    const item = document.createElement("blockquote");
    item.className = "mcq-citation";
    const label = createTextElement("strong", "Related passage from the lecture");
    label.className = "mcq-citation-label";
    const open = createTextElement("button", `Open in lecture: ${citation.lectureTitle}`);
    open.type = "button";
    open.className = "mcq-citation-open";
    open.addEventListener("click", () => openLecturePanel(citation));
    item.append(label, createTextElement("p", citation.excerpt), open);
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
      if (!question.correctOptionId) {
        feedback.textContent = question.explanation;
      } else {
        const result = input.value === question.correctOptionId ? "Correct." : "Incorrect.";
        feedback.textContent = `${result} ${question.explanation}`;
      }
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
