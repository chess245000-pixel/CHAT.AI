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
  conversations.slice().reverse().forEach((conversation, reversedIndex) => {
    const index = conversations.length - 1 - reversedIndex;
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
function localReply(text) {
  const t = text.toLowerCase();
  if (/hello|hi\b|hey|namaste/.test(t)) return "Hello! 👋 What would you like help with today?";
  if (t.includes("photosynthesis")) return "Photosynthesis is how plants make their own food. They use sunlight, water, and carbon dioxide to produce sugar and release oxygen.";
  if (t.includes("javascript") || t.includes("coding")) return "A good way to start learning JavaScript is:\n1. Learn variables (let and const).\n2. Practice strings, numbers, and arrays.\n3. Learn conditions and loops.\n4. Write small functions.\n5. Build a tiny project, like a to-do list.\n\nTry one small example at a time.";
  if (t.includes("school project") || t.includes("ideas")) return "Here are a few school project ideas:\n• Build a simple weather chart.\n• Make a model showing the water cycle.\n• Compare how different materials absorb heat.\n• Create a recycling awareness poster.\n\nChoose one that fits your subject and available materials.";
  if (t.includes("email")) return "Subject: Quick Update\n\nHi,\n\nI hope you're doing well. I wanted to share a quick update and see if you have any questions.\n\nThanks,\n[Your Name]";
  if (t.includes("help") || t.includes("explain")) return "Of course. Tell me the topic and your preferred level of detail, and I'll break it down into simple steps.";
  return "Thanks for your message! This ZIP contains a front-end demo, so its replies are sample responses generated in your browser—not a real AI model. To get AI-powered answers, connect a backend to an AI API and keep any API key on the server.";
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
  }, 450);
}
form.addEventListener("submit", e => { e.preventDefault(); send(input.value); });
input.addEventListener("input", () => { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 180) + "px"; });
input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
document.querySelectorAll("[data-prompt]").forEach(btn => btn.addEventListener("click", () => send(btn.dataset.prompt)));
document.querySelector("#new-chat").addEventListener("click", () => { activeConversation = []; renderConversation(); input.focus(); });
document.querySelector("#clear").addEventListener("click", () => { activeConversation = []; renderConversation(); });
document.querySelector("#menu").addEventListener("click", () => document.querySelector("#sidebar").classList.toggle("open"));
