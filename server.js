// TravelBharat – Express server
// Serves the static site, the public API, and a protected admin area.

const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const session = require("express-session");

const app = express();
const PORT = process.env.PORT || 3000;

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
// Admin content is only served through the /admin route below.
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

// Compares two strings in constant time, so the check does not leak timing clues
function safeEqual(a, b) {
  const hashA = crypto.createHash("sha256").update(String(a)).digest();
  const hashB = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

// ---------- Auth routes ----------

// POST /api/login  { username, password }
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

  // A new session id after login protects against session fixation
  req.session.regenerate((error) => {
    if (error) {
      return res.status(500).json({ error: "Could not start a session" });
    }
    req.session.isAdmin = true;
    res.json({ ok: true });
  });
});

// POST /api/logout
app.post("/api/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("tb.sid");
    res.json({ ok: true });
  });
});

// GET /api/session  tells the login page whether someone is already logged in
app.get("/api/session", (req, res) => {
  res.json({ loggedIn: Boolean(req.session && req.session.isAdmin) });
});

// ---------- Admin page ----------

app.get("/admin", requireLogin, (req, res) => {
  res.sendFile(path.join(__dirname, "private", "admin.html"));
});

// ---------- Public data routes ----------

// Reads places.json on each request, so edits show up without restarting
function loadPlaces() {
  const filePath = path.join(__dirname, "data", "places.json");
  const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
  return Array.isArray(data.places) ? data.places : [];
}

// GET /api/states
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

// GET /api/places?state=&category=&q=&id=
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
