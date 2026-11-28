const newsSemesterSelect = document.getElementById("news-semester");
const newsHeading = document.getElementById("news-heading");
const newsList = document.getElementById("news-list");
const newsStatus = document.getElementById("news-status");
let newsRequest = 0;

function displayNews(data) {
  newsList.textContent = "";

  for (const article of data.articles) {
    const item = document.createElement("article");
    const title = document.createElement("h2");
    const date = document.createElement("time");
    const body = document.createElement("p");

    item.className = "news-item";
    title.textContent = article.title;
    date.dateTime = article.date;
    date.textContent = article.date;
    body.textContent = article.body;
    item.append(title, date, body);
    newsList.append(item);
  }

  newsStatus.textContent = data.articles.length === 0
    ? `No news for Semester ${data.semester} yet.`
    : "";
}

async function openNews(semester) {
  const request = ++newsRequest;
  newsStatus.textContent = `Loading Semester ${semester} news…`;

  try {
    const data = await loadNewsData(semester);
    if (request !== newsRequest) {
      return;
    }

    newsSemesterSelect.value = semester;
    newsHeading.textContent = `Semester ${semester} News`;
    history.replaceState(null, "", `?semester=${semester}`);
    setNavigationSemester(semester);
    displayNews(data);
  } catch (error) {
    if (request === newsRequest) {
      newsStatus.textContent = error.message;
      newsList.textContent = "";
    }
  }
}

const initialNewsSemester = getSelectedSemester();
populateSemesterSelect(newsSemesterSelect, initialNewsSemester);
newsSemesterSelect.addEventListener("change", () => {
  openNews(newsSemesterSelect.value);
});

openNews(initialNewsSemester);
