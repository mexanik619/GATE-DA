import fetch from "node-fetch";

async function test() {
  const apiKey = process.env.GEMINI_API_KEY;
  console.log("Using GEMINI_API_KEY:", apiKey ? apiKey.substring(0, 10) + "..." : "missing");

  const regions = ["us-central1", "asia-east1"];
  const projects = ["ais-asia-east1-11df80055695498", "680268539690"];
  const models = ["gemini-1.5-flash", "gemini-2.5-flash"];

  for (const region of regions) {
    for (const project of projects) {
      for (const model of models) {
        try {
          console.log(`\n--- Testing Vertex AI with API Key: ${region} / ${project} / ${model} ---`);
          const url = `https://${region}-aiplatform.googleapis.com/v1/projects/${project}/locations/${region}/publishers/google/models/${model}:generateContent?key=${apiKey}`;
          const res = await fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: "Say hello" }] }]
            })
          });
          console.log("Status:", res.status);
          const text = await res.text();
          console.log("Response:", text.substring(0, 500));
        } catch (err) {
          console.error(`Failed:`, err.message);
        }
      }
    }
  }
}

test();
