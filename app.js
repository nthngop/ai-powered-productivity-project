const form = document.querySelector("#creator-form");
const output = document.querySelector("#output");
const generateButton = document.querySelector("#generate");
const copyButton = document.querySelector("#copy");
const status = document.querySelector("#status");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const payload = {
    task: document.querySelector("#format").value,
    topic: document.querySelector("#topic").value.trim(),
    platform: document.querySelector("#platform").value,
    tone: document.querySelector("#tone").value,
    audience: document.querySelector("#audience").value.trim(),
    language: document.querySelector("#language").value,
  };

  if (!payload.topic) return;

  generateButton.disabled = true;
  copyButton.disabled = true;
  generateButton.textContent = "Generating…";
  output.textContent = "CreatorFlow is asking Gemini to create your content. This can take a few seconds…";
  output.classList.remove("empty");
  status.textContent = "";

  try {
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong. Please try again.");
    }

    output.textContent = data.text;
    copyButton.disabled = false;
    status.textContent = `Generated with ${data.model}.`;
  } catch (error) {
    output.textContent = error.message || "Could not connect to CreatorFlow. Make sure the local server is running.";
    status.textContent = "Generation failed.";
  } finally {
    generateButton.disabled = false;
    generateButton.innerHTML = 'Generate with AI <span>↗</span>';
  }
});

copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(output.textContent);
    status.textContent = "Copied to clipboard.";
  } catch {
    status.textContent = "Select the result and copy it manually.";
  }
});
