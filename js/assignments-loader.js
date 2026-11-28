function loadAssignmentData(semester) {
  return new Promise((resolve, reject) => {
    window.assignmentDataBySemester ??= {};

    if (window.assignmentDataBySemester[semester]) {
      resolve(window.assignmentDataBySemester[semester]);
      return;
    }

    const script = document.createElement("script");
    script.src = `content/${semester}/assignments.js`;
    script.addEventListener("load", () => {
      const data = window.assignmentDataBySemester[semester];
      data ? resolve(data) : reject(new Error("Assignment data is invalid."));
    });
    script.addEventListener("error", () => reject(new Error("Assignments could not be loaded.")));
    document.head.append(script);
  });
}
