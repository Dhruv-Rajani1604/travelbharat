// TravelBharat – state listing page with search, category filter, and messages

const stateTitle = document.getElementById("state-title");
const stateCount = document.getElementById("state-count");
const searchInput = document.getElementById("search-input");
const filterBar = document.getElementById("filters");
const stateGrid = document.getElementById("state-grid");
const cardColours = ["", "green", "blue", "gold"];

const params = new URLSearchParams(window.location.search);
const stateName = (params.get("state") || "").trim();

let statePlaces = [];
let activeCategory = "All";

// Stops user-typed text from being read as HTML
function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showMessage(title, text, actionHtml = "") {
  stateGrid.innerHTML = `
    <div class="empty-state">
      <h3>${title}</h3>
      <p>${text}</p>
      ${actionHtml}
    </div>`;
}

function matchesSearch(place, query) {
  if (!query) return true;
  const text = [
    place.name,
    place.city,
    place.category,
    place.state,
    place.description,
  ]
    .join(" ")
    .toLowerCase();
  return text.includes(query);
}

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
  const rawQuery = searchInput.value.trim();
  const query = rawQuery.toLowerCase();

  const visible = statePlaces.filter((place) => {
    const inCategory =
      activeCategory === "All" || place.category === activeCategory;
    return inCategory && matchesSearch(place, query);
  });

  stateCount.textContent =
    visible.length + (visible.length === 1 ? " place" : " places");

  if (visible.length === 0) {
    if (query) {
      showMessage(
        'No matches for "' + escapeHtml(rawQuery) + '"',
        "Try a different name, city, or category.",
        '<button class="btn" data-action="clear-search">Clear search</button>',
      );
    } else {
      showMessage(
        "No places in this category",
        "Choose another category to see more places.",
        '<button class="btn" data-action="show-all">Show all places</button>',
      );
    }
    return;
  }

  stateGrid.innerHTML = visible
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

// Typing in the search box updates the list straight away
searchInput.addEventListener("input", renderPlaces);

// Clicking a chip changes the active category
filterBar.addEventListener("click", (event) => {
  const chip = event.target.closest(".chip");
  if (!chip) return;

  activeCategory = chip.dataset.category;
  renderFilters();
  renderPlaces();
});

// Buttons inside the messages
stateGrid.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]");
  if (!action) return;

  if (action.dataset.action === "clear-search") {
    searchInput.value = "";
  }
  if (action.dataset.action === "show-all") {
    activeCategory = "All";
    renderFilters();
  }
  if (action.dataset.action === "retry") {
    location.reload();
    return;
  }
  renderPlaces();
});

if (!stateName) {
  stateTitle.textContent = "No state selected";
  stateCount.textContent = "";
  searchInput.disabled = true;
  filterBar.innerHTML = "";
  showMessage(
    "Choose a state",
    "Go back to the home page and pick a state to see its destinations.",
    '<a class="btn" href="index.html#states">Browse states</a>',
  );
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
      const places = Array.isArray(data.places) ? data.places : [];

      statePlaces = places.filter(
        (place) => place.state.toLowerCase() === stateName.toLowerCase(),
      );

      stateTitle.textContent = "Destinations in " + stateName;

      if (statePlaces.length === 0) {
        stateCount.textContent = "";
        searchInput.disabled = true;
        filterBar.innerHTML = "";
        showMessage(
          "No places added yet",
          "We have not added destinations for " +
            escapeHtml(stateName) +
            " yet.",
          '<a class="btn" href="index.html#states">Browse other states</a>',
        );
        return;
      }

      renderFilters();
      renderPlaces();
    })
    .catch((error) => {
      console.error(error);
      stateTitle.textContent = "Destinations could not be loaded";
      stateCount.textContent = "";
      searchInput.disabled = true;
      filterBar.innerHTML = "";
      showMessage(
        "Something went wrong",
        "Check your connection and try again.",
        '<button class="btn" data-action="retry">Try again</button>',
      );
    });
}
