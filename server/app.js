const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../client")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const authRoutes = require("./routes/authRoutes");
const eventRoutes = require("./routes/eventRoutes");
const submissionRoutes = require("./routes/submissionRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/submissions", submissionRoutes);

app.get("/", (req, res) => {
  res.redirect("/pages/welcome.html");
});

app.get("/api/health", (req, res) => {
  res.send("AI Review Management System API Running...");
});

module.exports = app;
