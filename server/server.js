require("dotenv").config();

const express = require("express");
const { getNews } = require("./news");

const app = express();
const PORT = Number(process.env.PORT) || 5177;

app.disable("x-powered-by");

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/news/all", async (req, res) => {
  const pageValue = Number.parseInt(String(req.query.page ?? "1"), 10);
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const category = typeof req.query.categories === "string" ? req.query.categories : "tech";
  const result = await getNews({ page: pageValue, search, category });
  return res.status(result.status).json(result.body);
});

app.use((_req, res) => {
  res.status(404).json({ error: "Route not found." });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`News Reader proxy listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
