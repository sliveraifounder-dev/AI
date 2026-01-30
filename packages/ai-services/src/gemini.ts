
export const fetchWithExponentialBackoff = async (url: string, options: RequestInit, maxRetries = 5) => {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      if (response.status !== 429 && response.ok) {
        return response;
      }
      if (response.status === 429 && attempt < maxRetries - 1) {
        const delay = Math.pow(2, attempt) * 1000 + Math.random() * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        throw new Error(`API request failed with status: ${response.status}`);
      }
    } catch (error) {
      if (attempt === maxRetries - 1) {
        throw error;
      }
      const delay = Math.pow(2, attempt) * 1000 + Math.random() * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  throw new Error("Exhausted retries for API call.");
};

export const generateGeminiContent = async (
  apiKey: string,
  model: string,
  payload: any
) => {
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const response = await fetchWithExponentialBackoff(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return await response.json();
};

export const getPrismInsight = async (
  apiKey: string,
  model: string,
  history: any[],
  selectedLanguage: string
) => {
  const prismQuery = `Based on the user's last input and Eva's response, generate a single, concise, actionable tip (less than 30 words) framed by one of the PRISM elements (Perspective, Recognition, Intention, Self-Compassion, Moment). Example: 'P: Reframe this challenge as a chance to practice patience.'`;

  const systemPrompt = "You are a concise analytical engine. Provide only the PRISM tip without any introductory phrases or explanations. Translate the final tip into the user's selected language: " + selectedLanguage;

  const payload = {
    contents: [...history, { role: 'user', parts: [{ text: prismQuery }] }],
    systemInstruction: { parts: [{ text: systemPrompt }] },
  };

  const result = await generateGeminiContent(apiKey, model, payload);
  return result.candidates?.[0]?.content?.parts?.[0]?.text || "PRISM Insight failed.";
};

export const refineSmartGoal = async (
  apiKey: string,
  model: string,
  goalText: string,
  selectedLanguage: string
) => {
  const refinementQuery = `Take the user's intention: "${goalText}" and rephrase it into a concrete, highly actionable SMART goal (Specific, Measurable, Achievable, Relevant, Time-bound). Output the result as a single paragraph. Start the response with "Refined Intention: " and ensure the entire output is in the user's preferred language, ${selectedLanguage}.`;

  const systemPrompt = "You are a helpful, structural coach. Your task is to apply the SMART methodology to the provided text and rephrase the intention into a clear, single, motivational goal sentence. Do not add conversational padding.";

  const payload = {
    contents: [{ role: 'user', parts: [{ text: refinementQuery }] }],
    systemInstruction: { parts: [{ text: systemPrompt }] },
  };

  const result = await generateGeminiContent(apiKey, model, payload);
  return result.candidates?.[0]?.content?.parts?.[0]?.text || "Goal refinement failed.";
};
