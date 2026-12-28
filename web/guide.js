const examples = [
  "What is apheresis?",
  "How do I organise a college blood drive?",
  "What health checks are done at a donation centre?",
  "How often is whole blood donation permitted?",
];

export function guide() {
  return `<section class="guide">
    <div class="panel conversation">
      <div class="row"><strong class="guideLabel">DONATION GUIDE</strong><button class="text" id="forget" disabled>Clear chat</button></div>
      <h1>Ask about blood donation</h1>
      <p>Explore Indian donation guidelines. For personal advice or urgent help, contact a hospital directly.</p>
      <div id="turns" aria-live="polite" tabindex="0" aria-label="Conversation"></div>
      <label class="lang">Question library <select id="language"><option value="en">English</option><option value="hi">हिन्दी</option><option value="bn">বাংলা</option></select></label><div id="suggestions">${examples.map(q=>`<button disabled>${q}</button>`).join("")}</div>
      <form id="ask">
        <input aria-label="Donation question" autocomplete="off" placeholder="Ask a general question…" required minlength="2" maxlength="350" disabled>
        <button type="submit" class="red" disabled>Ask →</button>
      </form>
      <small role="status" id="progress">Loading conversation…</small>
      <small>Leave out names, contact details and medical history. Up to six sourced exchanges are kept locally in Redis for 30 minutes after your last sourced answer.</small>
    </div>
    <aside class="panel">
      <strong class="guideLabel">BEHIND THE ANSWER</strong>
      <h2>Sources &amp; coverage</h2>
      <p>The simulator handbook adds 8 app topics to 22 donation topics in the 2025 NBTC donor guidelines and a 2007 NACO programme manual. The older manual provides background and event planning guidance.</p>
      <p>Keyword and semantic search find passages. A second model ranks them. When available, local Qwen selects summaries to show with their PDF pages.</p>
      <hr><h3>Retrieval checks</h3>
      <div id="metrics"></div>
      <small>Small English test sets measure topic retrieval. They do not establish medical accuracy. Hindi and Bengali support covers six preset questions each.</small>
    </aside>
  </section>`;
}

export async function initGuide(api) {
  const root = document.querySelector(".guide");
  const get = sel => root.querySelector(sel);
  const turns = get("#turns"), form = get("#ask"), input = get("input"),
    status = get("#progress"), clear = get("#forget");
  let waiting = true;
  function lock(value, message = "") {
    waiting = value;
    root.querySelectorAll("input,button,select").forEach(el => el.disabled = value);
    clear.disabled = value || !turns.childElementCount;
    status.textContent = message;
  }
  function add(parent, tag, value) {
    const el = document.createElement(tag);
    el.textContent = value;
    parent.append(el);
    return el;
  }
  function show(row) {
    const turn = add(turns,"article","");
    add(turn,"strong",row.question);
    add(turn,"p",row.message);
    for (const ref of row.sources) {
      const link = add(turn,"a",ref.source+(ref.page?" · PDF p. "+ref.page:"")+" ↗");
      link.href = ref.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.title = ref.title;
    }
    add(turn,"small",row.mode==="translated" ? "Translated FAQ · selected topics" : row.mode==="ollama" ? "Local Qwen · cited summary" :
      row.sources.length ? "Local search · cited summary" : "No answer saved");
    turns.scrollTop = turns.scrollHeight;
  }
  async function send(question) {
    if (waiting || question.length < 2) return;
    get("#suggestions").classList.remove("expanded");
    input.value = question;
    lock(true,"Checking the guides…");
    try {
      show(await api("guide",{question}));
      input.value = "";
      lock(false);
      input.focus({preventScroll:true});
    } catch (e) { lock(false,e.message); }
  }
  form.onsubmit = e => {
    e.preventDefault();
    e.stopPropagation();
    send(input.value.trim());
  };
  get("#suggestions").onclick = e => {
    if(e.target.matches("button")) send(e.target.textContent);
  };
  clear.onclick = async () => {
    lock(true,"Clearing…");
    try {
      await api("guide/clear",{});
      turns.replaceChildren();
      input.value = "";
      lock(false,"Conversation cleared.");
    } catch (e) { lock(false,e.message); }
  };
  try {
    const {history,metrics:m,translations,unseen} = await api("guide");
    history.forEach(show);
    const lang=get("#language");
    lang.onchange=()=>{
      const list=get("#suggestions");
      list.replaceChildren();
      const selected=lang.value;
      const prompts=selected==="en"?examples:translations.map(t=>t[selected][0]);
      for(const prompt of prompts)add(list,"button",prompt);
      list.classList.add("expanded");
      input.placeholder=selected==="en"?"Ask a general question…":"Choose a translated FAQ above";
    };
    if(unseen)add(get("#metrics"),"p","Held out · "+unseen.questions+" questions · Recall@3 "+(100*unseen.recall_at_3).toFixed(1)+"% · MRR@8 "+unseen.mrr_at_8.toFixed(3));
    add(get("#metrics"),"strong","Tuning · "+m.questions+" queries · Recall@3 "+(100*m.recall_at_3).toFixed(0)+"% · MRR@8 "+m.mrr_at_8.toFixed(3));
    lock(false);
  } catch (e) { status.textContent = "Could not load the guide. Refresh to retry."; }
}
