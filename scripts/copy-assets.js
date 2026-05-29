const fs = require("fs");
const path = require("path");

const htmlSrc = path.join(__dirname, "..", "src", "renderer", "index.html");
const htmlDest = path.join(__dirname, "..", "dist", "renderer", "index.html");
const stylesSrc = path.join(__dirname, "..", "src", "renderer", "styles");
const stylesDest = path.join(__dirname, "..", "dist", "renderer", "renderer", "styles");

fs.mkdirSync(path.dirname(htmlDest), { recursive: true });
fs.copyFileSync(htmlSrc, htmlDest);
fs.cpSync(stylesSrc, stylesDest, { recursive: true });
console.log("Renderer assets copied.");
