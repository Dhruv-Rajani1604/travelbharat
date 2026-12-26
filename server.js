// TravelBharat – Express server
// Serves the static site, the public API, and a protected admin area.

const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const session = require("express-session");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "data", "places.json");

const ADMIN_USER = process.env.ADMIN_USER || "";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";

if (!ADMIN_USER || !ADMIN_PASSWORD) {
  console.warn(
    "Warning: ADMIN_USER and ADMIN_PASSWORD are not set. Admin login is disabled.",
  );
}

app.use(express.json());

app.use(
  session({
    name: "tb.sid",
    secret: process.env.SESSION_SECRET || "development-only-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 2 * 60 * 60 * 1000, // 2 hours
    },
  }),
);

// Blocks direct links to the admin page and private files.
app.use((req, res, next) => {
  if (req.path === "/admin.html" || req.path.startsWith("/private/")) {
    return res.redirect("/admin");
  }
  next();
});

app.use(express.static(path.join(__dirname)));

// Checks the admin session. API calls get a JSON error; pages get redirected to login.
function requireLogin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();

  if (req.path.startsWith("/api/")) {
    return res.status(401).json({ error: "Please log in" });
  }
  res.redirect("/login.html?next=" + encodeURIComponent(req.originalUrl));
}

// Compares two strings in constant time
function safeEqual(a, b) {
  const hashA = crypto.createHash("sha256").update(String(a)).digest();
  const hashB = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

// ---------- Auth routes ----------

app.post("/api/login", (req, res) => {
  if (!ADMIN_USER || !ADMIN_PASSWORD) {
    return res
      .status(503)
      .json({ error: "Admin login is not configured on this server" });
  }

  const { username = "", password = "" } = req.body || {};
  const userOk = safeEqual(username, ADMIN_USER);
  const passOk = safeEqual(password, ADMIN_PASSWORD);

  if (!(userOk && passOk)) {
    return res.status(401).json({ error: "Wrong username or password" });
  }

  req.session.regenerate((error) => {
    if (error) {
      return res.status(500).json({ error: "Could not start a session" });
    }
    req.session.isAdmin = true;
    res.json({ ok: true });
  });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("tb.sid");
    res.json({ ok: true });
  });
});

app.get("/api/session", (req, res) => {
  res.json({ loggedIn: Boolean(req.session && req.session.isAdmin) });
});

// ---------- Admin page ----------

app.get("/admin", requireLogin, (req, res) => {
  res.sendFile(path.join(__dirname, "private", "admin.html"));
});

// ---------- Data helpers ----------

const CATEGORIES = [
  "Heritage",
  "Nature",
  "Adventure",
  "Religious",
  "Spiritual",
  "Wildlife",
];
const REQUIRED_FIELDS = [
  "name",
  "state",
  "city",
  "category",
  "description",
  "bestTimeToVisit",
];
const TEXT_LIMITS = {
  name: 120,
  state: 80,
  city: 80,
  description: 600,
  bestTimeToVisit: 120,
  entryFee: 200,
  timings: 200,
  mapLink: 300,
};

// Reads places.json on each request, so edits show up without restarting
function readData() {
  const data = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  if (!Array.isArray(data.places)) data.places = [];
  return data;
}

// Writes to a temporary file first, then renames it, so a crash can't leave a broken file
function writeData(data) {
  const tempFile = DATA_FILE + ".tmp";
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2) + "\n", "utf8");
  fs.renameSync(tempFile, DATA_FILE);
}

function slugify(text) {
  return (
    String(text)
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "place"
  );
}

function uniqueId(base, places, currentId) {
  let id = base;
  let n = 2;
  while (places.some((p) => p.id === id && p.id !== currentId)) {
    id = `${base}-${n}`;
    n += 1;
  }
  return id;
}

// Cleans and checks the fields sent by the admin form.
// Returns either { place } or { errors }.
function cleanPlace(input) {
  const errors = [];
  const text = (field) =>
    typeof input[field] === "string" ? input[field].trim() : "";
  const list = (field) =>
    (Array.isArray(input[field]) ? input[field] : [])
      .map((item) => String(item).trim())
      .filter(Boolean);

  const place = {};

  for (const field of [
    "name",
    "state",
    "city",
    "category",
    "description",
    "bestTimeToVisit",
    "entryFee",
    "timings",
    "mapLink",
  ]) {
    const value = text(field);
    if (!value && REQUIRED_FIELDS.includes(field)) {
      errors.push(`${field} is required`);
    }
    if (value.length > (TEXT_LIMITS[field] || 200)) {
      errors.push(`${field} is too long`);
    }
    place[field] = value;
  }

  if (place.category && !CATEGORIES.includes(place.category)) {
    errors.push("category must be one of: " + CATEGORIES.join(", "));
  }
  if (place.mapLink && !/^https:\/\//.test(place.mapLink)) {
    errors.push("mapLink must start with https://");
  }

  const images = list("images");
  if (images.length > 3) errors.push("no more than 3 images per place");
  for (const image of images) {
    if (!image.startsWith("images/") || image.includes("..")) {
      errors.push(`image path "${image}" must start with images/`);
    }
  }

  const nearbyAttractions = list("nearbyAttractions");
  if (nearbyAttractions.length > 10)
    errors.push("no more than 10 nearby attractions");

  if (errors.length) return { errors };

  return {
    place: {
      id: "",
      name: place.name,
      state: place.state,
      city: place.city,
      category: place.category,
      description: place.description,
      bestTimeToVisit: place.bestTimeToVisit,
      entryFee: place.entryFee,
      timings: place.timings,
      mapLink: place.mapLink,
      images,
      nearbyAttractions,
    },
  };
}

// ---------- Public data routes ----------

// GET /api/states
app.get("/api/states", (req, res) => {
  try {
    const counts = new Map();
    for (const place of readData().places) {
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

// GET /api/places?state=&category=&q=&id=
app.get("/api/places", (req, res) => {
  try {
    let places = readData().places;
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

// ---------- Admin data routes (login required) ----------

// POST /api/admin/places – add a new place
app.post("/api/admin/places", requireLogin, (req, res) => {
  const { place, errors } = cleanPlace(req.body || {});
  if (errors) return res.status(400).json({ error: errors.join(". ") });

  try {
    const data = readData();
    place.id = uniqueId(slugify(place.name), data.places, null);
    data.places.push(place);
    writeData(data);
    res.status(201).json({ place });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not save the place" });
  }
});

// PUT /api/admin/places/:id – update a place (the id stays the same, so links keep working)
app.put("/api/admin/places/:id", requireLogin, (req, res) => {
  const { place, errors } = cleanPlace(req.body || {});
  if (errors) return res.status(400).json({ error: errors.join(". ") });

  try {
    const data = readData();
    const index = data.places.findIndex((p) => p.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: "Place not found" });

    place.id = req.params.id;
    data.places[index] = place;
    writeData(data);
    res.json({ place });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not update the place" });
  }
});

// DELETE /api/admin/places/:id – remove a place
app.delete("/api/admin/places/:id", requireLogin, (req, res) => {
  try {
    const data = readData();
    const before = data.places.length;
    data.places = data.places.filter((p) => p.id !== req.params.id);
    if (data.places.length === before) {
      return res.status(404).json({ error: "Place not found" });
    }
    writeData(data);
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not delete the place" });
  }
});

// Any other /api address returns a JSON 404
app.use("/api", (req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.listen(PORT, () => {
  console.log(`TravelBharat running at http://localhost:${PORT}`);
});
