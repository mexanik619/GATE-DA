for (const [key, val] of Object.entries(process.env)) {
  if (!val) {
    console.log(`${key}: (empty)`);
  } else if (key.includes("KEY") || key.includes("SECRET") || key.includes("TOKEN") || val.length > 50) {
    console.log(`${key}: [masked] length=${val.length}, startsWith=${val.substring(0, 10)}..., endsWith=...${val.substring(val.length - 10)}`);
  } else {
    console.log(`${key}: ${val}`);
  }
}
