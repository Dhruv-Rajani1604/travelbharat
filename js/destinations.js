// TravelBharat – all destinations page: search and state filter, via the API

const destSearch = document.getElementById("dest-search");
const destState = document.getElementById("dest-state");
const destGrid = document.getElementById("dest-grid");
const destCount = document.getElementById("dest-count");

function showMessage(title, text, actionHtml = "") {
  destGrid.innerHTML = `
    <div class="empty-state">
      <h3>${title}</h3>
      <p>${text}</p>
      ${actionHtml}
    </div>`;
}

// Each change asks the API for matching places
function renderPlaces() {
  const query = destSearch.value.trim();
  const selectedState = destState.value;

  const url = new URL("/api/places", window.location.origin);
  if (selectedState !== "All") url.searchParams.set("state", selectedState);
  if (query) url.searchParams.set("q", query);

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

      destCount.textContent =
        visible.length +
        (visible.length === 1 ? " destination" : " destinations");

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
}

// The state dropdown is filled from the API's state list
function fillStateOptions() {
  fetch("/api/states")
    .then((response) => {
      if (!response.ok) {
        throw new Error(
          "Could not load states (status " + response.status + ")",
        );
      }
      return response.json();
    })
    .then((data) => {
      destState.innerHTML =
        '<option value="All">All states</option>' +
        data.states
          .map(
            (s) =>
              `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`,
          )
          .join("");
    })
    .catch((error) => console.error(error));
}

destSearch.addEventListener("input", renderPlaces);
destState.addEventListener("change", renderPlaces);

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

fillStateOptions();
renderPlaces();
11