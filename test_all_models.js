import fetch from "node-fetch";

async function checkModel(modelName) {
  const apiKey = process.env.GEMINI_API_KEY;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "None"
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: "Say OK" }] }]
      })
    });
    console.log(`Model: ${modelName} | Status: ${res.status}`);
    const text = await res.text();
    console.log(`Response snippet:`, text.substring(0, 300));
  } catch (err) {
    console.error(`Error for ${modelName}:`, err.message);
  }
}

async function run() {
  const models = [
    "gemini-2.0-flash-lite",
    "gemini-2.0-pro-exp",
    "gemini-2.0-flash-exp",
    "gemini-2.0-flash", // double check
    "gemini-3.5-flash" // check if 503 is transient
  ];
  for (const m of models) {
    await checkModel(m);
    await new Promise(r => setTimeout(r, 2000));
  }
}

run();
