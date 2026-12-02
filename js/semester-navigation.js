const websiteSemesters = [
  "101", "102", "201", "202", "301",
  "302", "401", "402", "501", "502"
];

const defaultSemester = "402";

function isSupportedSemester(semester) {
  return websiteSemesters.includes(semester);
}

function getSelectedSemester() {
  const requestedSemester = new URLSearchParams(location.search).get("semester");
  return isSupportedSemester(requestedSemester) ? requestedSemester : defaultSemester;
}

function populateSemesterSelect(select, semester) {
  for (const value of websiteSemesters) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value;
    select.append(option);
  }
  select.value = semester;
}

function setNavigationSemester(semester) {
  for (const link of document.querySelectorAll(".page-navigation a")) {
    const page = link.getAttribute("href").split("?")[0];
    link.href = `${page}?semester=${semester}`;
  }
}


const navigationIcons = {
  "index.html": {
    label: "Home",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9v11h13V9"/><path d="M9.5 20v-5.5h5V20"/></svg>'
  },
  "library.html": {
    label: "Library",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h4v16H4z"/><path d="M10 4h4v16h-4z"/><path d="M15.4 5.2 19 4.1l2.6 15.7-3.6 1.1z"/></svg>'
  },
  "news.html": {
    label: "News",
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h12v14a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V5z"/><path d="M16 8h3a1 1 0 0 1 1 1v9a2 2 0 0 1-2 2"/><path d="M7 9h6M7 13h6M7 17h4"/></svg>'
  }
};

function applyNavigationIcons() {
  for (const link of document.querySelectorAll(".page-navigation a")) {
    const page = link.getAttribute("href").split("?")[0];
    const icon = navigationIcons[page];
    if (!icon) continue;
    link.setAttribute("aria-label", icon.label);
    link.innerHTML = icon.svg;
  }
}


const moduleViewIcons = {
  lectures: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5.5C5 4 8.5 4 12 6c3.5-2 7-2 10-.5v13C19 17 15.5 17 12 19c-3.5-2-7-2-10-.5v-13z"/><path d="M12 6v13"/></svg>',
  examPractice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4.5l5 5L8 21H3v-5L14.5 4.5z"/><path d="M12.5 6.5l5 5"/></svg>'
};

function renderModuleViewSwitch(container, { semester, moduleId, active }) {
  const query = new URLSearchParams({ semester, module: moduleId });
  const views = [
    { key: "lectures", label: "Lectures", href: `library.html?${query}`, svg: moduleViewIcons.lectures },
    { key: "exam-practice", label: "Exam practice", href: `exam-practice.html?${query}`, svg: moduleViewIcons.examPractice }
  ];
  container.replaceChildren();
  for (const view of views) {
    const link = document.createElement("a");
    link.className = "segment-button" + (view.key === active ? " active" : "");
    link.href = view.href;
    link.setAttribute("aria-label", view.label);
    link.title = view.label;
    if (view.key === active) link.setAttribute("aria-current", "page");
    link.innerHTML = view.svg;
    container.append(link);
  }
}

setNavigationSemester(getSelectedSemester());
applyNavigationIcons();
