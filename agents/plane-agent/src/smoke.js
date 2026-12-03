import { chat } from "./deepinfra.js";

const out = await chat([
  { role: "system", content: "You are a connectivity probe. Reply with the single word: pong." },
  { role: "user", content: "ping" },
]);
console.log("DeepInfra reply:", out.trim());
