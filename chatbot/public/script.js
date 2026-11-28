const STORAGE_KEY = "nova_chat_history";
const USER_ID_KEY = "nova_user_id";
function getUserId() {
    let id = localStorage.getItem(USER_ID_KEY);
    if (!id) {
        id = crypto.randomUUID();
        localStorage.setItem(USER_ID_KEY, id);
    }
    return id;
}
function loadMessages() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    }
    catch {
        return [];
    }
}
function saveMessages(messages) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
}
function clearMessages() {
    localStorage.removeItem(STORAGE_KEY);
}
const chat = document.getElementById("chat");
const form = document.getElementById("form");
const input = document.getElementById("input");
const sendBtn = document.getElementById("sendBtn");
const memoryBtn = document.getElementById("memoryBtn");
const clearBtn = document.getElementById("clearBtn");
const memoryPanel = document.getElementById("memoryPanel");
const closePanel = document.getElementById("closePanel");
const memoryContent = document.getElementById("memoryContent");
const forgetBtn = document.getElementById("forgetBtn");
const overlay = document.getElementById("overlay");
const userId = getUserId();
let messages = loadMessages();
let isWaiting = false;
function renderMessages() {
    chat.innerHTML = "";
    for (const msg of messages) {
        appendMessage(msg.role, msg.content, false);
    }
    scrollToBottom();
}
function appendMessage(role, content, animate = true) {
    const wrapper = document.createElement("div");
    wrapper.className = `message ${role}`;
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = role === "user" ? "U" : "N";
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.textContent = content;
    wrapper.append(avatar, bubble);
    chat.appendChild(wrapper);
    if (animate) {
        wrapper.style.animation = "fadeIn 0.2s ease-out";
    }
    scrollToBottom();
}
function showTyping() {
    const wrapper = document.createElement("div");
    wrapper.className = "message bot";
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.textContent = "N";
    const indicator = document.createElement("div");
    indicator.className = "typing-indicator";
    indicator.innerHTML = "<span></span><span></span><span></span>";
    wrapper.append(avatar, indicator);
    chat.appendChild(wrapper);
    scrollToBottom();
    return wrapper;
}
function removeTyping(el) {
    el.remove();
}
function scrollToBottom() {
    chat.scrollTop = chat.scrollHeight;
}
function setWaiting(waiting) {
    isWaiting = waiting;
    input.disabled = waiting;
    sendBtn.disabled = waiting;
    if (!waiting) {
        input.focus();
    }
}
function showError(message) {
    let toast = document.querySelector(".error-toast");
    if (!toast) {
        toast = document.createElement("div");
        toast.className = "error-toast";
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("visible");
    setTimeout(() => toast.classList.remove("visible"), 4000);
}
async function sendMessage(text) {
    if (isWaiting || !text.trim())
        return;
    const userMessage = { role: "user", content: text };
    messages.push(userMessage);
    saveMessages(messages);
    appendMessage("user", text);
    setWaiting(true);
    const typingEl = showTyping();
    try {
        const response = await fetch("/api/chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ userId, messages }),
        });
        if (!response.ok) {
            const err = await response.json().catch(() => ({ error: "Request failed" }));
            throw new Error(err.error ?? `Server error: ${response.status}`);
        }
        const data = await response.json();
        const reply = data.reply;
        removeTyping(typingEl);
        const botMessage = { role: "assistant", content: reply };
        messages.push(botMessage);
        saveMessages(messages);
        appendMessage("assistant", reply);
    }
    catch (err) {
        removeTyping(typingEl);
        showError(err instanceof Error ? err.message : "Something went wrong");
    }
    finally {
        setWaiting(false);
    }
}
form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (text) {
        input.value = "";
        sendMessage(text);
    }
});
input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        form.dispatchEvent(new Event("submit"));
    }
});
clearBtn.addEventListener("click", () => {
    if (confirm("Clear the conversation? Your memory will be kept.")) {
        messages = [];
        clearMessages();
        renderMessages();
    }
});
memoryBtn.addEventListener("click", async () => {
    try {
        const response = await fetch(`/api/memory?userId=${encodeURIComponent(userId)}`);
        if (!response.ok)
            throw new Error("Failed to load memory");
        const memory = await response.json();
        renderMemory(memory);
        openPanel();
    }
    catch (err) {
        showError(err instanceof Error ? err.message : "Could not load memory");
    }
});
closePanel.addEventListener("click", closePanelHandler);
overlay.addEventListener("click", closePanelHandler);
function openPanel() {
    memoryPanel.classList.add("open");
    overlay.classList.add("visible");
    document.body.style.overflow = "hidden";
}
function closePanelHandler() {
    memoryPanel.classList.remove("open");
    overlay.classList.remove("visible");
    document.body.style.overflow = "";
}
function renderMemory(memory) {
    const sections = [
        { key: "facts", label: "Facts" },
        { key: "preferences", label: "Preferences" },
        { key: "goals", label: "Goals" },
        { key: "reflections", label: "Reflections" },
    ];
    memoryContent.innerHTML = "";
    for (const { key, label } of sections) {
        const items = memory[key] ?? [];
        const section = document.createElement("div");
        section.className = `memory-section ${items.length ? "" : "empty"}`;
        const heading = document.createElement("h3");
        heading.textContent = label;
        section.appendChild(heading);
        const list = document.createElement("ul");
        if (items.length) {
            for (const item of items) {
                const li = document.createElement("li");
                li.textContent = item;
                list.appendChild(li);
            }
        }
        else {
            const li = document.createElement("li");
            li.textContent = "(empty)";
            list.appendChild(li);
        }
        section.appendChild(list);
        memoryContent.appendChild(section);
    }
}
forgetBtn.addEventListener("click", async () => {
    if (!confirm("Forget everything? This cannot be undone."))
        return;
    try {
        const response = await fetch(`/api/memory?userId=${encodeURIComponent(userId)}`, {
            method: "DELETE",
        });
        if (!response.ok)
            throw new Error("Failed to wipe memory");
        closePanelHandler();
        showError("Memory wiped");
    }
    catch (err) {
        showError(err instanceof Error ? err.message : "Could not wipe memory");
    }
});
renderMessages();
input.focus();
