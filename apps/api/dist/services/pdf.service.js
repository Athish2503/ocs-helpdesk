import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import puppeteer from "puppeteer-core";
// @ts-expect-error sharp 0.35 exports map lacks types entry
import sharp from "sharp";
import { sanitizeHTML } from "../utils/securityHelper.js";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
function escapeHtml(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}
function resolveBrowserExecutable() {
    if (process.env.PUPPETEER_EXECUTABLE_PATH && fs.existsSync(process.env.PUPPETEER_EXECUTABLE_PATH)) {
        return process.env.PUPPETEER_EXECUTABLE_PATH;
    }
    const candidates = [
        "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
        "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
        "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
        "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
        "/usr/bin/google-chrome",
        "/usr/bin/chromium",
        "/usr/bin/chromium-browser",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    ];
    return candidates.find((p) => fs.existsSync(p));
}
function loadArticleTemplate() {
    const candidates = [
        path.resolve(__dirname, "../templates/article-print.html"),
        path.resolve(process.cwd(), "src/templates/article-print.html"),
        path.resolve(process.cwd(), "dist/templates/article-print.html"),
    ];
    for (const filePath of candidates) {
        if (fs.existsSync(filePath)) {
            return fs.readFileSync(filePath, "utf-8");
        }
    }
    throw new Error("Article print template file (article-print.html) not found.");
}
async function loadLogoDataUri() {
    const candidates = [
        path.resolve(__dirname, "../templates/logo.png"),
        path.resolve(process.cwd(), "src/templates/logo.png"),
        path.resolve(process.cwd(), "../web/public/logo.png"),
    ];
    for (const filePath of candidates) {
        if (fs.existsSync(filePath)) {
            try {
                const { data: raw, info } = await sharp(filePath)
                    .ensureAlpha()
                    .raw()
                    .toBuffer({ resolveWithObject: true });
                for (let i = 0; i < raw.length; i += 4) {
                    raw[i] = 56; // #38
                    raw[i + 1] = 177; // #b1
                    raw[i + 2] = 247; // #f7
                }
                const tinted = await sharp(raw, {
                    raw: { width: info.width, height: info.height, channels: 4 },
                })
                    .png()
                    .toBuffer();
                return `data:image/png;base64,${tinted.toString("base64")}`;
            }
            catch {
                const b64 = fs.readFileSync(filePath).toString("base64");
                return `data:image/png;base64,${b64}`;
            }
        }
    }
    return "";
}
function formatDate(val) {
    if (!val)
        return "—";
    const d = typeof val === "string" ? new Date(val) : val;
    if (isNaN(d.getTime()))
        return "—";
    return d.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}
export async function renderArticlePrintHtml(data) {
    const template = loadArticleTemplate();
    const logoDataUri = await loadLogoDataUri();
    const categoryBadge = data.categoryName
        ? `<span class="doc-badge">${escapeHtml(data.categoryName)}</span>`
        : `<span class="doc-badge">Help Guide</span>`;
    const tags = (data.tags || []).filter(Boolean);
    const tagsBlock = tags.length > 0
        ? `<div class="article-tags">${tags
            .map((t) => `<span class="tag-pill">#${escapeHtml(t)}</span>`)
            .join("")}</div>`
        : "";
    return template
        .replace(/\{\{title\}\}/g, escapeHtml(data.title || "Untitled Article"))
        .replace("{{logoDataUri}}", logoDataUri)
        .replace("{{categoryBadge}}", categoryBadge)
        .replace("{{author}}", escapeHtml(data.authorName || "Support Team"))
        .replace("{{publishedDate}}", escapeHtml(formatDate(data.createdAt)))
        .replace("{{updatedDate}}", escapeHtml(formatDate(data.updatedAt)))
        .replace("{{content}}", sanitizeHTML(data.content || ""))
        .replace("{{tagsBlock}}", tagsBlock);
}
export async function generateArticlePdf(data) {
    const executablePath = resolveBrowserExecutable();
    if (!executablePath) {
        const err = new Error("PDF generator browser executable not found. Set PUPPETEER_EXECUTABLE_PATH.");
        err.statusCode = 500;
        throw err;
    }
    const html = await renderArticlePrintHtml(data);
    const browser = await puppeteer.launch({
        executablePath,
        headless: true,
        args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });
    try {
        const page = await browser.newPage();
        // Prevent SSRF, local file access, and script execution inside headless browser
        await page.setJavaScriptEnabled(false);
        await page.setRequestInterception(true);
        page.on("request", (req) => {
            const url = req.url();
            if (url.startsWith("data:") || url === "about:blank") {
                req.continue();
            }
            else {
                req.abort();
            }
        });
        await page.setContent(html, { waitUntil: "load" });
        const pdfUint8 = await page.pdf({
            format: "A4",
            printBackground: true,
            margin: {
                top: "18mm",
                right: "16mm",
                bottom: "18mm",
                left: "16mm",
            },
            displayHeaderFooter: true,
            headerTemplate: "<div></div>",
            footerTemplate: `
        <div style="width:100%;font-size:8px;color:#94a3b8;padding:0 16mm;display:flex;justify-content:space-between;font-family:sans-serif;">
          <span>OCS Helpdesk</span>
          <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
        </div>
      `,
        });
        return Buffer.from(pdfUint8);
    }
    finally {
        await browser.close();
    }
}
