// TravelBharat – state listing page: search, category filter, messages

const stateTitle = document.getElementById("state-title");
const stateCount = document.getElementById("state-count");
const searchInput = document.getElementById("search-input");
const filterBar = document.getElementById("filters");
const stateGrid = document.getElementById("state-grid");

const params = new URLSearchParams(window.location.search);
const stateName = (params.get("state") || "").trim();

let statePlaces = []; // all places in this state, from the API
let activeCategory = "All";

function showMessage(title, text, actionHtml = "") {
  stateGrid.innerHTML = `
    <div class="empty-state">
      <h3>${title}</h3>
      <p>${text}</p>
      ${actionHtml}
    </div>`;
}

function renderFilters() {
  const categories = ["All", ...new Set(statePlaces.map((p) => p.category))];
  filterBar.innerHTML = categories
    .map(
      (cat) => `
    <button class="chip ${cat === activeCategory ? "active" : ""}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>
  `,
    )
    .join("");
}

// Search and category are applied by the API, then the list is redrawn.
// Each call goes to /api/places with the current filters.
function renderPlaces() {
  const rawQuery = searchInput.value.trim();

  const url = new URL("/api/places", window.location.origin);
  url.searchParams.set("state", stateName);
  if (activeCategory !== "All")
    url.searchParams.set("category", activeCategory);
  if (rawQuery) url.searchParams.set("q", rawQuery);

  fetch(url)
    .then((response) => {
      if (!response.ok) {
        throw new Error(
          "Could not load places (status " + response.status + ")",
        );
      }
      return response.json();
    })
    .then((data) => {
      const visible = data.places;

      stateCount.textContent =
        visible.length + (visible.length === 1 ? " place" : " places");

      if (visible.length === 0) {
        if (rawQuery) {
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
        "Something went wrong",
        "Check your connection and try again.",
        '<button class="btn" data-action="retry">Try again</button>',
      );
    });
}

searchInput.addEventListener("input", renderPlaces);

filterBar.addEventListener("click", (event) => {
  const chip = event.target.closest(".chip");
  if (!chip) return;

  activeCategory = chip.dataset.category;
  renderFilters();
  renderPlaces();
});

stateGrid.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]");
  if (!action) return;

  if (action.dataset.action === "retry") {
    location.reload();
    return;
  }
  if (action.dataset.action === "clear-search") {
    searchInput.value = "";
  }
  if (action.dataset.action === "show-all") {
    activeCategory = "All";
    renderFilters();
  }
  renderPlaces();
});

// Load the state's places once to build the category chips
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
  stateTitle.textContent = "Destinations in " + stateName;

  fetch(`/api/places?state=${encodeURIComponent(stateName)}`)
    .then((response) => {
      if (!response.ok) {
        throw new Error(
          "Could not load places (status " + response.status + ")",
        );
      }
      return response.json();
    })
    .then((data) => {
      statePlaces = data.places;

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
