const form = document.querySelector("#composer");
const input = document.querySelector("#prompt");
const messages = document.querySelector("#messages");
const welcome = document.querySelector("#welcome");
const history = document.querySelector("#history");
let conversations = [];
let activeConversation = [];
let busy = false;

function addMessage(role, text) {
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
  activeConversation.forEach(m => addMessage(m.role, m.text));
  document.querySelector("#chat-area").scrollTop = document.querySelector("#chat-area").scrollHeight;
}

function searchGk(text) {
  const rows = Array.isArray(window.GK_DATA) ? window.GK_DATA : [];
  const normalize = value => value.toLocaleLowerCase().replace(/[?？!.,:;'"()]/g, " ").replace(/\s+/g, " ").trim();
  const query = normalize(text);
  const terms = query.split(" ").filter(word => word.length > 1 && !["what","who","when","where","which","the","is","of","in","on","and","का","की","के","क्या","है","कौन","कब"].includes(word));
  if (!terms.length) return "";
  const ranked = rows.map(row => {
    const searchable = normalize(row.join(" "));
    let score = terms.reduce((sum, word) => sum + (searchable.includes(word) ? 1 : 0), 0);
    if (normalize(row[1]) === query) score += 5;
    if (normalize(row[2]) === query || normalize(row[3]) === query) score += 3;
    return { row, score };
  }).filter(item => item.score > 0).sort((a,b) => b.score-a.score);
  if (!ranked.length) return "";
  const best = ranked[0].score;
  const results = ranked.filter(item => item.score >= Math.max(1, best - 1)).slice(0, 5);
  return "GK search results / खोज के परिणाम:\n" + results.map(({row},i) => (i+1)+". "+row[1]+"\n   उत्तर: "+row[2]+" ("+row[3]+")").join("\n\n") + "\n\nऔर प्रश्न खोजने के लिए GK Library खोलें।";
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
  const t = text.toLowerCase().replace(/[?？!.,]/g, " ").replace(/\\s+/g, " ").trim();

  // Handle common English/Hindi question forms before fuzzy GK search.
  const directAnswers = [
    [/\\b(who is|name of|current) (the )?(prime minister|pm) (of )?india\\b|भारत के वर्तमान प्रधानमंत्री|भारत के प्रधानमंत्री कौन/, "भारत के प्रधानमंत्री नरेंद्र मोदी हैं (Narendra Modi)."],
    [/\\b(who is|name of|current) (the )?president (of )?india\\b|भारत के वर्तमान राष्ट्रपति|भारत के राष्ट्रपति कौन/, "भारत के राष्ट्रपति का वर्तमान नाम जानने के लिए आधिकारिक राष्ट्रपति वेबसाइट देखें, क्योंकि पदधारी बदल सकते हैं।"],
    [/\\b(capital of india|what is the capital of india)\\b|भारत की राजधानी/, "भारत की राजधानी नई दिल्ली (New Delhi) है।"],
    [/\\bwho was the first prime minister of india\\b|भारत के पहले प्रधानमंत्री/, "भारत के पहले प्रधानमंत्री जवाहरलाल नेहरू (Jawaharlal Nehru) थे।"],
    [/\\bwho was the first president of india\\b|भारत के पहले राष्ट्रपति/, "भारत के पहले राष्ट्रपति डॉ. राजेंद्र प्रसाद (Dr. Rajendra Prasad) थे।"],
    [/\\bhow many states (are there )?in india\\b|भारत में कितने राज्य/, "भारत में 28 राज्य और 8 केंद्र शासित प्रदेश हैं।"],
    [/\\bwho is the chief minister of bihar\\b|बिहार के मुख्यमंत्री कौन/, "बिहार के वर्तमान मुख्यमंत्री का नाम ताज़ा आधिकारिक स्रोत से जाँचना चाहिए, क्योंकि यह जानकारी बदल सकती है।"]
  ];
  for (const [pattern, answer] of directAnswers) if (pattern.test(t)) return answer;

  const gkResults = searchGk(text);
  if (gkResults) return gkResults;
  for (const [pattern, answer] of gkAnswers) if (pattern.test(t)) return answer;
  if (/hello|hi\b|hey|namaste|नमस्ते/.test(t)) return "Hello! 👋 नमस्ते! आज मैं आपकी किस तरह मदद कर सकता हूँ?";
  if (t.includes("javascript") || t.includes("coding") || t.includes("कोडिंग")) return "JavaScript सीखने के लिए:\n1. let और const से variables समझें।\n2. Strings, numbers और arrays का अभ्यास करें।\n3. if/else और loops सीखें।\n4. छोटे functions बनाएँ।\n5. एक छोटी to-do list बनाकर अभ्यास करें।";
  if (t.includes("school project") || t.includes("ideas") || t.includes("प्रोजेक्ट")) return "कुछ school project ideas:\n• Water cycle का मॉडल\n• Recycling awareness poster\n• मौसम का छोटा chart\n• अलग-अलग पदार्थों में heat absorption की तुलना";
  if (t.includes("email")) return "Subject: Quick Update\n\nHi,\nI hope you're doing well. I wanted to share a quick update.\n\nThanks,\n[Your Name]";
  if (t.includes("help") || t.includes("explain") || t.includes("समझाओ")) return "ज़रूर! विषय का नाम बताइए और मैं उसे आसान भाषा में चरण-दर-चरण समझाने की कोशिश करूँगा।";
  return "यह Chat AI अभी browser में कुछ तैयार उदाहरणों और GK उत्तरों से जवाब देता है—यह पूर्ण AI मॉडल नहीं है और हर सवाल का जवाब नहीं जानता। सामान्य ज्ञान के और प्रश्न खोजने के लिए 📚 GK Library खोलें।";
}
function send(text) {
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
  const thinking = addMessage("assistant", "Thinking…");
  setTimeout(() => {
    const reply = localReply(text);
    thinking.remove();
    activeConversation.push({ role: "assistant", text: reply });
    addMessage("assistant", reply);
    busy = false;
    document.querySelector("#send").disabled = false;
    input.focus();
    document.querySelector("#chat-area").scrollTop = document.querySelector("#chat-area").scrollHeight;
  }, 250);
}
form.addEventListener("submit", e => { e.preventDefault(); send(input.value); });
input.addEventListener("input", () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 180) + "px"; });
input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
document.querySelectorAll("[data-prompt]").forEach(btn => btn.addEventListener("click", () => send(btn.dataset.prompt)));
document.querySelector("#new-chat").addEventListener("click", () => { activeConversation = []; renderConversation(); input.focus(); });
document.querySelector("#clear").addEventListener("click", () => { activeConversation = []; renderConversation(); });
document.querySelector("#menu").addEventListener("click", () => document.querySelector("#sidebar").classList.toggle("open"));
