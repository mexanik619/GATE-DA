import fetch from "node-fetch";

async function run() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("GEMINI_API_KEY is not set.");
    return;
  }
  
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;
    console.log(`Fetching models from ${url.replace(apiKey, "HIDDEN_KEY")}...`);
    const res = await fetch(url);
    const data = (await res.json()) as any;
    if (data && data.models) {
      console.log("Supported Models:");
      for (const m of data.models) {
        console.log(`- name: ${m.name}`);
        console.log(`  displayName: ${m.displayName}`);
        console.log(`  supportedGenerationMethods: ${m.supportedGenerationMethods?.join(", ")}`);
      }
    } else {
      console.log("No models returned:", JSON.stringify(data));
    }
  } catch (err: any) {
    console.error("Error:", err.message);
  }
}

run();
