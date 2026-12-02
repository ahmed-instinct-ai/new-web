const examBack = document.getElementById("exam-back");
const examViewSwitch = document.getElementById("exam-view-switch");
const examLecturesView = document.getElementById("exam-lectures-view");
const examModule = document.getElementById("exam-module");
const examControls = document.getElementById("exam-controls");
const examButtons = [...examControls.querySelectorAll("[data-exam]")];
const highPriority = document.getElementById("exam-high-priority");
const examPriorityControl = document.getElementById("exam-priority-control");
const topicButton = examButtons.find(button => button.dataset.exam === "topics");
const examStatus = document.getElementById("exam-status");
const examTopics = document.getElementById("exam-topics");
const examTopicBack = document.getElementById("exam-topic-back");
const examTopicTitle = document.getElementById("exam-topic-title");
const examQuestions = document.getElementById("exam-questions");

function createTopicSection(topic, questions, startIndex = 0, renderItem = renderQuestion, emptyMessage) {
  const section = document.createElement("section");
  section.append(createTextElement("h3", topic));
  if (questions.length === 0 && emptyMessage) {
    section.append(createTextElement("p", emptyMessage));
  }
  for (const [index, question] of questions.entries()) {
    section.append(renderItem(question, startIndex + index));
  }
  return section;
}

function createTopicPanel(topic, questionCount, onClick) {
  const panel = document.createElement("button");
  const title = createTextElement("span", topic);
  const count = createTextElement("span", `${questionCount} ${questionCount === 1 ? "question" : "questions"}`);
  panel.type = "button";
  panel.className = "library-option";
  title.className = "library-option-title";
  count.className = "library-option-count";
  panel.append(title, count);
  panel.addEventListener("click", () => onClick(panel));
  return panel;
}

function displayTopicPanels(groups, collections = []) {
  const topicPanels = [];
  let goBack;

  function showPanels(panels, title, onBack, focus) {
    examQuestions.replaceChildren();
    examTopicTitle.textContent = title;
    examTopicTitle.hidden = !title;
    examTopics.replaceChildren(...panels);
    examTopics.hidden = false;
    examTopicBack.textContent = "← Back to topics";
    examTopicBack.hidden = !onBack;
    goBack = onBack;
    focus?.focus();
  }

  function showTopics(focus) {
    showPanels(topicPanels, "", null, focus);
  }

  function createQuestionPanel(title, heading, questions, backLabel, returnToPanels, renderItem, emptyMessage) {
    let section;
    return createTopicPanel(title, questions.length, panel => {
      section ??= createTopicSection(heading, questions, 0, renderItem, emptyMessage);
      const sectionTitle = section.firstElementChild;
      sectionTitle.tabIndex = -1;
      examQuestions.replaceChildren(section);
      examTopicTitle.hidden = true;
      examTopics.hidden = true;
      examTopicBack.textContent = backLabel;
      examTopicBack.hidden = false;
      goBack = () => returnToPanels(panel);
      sectionTitle.focus();
    });
  }

  function createCollectionPanel(collection, returnToPanels, backLabel) {
    const { title, questions, written, emptyMessage, examBadge } = collection;
    const renderItem = written ? renderWrittenQuestion : renderQuestion;
    return createQuestionPanel(title, title, questions, backLabel, returnToPanels,
      examBadge === undefined ? renderItem : (question, index) => renderItem({ ...question, examBadge }, index),
      emptyMessage);
  }

  for (const collection of collections) {
    const { title, questions, subpanels } = collection;
    if (!subpanels) {
      topicPanels.push(createCollectionPanel(collection, showTopics, "← Back to topics"));
      continue;
    }

    const topicPanel = createTopicPanel(title, questions.length, () => showSubpanels(examTopicTitle));
    const panels = subpanels.map(panel => createCollectionPanel(panel, showSubpanels, "← Back to subtopics"));
    function showSubpanels(focus) {
      showPanels(panels, title, () => showTopics(topicPanel), focus);
    }
    topicPanels.push(topicPanel);
  }

  for (const [topic, questions] of groups) {
    const writtenQuestions = questions.filter(question => question.showAsWritten);
    const mcqs = questions.filter(question => question.showInExamPractice || question.examStages?.length);
    const hasMcqSubtopics = mcqs.some(question => question.subtopic);
    if (writtenQuestions.length === 0 && !hasMcqSubtopics) {
      topicPanels.push(createQuestionPanel(topic, topic, mcqs, "← Back to topics", showTopics));
      continue;
    }

    const subtopics = new Map();
    for (const question of mcqs) {
      const subtopic = hasMcqSubtopics ? question.subtopic ?? "Other questions" : "MCQs";
      if (!subtopics.has(subtopic)) subtopics.set(subtopic, []);
      subtopics.get(subtopic).push(question);
    }

    const topicPanel = createTopicPanel(topic, questions.length, () => showSubtopics(examTopicTitle));
    const sortedSubtopics = [...subtopics].sort(([, first], [, second]) =>
      (first[0].subtopicOrder ?? Number.MAX_SAFE_INTEGER) - (second[0].subtopicOrder ?? Number.MAX_SAFE_INTEGER)
    );
    const subtopicPanels = sortedSubtopics.map(([subtopic, items]) =>
      createQuestionPanel(subtopic, `${topic} / ${subtopic}`, items, "← Back to subtopics", showSubtopics)
    );
    if (writtenQuestions.length > 0) {
      subtopicPanels.push(createQuestionPanel(
        "Written", `${topic} / Written`, writtenQuestions, "← Back to subtopics", showSubtopics, renderWrittenQuestion
      ));
    }

    function showSubtopics(focus) {
      showPanels(subtopicPanels, topic, () => showTopics(topicPanel), focus);
    }

    topicPanels.push(topicPanel);
  }

  examTopicBack.onclick = () => goBack?.();
  showTopics();
}

