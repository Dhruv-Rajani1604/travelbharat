// TravelBharat – destination detail page
// Reads ?id=red-fort from the URL and shows that place.

const layout = document.getElementById("detail-layout");
const backLink = document.getElementById("back-link");

const params = new URLSearchParams(window.location.search);
const placeId = params.get("id");

const placeholderColours = ["", "green", "blue"];

function renderNotFound(message) {
  backLink.innerHTML = '<a href="index.html">Back to home</a>';
  layout.innerHTML = `<div class="detail-main"><h2>${message}</h2></div>`;
}

// Gallery: uses real images when they exist, otherwise coloured placeholders
function renderGallery(place) {
  const images =
    place.images && place.images.length ? place.images.slice(0, 3) : [];

  const tiles = [0, 1, 2].map((index) => {
    const image = images[index];
    const isMain = index === 0;
    const classes = ["gallery-tile", isMain ? "gallery-main" : "gallery-thumb"];

    if (image) {
      return `<div class="${classes.join(" ")}" style="background-image:url('${image}')"></div>`;
    }
    const colour = placeholderColours[index] || "";
    return `<div class="${classes.join(" ")} card-img ${colour}"></div>`;
  });

  return `<div class="gallery">${tiles.join("")}</div>`;
}

// Nearby attractions: link to the detail page if the place is in the data,
// otherwise open a Google search for it in a new tab
function renderAttractions(place, allPlaces) {
  return place.nearbyAttractions
    .map((name) => {
      const match = allPlaces.find((p) => p.name === name);
      if (match) {
        return `<a class="chip" href="detail.html?id=${match.id}">${name}</a>`;
      }
      const query = encodeURIComponent(name + " " + place.city);
      return `<a class="chip" href="https://www.google.com/search?q=${query}" target="_blank" rel="noopener">${name}</a>`;
    })
    .join("");
}

function renderPlace(place, allPlaces) {
  document.title = place.name + " – TravelBharat";

  backLink.innerHTML = `<a href="state.html?state=${encodeURIComponent(place.state)}">← Back to ${place.state}</a>`;

  layout.innerHTML = `
    <div class="detail-main">
      ${renderGallery(place)}
      <div class="tag">${place.category} · ${place.city}, ${place.state}</div>
      <h2 class="detail-title">${place.name}</h2>
      <p class="detail-description">${place.description}</p>

      <h3>Nearby attractions</h3>
      <div class="filters">
        ${renderAttractions(place, allPlaces)}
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
        renderPlace(place, data.places);
      } else {
        renderNotFound("This destination could not be found");
      }
    })
    .catch((error) => {
      console.error(error);
      renderNotFound("Destination could not be loaded");
    });
}
