const form = document.querySelector("#creator-form");
const output = document.querySelector("#output");
const copyButton = document.querySelector("#copy");
const status = document.querySelector("#status");

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const task = document.querySelector("#format").value;
  const topic = document.querySelector("#topic").value.trim();
  const platform = document.querySelector("#platform").value;
  const tone = document.querySelector("#tone").value;
  const audience = document.querySelector("#audience").value.trim() || "people interested in this topic";
  const language = document.querySelector("#language").value;

  if (!topic) return;
  const prompt = `Act as an experienced ${platform} content strategist and creator.

MY BRIEF
Topic: ${topic}
Task: ${task}
Platform: ${platform}
Target audience: ${audience}
Tone: ${tone}
Language: ${language}

YOUR INSTRUCTIONS
1. Create an original, audience-focused result for the task above.
2. Start with a strong hook and avoid generic filler.
3. Make the result clear, natural, specific, and easy to use.
4. Do not invent facts, statistics, game details, or sources. Flag anything that needs verification.
5. Format the answer with useful headings and keep it appropriate for ${platform}.
6. Give me one strongest recommended version first, followed by two alternatives where relevant.

Before finishing, check that the output matches the brief and sounds human rather than formulaic.`;

  output.textContent = prompt;
  output.classList.remove("empty");
  copyButton.disabled = false;
  status.textContent = "Prompt built successfully.";
});

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(output.textContent);
    status.textContent = "Copied to clipboard.";
  } catch {
    status.textContent = "Select the prompt and copy it manually.";
  }
});