function loadSeparateExamQuestions(file) {
  if (!file) return Promise.resolve([]);
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = file;
    script.addEventListener("load", () => {
      if (Array.isArray(window.separateExamQuestions)) {
        resolve(window.separateExamQuestions);
      } else {
        reject(new Error("Invalid separate exam bank."));
      }
    });
    script.addEventListener("error", reject);
    document.head.append(script);
  });
}

async function openExamPractice() {
  const params = new URLSearchParams(location.search);
  const semester = params.get("semester");
  const moduleId = params.get("module");
  if (isSupportedSemester(semester)) {
    examBack.href = `library.html?${new URLSearchParams({ semester })}`;
  }
  if (!isSupportedSemester(semester) || !moduleId) {
    examStatus.textContent = "Choose a module in the Library to open Exam Practice.";
    return;
  }

  const { lectures } = await loadCatalog(semester);
  const module = lectures.find(lecture => lecture.module?.id === moduleId)?.module;
  if (!module) {
    examStatus.textContent = "This module could not be found in the selected semester.";
    return;
  }

  examBack.href = `library.html?${new URLSearchParams({ semester, module: moduleId })}`;
  examLecturesView.href = examBack.href;
  examViewSwitch.hidden = false;
  examModule.textContent = module.title;
  examModule.hidden = false;
  const bank = await loadPracticeQuestions(semester);
  const panelConfig = window.practiceExamPanels?.[moduleId];
  const separateQuestions = await loadSeparateExamQuestions(panelConfig?.separateQuestionFile);
  const questionsById = new Map([...bank, ...separateQuestions]
    .filter(question => question.moduleId === moduleId)
    .map(question => [question.id, question]));
  const moduleQuestions = bank.filter(question => question.moduleId === moduleId);
  const hasTopicPractice = moduleQuestions.some(question => question.showInExamPractice || question.showAsWritten);
  const hasExamStages = moduleQuestions.some(question => question.examStages?.length);
  const showTopicsDirectly = !panelConfig?.stages && hasTopicPractice && !hasExamStages;
  let selectedExam = examButtons[0];

  function displayQuestions() {
    const showTopics = showTopicsDirectly || selectedExam === topicButton;
    examPriorityControl.hidden = showTopics;
    examTopics.hidden = true;
    examTopicBack.hidden = true;
    examTopicTitle.hidden = true;
    const configuredPanels = showTopics ? panelConfig?.topics : panelConfig?.stages?.[selectedExam.dataset.exam];
    if (configuredPanels) {
      const filterByPriority = !showTopics && highPriority.checked;

      function resolvePanel(panel) {
        return {
          ...panel,
          questions: panel.questionIds
            .map(id => questionsById.get(id))
            .filter(question => question && (!filterByPriority ||
              (panel.examBadge !== null && question.priority === "high")))
        };
      }

      function hasQuestions(panel) {
        return panel.questions.length || (!filterByPriority && panel.emptyMessage);
      }

      const panels = configuredPanels.map(panel => {
        if (!panel.subpanels) return resolvePanel(panel);
        const subpanels = panel.subpanels.map(resolvePanel).filter(hasQuestions);
        const questions = [...new Set(subpanels.flatMap(subpanel => subpanel.questions))];
        return { ...panel, questions, subpanels };
      }).filter(hasQuestions);
      if (panels.length) {
        examStatus.textContent = "";
        displayTopicPanels(new Map(), panels);
      } else {
        examQuestions.replaceChildren();
        examStatus.textContent = showTopics ? "No questions for this module yet." : "No matching questions for this exam.";
      }
      return;
    }

    const groups = new Map();
    for (const question of moduleQuestions) {
      if (showTopics) {
        if (!question.showInExamPractice && !question.showAsWritten && !question.examStages?.length) continue;
      } else {
        if (!question.examStages?.includes(selectedExam.dataset.exam)) continue;
        if (highPriority.checked && question.priority !== "high") continue;
      }
      const topic = question.topic;
      if (!groups.has(topic)) groups.set(topic, []);
      groups.get(topic).push(question);
    }

    examQuestions.replaceChildren();
    if (groups.size === 0) {
      const priority = highPriority.checked ? "high-priority " : "";
      examStatus.textContent = `No ${priority}${selectedExam.textContent.toLowerCase()} questions for this module yet.`;
      return;
    }

    examStatus.textContent = "";
    if (showTopics) {
      displayTopicPanels(groups);
      return;
    }

    let index = 0;
    for (const [topic, questions] of groups) {
      examQuestions.append(createTopicSection(topic, questions, index));
      index += questions.length;
    }
  }

  if (showTopicsDirectly) {
    displayQuestions();
    return;
  }

  topicButton.hidden = !(panelConfig ? panelConfig.topics : hasTopicPractice);
  for (const button of examButtons) {
    button.addEventListener("click", () => {
      if (selectedExam === button) return;
      selectedExam.classList.remove("active");
      selectedExam.setAttribute("aria-pressed", "false");
      selectedExam = button;
      selectedExam.classList.add("active");
      selectedExam.setAttribute("aria-pressed", "true");
      displayQuestions();
    });
  }
  highPriority.addEventListener("change", displayQuestions);
  examControls.hidden = false;
  displayQuestions();
}

openExamPractice().catch(() => {
  examStatus.textContent = "Exam Practice could not be loaded.";
});
