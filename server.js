const express = require("express");
const cors = require("cors");
const axios = require("axios");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function detectPlatform(url) {
  try {
    const { hostname } = new URL(url);
    if (hostname.includes("instagram.com") || hostname.includes("instagr.am")) {
      return "instagram";
    }
  } catch (_) {
    return "unknown";
  }
  return "xhs";
}

function extractImageUrls(html, platform = "xhs") {
  const results = new Set();
  const xhsPatterns = [
    /https:\/\/sns-webpic-qc\.xhscdn\.com\/[^\s"'<>\\]+/g,
    /https:\/\/ci\.xhscdn\.com\/[^\s"'<>\\]+/g,
    /https:\/\/sns-img-qc\.xhscdn\.com\/[^\s"'<>\\]+/g,
    /https:\/\/[^"'<>\\\s]*xhscdn\.com\/[^"'<>\\\s]+/g
  ];
  const insPatterns = [
    /https:\/\/[^"'<>\\\s]*cdninstagram\.com\/[^"'<>\\\s]+/g,
    /https:\/\/scontent[^"'<>\\\s]*\.cdninstagram\.com\/[^"'<>\\\s]+/g,
    /https:\/\/[^"'<>\\\s]*fbcdn\.net\/[^"'<>\\\s]+/g
  ];

  const patterns = platform === "instagram" ? [...insPatterns, ...xhsPatterns] : xhsPatterns;

  for (const pattern of patterns) {
    const matches = html.match(pattern) || [];
    for (const m of matches) {
      results.add(
        m
          .replace(/\\u002F/g, "/")
          .replace(/\\u0026/g, "&")
          .replace(/\\\//g, "/")
      );
    }
  }
  return Array.from(results);
}

app.post("/api/parse", async (req, res) => {
  const { url } = req.body || {};
  if (!url) return res.status(400).json({ success:false });

  try {
    const platform = detectPlatform(url);
    const referer = platform === "instagram" ? "https://www.instagram.com/" : "https://www.xiaohongshu.com/";
    const response = await axios.get(url, {
      maxRedirects: 5,
      timeout: 15000,
      headers: {
        "User-Agent": "Mozilla/5.0",
        Referer: referer
      }
    });

    const html = typeof response.data === "string" ? response.data : JSON.stringify(response.data);
    const images = extractImageUrls(html, platform);
    const finalUrl = response?.request?.res?.responseUrl || response?.config?.url || url;

    res.json({ success:true, images, count:images.length, inputUrl: url, finalUrl, platform });
  } catch(e) {
    res.status(500).json({ success:false, error:e.message });
  }
});

app.listen(PORT, () => {
  console.log("running on " + PORT);
});
