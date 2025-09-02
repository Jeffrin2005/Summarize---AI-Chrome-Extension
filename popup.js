document.getElementById("summarize").addEventListener("click", async () => {
    const resultDiv = document.getElementById("result");
    resultDiv.style.opacity = '0.5';
    resultDiv.innerHTML = '<div class="space-y-2 animate-pulse"><div class="h-4 bg-gray-200 rounded"></div><div class="h-4 bg-gray-200 rounded w-5/6"></div><div class="h-4 bg-gray-200 rounded w-4/6"></div></div>';
  
    const summaryType = document.getElementById("summary-type").value;
  
    // Get API key from storage
    chrome.storage.sync.get(["geminiApiKey"], async (result) => {
      if (!result.geminiApiKey) {
        resultDiv.innerHTML =
          "API key not found. Please set your API key in the extension options.";
        return;
      }
  
      chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
        if (!tab || !tab.id) {
          resultDiv.innerText = "No active tab found.";
          return;
        }

        const send = () =>
          new Promise((resolve) => {
            chrome.tabs.sendMessage(tab.id, { type: "GET_ARTICLE_TEXT" }, (res) => {
              const err = chrome.runtime && chrome.runtime.lastError && chrome.runtime.lastError.message;
              resolve({ res, err });
            });
          });

        (async () => {
          let { res, err } = await send();

          const noReceiver = err && err.includes("Receiving end does not exist");
          if (noReceiver) {
            try {
              await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
              ({ res, err } = await send());
            } catch (injectErr) {
              resultDiv.innerText =
                "This page blocks script injection (e.g., Chrome Web Store, chrome://, or PDF). Open a regular website and try again.";
              return;
            }
          }

          if (err && !noReceiver) {
            resultDiv.innerText = err;
            return;
          }

          const text = res && typeof res.text === "string" ? res.text : "";
          if (text.trim() === "") {
            resultDiv.innerText = "No readable article text found on this page.";
            return;
          }

          try {
            const summary = await getGeminiSummary(text, summaryType, result.geminiApiKey);
            resultDiv.innerText = summary;
            resultDiv.style.opacity = '1';
          } catch (error) {
            resultDiv.innerText = `Error: ${error.message || "Failed to generate summary."}`;
            resultDiv.style.opacity = '1';
          }
        })();
      });
    });
  });
  
  document.getElementById("copy-btn").addEventListener("click", () => {
    const summaryText = document.getElementById("result").innerText;
  
    if (summaryText && summaryText.trim() !== "") {
      navigator.clipboard
        .writeText(summaryText)
        .then(() => {
          const copyBtn = document.getElementById("copy-btn");
          const originalText = copyBtn.innerText;
  
          copyBtn.innerText = "Copied!";
          setTimeout(() => {
            copyBtn.innerText = originalText;
          }, 2000);
        })
        .catch((err) => {
          console.error("Failed to copy text: ", err);
        });
    }
  });
  
  async function getGeminiSummary(text, summaryType, apiKey) {
    // Truncate very long texts to avoid API limits (typically around 30K tokens)
    const maxLength = 20000;
    const truncatedText =
      text.length > maxLength ? text.substring(0, maxLength) + "..." : text;
  
    let prompt;
    switch (summaryType) {
      case "brief":
        prompt = `Provide a brief summary of the following article in 2-3 sentences:\n\n${truncatedText}`;
        break;
      case "detailed":
        prompt = `Provide a detailed summary of the following article, covering all main points and key details:\n\n${truncatedText}`;
        break;
      case "bullets":
        prompt = `Summarize the following article in 5-7 key points. Format each point as a line starting with "- " (dash followed by a space). Do not use asterisks or other bullet symbols, only use the dash. Keep each point concise and focused on a single key insight from the article:\n\n${truncatedText}`;
        break;
      default:
        prompt = `Summarize the following article:\n\n${truncatedText}`;
    }
  
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: prompt }],
              },
            ],
            generationConfig: {
              temperature: 0.2,
            },
          }),
        }
      );
  
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error?.message || "API request failed");
      }
  
      const data = await res.json();
      return (
        data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        "No summary available."
      );
    } catch (error) {
      console.error("Error calling Gemini API:", error);
      throw new Error("Failed to generate summary. Please try again later.");
    }
  }