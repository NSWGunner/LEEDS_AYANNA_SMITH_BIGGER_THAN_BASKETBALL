const express = require("express");
const fs = require("fs");
const path = require("path");

const EXPIRES_AT = Date.parse("2027-01-05T05:59:59Z");
const publicDir = path.join(__dirname, "public");
const expiredHtml = fs.readFileSync(path.join(__dirname, "expired.html"));

function isExpired(now) {
  const current = typeof now === "number" ? now : Date.now();
  return current > EXPIRES_AT;
}

function sendExpired(res) {
  res.status(410).type("html").send(expiredHtml);
}

function createApp() {
  const app = express();

  app.use(function gate(req, res, next) {
    if (!isExpired()) {
      next();
      return;
    }
    const urlPath = path.posix.normalize(req.path || "/");
    if (urlPath.startsWith("/assets/") && !urlPath.includes("..")) {
      next();
      return;
    }
    sendExpired(res);
  });

  app.use(express.static(publicDir, { index: "index.html", fallthrough: true }));

  app.use(function missing(req, res) {
    if (isExpired()) {
      sendExpired(res);
      return;
    }
    res.status(404).type("text").send("Not found");
  });

  return app;
}

const app = createApp();

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", function () {
    console.log("Listening on " + port);
  });
}

module.exports = { app, createApp, isExpired, EXPIRES_AT };
