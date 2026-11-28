function loadScheduleData(semester) {
  return new Promise((resolve, reject) => {
    const oldScript = document.getElementById("semester-schedule-data");
    oldScript?.remove();
    const script = document.createElement("script");
    script.id = "semester-schedule-data";
    script.src = `content/${semester}/schedule.js`;
    script.addEventListener("load", () => {
      if (window.scheduleData?.semester === semester) {
        resolve(window.scheduleData);
      } else {
        reject(new Error(`Schedule data for Semester ${semester} is invalid.`));
      }
    });
    script.addEventListener("error", () => {
      reject(new Error(`Schedule data for Semester ${semester} could not be loaded.`));
    });
    document.head.append(script);
  });
}
