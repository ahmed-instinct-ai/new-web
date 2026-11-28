function loadNewsData(semester) {
  return new Promise((resolve, reject) => {
    window.newsDataBySemester ??= {};

    if (window.newsDataBySemester[semester]) {
      resolve(window.newsDataBySemester[semester]);
      return;
    }

    const script = document.createElement("script");
    script.src = `content/${semester}/news.js`;
    script.addEventListener("load", () => {
      const data = window.newsDataBySemester[semester];
      data ? resolve(data) : reject(new Error("News data is invalid."));
    });
    script.addEventListener("error", () => reject(new Error("News could not be loaded.")));
    document.head.append(script);
  });
}
