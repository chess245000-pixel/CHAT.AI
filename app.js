const form = document.querySelector("#composer");
const input = document.querySelector("#prompt");
const messages = document.querySelector("#messages");
const welcome = document.querySelector("#welcome");
const history = document.querySelector("#history");
let conversations = [];
let activeConversation = [];
let busy = false;

function addMessage(role, text, imageUrl = null) {
  const item = document.createElement("div");
  item.className = `message ${role}`;
  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = role === "user" ? "U" : "✳";
  const body = document.createElement("div");
  body.className = "message-body";
  text.split("\n").forEach(line => {
    const p = document.createElement("p");
    p.textContent = line || " ";
    body.appendChild(p);
  });
  item.append(avatar, body);
  if (imageUrl) {
    const image = document.createElement('img');
    image.className = 'generated-image';
    image.alt = text || 'AI-generated image';
    image.src = imageUrl;
    image.loading = 'lazy';
    body.appendChild(image);
    const openLink = document.createElement('a');
    openLink.href = imageUrl;
    openLink.target = '_blank';
    openLink.rel = 'noopener noreferrer';
    openLink.className = 'image-open-link';
    openLink.textContent = 'Open image in new tab';
    body.appendChild(openLink);
  }
  messages.appendChild(item);
  return item;
}
function drawHistory() {
  history.replaceChildren();
  conversations.slice().reverse().forEach((conversation) => {
    const btn = document.createElement("button");
    btn.textContent = conversation.title || "New chat";
    btn.title = btn.textContent;
    btn.onclick = () => {
      activeConversation = conversation.messages;
      renderConversation();
    };
    history.appendChild(btn);
  });
}
function renderConversation() {
  messages.replaceChildren();
  welcome.hidden = activeConversation.length > 0;
  activeConversation.forEach(m => addMessage(m.role, m.text, m.imageUrl || null));
  document.querySelector("#chat-area").scrollTop = document.querySelector("#chat-area").scrollHeight;
}

