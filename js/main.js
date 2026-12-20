// TravelBharat – home page: featured destinations

const featuredGrid = document.getElementById("featured-grid");

function showMessage(container, title, text, actionHtml = "") {
  container.innerHTML = `
    <div class="empty-state">
      <h3>${title}</h3>
      <p>${text}</p>
      ${actionHtml}
    </div>`;
}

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

    featuredGrid.innerHTML = places
      .slice(0, 4)
      .map((place, index) =>
        placeCard(
          place,
          index,
          `${place.category} · ${place.city}`,
          `Best time: ${place.bestTimeToVisit}`,
        ),
      )
      .join("");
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
