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

setNavigationSemester(getSelectedSemester());
