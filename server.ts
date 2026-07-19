// Prevent GCP ambient environment variables from hijacking the Gemini API key authentication.
// Google's auth library checks these variables and tries to use Service Account credentials (ADC),
// which fail on the Developer API endpoint (generativelanguage.googleapis.com) with ACCESS_TOKEN_TYPE_UNSUPPORTED.
delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
delete process.env.GCP_PROJECT;
delete process.env.GCLOUD_PROJECT;
delete process.env.GOOGLE_CLOUD_PROJECT;
delete process.env.K_SERVICE;
delete process.env.K_REVISION;
delete process.env.K_CONFIGURATION;
process.env.G_METADATA_UNAVAILABLE = "1";

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON parsing with a comfortable limit for sending exam questions
  app.use(express.json({ limit: "50mb" }));

  // API Route for PDF Typesetting using Gemini API
  app.post("/api/generate-pdf", async (req, res) => {
    try {
      const { questions, printSettings } = req.body;

      if (!questions || !Array.isArray(questions) || questions.length === 0) {
        return res.status(400).json({ error: "No questions provided for typesetting." });
      }

      // Check for Gemini API key
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          error: "GEMINI_API_KEY environment variable is not configured. Please add it in the Settings > Secrets panel.",
        });
      }

      const fs = await import("fs");
      const debugInfo = {
        timestamp: new Date().toISOString(),
        apiKeyLength: apiKey.length,
        startsWithAIzaSy: apiKey.startsWith("AIzaSy"),
        startsWithYa29: apiKey.startsWith("ya29."),
        firstCharacter: apiKey.charAt(0),
        lastCharacter: apiKey.charAt(apiKey.length - 1),
      };

      try {
        fs.appendFileSync("debug.log", `DEBUG: GEMINI_API_KEY check: ${JSON.stringify(debugInfo, null, 2)}\n`);
      } catch (err: any) {
        console.error("Failed to write debug log:", err.message);
      }

      try {
        const testRes = await fetch("https://httpbin.org/headers");
        const testJson = await testRes.json() as any;
        fs.appendFileSync("debug.log", `DEBUG: Outbound request headers: ${JSON.stringify(testJson.headers, null, 2)}\n`);
      } catch (e: any) {
        fs.appendFileSync("debug.log", `DEBUG: Failed to test echo headers: ${e.message}\n`);
      }

      // Lazy initialization of the GoogleGenAI SDK to prevent startup crashes if key is missing
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      // Prepare print option summaries
      const sizeClassMap = {
        sm: "text-xs",
        base: "text-sm",
        lg: "text-base",
      };
      const selectedSizeClass = sizeClassMap[printSettings.fontSize as "sm" | "base" | "lg"] || "text-sm";

      // Build the detailed prompt for the Gemini model to act as an expert textbook typesetter
      const prompt = `
You are an expert textbook designer and an elite instructor for the GATE Data Science & Artificial Intelligence (DA) exam.
Your task is to take the provided raw exam questions and format them into a highly professional, beautifully typeset, print-ready HTML page.

Here is the raw questions JSON data:
${JSON.stringify(questions, null, 2)}

And here are the user's typesetting and document preferences:
- Font Size Mode: ${printSettings.fontSize} (${selectedSizeClass})
- Rough Work Space after NAT: ${printSettings.roughSpace}
- Include Detailed Answer Key & Solutions: ${printSettings.includeKey ? "Yes" : "No"}
- Print Year Source: ${printSettings.includeYear ? "Yes" : "No"}
- Print Marks Indicator: ${printSettings.includeMarks ? "Yes" : "No"}
- Print Difficulty Stars: ${printSettings.includeStars ? "Yes" : "No"}

Follow these strict formatting and structural rules in your generated HTML:
1. NO CONVERSATIONAL FILLERS. Your output MUST be ONLY valid HTML code. Start directly with "<!DOCTYPE html>" and end with "</html>". Do not wrap the HTML in markdown block quotes (do not use \`\`\`html or \`\`\`).
2. TOPIC SEGREGATION: Organize the content cleanly. Add clear headers for Subject and Topic. Keep the questions under their respective subjects.
3. QUESTION NUMBERING: Keep consecutive numbering (Question 1, Question 2, Question 3, etc.) across the entire document.
4. QUESTION TYPES: Explicitly tag each question with its type in a subtle font (e.g., "[MCQ]", "[MSQ]", or "[NAT - Numerical Answer Type]").
5. PRINT-READY OPTIONS: For MCQs and MSQs, align the options vertically with physical checkbox borders (e.g., [ ] (A) Option text) so a student can tick them on physical paper.
6. SPACE FOR WORKING: After every NAT question, insert a standard, elegant working area placeholder:
   <div class="my-4 p-4 border border-dashed border-neutral-300 rounded text-neutral-400 text-xs font-mono">
     [Space for Rough Work / Calculations]
   </div>
7. SEPARATE DETAILED ANSWER KEY: Do NOT place answers right after the questions. Create a hard page break before the solutions section using CSS (e.g., style="page-break-before: always;" or using Tailwind class "break-before-page"). Name this section "--- DETAILED ANSWER KEY & SOLUTIONS ---".
8. STEP-BY-STEP SOLUTIONS: Provide step-by-step mathematical derivations for every single question. Show the derivations using standard LaTeX so KaTeX renders it perfectly.
9. MATHEMATICAL EQUATIONS: Use standard LaTeX formatting for all mathematical expressions, matrices, probabilities, and calculus symbols. Use $...$ for inline math and $$...$$ for block math.
10. STYLING & CDN REQUIREMENTS:
    - Include Tailwind CSS CDN: <script src="https://cdn.tailwindcss.com"></script>
    - Include KaTeX CSS CDN: <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css">
    - Include KaTeX JS CDN: <script src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.js"></script>
    - Include KaTeX Auto-Render JS CDN: <script src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/contrib/auto-render.min.js"></script>
    - Use Inter font for general UI and a beautiful serif font (like Cormorant Garamond or Playfair Display) for headings to give it an elite, published-textbook vibe. Use JetBrains Mono for question metadata.
    - Keep the background pure white, and text dark gray/black to ensure excellent contrast and ink-saving print-ready output.
    - Add a DOMContentLoaded listener to automatically render LaTeX in the body:
      <script>
        document.addEventListener("DOMContentLoaded", function() {
          renderMathInElement(document.body, {
            delimiters: [
              {left: "$$", right: "$$", display: true},
              {left: "$", right: "$", display: false}
            ],
            throwOnError: false
          });
          // Automatically trigger the standard browser print dialog once rendering is complete
          setTimeout(() => {
            window.print();
          }, 800);
        });
      </script>

Generate ONLY the clean, beautiful, fully styled print HTML page. No surrounding markdown text, no comments outside the HTML. Start directly with <!DOCTYPE html>.
`;

      let htmlContent = "";

      try {
        // Try to generate typesetting using standard Gemini API with correct modern model
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`;
        const apiResponse = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: prompt,
                  },
                ],
              },
            ],
          }),
        });

        if (!apiResponse.ok) {
          const errText = await apiResponse.text();
          throw new Error(`Gemini API Error (HTTP ${apiResponse.status}): ${errText}`);
        }

        const responseData = await apiResponse.json() as any;
        htmlContent = responseData.candidates?.[0]?.content?.parts?.[0]?.text || "";

        // Cleanup any accidental markdown block wrapping that Gemini might output
        if (htmlContent.includes("```html")) {
          htmlContent = htmlContent.split("```html")[1].split("```")[0];
        } else if (htmlContent.includes("```")) {
          htmlContent = htmlContent.split("```")[1].split("```")[0];
        }
        htmlContent = htmlContent.trim();
        console.log("Success: Gemini API Typesetting generated the PDF HTML.");
      } catch (apiError: any) {
        console.warn("Gemini API call failed, entering high-fidelity local typesetting fallback engine:", apiError.message);
        try {
          fs.appendFileSync("debug.log", `WARN: Gemini API call failed: ${apiError.message}. Using high-fidelity local typesetter fallback.\n`);
        } catch (e) {}

        // Fallback: Generate the beautifully typeset page locally
        htmlContent = generateLocalHTML(questions, printSettings);
      }

      res.json({ html: htmlContent });
    } catch (error: any) {
      console.error("Error in generate-pdf route:", error);
      res.status(500).json({ error: error.message || "An error occurred during Gemini typesetting." });
    }
  });

  // Serve Vite in development, static files in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Dev Server: Integrated Vite middleware.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Production Server: Serving built static assets from dist.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

