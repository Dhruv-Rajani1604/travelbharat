// TravelBharat – state listing page
// Reads ?state=Gujarat from the URL and shows that state's places.

const stateTitle = document.getElementById("state-title");
const stateCount = document.getElementById("state-count");
const stateGrid = document.getElementById("state-grid");
const cardColours = ["", "green", "blue", "gold"];

const params = new URLSearchParams(window.location.search);
const stateName = params.get("state");

function renderPlaces(places) {
  stateGrid.innerHTML = places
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
      const places = data.places.filter(
        (place) => place.state.toLowerCase() === stateName.toLowerCase(),
      );

      stateTitle.textContent = "Destinations in " + stateName;
      stateCount.textContent =
        places.length + (places.length === 1 ? " place" : " places");

      if (places.length === 0) {
        stateGrid.innerHTML =
          "<p>No places have been added for this state yet.</p>";
      } else {
        renderPlaces(places);
      }
    })
    .catch((error) => {
      console.error(error);
      stateTitle.textContent = "Destinations could not be loaded";
      stateCount.textContent = "";
    });
}
