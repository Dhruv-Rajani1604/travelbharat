// TravelBharat – destination detail page
// Reads ?id=red-fort from the URL and shows that place.

const layout = document.getElementById("detail-layout");
const backLink = document.getElementById("back-link");

const params = new URLSearchParams(window.location.search);
const placeId = params.get("id");

function renderNotFound(message) {
  backLink.innerHTML = '<a href="index.html">Back to home</a>';
  layout.innerHTML = `<div class="detail-main"><h2>${message}</h2></div>`;
}

function renderPlace(place) {
  document.title = place.name + " – TravelBharat";

  backLink.innerHTML = `<a href="state.html?state=${encodeURIComponent(place.state)}">← Back to ${place.state}</a>`;

  layout.innerHTML = `
    <div class="detail-main">
      <div class="card-img detail-img"></div>
      <div class="tag">${place.category} · ${place.city}, ${place.state}</div>
      <h2 class="detail-title">${place.name}</h2>
      <p class="detail-description">${place.description}</p>

      <h3>Nearby attractions</h3>
      <div class="filters">
        ${place.nearbyAttractions.map((name) => `<span class="chip">${name}</span>`).join("")}
      </div>
    </div>

    <aside class="detail-info">
      <dl>
        <dt>Best time to visit</dt>
        <dd>${place.bestTimeToVisit}</dd>

        <dt>Entry fees</dt>
        <dd>${place.entryFee}</dd>

        <dt>Timings</dt>
        <dd>${place.timings}</dd>
      </dl>
      <a class="btn map-btn" href="${place.mapLink}" target="_blank" rel="noopener">View on Google Maps</a>
    </aside>
  `;
}

if (!placeId) {
  renderNotFound("No destination selected");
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
      const place = data.places.find((p) => p.id === placeId);
      if (place) {
        renderPlace(place);
      } else {
        renderNotFound("This destination could not be found");
      }
    })
    .catch((error) => {
      console.error(error);
      renderNotFound("Destination could not be loaded");
    });
}