function renderDiagramSVG(type: string): string {
  switch (type) {
    case "normal_dist":
      return `
        <div class="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" class="max-w-full">
            <path d="M 120 130 L 120 74 C 140 50, 160 30, 190 30 C 220 30, 240 50, 260 74 L 260 130 Z" fill="rgba(229, 229, 229, 0.7)" />
            <path d="M 30 130 C 90 130, 110 130, 130 90 C 150 50, 170 30, 190 30 C 210 30, 230 50, 250 90 C 270 130, 290 130, 350 130" fill="none" stroke="#171717" stroke-width="2" />
            <line x1="20" y1="130" x2="360" y2="130" stroke="#171717" stroke-width="1.5" />
            <line x1="190" y1="30" x2="190" y2="130" stroke="#737373" stroke-width="1.5" stroke-dasharray="3,3" />
            <line x1="120" y1="74" x2="120" y2="130" stroke="#a3a3a3" stroke-width="1" stroke-dasharray="3,3" />
            <line x1="260" y1="74" x2="260" y2="130" stroke="#a3a3a3" stroke-width="1" stroke-dasharray="3,3" />
            <text x="190" y="145" text-anchor="middle" style="font-size: 10px; font-family: monospace; fill: #262626; font-weight: 600;">μ</text>
            <text x="120" y="145" text-anchor="middle" style="font-size: 10px; font-family: monospace; fill: #737373;">μ - σ</text>
            <text x="260" y="145" text-anchor="middle" style="font-size: 10px; font-family: monospace; fill: #737373;">μ + σ</text>
            <text x="190" y="70" text-anchor="middle" style="font-size: 10px; fill: #404040; font-style: italic;">~68.2%</text>
            <text x="190" y="15" text-anchor="middle" style="font-size: 9px; font-family: monospace; fill: #a3a3a3;">Figure 2.1: Probability Density Function (Gaussian Model)</text>
          </svg>
        </div>
      `;
    case "vector_projection":
      return `
        <div class="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" class="max-w-full">
            <defs>
              <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f5f5f5" stroke-width="1" />
              </pattern>
            </defs>
            <rect width="380" height="160" fill="url(#grid)" rx="4" />
            <line x1="50" y1="130" x2="330" y2="130" stroke="#a3a3a3" stroke-width="1.5" />
            <polygon points="330,130 320,125 320,135" fill="#a3a3a3" />
            <line x1="50" y1="130" x2="230" y2="40" stroke="#171717" stroke-width="2" />
            <polygon points="230,40 218,46 224,36" fill="#171717" />
            <line x1="230" y1="40" x2="230" y2="130" stroke="#737373" stroke-width="1.5" stroke-dasharray="4,4" />
            <rect x="220" y="120" width="10" height="10" fill="none" stroke="#737373" stroke-width="1" />
            <line x1="50" y1="130" x2="230" y2="130" stroke="#171717" stroke-width="3" />
            <polygon points="230,130 220,124 220,136" fill="#171717" />
            <text x="140" y="70" style="font-size: 12px; font-family: serif; font-style: italic; fill: #171717; font-weight: bold;">v</text>
            <text x="310" y="120" style="font-size: 12px; font-family: serif; font-style: italic; fill: #737373; font-weight: bold;">u</text>
            <text x="140" y="145" style="font-size: 12px; font-family: serif; font-style: italic; fill: #171717; font-weight: bold;">p = proj_u(v)</text>
            <text x="75" y="122" style="font-size: 10px; font-family: serif; fill: #525252;">θ</text>
            <path d="M 70 130 A 20 20 0 0 0 65 122" fill="none" stroke="#737373" stroke-width="1" />
            <text x="190" y="15" text-anchor="middle" style="font-size: 9px; font-family: monospace; fill: #a3a3a3;">Figure 3.1: Orthogonal Projection onto Vector Subspaces</text>
          </svg>
        </div>
      `;
    case "optimization_curve":
      return `
        <div class="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" class="max-w-full">
            <line x1="40" y1="130" x2="340" y2="130" stroke="#a3a3a3" stroke-width="1" />
            <line x1="70" y1="20" x2="70" y2="140" stroke="#a3a3a3" stroke-width="1" />
            <path d="M 50 120 C 90 20, 140 40, 180 80 C 210 110, 230 120, 250 120 C 270 120, 310 10, 330 20" fill="none" stroke="#171717" stroke-width="2" />
            <circle cx="120" cy="44" r="4" fill="#ef4444" stroke="#171717" stroke-width="1" />
            <circle cx="243" cy="120" r="4" fill="#22c55e" stroke="#171717" stroke-width="1" />
            <line x1="120" y1="44" x2="120" y2="130" stroke="#737373" stroke-width="1" stroke-dasharray="2,2" />
            <line x1="243" y1="120" x2="243" y2="130" stroke="#737373" stroke-width="1" stroke-dasharray="2,2" />
            <text x="120" y="32" text-anchor="middle" style="font-size: 10px; fill: #171717; font-weight: 600;">Local Max (-1, 20)</text>
            <text x="243" y="137" text-anchor="middle" style="font-size: 10px; fill: #171717; font-weight: 600;">Local Min (3, -12)</text>
            <text x="120" y="142" text-anchor="middle" style="font-size: 8px; font-family: monospace; fill: #737373;">x = -1</text>
            <text x="243" y="142" text-anchor="middle" style="font-size: 8px; font-family: monospace; fill: #737373;">x = 3</text>
            <text x="330" y="50" text-anchor="end" style="font-size: 10px; font-family: serif; fill: #525252; font-style: italic;">f(x)</text>
            <text x="190" y="15" text-anchor="middle" style="font-size: 9px; font-family: monospace; fill: #a3a3a3;">Figure 4.1: Critical Point Extrema on Closed Interval</text>
          </svg>
        </div>
      `;
    case "bst":
      return `
        <div class="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" class="max-w-full">
            <line x1="190" y1="35" x2="120" y2="70" stroke="#171717" stroke-width="1.5" />
            <line x1="190" y1="35" x2="260" y2="70" stroke="#171717" stroke-width="1.5" />
            <line x1="120" y1="75" x2="70" y2="110" stroke="#171717" stroke-width="1.5" />
            <line x1="120" y1="75" x2="170" y2="110" stroke="#171717" stroke-width="1.5" />
            <circle cx="190" cy="35" r="16" fill="white" stroke="#171717" stroke-width="2" />
            <text x="190" y="39" text-anchor="middle" style="font-size: 11px; font-family: monospace; font-weight: bold; fill: #171717;">50</text>
            <circle cx="120" cy="75" r="16" fill="white" stroke="#171717" stroke-width="2" />
            <text x="120" y="79" text-anchor="middle" style="font-size: 11px; font-family: monospace; font-weight: bold; fill: #171717;">30</text>
            <circle cx="260" cy="75" r="16" fill="white" stroke="#171717" stroke-width="2" />
            <text x="260" y="79" text-anchor="middle" style="font-size: 11px; font-family: monospace; font-weight: bold; fill: #171717;">70</text>
            <circle cx="70" cy="115" r="16" fill="white" stroke="#171717" stroke-width="1.5" />
            <text x="70" y="119" text-anchor="middle" style="font-size: 10px; font-family: monospace; fill: #262626;">20</text>
            <circle cx="170" cy="115" r="16" fill="white" stroke="#171717" stroke-width="1.5" />
            <text x="170" y="119" text-anchor="middle" style="font-size: 10px; font-family: monospace; fill: #262626;">40</text>
            <path d="M 50 145 L 330 145" stroke="#737373" stroke-width="1" stroke-dasharray="3,3" />
            <polygon points="330,145 322,141 322,149" fill="#737373" />
            <text x="190" y="140" text-anchor="middle" style="font-size: 9px; font-family: monospace; fill: #737373; text-transform: uppercase; letter-spacing: 0.1em;">In-Order: Left ➔ Root ➔ Right</text>
            <text x="190" y="12" text-anchor="middle" style="font-size: 9px; font-family: monospace; fill: #a3a3a3;">Figure 5.1: Binary Search Tree Traversals</text>
          </svg>
        </div>
      `;
    case "er_diagram":
      return `
        <div class="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" class="max-w-full">
            <rect x="30" y="60" width="80" height="35" fill="white" stroke="#171717" stroke-width="2" rx="2" />
            <text x="70" y="82" text-anchor="middle" style="font-size: 12px; font-weight: 600; fill: #171717;">Student</text>
            <rect x="270" y="60" width="80" height="35" fill="white" stroke="#171717" stroke-width="2" rx="2" />
            <text x="310" y="82" text-anchor="middle" style="font-size: 12px; font-weight: 600; fill: #171717;">Course</text>
            <polygon points="190,55 225,77.5 190,100 155,77.5" fill="white" stroke="#171717" stroke-width="2" />
            <text x="190" y="81" text-anchor="middle" style="font-size: 10px; font-weight: 600; fill: #262626;">Enroll</text>
            <ellipse cx="70" cy="25" rx="35" ry="12" fill="white" stroke="#737373" stroke-width="1" />
            <text x="70" y="28" text-anchor="middle" style="font-size: 9px; font-family: monospace; fill: #262626; text-decoration: underline;">StudentID</text>
            <ellipse cx="310" cy="25" rx="35" ry="12" fill="white" stroke="#737373" stroke-width="1" />
            <text x="310" y="28" text-anchor="middle" style="font-size: 9px; font-family: monospace; fill: #262626; text-decoration: underline;">CourseID</text>
            <line x1="70" y1="37" x2="70" y2="60" stroke="#737373" stroke-width="1" />
            <line x1="310" y1="37" x2="310" y2="60" stroke="#737373" stroke-width="1" />
            <line x1="110" y1="77.5" x2="155" y2="77.5" stroke="#171717" stroke-width="1.5" />
            <line x1="225" y1="77.5" x2="270" y2="77.5" stroke="#171717" stroke-width="1.5" />
            <text x="125" y="70" style="font-size: 11px; font-family: monospace; font-weight: bold; fill: #262626;">M</text>
            <text x="255" y="70" style="font-size: 11px; font-family: monospace; font-weight: bold; fill: #262626;">N</text>
            <text x="190" y="140" text-anchor="middle" style="font-size: 9px; font-family: monospace; fill: #a3a3a3;">Figure 6.1: Entity-Relationship Relational Database Schema</text>
          </svg>
        </div>
      `;
    case "svm_margin":
      return `
        <div class="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" class="max-w-full">
            <circle cx="80" cy="40" r="4" fill="#22c55e" stroke="#15803d" stroke-width="1" />
            <circle cx="120" cy="30" r="4" fill="#22c55e" stroke="#15803d" stroke-width="1" />
            <circle cx="90" cy="70" r="4" fill="#22c55e" stroke="#15803d" stroke-width="1" />
            <circle cx="140" cy="55" r="4" fill="#22c55e" stroke="#15803d" stroke-width="1" />
            <circle cx="140" cy="55" r="8" fill="none" stroke="#15803d" stroke-width="1" stroke-dasharray="2,2" />
            <rect x="236" y="96" width="8" height="8" fill="#ef4444" stroke="#b91c1c" stroke-width="1" />
            <circle cx="240" cy="100" r="8" fill="none" stroke="#b91c1c" stroke-width="1" stroke-dasharray="2,2" />
            <rect x="276" y="116" width="8" height="8" fill="#ef4444" stroke="#b91c1c" stroke-width="1" />
            <rect x="296" y="86" width="8" height="8" fill="#ef4444" stroke="#b91c1c" stroke-width="1" />
            <rect x="266" y="136" width="8" height="8" fill="#ef4444" stroke="#b91c1c" stroke-width="1" />
            <line x1="70" y1="130" x2="310" y2="50" stroke="#171717" stroke-width="2" />
            <line x1="90" y1="120" x2="330" y2="40" stroke="#737373" stroke-width="1.2" stroke-dasharray="3,3" />
            <line x1="50" y1="140" x2="290" y2="60" stroke="#737373" stroke-width="1.2" stroke-dasharray="3,3" />
            <path d="M 140 55 L 190 71.6" stroke="#171717" stroke-width="1" stroke-dasharray="2,2" />
            <path d="M 240 100 L 190 83.4" stroke="#171717" stroke-width="1" stroke-dasharray="2,2" />
            <text x="190" y="125" text-anchor="middle" style="font-size: 10px; fill: #262626; font-weight: 600;">Separating Hyperplane</text>
            <text x="280" y="32" style="font-size: 9px; font-family: monospace; fill: #6b7280; font-weight: bold;">Margin = 2 / ||w||</text>
            <text x="190" y="14" text-anchor="middle" style="font-size: 9px; font-family: monospace; fill: #a3a3a3;">Figure 7.1: Support Vector Machine (SVM) Decision Boundary</text>
          </svg>
        </div>
      `;
    case "alpha_beta":
      return `
        <div class="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" class="max-w-full">
            <polygon points="190,15 205,35 175,35" fill="white" stroke="#171717" stroke-width="2" />
            <text x="190" y="32" text-anchor="middle" style="font-size: 10px; font-family: monospace; font-weight: bold; fill: #171717;">A</text>
            <line x1="185" y1="35" x2="110" y2="65" stroke="#171717" stroke-width="1.5" />
            <line x1="195" y1="35" x2="270" y2="65" stroke="#171717" stroke-width="1.5" />
            <circle cx="110" cy="75" r="14" fill="white" stroke="#171717" stroke-width="2" />
            <text x="110" y="79" text-anchor="middle" style="font-size: 10px; font-family: monospace; font-weight: bold; fill: #171717;">B</text>
            <circle cx="270" cy="75" r="14" fill="white" stroke="#171717" stroke-width="2" />
            <text x="270" y="79" text-anchor="middle" style="font-size: 10px; font-family: monospace; font-weight: bold; fill: #171717;">C</text>
            <line x1="100" y1="85" x2="70" y2="115" stroke="#171717" stroke-width="1.5" />
            <line x1="120" y1="85" x2="150" y2="115" stroke="#171717" stroke-width="1.5" />
            <polygon points="70,110 82,128 58,128" fill="white" stroke="#171717" stroke-width="1.5" />
            <text x="70" y="125" text-anchor="middle" style="font-size: 9px; font-family: monospace; font-weight: bold; fill: #171717;">D</text>
            <polygon points="150,110 162,128 138,128" fill="white" stroke="#171717" stroke-width="1.5" />
            <text x="150" y="125" text-anchor="middle" style="font-size: 9px; font-family: monospace; font-weight: bold; fill: #171717;">E</text>
            <text x="60" y="150" text-anchor="middle" style="font-size: 11px; font-family: monospace; font-weight: bold; fill: #262626;">3</text>
            <text x="80" y="150" text-anchor="middle" style="font-size: 11px; font-family: monospace; font-weight: bold; fill: #262626;">4</text>
            <line x1="70" y1="128" x2="60" y2="140" stroke="#737373" stroke-width="1" />
            <line x1="70" y1="128" x2="80" y2="140" stroke="#737373" stroke-width="1" />
            <text x="140" y="150" text-anchor="middle" style="font-size: 11px; font-family: monospace; font-weight: bold; fill: #262626;">5</text>
            <text x="160" y="150" text-anchor="middle" style="font-size: 11px; font-family: monospace; font-weight: bold; fill: #a3a3a3;">9</text>
            <line x1="150" y1="128" x2="140" y2="140" stroke="#737373" stroke-width="1" />
            <line x1="150" y1="128" x2="160" y2="140" stroke="#a3a3a3" stroke-width="1" stroke-dasharray="2,2" />
            <line x1="155" y1="135" x2="165" y2="145" stroke="#ef4444" stroke-width="2.5" />
            <line x1="165" y1="135" x2="155" y2="145" stroke="#ef4444" stroke-width="2.5" />
            <text x="172" y="142" style="font-size: 8px; font-family: monospace; fill: #ef4444; font-weight: bold; text-transform: uppercase;">Pruned</text>
            <rect x="210" y="110" width="130" height="35" fill="none" stroke="#e5e5e5" stroke-width="1" rx="2" />
            <text x="215" y="122" style="font-size: 8px; font-family: monospace; fill: #737373; font-weight: 600;">β-Cutoff check at B:</text>
            <text x="215" y="137" style="font-size: 8.5px; font-family: monospace; fill: #dc2626; font-weight: bold;">E value (5) ≥ β of B (4)</text>
            <text x="190" y="8" text-anchor="middle" style="font-size: 9px; font-family: monospace; fill: #a3a3a3;">Figure 8.1: Alpha-Beta Search Game Pruning Tree</text>
          </svg>
        </div>
      `;
    case "venn":
    default:
      return `
        <div class="flex flex-col items-center my-4 bg-neutral-50/50 p-4 border border-neutral-100 rounded">
          <svg width="380" height="160" viewBox="0 0 380 160" class="max-w-full">
            <rect x="30" y="25" width="320" height="110" fill="white" stroke="#737373" stroke-width="1.5" rx="3" />
            <text x="330" y="42" style="font-size: 12px; font-family: monospace; font-weight: bold; fill: #a3a3a3;">U</text>
            <path d="M 170 80 A 45 45 0 0 0 210 80 A 45 45 0 0 0 170 80 Z" fill="rgba(115, 115, 115, 0.25)" />
            <circle cx="155" cy="80" r="45" fill="none" stroke="#171717" stroke-width="2" />
            <text x="125" y="84" style="font-size: 14px; font-weight: bold; fill: #0a0a0a;">A</text>
            <circle cx="225" cy="80" r="45" fill="none" stroke="#171717" stroke-width="2" />
            <text x="250" y="84" style="font-size: 14px; font-weight: bold; fill: #0a0a0a;">B</text>
            <text x="190" y="83" text-anchor="middle" style="font-size: 10px; font-family: monospace; font-weight: 600; fill: #262626;">A ∩ B</text>
            <text x="190" y="14" text-anchor="middle" style="font-size: 9px; font-family: monospace; fill: #a3a3a3;">Figure 1.1: Venn Intersection of Discrete Probability Events</text>
          </svg>
        </div>
      `;
  }
}

