// TravelBharat – main script

const featuredGrid = document.getElementById("featured-grid");
const cardColours = ["", "green", "blue", "gold"];

function showMessage(container, title, text, actionHtml = "") {
  container.innerHTML = `
    <div class="empty-state">
      <h3>${title}</h3>
      <p>${text}</p>
      ${actionHtml}
    </div>`;
}

function renderFeatured(places) {
  featuredGrid.innerHTML = places
    .map(
      (place, index) => `
    <a class="card" href="detail.html?id=${place.id}">
      <div class="card-img ${cardColours[index % cardColours.length]}"></div>
      <div class="card-body">
        <div class="tag">${place.category} · ${place.city}</div>
        <h3>${place.name}</h3>
        <p>Best time: ${place.bestTimeToVisit}</p>
      </div>
    </a>
  `,
    )
    .join("");
}

// Retry button: reloads the page to try the request again
featuredGrid.addEventListener("click", (event) => {
  if (event.target.closest('[data-action="retry"]')) {
    location.reload();
  }
});

fetch("data/places.json")
  .then((response) => {
    if (!response.ok) {
      throw new Error(
        "Could not load places.json (status " + response.status + ")",
      );
    }
    return response.json();
  })
  .then((data) => {
    const places = Array.isArray(data.places) ? data.places : [];

    if (places.length === 0) {
      showMessage(
        featuredGrid,
        "No destinations yet",
        "Places will appear here once they are added.",
      );
      return;
    }

    renderFeatured(places.slice(0, 4));
  })
  .catch((error) => {
    console.error(error);
    showMessage(
      featuredGrid,
      "Destinations could not be loaded",
      "Check your connection and try again.",
      '<button class="btn" data-action="retry">Try again</button>',
    );
  });
