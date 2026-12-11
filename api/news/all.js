const { getNews } = require("../../server/news");

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }

  const rawPage = Array.isArray(req.query.page) ? req.query.page[0] : req.query.page;
  const page = Number.parseInt(String(rawPage ?? "1"), 10);
  const searchValue = Array.isArray(req.query.search) ? req.query.search[0] : req.query.search;
  const categoryValue = Array.isArray(req.query.categories)
    ? req.query.categories[0]
    : req.query.categories;
  const result = await getNews({
    page,
    search: typeof searchValue === "string" ? searchValue : "",
    category: typeof categoryValue === "string" ? categoryValue : "tech",
  });

  return res.status(result.status).json(result.body);
};
