// TravelBharat – all destinations page: search and state filter

const destSearch = document.getElementById("dest-search");
const destState = document.getElementById("dest-state");
const destGrid = document.getElementById("dest-grid");
const destCount = document.getElementById("dest-count");

let allPlaces = [];

function showMessage(title, text, actionHtml = "") {
  destGrid.innerHTML = `
    <div class="empty-state">
      <h3>${title}</h3>
      <p>${text}</p>
      ${actionHtml}
    </div>`;
}

function renderPlaces() {
  const query = destSearch.value.trim().toLowerCase();
  const selectedState = destState.value;

  const visible = allPlaces.filter((place) => {
    const inState = selectedState === "All" || place.state === selectedState;
    const text = [place.name, place.city, place.category, place.state]
      .join(" ")
      .toLowerCase();
    return inState && (!query || text.includes(query));
  });

  destCount.textContent =
    visible.length + (visible.length === 1 ? " destination" : " destinations");

  if (visible.length === 0) {
    showMessage(
      "No destinations match",
      "Try a different search or choose another state.",
      '<button class="btn" data-action="reset">Reset filters</button>',
    );
    return;
  }

  destGrid.innerHTML = visible
    .map((place, index) =>
      placeCard(
        place,
        index,
        `${place.category} · ${place.state}`,
        `${place.city} · Best time: ${place.bestTimeToVisit}`,
      ),
    )
    .join("");
}

function fillStateOptions(places) {
  const states = [...new Set(places.map((place) => place.state))].sort();
  destState.innerHTML =
    '<option value="All">All states</option>' +
    states
      .map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`)
      .join("");
}

destSearch.addEventListener("input", renderPlaces);
destState.addEventListener("change", renderPlaces);

// One click handler for the Reset and Try again buttons
destGrid.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]");
  if (!action) return;

  if (action.dataset.action === "retry") {
    location.reload();
    return;
  }
  if (action.dataset.action === "reset") {
    destSearch.value = "";
    destState.value = "All";
    renderPlaces();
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
    allPlaces = Array.isArray(data.places) ? data.places : [];

    if (allPlaces.length === 0) {
      destCount.textContent = "";
      showMessage(
        "No destinations yet",
        "Places will appear here once they are added.",
      );
      return;
    }

    fillStateOptions(allPlaces);
    renderPlaces();
  })
  .catch((error) => {
    console.error(error);
    destCount.textContent = "";
    showMessage(
      "Destinations could not be loaded",
      "Check your connection and try again.",
      '<button class="btn" data-action="retry">Try again</button>',
    );
  });
