// TravelBharat – Express server
// Serves the static site and provides API routes.

const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;

// Serve the HTML, CSS, JS, data, and images from the project folder
app.use(express.static(path.join(__dirname)));

// Reads places.json on each request, so edits show up without restarting
function loadPlaces() {
  const filePath = path.join(__dirname, "data", "places.json");
  const raw = fs.readFileSync(filePath, "utf8");
  const data = JSON.parse(raw);
  return Array.isArray(data.places) ? data.places : [];
}

// GET /api/states
// Returns each state that has places, with how many places it has
app.get("/api/states", (req, res) => {
  try {
    const places = loadPlaces();

    const counts = new Map();
    for (const place of places) {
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

// Any other /api address returns a JSON 404
app.use("/api", (req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.listen(PORT, () => {
  console.log(`TravelBharat running at http://localhost:${PORT}`);
});
