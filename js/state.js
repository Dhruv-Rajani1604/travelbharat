// TravelBharat – state listing page with category filter

const stateTitle = document.getElementById("state-title");
const stateCount = document.getElementById("state-count");
const filterBar = document.getElementById("filters");
const stateGrid = document.getElementById("state-grid");
const cardColours = ["", "green", "blue", "gold"];

const params = new URLSearchParams(window.location.search);
const stateName = params.get("state");

let statePlaces = [];
let activeCategory = "All";

function renderFilters() {
  const categories = [
    "All",
    ...new Set(statePlaces.map((place) => place.category)),
  ];
  filterBar.innerHTML = categories
    .map(
      (cat) => `
    <button class="chip ${cat === activeCategory ? "active" : ""}" data-category="${cat}">${cat}</button>
  `,
    )
    .join("");
}

function renderPlaces() {
  const visible =
    activeCategory === "All"
      ? statePlaces
      : statePlaces.filter((place) => place.category === activeCategory);

  stateCount.textContent =
    visible.length + (visible.length === 1 ? " place" : " places");

  if (visible.length === 0) {
    stateGrid.innerHTML = "<p>No places in this category yet.</p>";
    return;
  }

  stateGrid.innerHTML = visible
    .map(
      (place, index) => `
    <article class="card">
      <div class="card-img ${cardColours[index % cardColours.length]}"></div>
      <div class="card-body">
        <div class="tag">${place.category} · ${place.city}</div>
        <h3>${place.name}</h3>
        <p>Best time: ${place.bestTimeToVisit}</p>
      </div>
    </article>
  `,
    )
    .join("");
}

// Clicking a chip changes the active category
filterBar.addEventListener("click", (event) => {
  const chip = event.target.closest(".chip");
  if (!chip) return;

  activeCategory = chip.dataset.category;
  renderFilters();
  renderPlaces();
});

if (!stateName) {
  stateTitle.textContent = "No state selected";
  stateCount.textContent = "Go back to the home page and choose a state.";
} else {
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
      statePlaces = data.places.filter(
        (place) => place.state.toLowerCase() === stateName.toLowerCase(),
      );

      stateTitle.textContent = "Destinations in " + stateName;

      if (statePlaces.length === 0) {
        stateCount.textContent = "";
        stateGrid.innerHTML =
          "<p>No places have been added for this state yet.</p>";
        return;
      }

      renderFilters();
      renderPlaces();
    })
    .catch((error) => {
      console.error(error);
      stateTitle.textContent = "Destinations could not be loaded";
      stateCount.textContent = "";
    });
}
