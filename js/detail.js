// TravelBharat – destination detail page

const layout = document.getElementById("detail-layout");
const backLink = document.getElementById("back-link");

const params = new URLSearchParams(window.location.search);
const placeId = (params.get("id") || "").trim();

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showMessage(title, text, actionHtml = "") {
  backLink.innerHTML = "";
  layout.innerHTML = `
    <div class="empty-state">
      <h3>${title}</h3>
      <p>${text}</p>
      ${actionHtml}
    </div>`;
}

// Gallery: always shows three tiles.
// Tiles with a photo show it; empty tiles show a labelled placeholder.
function renderGallery(place) {
  const images = Array.isArray(place.images) ? place.images.slice(0, 3) : [];
  const placeholderColours = ["", "green", "blue"];

  const tiles = [0, 1, 2].map((index) => {
    const image = images[index];
    const sizeClass = index === 0 ? "gallery-main" : "gallery-thumb";

    if (image) {
      return `<div class="gallery-tile ${sizeClass}" role="img" aria-label="Photo of ${escapeHtml(place.name)}" style="background-image:url('${escapeHtml(image)}')"></div>`;
    }

    const colour = placeholderColours[index];
    return `<div class="gallery-tile gallery-empty ${sizeClass} ${colour}"><span>Photo coming soon</span></div>`;
  });

  return `<div class="gallery">${tiles.join("")}</div>`;
}

// Nearby attractions: link to the detail page if the place is in the data,
// otherwise open a Google search for it
function renderAttractions(place, allPlaces) {
  const attractions = Array.isArray(place.nearbyAttractions)
    ? place.nearbyAttractions
    : [];

  if (attractions.length === 0) {
    return "<p>No nearby attractions listed yet.</p>";
  }

  return attractions
    .map((name) => {
      const match = allPlaces.find((p) => p.name === name);
      if (match) {
        return `<a class="chip" href="detail.html?id=${encodeURIComponent(match.id)}">${escapeHtml(name)}</a>`;
      }
      const query = encodeURIComponent(name + " " + place.city);
      return `<a class="chip" href="https://www.google.com/search?q=${query}" target="_blank" rel="noopener">${escapeHtml(name)}</a>`;
    })
    .join("");
}

function renderPlace(place, allPlaces) {
  document.title = place.name + " – TravelBharat";
  document
    .querySelector('meta[name="description"]')
    .setAttribute("content", (place.description || "").slice(0, 155));

  backLink.innerHTML = `<a href="state.html?state=${encodeURIComponent(place.state)}">← Back to ${escapeHtml(place.state)}</a>`;

  const mapButton = place.mapLink
    ? `<a class="btn map-btn" href="${escapeHtml(place.mapLink)}" target="_blank" rel="noopener">View on Google Maps</a>`
    : "";

  layout.innerHTML = `
    <div class="detail-main">
      ${renderGallery(place)}
      <div class="tag">${escapeHtml(place.category)} · ${escapeHtml(place.city)}, ${escapeHtml(place.state)}</div>
      <h2 class="detail-title">${escapeHtml(place.name)}</h2>
      <p class="detail-description">${escapeHtml(place.description || "")}</p>

      <h3>Nearby attractions</h3>
      <div class="filters">
        ${renderAttractions(place, allPlaces)}
      </div>
    </div>

    <aside class="detail-info">
      <dl>
        <dt>Best time to visit</dt>
        <dd>${escapeHtml(place.bestTimeToVisit || "Not available")}</dd>

        <dt>Entry fees</dt>
        <dd>${escapeHtml(place.entryFee || "Not available")}</dd>

        <dt>Timings</dt>
        <dd>${escapeHtml(place.timings || "Not available")}</dd>
      </dl>
      ${mapButton}
    </aside>
  `;
}

layout.addEventListener("click", (event) => {
  if (event.target.closest('[data-action="retry"]')) {
    location.reload();
  }
});

if (!placeId) {
  showMessage(
    "No destination selected",
    "Go back to the home page and choose a destination.",
    '<a class="btn" href="index.html">Back to home</a>',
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
      const place = places.find((p) => p.id === placeId);

      if (place) {
        renderPlace(place, places);
      } else {
        showMessage(
          "This destination could not be found",
          "It may have been removed, or the link may be wrong.",
          '<a class="btn" href="index.html">Back to home</a>',
        );
      }
    })
    .catch((error) => {
      console.error(error);
      showMessage(
        "Destination could not be loaded",
        "Check your connection and try again.",
        '<button class="btn" data-action="retry">Try again</button>',
      );
    });
}