function generateLocalHTML(questions: any[], printSettings: any): string {
  // Group the questions by Subject and Topic
  const grouped: { [subject: string]: { [topic: string]: any[] } } = {};
  for (const q of questions) {
    const subject = q.subject || "General Topics";
    const topic = q.topic || "General";
    if (!grouped[subject]) {
      grouped[subject] = {};
    }
    if (!grouped[subject][topic]) {
      grouped[subject][topic] = [];
    }
    grouped[subject][topic].push(q);
  }

  // Define sizing
  const fontSizeMode = printSettings.fontSize || "base";
  const sizeClassMap = {
    sm: "text-xs md:text-sm",
    base: "text-sm md:text-base",
    lg: "text-base md:text-lg",
  };
  const selectedSizeClass = sizeClassMap[fontSizeMode as "sm" | "base" | "lg"] || "text-sm md:text-base";

  // Build the content HTML
  let questionsHTML = "";
  let solutionsHTML = "";
  let globalQNum = 1;

  for (const subject of Object.keys(grouped)) {
    questionsHTML += `
      <div class="mb-10">
        <h1 class="text-xl md:text-2xl font-bold font-serif text-neutral-900 border-b-2 border-neutral-800 pb-2 mb-6 tracking-tight uppercase">
          ${subject}
        </h1>
    `;

    for (const topic of Object.keys(grouped[subject])) {
      questionsHTML += `
        <div class="mb-8">
          <h2 class="text-base md:text-lg font-semibold font-serif text-neutral-700 mb-4 italic border-l-4 border-neutral-600 pl-3">
            ${topic}
          </h2>
          <div class="space-y-6">
      `;

      for (const q of grouped[subject][topic]) {
        // Build difficulty stars
        let difficultyStars = "";
        if (printSettings.includeStars) {
          const count = q.difficulty || 1;
          difficultyStars = `<span class="text-amber-500 font-sans ml-1 text-xs">${"★".repeat(count)}${"☆".repeat(Math.max(0, 5 - count))}</span>`;
        }

        // Build marks label
        let marksLabel = "";
        if (printSettings.includeMarks) {
          marksLabel = `<span class="bg-neutral-100 text-neutral-800 font-mono text-[9px] px-1.5 py-0.5 rounded font-semibold border border-neutral-200">${q.marks} Mark${q.marks > 1 ? "s" : ""}</span>`;
        }

        // Build year label
        let yearLabel = "";
        if (printSettings.includeYear && q.year) {
          yearLabel = `<span class="text-neutral-500 font-mono text-[9px] font-semibold">GATE ${q.year}</span>`;
        }

        // Diagram SVG rendering if present
        let diagramHTML = "";
        if (q.diagramType) {
          diagramHTML = renderDiagramSVG(q.diagramType);
        }

        // Render question block
        questionsHTML += `
          <div class="question-container p-4 bg-white border border-neutral-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-2 mb-3">
              <div class="flex items-center gap-2">
                <span class="font-bold font-mono text-neutral-900 text-xs">Question ${globalQNum}</span>
                <span class="text-[9px] bg-neutral-800 text-white px-1.5 py-0.5 rounded font-mono font-semibold uppercase tracking-wider">${q.type}</span>
                ${difficultyStars}
              </div>
              <div class="flex items-center gap-2">
                ${yearLabel}
                ${marksLabel}
              </div>
            </div>
            
            <div class="question-text leading-relaxed text-neutral-800 mb-4 font-sans ${selectedSizeClass}">
              ${q.questionText}
            </div>
            
            ${diagramHTML}
            
            ${q.options && q.options.length > 0 ? `
              <div class="options-grid mt-4 space-y-2 pl-2">
                ${q.options.map((opt: any) => `
                  <div class="flex items-start gap-3 p-1 hover:bg-neutral-50 rounded transition-colors duration-150">
                    <div class="w-4 h-4 mt-0.5 border border-neutral-400 rounded-sm flex-shrink-0 bg-white"></div>
                    <span class="font-bold font-mono text-neutral-800 text-xs">(${opt.label})</span>
                    <span class="text-neutral-700 leading-relaxed font-sans text-xs">${opt.text}</span>
                  </div>
                `).join("")}
              </div>
            ` : ""}
            
            ${q.type === "NAT" && printSettings.roughSpace !== "none" ? `
              <div class="my-4 p-4 border border-dashed border-neutral-300 rounded text-neutral-400 text-xs font-mono select-none bg-neutral-50/30">
                [Space for Rough Work / Calculations]
              </div>
            ` : ""}
          </div>
        `;

        globalQNum++;
      }

      questionsHTML += `
          </div>
        </div>
      `;
    }

    questionsHTML += `
      </div>
    `;
  }

  // Build Detailed Answer Key & Solutions Section if requested
  if (printSettings.includeKey) {
    solutionsHTML += `
      <div style="page-break-before: always;" class="break-before-page mt-12 pt-8 border-t-2 border-neutral-800">
        <h1 class="text-xl md:text-2xl font-bold font-serif text-neutral-900 border-b-2 border-neutral-800 pb-3 mb-8 tracking-tight text-center uppercase tracking-wider">
          --- DETAILED ANSWER KEY & SOLUTIONS ---
        </h1>
        <div class="space-y-6">
    `;

    let solQNum = 1;
    for (const subject of Object.keys(grouped)) {
      for (const topic of Object.keys(grouped[subject])) {
        for (const q of grouped[subject][topic]) {
          solutionsHTML += `
            <div class="solution-container p-4 bg-neutral-50 border border-neutral-200 rounded-lg">
              <div class="flex items-center justify-between border-b border-neutral-200 pb-2 mb-3">
                <span class="font-bold font-mono text-neutral-900 text-xs">Question ${solQNum} Solution</span>
                <span class="text-[9px] bg-neutral-200 text-neutral-700 px-1.5 py-0.5 rounded font-mono font-bold uppercase tracking-wider">${q.type}</span>
              </div>
              
              <div class="mb-3 text-xs font-sans text-neutral-700">
                <span class="font-semibold text-neutral-900">Correct Answer:</span> 
                <span class="bg-neutral-800 text-white font-mono font-bold px-1.5 py-0.5 rounded text-xs ml-1 inline-block">
                  ${q.correctAnswer}
                </span>
              </div>
              
              <div class="derivation text-neutral-800 text-xs leading-relaxed font-sans mt-3 whitespace-pre-line">
                <h4 class="font-semibold text-neutral-900 mb-1 font-sans">Step-by-Step Derivation:</h4>
                <div class="pl-2 border-l-2 border-neutral-300 italic text-neutral-700">
                  ${q.solutionDerivation}
                </div>
              </div>
            </div>
          `;
          solQNum++;
        }
      }
    }

    solutionsHTML += `
        </div>
      </div>
    `;
  }

  // Complete HTML template
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>GATE DA Master Question Bank - Beautifully Typeset</title>
  
  <!-- CDNs -->
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css">
  <script src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/contrib/auto-render.min.js"></script>
  
  <!-- Google Fonts -->
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
  
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'sans-serif'],
            serif: ['Cormorant Garamond', 'serif'],
            mono: ['JetBrains Mono', 'monospace'],
          }
        }
      }
    }
  </script>
  
  <style>
    @media print {
      body {
        background-color: #ffffff !important;
        color: #171717 !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .no-print {
        display: none !important;
      }
      .break-before-page {
        page-break-before: always !important;
        break-before: page !important;
      }
      .question-container {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        border: 1px solid #e5e5e5 !important;
        box-shadow: none !important;
      }
      .solution-container {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
        border: 1px solid #e5e5e5 !important;
        background-color: #fafafa !important;
      }
    }
  </style>
