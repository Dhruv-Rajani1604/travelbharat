// TravelBharat – shared card builder used by all listing pages

const CARD_COLOURS = ["", "green", "blue", "gold"];

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Builds one destination card.
// Uses the first photo when the place has one; otherwise a coloured placeholder.
// Photos are lazy-loaded, so they download only when the card nears the screen.
function placeCard(place, index, tag, subline) {
  const colour = CARD_COLOURS[index % CARD_COLOURS.length];
  const image = Array.isArray(place.images) ? place.images[0] : "";

  const media = image
    ? `<div class="card-img"><img src="${escapeHtml(image)}" alt="${escapeHtml(place.name)}" loading="lazy" decoding="async"></div>`
    : `<div class="card-img ${colour}"></div>`;

  return `
    <a class="card" href="detail.html?id=${encodeURIComponent(place.id)}" aria-label="${escapeHtml(place.name)}, ${escapeHtml(tag)}">
      ${media}
      <div class="card-body">
        <div class="tag">${escapeHtml(tag)}</div>
        <h3>${escapeHtml(place.name)}</h3>
        <p>${escapeHtml(subline)}</p>
      </div>
    </a>`;
}