function editDistance(a, b) {
  const previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diagonal = previous[0];
    previous[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const old = previous[j];
      previous[j] = Math.min(previous[j] + 1, previous[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = old;
    }
  }
  return previous[b.length];
}
function searchGk(text) {
  const rows = Array.isArray(window.GK_DATA) ? window.GK_DATA : [];
  const normalize = value => value.toLocaleLowerCase().replace(/[?？!.,:;'"()’‘]/g, " ").replace(/\s+/g, " ").trim();
  const query = normalize(text);
  const stopWords = ["what","who","when","where","which","the","is","of","in","on","and","a","an","was","were","are","to","for","does","do","did","tell","me","please","का","की","के","क्या","है","कौन","कब"];
  const terms = query.split(" ").filter(word => word.length > 1 && !stopWords.includes(word));
  if (!terms.length) return "";

  // English aliases are aligned with the 85 question-bank entries.
  const aliases = [
    "capital of India","national animal of India","national bird of India","national flower of India","national fruit of India","national anthem of India","national song of India","when did India's constitution come into effect","when did India become independent","when is Republic Day celebrated in India","currency of India","first Prime Minister of India","first President of India","first woman Prime Minister of India","largest state of India by area","smallest state of India by area","what is India's space research organisation","where is ISRO headquarters","first satellite of India",
    "largest continent in the world","smallest continent in the world","largest ocean in the world","when was the United Nations founded","where is the United Nations headquarters","capital of Japan","capital of France","capital of Australia","when is World Environment Day","when is International Women's Day","largest planet in the solar system","which planet is called the Red Planet","what is Earth's natural satellite",
    "chemical formula of water","chemical symbol for oxygen","chemical symbol for gold","largest organ in the human body","which organ pumps blood","how many bones are in an adult human body","what is the process by which plants make food","what medium can sound not travel through","SI unit of force","SI unit of energy","SI unit of electric current","which disease is caused by vitamin C deficiency","boiling point of water at normal pressure","what is called the brain of a computer","full form of WWW",
    "when did the Quit India Movement start","in which year was the Dandi March","when did the Jallianwala Bagh massacre happen","who built the Taj Mahal","when was the Indian National Congress founded","who gave the slogan Jai Jawan Jai Kisan",
    "how many continents are there","highest mountain in the world","which continent is the Sahara Desert in","longitude used for Indian Standard Time",
    "who chaired the drafting committee of the Indian Constitution","minimum voting age in India","term of the President of India","normal term of the Lok Sabha","who is the head of government in India",
    "how many players are on a cricket team on the field","how many players are on a football team on the field","Wimbledon is related to which sport","what is India's official national sport","how often are the Olympic Games held",
    "who wrote The Discovery of India","who wrote Gitanjali","who wrote Ramcharitmanas","which bank issues currency in India","full form of GDP","when was GST introduced in India","when was Project Tiger launched in India","what was the Chipko movement about",
    "which digits are used in binary","full form of RAM","full form of URL","full form of AI",
    "capital of Bihar","when is Bihar Day celebrated","Nalanda University was in which present-day Indian state","Bodh Gaya is important for which religion","in which year was the Champaran Satyagraha"
  ];
  const english = /[a-z]/i.test(text) && !/[\u0900-\u097F]/.test(text);
  const ranked = rows.map((row, index) => {
    const alias = aliases[index] || "";
    const searchable = normalize(row.join(" ") + " " + alias);
    const words = searchable.split(" ");
    let score = 0;
    for (const term of terms) {
      if (searchable.includes(term)) { score += 2; continue; }
      // Typo tolerance: one wrong/missing/extra letter, and up to two for long words.
      const threshold = term.length >= 8 ? 2 : term.length >= 4 ? 1 : 0;
      if (threshold && words.some(word => Math.abs(word.length - term.length) <= threshold && editDistance(term, word) <= threshold)) score += 1;
    }
    if (normalize(row[1]) === query || normalize(alias) === query) score += 6;
    if (normalize(row[2]) === query || normalize(row[3]) === query) score += 3;
    return { row, alias, score };
  }).filter(item => item.score > 0).sort((a,b) => b.score-a.score);
  if (!ranked.length) return "";
  // A single question should return one best-matching answer, not a list of loosely related results.
  const best = ranked[0];
  const second = ranked[1];
  // If the best match is weak or tied with another result, let the caller use another answer path.
  if (best.score < 2 || (second && second.score === best.score && terms.length <= 2)) return "";
  // Return only the answer text, not the matched question plus answer.
  return english ? best.row[3] : best.row[2];
}

const gkAnswers = [
  [/capital of india|भारत की राजधानी/, "भारत की राजधानी नई दिल्ली है (New Delhi)."],
  [/national animal of india|भारत का राष्ट्रीय पशु/, "भारत का राष्ट्रीय पशु बाघ है (Tiger)."],
  [/national bird of india|भारत का राष्ट्रीय पक्षी/, "भारत का राष्ट्रीय पक्षी मोर है (Peacock)."],
  [/national flower of india|भारत का राष्ट्रीय फूल/, "भारत का राष्ट्रीय फूल कमल है (Lotus)."],
  [/national anthem of india|भारत का राष्ट्रगान/, "भारत का राष्ट्रगान जन गण मन है (Jana Gana Mana)."],
  [/national song of india|भारत का राष्ट्रीय गीत/, "भारत का राष्ट्रीय गीत वन्दे मातरम् है (Vande Mataram)."],
  [/largest planet|सबसे बड़ा ग्रह/, "सौरमंडल का सबसे बड़ा ग्रह बृहस्पति है (Jupiter)."],
  [/red planet|लाल ग्रह/, "मंगल को लाल ग्रह कहा जाता है (Mars)."],
  [/planet closest to the sun|सूर्य के सबसे पास ग्रह/, "सूर्य के सबसे पास बुध ग्रह है (Mercury)."],
  [/how many planets|कितने ग्रह/, "हमारे सौरमंडल में 8 ग्रह हैं (There are 8 planets in our Solar System)."],
  [/who wrote.*ramayana|रामायण किसने लिखी/, "रामायण की रचना महर्षि वाल्मीकि से जुड़ी है (traditionally attributed to Valmiki)."],
  [/who wrote.*mahabharata|महाभारत किसने लिखी/, "महाभारत परंपरागत रूप से महर्षि वेदव्यास को समर्पित है (traditionally attributed to Vyasa)."],
  [/largest ocean|सबसे बड़ा महासागर/, "प्रशांत महासागर दुनिया का सबसे बड़ा महासागर है (Pacific Ocean)."],
  [/tallest mountain|सबसे ऊँचा पर्वत/, "समुद्र तल से दुनिया की सबसे ऊँची चोटी माउंट एवरेस्ट है (Mount Everest)."],
  [/fastest land animal|सबसे तेज़ स्थलीय जानवर/, "चीता सबसे तेज़ दौड़ने वाला स्थलीय जानवर है (Cheetah)."],
  [/currency of india|भारत की मुद्रा/, "भारत की मुद्रा भारतीय रुपया है (Indian Rupee, INR)."],
  [/president of india|भारत के राष्ट्रपति/, "राष्ट्रपति का वर्तमान नाम जानने के लिए आधिकारिक स्रोत देखें, क्योंकि यह जानकारी बदल सकती है."],
  [/prime minister of india|भारत के प्रधानमंत्री/, "प्रधानमंत्री का वर्तमान नाम जानने के लिए आधिकारिक स्रोत देखें, क्योंकि यह जानकारी बदल सकती है."],
  [/how many states.*india|भारत में कितने राज्य/, "भारत में 28 राज्य और 8 केंद्र शासित प्रदेश हैं."],
  [/photosynthesis|प्रकाश संश्लेषण/, "Photosynthesis is how plants make food using sunlight, water, and carbon dioxide, releasing oxygen. प्रकाश संश्लेषण में पौधे सूर्य के प्रकाश से अपना भोजन बनाते हैं."],
  [/largest mammal|सबसे बड़ा स्तनधारी/, "नीली व्हेल दुनिया का सबसे बड़ा स्तनधारी है (Blue whale)."],
  [/human body.*bones|शरीर में कितनी हड्डियां/, "एक वयस्क मानव के शरीर में आम तौर पर 206 हड्डियाँ होती हैं (usually 206 bones)."],
  [/boiling point of water|पानी का क्वथनांक/, "सामान्य वायुमंडलीय दबाव पर पानी 100°C पर उबलता है (212°F)."],
  [/national tree of india|भारत का राष्ट्रीय वृक्ष/, "भारत का राष्ट्रीय वृक्ष बरगद है (Banyan tree)."]
];
function localReply(text) {
  const normalize = value => value.toLowerCase().replace(/[?？!.,]/g, " ").replace(/\s+/g, " ").trim();
  const t = normalize(text);
  const fixMap = {
    "prime":"prime","prme":"prime","prim":"prime","minister":"minister","minster":"minister","ministar":"minister",
    "presedent":"president","presidant":"president","presdent":"president","capitol":"capital","captial":"capital",
    "indai":"india","inida":"india","indai":"india","watre":"water","waater":"water","planets":"planets",
    "chemcal":"chemical","chemcial":"chemical","form":"form","frist":"first","firts":"first",
    "ramayana":"ramayana","ramyan":"ramayana","taj":"taj","mahal":"mahal","bihar":"bihar"
  };
  const corrected = t.split(" ").map(word => fixMap[word] || word).join(" ");
  const english = /[a-z]/i.test(text) && !/[\u0900-\u097F]/.test(text);
  const directAnswers = [
    [/\b(who is|name of|current) (the )?(prime minister|pm) (of )?india\b|\bprime minister (of )?india\b|भारत के वर्तमान प्रधानमंत्री|भारत के प्रधानमंत्री कौन/, english ? "The Prime Minister of India is Narendra Modi." : "भारत के प्रधानमंत्री नरेंद्र मोदी हैं (Narendra Modi)."],
    [/\b(who is|name of|current) (the )?president (of )?india\b|भारत के वर्तमान राष्ट्रपति|भारत के राष्ट्रपति कौन/, "For the current President of India, please check the official President of India website because officeholders can change."],
    [/\b(capital of india|what is the capital of india)\b|भारत की राजधानी/, english ? "The capital of India is New Delhi." : "भारत की राजधानी नई दिल्ली (New Delhi) है।"],
    [/\bhow many planets?\b|\bnumber of planets?\b|\bplanets? in (the )?solar system\b|सौरमंडल में कितने ग्रह/, english ? "There are 8 planets in our Solar System." : "हमारे सौरमंडल में 8 ग्रह हैं।"],
    [/\bwho was the first prime minister of india\b|भारत के पहले प्रधानमंत्री/, english ? "The first Prime Minister of India was Jawaharlal Nehru." : "भारत के पहले प्रधानमंत्री जवाहरलाल नेहरू (Jawaharlal Nehru) थे।"],
    [/\bwho was the first president of india\b|भारत के पहले राष्ट्रपति/, english ? "The first President of India was Dr. Rajendra Prasad." : "भारत के पहले राष्ट्रपति डॉ. राजेंद्र प्रसाद (Dr. Rajendra Prasad) थे।"],
    [/\bhow many states (are there )?in india\b|भारत में कितने राज्य/, english ? "India has 28 states and 8 Union Territories." : "भारत में 28 राज्य और 8 केंद्र शासित प्रदेश हैं।"],
    [/\bwho is the chief minister of bihar\b|बिहार के मुख्यमंत्री कौन/, english ? "Please check an official government source for the current Chief Minister of Bihar, as this can change." : "बिहार के वर्तमान मुख्यमंत्री का नाम ताज़ा आधिकारिक स्रोत से जाँचना चाहिए, क्योंकि यह जानकारी बदल सकती है।"]
  ];
  for (const [pattern, answer] of directAnswers) if (pattern.test(corrected)) return answer;

  const gkResults = searchGk(text);
  if (gkResults) return gkResults;
  for (const [pattern, answer] of gkAnswers) if (pattern.test(corrected)) return english ? pattern.source.includes("capital") ? "The capital of India is New Delhi." : answer : answer;
  if (/hello|hi\b|hey|namaste|नमस्ते/.test(corrected)) return "Hello! 👋 How can I help you today?";
  if (corrected.includes("javascript") || corrected.includes("coding") || corrected.includes("कोडिंग")) return "To learn JavaScript: start with variables, strings, arrays, if/else, loops, and small functions. Then build a simple to-do list.";
  if (corrected.includes("school project") || corrected.includes("ideas") || corrected.includes("प्रोजेक्ट")) return "Some school project ideas: a water-cycle model, recycling awareness poster, weather chart, or a comparison of heat absorption by different materials.";
  if (corrected.includes("email")) return "Subject: Quick Update\n\nHi,\nI hope you're doing well. I wanted to share a quick update.\n\nThanks,\n[Your Name]";
  if (corrected.includes("help") || corrected.includes("explain") || corrected.includes("समझाओ")) return "Sure! Tell me the topic and I'll try to explain it in simple steps.";
  return "I can answer this reliably when Live AI is enabled. Open ⚙ Settings and add your Pollinations publishable key. Without it, this demo only knows its built-in question bank, so I don’t want to guess.";
}
const SETTINGS_KEY = "chatAI.pollinationsPublishableKey";
function getApiKey() {
  try { return localStorage.getItem(SETTINGS_KEY) || ""; } catch { return ""; }
}
function isImageRequest(text) {
  return /\b(generate|create|draw|make|show me|design|render)\b.{0,50}\b(image|picture|photo|art|illustration|wallpaper|logo|portrait)\b/i.test(text)
    || /\b(image|picture|photo|art|illustration|wallpaper|logo|portrait)\b.{0,35}\b(generate|create|draw|make|please)\b/i.test(text)
    || /(image|photo|picture|tasveer|तस्वीर|चित्र|फोटो).{0,35}(banao|bana do|generate|बनाओ|बना दो|बनाइए)/i.test(text)
    || /(banao|bana do|generate|बनाओ|बना दो).{0,35}(image|photo|picture|tasveer|तस्वीर|चित्र|फोटो)/i.test(text);
}
function imagePromptFrom(text) {
  return text
    .replace(/\b(please|can you|could you|generate|create|draw|make|show me|an image of|a picture of|image of|picture of|photo of)\b/gi, " ")
    .replace(/(image|picture|photo|tasveer|तस्वीर|चित्र|फोटो|banao|bana do|बनाओ|बना दो|बनाइए)/gi, " ")
    .replace(/\s+/g, " ").trim() || text.trim();
}
async function generateImage(prompt, apiKey) {
  const url = "https://gen.pollinations.ai/image/" + encodeURIComponent(prompt) +
    "?model=black-forest-labs/flux.1-schnell&width=1024&height=1024&safe=true";
  const response = await fetch(url, { headers: { Authorization: "Bearer " + apiKey } });
  if (!response.ok) throw new Error(response.status === 401 ? "Your publishable API key was not accepted. Check it in Settings." :
    response.status === 402 ? "The image service says this key has no available credits. Check your Pollinations account." :
    "Image generation failed (HTTP " + response.status + "). Please try again.");
  const blob = await response.blob();
  if (!blob.type.startsWith("image/")) throw new Error("The image service did not return an image. Please check your key and try again.");
  return URL.createObjectURL(blob);
}
async function aiReply(text) {
  const apiKey = getApiKey();
  if (!apiKey) return localReply(text);
  const messagesForApi = [
    {
      role: "system",
      content: "You are Chat AI. Give exactly ONE answer to the latest question. Keep it concise (usually 1-3 sentences). Do not give 5-6 answers, alternatives, multiple guesses, a list of related questions, or repeat the question. Use a list only if the user explicitly asks for a list. Match the user's language (Hindi, English, or Hinglish). If uncertain or current facts cannot be verified, say so clearly instead of guessing."
    },
    ...activeConversation
      .filter(m => !m.imageUrl)
      .slice(-16)
      .map(m => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.text }))
  ];
  const response = await fetch("https://gen.pollinations.ai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + apiKey },
    body: JSON.stringify({ model: "openai/gpt-5.4-nano", messages: messagesForApi, temperature: 0.3, max_tokens: 700 })
  });
  if (!response.ok) throw new Error(response.status === 401 ? "Your publishable API key was not accepted. Open Settings and check it." :
    response.status === 402 ? "Your Pollinations account has no available credits for this request." :
    "AI request failed (HTTP " + response.status + "). Please try again.");
  const data = await response.json();
  return data.choices?.[0]?.message?.content?.trim() || "I couldn't get a reply this time. Please try again.";
}
function showSettings() {
  const dialog = document.querySelector("#settings-dialog");
  const keyInput = document.querySelector("#api-key");
  keyInput.value = getApiKey();
  dialog.showModal();
}
document.querySelector("#settings").addEventListener("click", showSettings);
document.querySelector("#close-settings").addEventListener("click", () => document.querySelector("#settings-dialog").close());
document.querySelector("#settings-form").addEventListener("submit", event => {
  event.preventDefault();
  const key = document.querySelector("#api-key").value.trim();
  if (key && !key.startsWith("pk_")) {
    document.querySelector("#settings-status").textContent = "For browser use, enter a publishable key beginning with pk_. Never paste a secret sk_ key here.";
    return;
  }
  try {
    if (key) localStorage.setItem(SETTINGS_KEY, key);
    else localStorage.removeItem(SETTINGS_KEY);
    document.querySelector("#settings-status").textContent = key ? "Publishable key saved in this browser." : "Key cleared.";
    setTimeout(() => document.querySelector("#settings-dialog").close(), 700);
  } catch {
    document.querySelector("#settings-status").textContent = "Could not save settings in this browser.";
  }
});
async function send(text) {
  text = text.trim();
  if (!text || busy) return;
  if (!conversations.some(c => c.messages === activeConversation)) {
    activeConversation = [];
    conversations.push({ title: text.slice(0, 32), messages: activeConversation });
    drawHistory();
  }
  welcome.hidden = true;
  activeConversation.push({ role: "user", text });
  addMessage("user", text);
  input.value = "";
  input.style.height = "auto";
  busy = true;
  document.querySelector("#send").disabled = true;
  const thinking = addMessage("assistant", isImageRequest(text) ? "Creating your image… This may take a little while." : "Thinking…");
  try {
    if (isImageRequest(text)) {
      const apiKey = getApiKey();
      if (!apiKey) throw new Error("To generate images and get live AI answers, first add a free/available Pollinations publishable key in Settings. Open the official key page, create a key beginning with pk_, then paste it into Settings. Do not use a secret key beginning with sk_.");
      const imageUrl = await generateImage(imagePromptFrom(text), apiKey);
      thinking.remove();
      activeConversation.push({ role: "assistant", text: "Generated image: " + imagePromptFrom(text), imageUrl });
      addMessage("assistant", "Generated image: " + imagePromptFrom(text), imageUrl);
    } else {
      const reply = await aiReply(text);
      thinking.remove();
      activeConversation.push({ role: "assistant", text: reply });
      addMessage("assistant", reply);
    }
  } catch (error) {
    thinking.remove();
    const reply = error?.message || "Something went wrong. Please try again.";
    activeConversation.push({ role: "assistant", text: reply });
    addMessage("assistant", reply);
  } finally {
    busy = false;
    document.querySelector("#send").disabled = false;
    input.focus();
    document.querySelector("#chat-area").scrollTop = document.querySelector("#chat-area").scrollHeight;
    drawHistory();
  }
}
form.addEventListener("submit", e => { e.preventDefault(); send(input.value); });
input.addEventListener("input", () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 180) + "px"; });
input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
document.querySelectorAll("[data-prompt]").forEach(btn => btn.addEventListener("click", () => send(btn.dataset.prompt)));
document.querySelector("#new-chat").addEventListener("click", () => { activeConversation = []; renderConversation(); input.focus(); });
document.querySelector("#clear")?.addEventListener("click", () => { activeConversation = []; renderConversation(); });
document.querySelector("#menu").addEventListener("click", () => document.querySelector("#sidebar").classList.toggle("open"));
