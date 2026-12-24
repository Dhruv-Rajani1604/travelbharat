// TravelBharat – Express server
// Serves the static site and provides API routes.

const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname)));

// Reads places.json on each request, so edits show up without restarting
function loadPlaces() {
  const filePath = path.join(__dirname, "data", "places.json");
  const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
  return Array.isArray(data.places) ? data.places : [];
}

// GET /api/states
// Returns each state that has places, with how many places it has
app.get("/api/states", (req, res) => {
  try {
    const counts = new Map();
    for (const place of loadPlaces()) {
      counts.set(place.state, (counts.get(place.state) || 0) + 1);
    }

    const states = [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name));

    res.json({ states });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not load states" });
  }
});

// GET /api/places
// Optional filters:
//   ?state=Gujarat        only places in that state (case-insensitive)
//   ?category=Heritage    only places in that category (case-insensitive)
//   ?q=dwarka             text search across name, city, category, state, description
//   ?id=red-fort          a single place by id
// Filters combine, so ?state=Gujarat&category=Nature returns Gujarat nature places.
app.get("/api/places", (req, res) => {
  try {
    let places = loadPlaces();

    const { state, category, q, id } = req.query;

    if (id) {
      places = places.filter((place) => place.id === String(id));
    }

    if (state) {
      const wanted = String(state).trim().toLowerCase();
      places = places.filter((place) => place.state.toLowerCase() === wanted);
    }

    if (category && category !== "All") {
      const wanted = String(category).trim().toLowerCase();
      places = places.filter(
        (place) => place.category.toLowerCase() === wanted,
      );
    }

    if (q) {
      const query = String(q).trim().toLowerCase();
      places = places.filter((place) =>
        [place.name, place.city, place.category, place.state, place.description]
          .join(" ")
          .toLowerCase()
          .includes(query),
      );
    }

    res.json({ count: places.length, places });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not load places" });
  }
});

// Any other /api address returns a JSON 404
app.use("/api", (req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.listen(PORT, () => {
  console.log(`TravelBharat running at http://localhost:${PORT}`);
});
