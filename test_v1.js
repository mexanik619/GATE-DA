import fetch from "node-fetch";

async function test() {
  const apiKey = process.env.GEMINI_API_KEY;
  console.log("Using GEMINI_API_KEY:", apiKey ? apiKey.substring(0, 10) + "..." : "missing");

  const versions = ["v1", "v1beta"];
  const models = ["gemini-1.5-flash", "gemini-2.5-flash", "gemini-3.5-flash"];

  for (const version of versions) {
    for (const model of models) {
      try {
        console.log(`\n--- Testing ${version} with ${model} ---`);
        const url = `https://generativelanguage.googleapis.com/${version}/models/${model}:generateContent?key=${apiKey}`;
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
        console.error(`Failed for ${version}/${model}:`, err.message);
      }
    }
  }
}

test();