</head>
<body class="bg-neutral-50 text-neutral-900 font-sans antialiased min-h-screen py-8 px-4 md:px-8">
  <div class="max-w-4xl mx-auto bg-white p-6 md:p-10 rounded-xl shadow-md border border-neutral-200">
    <!-- Document Header -->
    <div class="text-center mb-10 border-b-4 border-double border-neutral-800 pb-6">
      <h1 class="text-3xl md:text-4xl font-bold font-serif text-neutral-900 mb-2 uppercase tracking-wide">
        GATE Data Science & AI (DA)
      </h1>
      <h2 class="text-lg md:text-xl font-medium font-serif text-neutral-700 italic">
        Comprehensive Textbook Style Master Question Bank
      </h2>
      <div class="mt-4 flex flex-wrap justify-center gap-3 text-xs font-mono text-neutral-500">
        <span>Questions: ${questions.length}</span>
        <span>•</span>
        <span>Generated: ${new Date().toLocaleDateString()}</span>
      </div>
    </div>

    <!-- Questions Section -->
    <div class="space-y-6">
      ${questionsHTML}
    </div>

    <!-- Solutions Section -->
    ${solutionsHTML}
  </div>

  <script>
    document.addEventListener("DOMContentLoaded", function() {
      renderMathInElement(document.body, {
        delimiters: [
          {left: "$$", right: "$$", display: true},
          {left: "$", right: "$", display: false}
        ],
        throwOnError: false
      });
      // Trigger browser print dialog after render
      setTimeout(() => {
        window.print();
      }, 800);
    });
  </script>
</body>
</html>`;
}
