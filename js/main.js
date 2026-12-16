// TravelBharat – main script

const featuredGrid = document.getElementById("featured-grid");
const cardColours = ["", "green", "blue", "gold"];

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
    renderFeatured(data.places.slice(0, 4));
  })
  .catch((error) => {
    console.error(error);
    featuredGrid.innerHTML =
      "<p>Destinations could not be loaded. Please try again later.</p>";
  });
