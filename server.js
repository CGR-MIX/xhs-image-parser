const express = require("express");
const cors = require("cors");
const axios = require("axios");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function extractImageUrls(html) {
  const results = new Set();
  const patterns = [
    /https:\/\/sns-webpic-qc\.xhscdn\.com\/[^\s"'<>\\]+/g,
    /https:\/\/ci\.xhscdn\.com\/[^\s"'<>\\]+/g,
    /https:\/\/sns-img-qc\.xhscdn\.com\/[^\s"'<>\\]+/g,
    /https:\/\/[^"'<>\\\s]*xhscdn\.com\/[^"'<>\\\s]+/g
  ];

  for (const pattern of patterns) {
    const matches = html.match(pattern) || [];
    for (const m of matches) {
      results.add(m.replace(/\\u002F/g, "/").replace(/\\\//g, "/"));
    }
  }
  return Array.from(results);
}

app.post("/api/parse", async (req, res) => {
  const { url } = req.body || {};
  if (!url) return res.status(400).json({ success:false });

  try {
    const response = await axios.get(url, {
      maxRedirects: 5,
      timeout: 15000,
      headers: {
        "User-Agent": "Mozilla/5.0",
        Referer: "https://www.xiaohongshu.com/"
      }
    });

    const html = typeof response.data === "string" ? response.data : JSON.stringify(response.data);
    const images = extractImageUrls(html);

    res.json({ success:true, images, count:images.length });
  } catch(e) {
    res.status(500).json({ success:false, error:e.message });
  }
});

app.listen(PORT, () => {
  console.log("running on " + PORT);
});
