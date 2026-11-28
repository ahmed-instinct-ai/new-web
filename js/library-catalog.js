function loadCatalog(semester) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `content/${semester}/catalog.js`;
    script.addEventListener("load", () => {
      const catalog = window.libraryCatalog;
      if (catalog?.semester === semester && Array.isArray(catalog.lectures)) {
        resolve(catalog);
      } else {
        reject(new Error(`Library catalog for Semester ${semester} is invalid.`));
      }
    });
    script.addEventListener("error", reject);
    document.head.append(script);
  });
}
