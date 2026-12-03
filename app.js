/* =========================================================================
   Flowspace — site interactions + interactive workspace demo
   Plain JavaScript, no dependencies. Demo data lives only in this browser
   (localStorage) and is never sent anywhere.
   ========================================================================= */
(() => {
"use strict";

/* ---------- tiny helpers ---------- */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const icon = (n, cls = "ic") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const avatar = (id, cls = "av xs") => `<svg class="${cls}" aria-hidden="true"><use href="#av-${id}"/></svg>`;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const toastEl = $("#toast");
let toastTimer;
function toast(msg) {
  toastEl.textContent = msg;
  // popover puts the toast in the top layer so it also shows above open dialogs
  try { if (toastEl.showPopover && !toastEl.matches(":popover-open")) toastEl.showPopover(); } catch (e) { /* ignore */ }
  requestAnimationFrame(() => toastEl.classList.add("show"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove("show");
    setTimeout(() => { try { if (toastEl.hidePopover && toastEl.matches(":popover-open") && !toastEl.classList.contains("show")) toastEl.hidePopover(); } catch (e) { /* ignore */ } }, 260);
  }, 2800);
}

/* safe storage (can throw in private windows / blocked storage) */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
};

/* ---------- dates ---------- */
const DAY = 864e5;
const startOfDay = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const TODAY = () => startOfDay(new Date());
const addDays = (d, n) => { const x = startOfDay(d); x.setDate(x.getDate() + n); return x; };
const iso = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
const parse = s => new Date(s + "T00:00:00");
const diffDays = s => Math.round((parse(s) - TODAY()) / DAY);
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function dueLabel(s, done) {
  if (!s) return { t: "No date", c: "" };
  const n = diffDays(s);
  let t;
  if (n === 0) t = "Today";
  else if (n === 1) t = "Tomorrow";
  else if (n === -1) t = "Yesterday";
  else if (n > 1 && n < 7) t = WEEKDAYS[parse(s).getDay()];
  else t = parse(s).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const c = done ? "" : n < 0 ? "late" : n === 0 ? "warn" : "";
  return { t, c };
}
const longDate = d => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const greeting = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };

/* =========================================================================
   DEMO DATA
   ========================================================================= */
const TEAM = [
  { id: 1, name: "Alex Morgan", short: "Alex", role: "Product designer", me: true },
  { id: 2, name: "Maya Okafor", short: "Maya", role: "Brand strategist" },
  { id: 3, name: "Jonas Weber", short: "Jonas", role: "QA & front-end" },
  { id: 4, name: "Priya Nair", short: "Priya", role: "Content lead" },
  { id: 5, name: "Tomás Ruiz", short: "Tomás", role: "Developer" },
];
const COLORS = ["peach", "blue", "green", "lilac", "amber"];
const TYPES = ["Design", "Development", "Marketing", "Operations", "Research", "Other"];
const STATUSES = [
  { id: "todo", label: "To do", dot: "slate" },
  { id: "doing", label: "In progress", dot: "blue" },
  { id: "review", label: "Review", dot: "amber" },
  { id: "done", label: "Done", dot: "green" },
];
const PRI = { high: "High", med: "Medium", low: "Low" };
const person = id => TEAM.find(m => m.id === Number(id)) || TEAM[0];

const SEED_PROJECTS = [
  { id: 1, name: "Brand refresh", type: "Design", color: "peach", owner: 1, due: 14, desc: "A refreshed identity — logo, palette, tone of voice and a lightweight guideline." },
  { id: 2, name: "Website launch", type: "Development", color: "blue", owner: 5, due: 24, desc: "Design, build and launch the new marketing site with analytics and accessibility checks." },
  { id: 3, name: "Autumn campaign", type: "Marketing", color: "green", owner: 4, due: 9, desc: "Seasonal email, social and landing-page campaign with a coordinated launch." },
  { id: 4, name: "Client onboarding", type: "Operations", color: "lilac", owner: 2, due: 30, desc: "A repeatable onboarding flow: contracts, intake, welcome emails and a kickoff checklist." },
  { id: 5, name: "Team offsite", type: "Operations", color: "amber", owner: 2, due: 45, desc: "Plan a two-day team offsite: venue, agenda, travel and budget." },
];
// [project, title, status, priority, due offset (days), assignee, notes]
const SEED_TASKS = [
  [1, "Kick-off workshop", "done", "med", -12, 5],
  [1, "Stakeholder interviews", "done", "med", -9, 1],
  [1, "Review creative direction", "done", "med", -1, 1, "Notes from Monday's review are in the shared brief."],
  [1, "Logo exploration — round 2", "doing", "high", 1, 1, "Try a warmer green and a tighter wordmark."],
  [1, "Colour palette tests", "doing", "med", 2, 2],
  [1, "Collect competitor references", "todo", "low", 3, 3],
  [1, "Draft tone-of-voice guide", "todo", "med", 5, 4],
  [1, "Brand guidelines draft review", "review", "high", 8, 2],
  [1, "Final asset export", "todo", "low", 12, 1],
  [2, "Sitemap approved", "done", "med", -8, 4],
  [2, "Brand assets exported", "done", "low", -5, 1],
  [2, "Send homepage feedback", "doing", "high", 0, 1, "Focus on hierarchy and the hero message."],
  [2, "Build pricing page", "doing", "high", 0, 5],
  [2, "Prepare launch checklist", "todo", "high", 1, 1],
  [2, "Homepage hero illustration", "doing", "med", 2, 1],
  [2, "Navigation structure review", "review", "med", 3, 2],
  [2, "Accessibility audit", "review", "high", 4, 3],
  [2, "Write FAQ page copy", "todo", "med", 4, 4],
  [2, "Set up analytics events", "todo", "med", 6, 5],
  [3, "Campaign brief", "done", "med", -14, 4],
  [3, "Creative concepts", "done", "high", -7, 2],
  [3, "Landing page copy", "done", "med", -3, 4],
  [3, "Social calendar draft", "doing", "med", 1, 4],
  [3, "Approve autumn email sequence", "review", "med", 2, 4],
  [3, "Wrap up weekly notes", "todo", "med", 2, 1],
  [3, "Schedule launch posts", "todo", "high", 6, 4],
  [4, "Intake form draft", "done", "med", -6, 2],
  [4, "Send contract template", "todo", "high", -2, 2, "Waiting on legal wording — chase today."],
  [4, "Team check-in", "todo", "low", 1, 3],
  [4, "Onboarding checklist", "doing", "med", 4, 2],
  [4, "Welcome email template", "todo", "low", 7, 4],
  [5, "Shortlist venues", "todo", "med", 10, 2],
  [5, "Draft agenda", "todo", "low", 20, 1],
];
const SEED_ACTIVITY = [
  [2, "approved <b>Creative concepts</b>", 25],
  [5, "moved <b>Build pricing page</b> to In progress", 70],
  [4, "completed <b>Landing page copy</b>", 190],
  [1, "commented on <b>Logo exploration — round 2</b>", 320],
  [3, "added <b>Accessibility audit</b> to Review", 1500],
  [2, "created the project <b>Team offsite</b>", 3000],
];

/* project templates (also used by the Solutions section) */
const TEMPLATES = {
  website: { name: "Launch a website", icon: "rocket", type: "Development", color: "blue", desc: "Strategy, design reviews, content and launch tasks in one shared project.", due: 35, tasks: [
    ["Define goals and audience", "doing", "high", 1], ["Sitemap and page inventory", "todo", "med", 3], ["Wireframes for key pages", "todo", "med", 6],
    ["Visual design — homepage", "todo", "high", 10], ["Write and edit page copy", "todo", "med", 12], ["Build and integrate", "todo", "high", 20],
    ["Accessibility and performance checks", "todo", "high", 27], ["Launch checklist and go-live", "todo", "high", 33]] },
  campaign: { name: "Plan a campaign", icon: "megaphone", type: "Marketing", color: "green", desc: "Coordinate creative, approvals, timelines and delivery without losing the thread.", due: 28, tasks: [
    ["Campaign brief and objectives", "doing", "high", 1], ["Audience and channel plan", "todo", "med", 3], ["Creative concepts", "todo", "high", 7],
    ["Copy and asset production", "todo", "med", 12], ["Stakeholder approvals", "todo", "med", 15], ["Schedule and QA all channels", "todo", "high", 20],
    ["Launch day checklist", "todo", "high", 24], ["Results review and learnings", "todo", "low", 30]] },
  brand: { name: "Brand identity", icon: "palette", type: "Design", color: "peach", desc: "From discovery to a lightweight guideline your whole team can use.", due: 40, tasks: [
    ["Discovery workshop", "doing", "high", 2], ["Audit and references", "todo", "low", 5], ["Naming and positioning", "todo", "med", 9],
    ["Logo exploration", "todo", "high", 15], ["Colour and typography", "todo", "med", 20], ["Voice and tone guide", "todo", "med", 25],
    ["Guidelines document", "todo", "med", 32], ["Asset export and handover", "todo", "low", 38]] },
  sprint: { name: "Product sprint", icon: "code", type: "Development", color: "amber", desc: "A two-week sprint with planning, build, review and retro built in.", due: 14, tasks: [
    ["Sprint planning", "doing", "high", 0], ["Refine top backlog items", "todo", "med", 1], ["Build: priority one", "todo", "high", 6],
    ["Build: priority two", "todo", "med", 8], ["Code review and QA", "todo", "high", 11], ["Demo and stakeholder review", "todo", "med", 13], ["Retrospective", "todo", "low", 14]] },
  onboard: { name: "Client project kickoff", icon: "briefcase", type: "Operations", color: "lilac", desc: "A friendly, repeatable path from signed proposal to a confident first week.", due: 21, tasks: [
    ["Send welcome pack", "doing", "high", 0], ["Contract and deposit", "todo", "high", 2], ["Intake questionnaire", "todo", "med", 3],
    ["Kickoff call and notes", "todo", "med", 5], ["Set up shared project space", "todo", "low", 6], ["Confirm scope and milestones", "todo", "high", 8], ["First check-in", "todo", "low", 14]] },
  content: { name: "Content calendar", icon: "pen", type: "Marketing", color: "green", desc: "Plan, write, review and publish a month of content with clear owners.", due: 30, tasks: [
    ["Theme and topic brainstorm", "doing", "med", 1], ["Editorial calendar", "todo", "med", 3], ["Draft articles (batch one)", "todo", "med", 8],
    ["Visuals and thumbnails", "todo", "low", 12], ["Edit and proof", "todo", "med", 15], ["Schedule posts", "todo", "high", 18], ["Performance review", "todo", "low", 29]] },
};

const SOLUTIONS = {
  studio: { icon: "palette", title: "Design studios", tpl: "brand", head: "Give every client project a calm, shared home.",
    body: "Studios juggle creative work, feedback rounds and tight handovers. Flowspace keeps briefs, deliverables and approvals together so reviews are focused and nothing slips.",
    points: ["Feedback rounds tracked as simple review stages", "Client-friendly guest access to one project only", "Timeline view to balance workload across projects", "Notes and briefs linked right to the tasks"] },
  marketing: { icon: "megaphone", title: "Marketing teams", tpl: "campaign", head: "Run campaigns without chasing updates.",
    body: "From brief to launch day, every asset, approval and deadline sits in one view. Calendars show what ships when, and automations nudge reviewers so launches don't wait.",
    points: ["Campaign calendar across channels", "Approval stages with due-date automation", "Weekly digest of what shipped and what's next", "Reusable templates for every campaign type"] },
  product: { icon: "code", title: "Product & engineering", tpl: "sprint", head: "Sprints that stay light, honest and visible.",
    body: "Plan the sprint, move work across the board and review it together. Progress is calculated from real tasks, so standups can be short and decisions can be quick.",
    points: ["Board with clear review and QA stage", "Link tasks to branches, builds and releases", "Workload view to avoid overcommitting", "Retro notes saved alongside the sprint"] },
  ops: { icon: "briefcase", title: "Operations", tpl: "onboard", head: "Make recurring work effortless and repeatable.",
    body: "Onboarding, offsites, audits, hiring: the work that repeats deserves a template. Flowspace turns routines into checklists that run on schedule and show who owns what.",
    points: ["Recurring task and project templates", "Checklists with owners and due dates", "Intake forms that turn requests into tasks", "A single place for the whole team's priorities"] },
  freelance: { icon: "pen", title: "Freelancers & agencies", tpl: "website", head: "Look organised from the very first hello.",
    body: "Solo makers and small agencies need to feel professional without admin overhead. Share a clean project page with clients, keep your own tasks private and invoice from finished work.",
    points: ["Personal workspace that grows into a team", "Share read-only progress pages with clients", "Time and invoice summaries from completed tasks", "Calendar sync to protect focus time"] },
};

/* =========================================================================
   STATE
   ========================================================================= */
const KEY = "flowspace.demo.v2";
let S;

function seed() {
  const projects = SEED_PROJECTS.map(p => ({ ...p, due: iso(addDays(TODAY(), p.due)) }));
  let doneIdx = 0;
  const tasks = SEED_TASKS.map((t, i) => {
    const done = t[2] === "done";
    const x = { id: i + 1, project: t[0], title: t[1], status: t[2], pri: t[3], due: iso(addDays(TODAY(), t[4])), who: t[5], notes: t[6] || "", doneAt: null };
    if (done) x.doneAt = iso(addDays(TODAY(), -(doneIdx++ % 7)));
    return x;
  });
  const activity = SEED_ACTIVITY.map(a => ({ who: a[0], html: a[1], at: Date.now() - a[2] * 60000 }));
  return { v: 2, projects, tasks, activity, nextTask: tasks.length + 1, nextProject: projects.length + 1 };
}
function load() {
  const raw = store.get(KEY);
  if (raw) { try { const d = JSON.parse(raw); if (d && d.v === 2 && Array.isArray(d.tasks)) return d; } catch (e) { /* fall through */ } }
  return seed();
}
function save() { store.set(KEY, JSON.stringify(S)); }
S = load();

const projectOf = id => S.projects.find(p => p.id === Number(id));
const projTasks = id => S.tasks.filter(t => t.project === Number(id));
const progress = id => { const t = projTasks(id); return t.length ? Math.round(t.filter(x => x.status === "done").length / t.length * 100) : 0; };
function log(html, who = 1) { S.activity.unshift({ who, html, at: Date.now() }); S.activity = S.activity.slice(0, 30); }
function ago(ts) {
  const m = Math.max(1, Math.round((Date.now() - ts) / 60000));
  if (m < 60) return m + " min ago";
  const h = Math.round(m / 60); if (h < 24) return h + " h ago";
  const d = Math.round(h / 24); return d + (d === 1 ? " day ago" : " days ago");
}

function setStatus(t, status) {
  if (t.status === status) return;
  t.status = status;
  t.doneAt = status === "done" ? iso(TODAY()) : null;
}

function addTemplate(key) {
  const tpl = TEMPLATES[key]; if (!tpl) return null;
  let p = S.projects.find(x => x.name === tpl.name);
  if (p) return { p, created: false };
  p = { id: S.nextProject++, name: tpl.name, type: tpl.type, color: tpl.color, owner: 1, due: iso(addDays(TODAY(), tpl.due)), desc: tpl.desc };
  S.projects.push(p);
  const who = [1, 2, 3, 4, 5];
  tpl.tasks.forEach((t, i) => S.tasks.push({ id: S.nextTask++, project: p.id, title: t[0], status: t[1], pri: t[2], due: iso(addDays(TODAY(), t[3])), who: who[i % who.length], notes: "", doneAt: null }));
  log(`created the project <b>${esc(tpl.name)}</b> from a template`);
  save();
  return { p, created: true };
}

/* =========================================================================
   INFO DIALOG CONTENT
   ========================================================================= */
const para = (...a) => a.map(t => `<p>${t}</p>`).join("");
const INFO = {
  login: () => ({ title: "Log in to Flowspace", html: `
    <p>Flowspace is a concept, so there are no real accounts. You can step straight into the demo workspace.</p>
    <form class="login-form" id="loginForm">
      <label>Email<input type="email" placeholder="alex@studio.com" autocomplete="off"></label>
      <label>Password<input type="password" placeholder="••••••••" autocomplete="off"></label>
      <button class="btn btn-dark" type="submit">Continue to the demo workspace</button>
      <small>Nothing you type here is sent or stored.</small>
    </form>` }),
  contact: () => ({ title: "Get in touch", html: `
    ${para("Questions about the concept, the design process or a collaboration? Leave a note below.")}
    <form class="login-form" id="contactForm" novalidate>
      <label>Your name<input name="n" type="text" autocomplete="name" required></label>
      <label>Email<input name="e" type="email" autocomplete="email" required></label>
      <label>Message<textarea name="m" rows="4" required></textarea></label>
      <button class="btn btn-dark" type="submit">Send message</button>
      <p class="form-msg" role="status" aria-live="polite"></p>
      <small>Demo form: your message is validated but not sent anywhere.</small>
    </form>` }),
  about: () => ({ title: "About Flowspace", html: para(
    "Flowspace began as a simple question: what would project software feel like if it were designed around calm instead of volume?",
    "It's a self-initiated product design concept exploring a clearer, quieter way to organise projects, priorities and team momentum — from strategy and interface design through to a working front-end prototype.",
    "<strong>Principles.</strong> One home for every project. Progress calculated from real work. A daily focus list instead of a wall of notifications. Four views of the same data. Accessible by default.",
    "There is no company, backend or customer base behind it. It exists to show how a thoughtful product can be shaped end to end.") }),
  careers: () => ({ title: "Careers", html: para(
    "There are no open roles — Flowspace is a concept, not a company.",
    "If it were real, we'd hire people who care about craft, clarity and the people on the other side of the screen: product designers, front-end engineers, and customer-obsessed support specialists, working remotely across time zones.") }),
  press: () => ({ title: "Press kit", html: para(
    "<strong>One-line description.</strong> Flowspace is a calm project and team workspace concept for studios, agencies and small product teams.",
    "<strong>Brand colours.</strong> Ink #0F1D2A · Lime #C9F26B · Paper #F6F4EE · Moss #3F6B4F.",
    "<strong>Typefaces.</strong> Fraunces for display, DM Sans for interface text.",
    "Because Flowspace is a concept, there are no downloadable logos or press contacts.") }),
  help: () => ({ title: "Help centre", html: `
    ${para("The most useful starting points for the demo workspace:")}
    <ul class="info-list">
      <li><b>Add a task.</b> Press <kbd>N</kbd> inside the workspace or use the “New task” button.</li>
      <li><b>Move a card.</b> Drag it between columns on the Board, or use the arrow buttons on the card.</li>
      <li><b>Search.</b> Press <kbd>/</kbd> to jump to the search box.</li>
      <li><b>Plan by date.</b> The Calendar shows every task with a due date; click a day to add one.</li>
      <li><b>Start over.</b> Use “Reset demo” in the workspace sidebar to restore the sample data.</li>
    </ul>` }),
  status: () => ({ title: "System status", html: `
    <p class="status-ok"><span></span> All systems operational (it's a static page).</p>
    <ul class="info-list"><li>Marketing site — Operational</li><li>Demo workspace — Operational</li><li>API &amp; integrations — Not applicable (concept)</li></ul>
    <p class="fine-p">There is no backend, so there's nothing to go down. The demo runs entirely in your browser.</p>` }),
  changelog: () => ({ title: "What's new", html: `
    <div class="changelog">
      <div><span class="tag t-green">New</span><h4>Timeline view</h4><p>See six weeks of work across every project, with a Today marker and workload hints.</p></div>
      <div><span class="tag t-green">New</span><h4>Calm automations</h4><p>Simple when-this-then-that rules: set a due date or notify a reviewer when a task changes stage.</p></div>
      <div><span class="tag t-sky">Improved</span><h4>Weekly digest</h4><p>A cleaner summary of what shipped, what slipped and who has room to help.</p></div>
      <div><span class="tag t-sky">Improved</span><h4>Board accessibility</h4><p>Move cards with buttons as well as drag and drop, with spoken status updates.</p></div>
      <div><span class="tag t-lilac">Design</span><h4>Refreshed interface</h4><p>Larger type, clearer contrast and a calmer palette across the whole product.</p></div>
    </div>` }),
  privacy: () => ({ title: "Privacy", html: para(
    "<strong>Short version:</strong> this site doesn't collect your data.",
    "There are no analytics, trackers, advertising cookies or third-party scripts. The only external request is to Google Fonts for typefaces.",
    "Tasks and projects you create in the demo workspace are stored in your browser's local storage on your device. They are never transmitted, and you can remove them with “Reset demo” or by clearing site data.",
    "Forms on this site (newsletter, contact, log in) are demonstrations. Their contents are not sent or stored.",
    "<em>Flowspace is a concept; this summary describes how the demo behaves rather than a legal policy.</em>") }),
  terms: () => ({ title: "Terms of use", html: para(
    "Flowspace is a fictional product concept provided for demonstration and portfolio purposes.",
    "No services, subscriptions or accounts are offered. Plans, prices, integrations and security statements are illustrative and cannot be purchased or relied upon.",
    "Names and quotes attributed to personas are invented and do not represent real customers.",
    "The demo is provided as is, without warranties of any kind.") }),
  storage: () => ({ title: "Local storage", html: para(
    "To remember your demo tasks and projects, Flowspace saves them in your browser using <code>localStorage</code> under the key <code>flowspace.demo.v2</code>.",
    "It also remembers if you dismissed the announcement bar for the current browser session.",
    "This data stays on your device. Use “Reset demo” in the workspace, or clear your browser's site data, to remove it.") }),
  a11y: () => ({ title: "Accessibility", html: `
    ${para("Flowspace is built to be usable by everyone. What's in place:")}
    <ul class="info-list">
      <li>Semantic landmarks, headings and a skip link</li>
      <li>Full keyboard operation, including inside the workspace and dialogs</li>
      <li>Visible focus indicators and colour contrast aimed at WCAG AA</li>
      <li>Drag and drop always has a button alternative</li>
      <li>Live regions announce toasts and board moves</li>
      <li>Reduced-motion preferences are respected</li>
    </ul>
    <p class="fine-p">As a concept this hasn't had a formal audit. If you find a barrier, please use the contact form.</p>` }),
  social: () => ({ title: "Social profiles", html: para("Flowspace is a concept, so there are no official social profiles yet.") }),
  "post-focus": () => ({ title: "The two-task morning: how to decide what matters", meta: "Focus · 5 min read", html: para(
    "Long lists make us feel busy and decide nothing. The fix is brutally simple: before you open anything else, choose two tasks that would make today a good day.",
    "<strong>1. Pick one task that moves a project forward.</strong> Not the easiest or the loudest — the one that makes next week lighter.",
    "<strong>2. Pick one task that removes a blocker for someone else.</strong> A review, an approval, an answer. Unblocking a teammate is the highest-leverage ten minutes you'll spend.",
    "Everything else is optional. If you finish both, the day is already a win, and the rest is a bonus.",
    "This is the idea behind Flowspace's focus list: it surfaces what's due and what's important, then gets out of the way.") }),
  "post-progress": () => ({ title: "Make progress visible, and meetings get shorter", meta: "Teams · 6 min read", html: para(
    "Most status meetings exist because progress is invisible. Someone has to say out loud what the tool should already know.",
    "When progress is calculated from the work — tasks moving across a board, not a percentage someone typed — the update writes itself. A glance at the project page replaces ten minutes of round-the-table recaps.",
    "Three habits help: keep tasks small enough to finish in a day or two; move cards the moment something changes; and treat the weekly digest as the meeting agenda.",
    "Teams that adopt this often find the meeting becomes about decisions rather than updates — which is the only reason to meet at all.") }),
  "post-design": () => ({ title: "Designing a calmer interface: seven small decisions", meta: "Design · 4 min read", html: para(
    "Calm isn't an aesthetic; it's a set of decisions. A few from the Flowspace concept:",
    "<strong>1. Generous space.</strong> Whitespace is the cheapest way to lower stress. <strong>2. One accent colour.</strong> Lime is reserved for the next action and for progress. <strong>3. Quiet defaults.</strong> Notifications are off until you ask. <strong>4. Honest numbers.</strong> Progress is derived, never typed. <strong>5. Readable type.</strong> Nothing in the interface is smaller than 12px. <strong>6. One primary action per screen.</strong> <strong>7. Motion with meaning.</strong> It's there to explain, and it switches off if you ask it to.") }),
};
function planInfo(name) {
  const lists = {
    Personal: ["1 personal workspace", "Unlimited tasks and notes", "List, board and calendar views", "3 active projects"],
    Studio: ["Everything in Personal", "Up to 15 team members", "Unlimited projects and Timeline view", "Automations and weekly digest"],
    Collective: ["Everything in Studio", "Unlimited members and guests", "SSO, 2FA and audit log", "Advanced reporting and priority support"],
  };
  return { title: `${name} plan`, html: `
    <p><strong>${esc(name)}</strong> is an illustrative plan — nothing can be purchased and no account is created.</p>
    <ul class="info-list">${lists[name].map(x => `<li>${esc(x)}</li>`).join("")}</ul>
    <div class="info-actions"><button class="btn btn-lime" data-open-ws="overview">Try it in the demo workspace</button></div>` };
}

/* ---- info dialog wiring ---- */
const infoDialog = $("#infoDialog"), infoBody = $("#infoBody");
function openInfo(key, custom) {
  const def = custom || (INFO[key] ? INFO[key]() : { title: "Coming soon", html: para("This page is part of the concept and hasn't been written yet.") });
  infoBody.innerHTML = `<h2 id="infoTitle">${esc(def.title)}</h2>${def.meta ? `<p class="info-meta">${esc(def.meta)}</p>` : ""}<div class="info-content">${def.html}</div>`;
  if (!infoDialog.open) infoDialog.showModal();
  infoDialog.scrollTop = 0;
}
infoDialog.addEventListener("click", e => {
  if (e.target === infoDialog || e.target.closest("[data-close]")) infoDialog.close();
  const ws = e.target.closest("[data-open-ws]");
  if (ws) { infoDialog.close(); openWorkspace(ws.dataset.openWs); }
});
infoDialog.addEventListener("submit", e => {
  e.preventDefault();
  if (e.target.id === "loginForm") { infoDialog.close(); openWorkspace("overview"); toast("Welcome! This is a demo workspace — nothing is saved on a server."); }
  if (e.target.id === "contactForm") {
    const f = e.target, msg = $(".form-msg", f);
    const ok = f.n.value.trim() && /^\S+@\S+\.\S+$/.test(f.e.value.trim()) && f.m.value.trim();
    msg.textContent = ok ? "Thanks! This is a demo, so your message wasn't actually sent." : "Please add your name, a valid email and a message.";
    msg.className = "form-msg " + (ok ? "ok" : "err");
    if (ok) f.reset();
  }
});

/* =========================================================================
   WORKSPACE (interactive demo)
   ========================================================================= */
const ws = $("#workspace"), wsApp = $("#wsApp");
const NAV = [
  { id: "overview", label: "Overview", icon: "home" },
  { id: "tasks", label: "My tasks", icon: "list" },
  { id: "board", label: "Board", icon: "board" },
  { id: "projects", label: "Projects", icon: "folder" },
  { id: "calendar", label: "Calendar", icon: "calendar" },
  { id: "team", label: "Team", icon: "users" },
];
const ui = {
  view: "overview",
  q: "",
  filter: { scope: "all", project: "all", who: "all", sort: "due" },
  boardProject: "all", boardMine: false,
  cal: startOfDay(new Date(new Date().getFullYear(), new Date().getMonth(), 1)),
};
let wsBuilt = false;
const live = () => $("#wsLive");
const announce = t => { const el = live(); if (el) { el.textContent = ""; setTimeout(() => (el.textContent = t), 30); } };

function buildShell() {
  wsApp.innerHTML = `
    <aside class="ws-side">
      <a class="logo" href="#top" data-act="close" aria-label="Flowspace — close workspace"><span class="logo-mark">f</span><span>flowspace</span></a>
      <nav class="ws-nav" aria-label="Workspace">${NAV.map(n => `<button class="ws-tab" data-nav="${n.id}" aria-current="false">${icon(n.icon)}<span>${n.label}</span><b class="count" data-count="${n.id}"></b></button>`).join("")}</nav>
      <div class="ws-projects" id="wsProjects"></div>
      <div class="ws-bottom">
        <button class="ws-reset" data-act="reset">${icon("refresh")}<span>Reset demo</span></button>
        <div class="ws-user">${avatar(1, "av sm")}<span>Alex Morgan<small>Demo workspace</small></span></div>
      </div>
    </aside>
    <div class="ws-main">
      <header class="ws-top">
        <div class="ws-title"><small id="wsDate"></small><h2 id="wsTitle"></h2></div>
        <label class="ws-search">${icon("search")}<span class="sr">Search tasks</span><input id="wsSearch" type="search" placeholder="Search tasks…  ( / )" autocomplete="off"></label>
        <div class="ws-actions">
          <button class="btn btn-sm btn-outline" data-act="new-project">${icon("plus")}<span>Project</span></button>
          <button class="btn btn-sm btn-dark" data-act="new-task">${icon("plus")}<span>New task</span></button>
          <button class="ws-x" data-act="close" aria-label="Close workspace">${icon("close")}</button>
        </div>
      </header>
      <div class="ws-view" id="wsView" tabindex="-1"></div>
      <p class="sr" id="wsLive" role="status" aria-live="polite"></p>
    </div>`;
  wsBuilt = true;
}

function openWorkspace(view = "overview") {
  if (!wsBuilt) buildShell();
  ui.view = NAV.some(n => n.id === view) ? view : "overview";
  if (!ws.open) ws.showModal();
  document.documentElement.classList.add("lock");
  renderAll();
  $("#wsView").scrollTop = 0;
}
function closeWorkspace() { if (ws.open) ws.close(); }
ws.addEventListener("close", () => document.documentElement.classList.remove("lock"));

function setView(v, scrollTop = true) {
  ui.view = v; renderAll();
  if (scrollTop) $("#wsView").scrollTop = 0;
}

function renderAll() { renderSide(); renderView(); }

function renderSide() {
  $$(".ws-tab", wsApp).forEach(b => { const on = b.dataset.nav === ui.view; b.classList.toggle("on", on); b.setAttribute("aria-current", on ? "page" : "false"); });
  const open = S.tasks.filter(t => t.status !== "done");
  const set = (id, n) => { const el = $(`[data-count="${id}"]`, wsApp); if (el) el.textContent = n || ""; };
  set("tasks", open.filter(t => t.who === 1).length);
  set("projects", S.projects.length);
  const od = open.filter(t => diffDays(t.due) < 0).length;
  set("calendar", od ? od : "");
  $("#wsProjects").innerHTML = `<p class="ws-label">Projects</p>` + S.projects.map(p =>
    `<button class="ws-proj" data-act="open-project" data-id="${p.id}"><i class="d-${p.color}"></i><span>${esc(p.name)}</span></button>`).join("");
  $("#wsDate").textContent = longDate(new Date());
  $("#wsTitle").textContent = NAV.find(n => n.id === ui.view).label;
}

function renderView() {
  const v = $("#wsView");
  const fn = { overview: vOverview, tasks: vTasks, board: vBoard, projects: vProjects, calendar: vCalendar, team: vTeam }[ui.view];
  v.innerHTML = fn();
  if (ui.view === "tasks") { /* keep quick add focus handled by caller */ }
}

/* ---------- shared fragments ---------- */
const pTag = id => { const p = projectOf(id); return p ? `<span class="tag t-${p.color}">${esc(p.name)}</span>` : ""; };
const priPill = p => `<span class="pri p-${p}">${PRI[p]}</span>`;
const dueChip = t => { const d = dueLabel(t.due, t.status === "done"); return `<span class="due ${d.c}">${d.t}</span>`; };
const matchQ = t => !ui.q || t.title.toLowerCase().includes(ui.q.toLowerCase()) || (projectOf(t.project)?.name || "").toLowerCase().includes(ui.q.toLowerCase());
function taskRow(t) {
  const done = t.status === "done";
  return `<div class="trow ${done ? "done" : ""}">
    <label class="check"><input type="checkbox" data-act="toggle" data-id="${t.id}" ${done ? "checked" : ""} aria-label="Mark “${esc(t.title)}” ${done ? "not done" : "done"}"><span aria-hidden="true">${icon("check")}</span></label>
    <button class="t-title" data-act="edit-task" data-id="${t.id}">${esc(t.title)}</button>
    <span class="t-meta">${pTag(t.project)}${priPill(t.pri)}${dueChip(t)}${avatar(t.who)}</span>
  </div>`;
}
const emptyState = (title, text, btn) => `<div class="empty"><svg viewBox="0 0 120 80" aria-hidden="true"><rect x="14" y="14" width="64" height="44" rx="9" fill="#fff" stroke="#d9dfd0"/><rect x="26" y="28" width="30" height="6" rx="3" fill="#d9dfd0"/><rect x="26" y="40" width="40" height="6" rx="3" fill="#e8ecdf"/><circle cx="88" cy="52" r="20" fill="#c9f26b"/><path d="m79 52 6 6 11-12" stroke="#2f4a1d" stroke-width="3.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><h3>${title}</h3><p>${text}</p>${btn || ""}</div>`;

/* ---------- Overview ---------- */
function vOverview() {
  const tasks = S.tasks, open = tasks.filter(t => t.status !== "done");
  const done = tasks.length - open.length;
  const active = S.projects.filter(p => progress(p.id) < 100).length;
  const week = open.filter(t => { const n = diffDays(t.due); return n >= 0 && n <= 7; }).length;
  const overdue = open.filter(t => diffDays(t.due) < 0).length;
  const pct = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  const focus = open.filter(t => t.who === 1 && diffDays(t.due) <= 2).sort((a, b) => a.due.localeCompare(b.due) || ["high", "med", "low"].indexOf(a.pri) - ["high", "med", "low"].indexOf(b.pri)).slice(0, 6);
  const todayDone = tasks.filter(t => t.who === 1 && t.doneAt === iso(TODAY())).slice(0, 2);
  // 7-day completion chart
  const days = Array.from({ length: 7 }, (_, i) => addDays(TODAY(), i - 6));
  const counts = days.map(d => tasks.filter(t => t.doneAt === iso(d)).length);
  const max = Math.max(3, ...counts);
  const chart = `<div class="chart" role="img" aria-label="Tasks completed per day over the last seven days: ${counts.join(", ")}">${days.map((d, i) => `<div class="chart-col"><span class="chart-n">${counts[i]}</span><i class="${i === 6 ? "hi" : ""}" style="height:${Math.max(6, counts[i] / max * 100)}%"></i><span class="chart-d">${WEEKDAYS[d.getDay()]}</span></div>`).join("")}</div>`;

  return `
  <section class="ov-hero">
    <div><p class="eyebrow">Your day at a glance</p><h3>${greeting()}, Alex.</h3><p>A little clarity goes a long way. Here's what's moving across your workspace today.</p></div>
    <button class="btn btn-lime" data-act="new-task">${icon("plus")} New task</button>
  </section>
  <section class="metrics">
    <div class="metric"><small>Active projects</small><strong>${String(active).padStart(2, "0")}</strong><span>${S.projects.length} in total</span></div>
    <div class="metric"><small>Tasks completed</small><strong>${done}<em>/${tasks.length}</em></strong><div class="bar"><i style="width:${pct}%"></i></div><span>${pct}% of all tasks</span></div>
    <div class="metric"><small>Due in 7 days</small><strong>${week}</strong><span>Plan the week ahead</span></div>
    <div class="metric ${overdue ? "alert" : ""}"><small>Overdue</small><strong>${overdue}</strong><span>${overdue ? "Needs attention" : "All caught up"}</span></div>
  </section>
  <div class="ov-grid">
    <section class="panel">
      <div class="panel-h"><h3>Today's focus</h3><button class="link-btn" data-nav="tasks">All my tasks ${icon("arrow-right")}</button></div>
      ${focus.length || todayDone.length ? [...focus, ...todayDone].map(taskRow).join("") : emptyState("Nothing urgent", "You've cleared your focus list. Enjoy the room.")}
      <form class="quick" data-quick="overview">${icon("plus")}<label class="sr" for="qa-ov">Quick add a task</label><input id="qa-ov" placeholder="Add a task and press Enter" autocomplete="off"></form>
    </section>
    <section class="panel">
      <div class="panel-h"><h3>Projects in motion</h3><button class="link-btn" data-nav="projects">View all ${icon("arrow-right")}</button></div>
      ${S.projects.slice(0, 5).map(p => { const pr = progress(p.id); const left = projTasks(p.id).filter(t => t.status !== "done").length; return `
        <button class="pl" data-act="open-project" data-id="${p.id}"><span class="pi d-${p.color}-bg">${icon(p.type === "Design" ? "palette" : p.type === "Development" ? "code" : p.type === "Marketing" ? "megaphone" : "briefcase")}</span><span class="pn">${esc(p.name)}<small>${esc(p.type)} · ${left} left</small></span><div class="bar"><i style="width:${pr}%"></i></div><b>${pr}%</b></button>`; }).join("")}
    </section>
    <section class="panel">
      <div class="panel-h"><h3>Completed this week</h3><span class="chip">${counts.reduce((a, b) => a + b, 0)} tasks</span></div>
      ${chart}
    </section>
    <section class="panel">
      <div class="panel-h"><h3>Recent activity</h3></div>
      <ul class="feed">${S.activity.slice(0, 6).map(a => `<li>${avatar(a.who, "av sm")}<p><b>${esc(person(a.who).short)}</b> ${a.html}<small>${ago(a.at)}</small></p></li>`).join("")}</ul>
    </section>
  </div>`;
}

/* ---------- Tasks ---------- */
function filteredTasks() {
  const f = ui.filter;
  let list = S.tasks.filter(matchQ);
  if (f.project !== "all") list = list.filter(t => t.project === Number(f.project));
  if (f.who !== "all") list = list.filter(t => t.who === Number(f.who));
  const open = t => t.status !== "done";
  switch (f.scope) {
    case "mine": list = list.filter(t => t.who === 1 && open(t)); break;
    case "today": list = list.filter(t => open(t) && diffDays(t.due) <= 0); break;
    case "overdue": list = list.filter(t => open(t) && diffDays(t.due) < 0); break;
    case "upcoming": list = list.filter(t => open(t) && diffDays(t.due) > 0); break;
    case "done": list = list.filter(t => !open(t)); break;
  }
  const po = { high: 0, med: 1, low: 2 };
  list.sort((a, b) => {
    if (f.scope === "all" && (a.status === "done") !== (b.status === "done")) return a.status === "done" ? 1 : -1;
    if (f.sort === "priority") return po[a.pri] - po[b.pri] || a.due.localeCompare(b.due);
    if (f.sort === "project") return a.project - b.project || a.due.localeCompare(b.due);
    return a.due.localeCompare(b.due) || po[a.pri] - po[b.pri];
  });
  return list;
}
function vTasks() {
  const f = ui.filter, all = S.tasks, open = t => t.status !== "done";
  const n = { all: all.length, mine: all.filter(t => t.who === 1 && open(t)).length, today: all.filter(t => open(t) && diffDays(t.due) <= 0).length, overdue: all.filter(t => open(t) && diffDays(t.due) < 0).length, upcoming: all.filter(t => open(t) && diffDays(t.due) > 0).length, done: all.filter(t => !open(t)).length };
  const scopes = [["all", "All"], ["mine", "Mine"], ["today", "Due today"], ["overdue", "Overdue"], ["upcoming", "Upcoming"], ["done", "Done"]];
  const list = filteredTasks();
  const whoName = f.who !== "all" ? person(f.who).name : "";
  const projName = f.project !== "all" ? projectOf(f.project)?.name : "";
  return `
  <div class="view-head"><div><h3>${projName ? esc(projName) : whoName ? esc(whoName) + "'s tasks" : "Make the next move."}</h3><p>${projName || whoName ? "Filtered view — clear the filters to see everything." : "Keep the next clear action close. Check things off as you go."}</p></div></div>
  <div class="filters">
    <div class="chips" role="group" aria-label="Task filter">${scopes.map(([id, l]) => `<button class="chip ${f.scope === id ? "on" : ""}" data-act="filter" data-scope="${id}" aria-pressed="${f.scope === id}">${l} <b>${n[id]}</b></button>`).join("")}</div>
    <div class="selects">
      <label>Project<select data-sel="project"><option value="all">All projects</option>${S.projects.map(p => `<option value="${p.id}" ${String(f.project) === String(p.id) ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>
      <label>Person<select data-sel="who"><option value="all">Everyone</option>${TEAM.map(m => `<option value="${m.id}" ${String(f.who) === String(m.id) ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></label>
      <label>Sort<select data-sel="sort"><option value="due" ${f.sort === "due" ? "selected" : ""}>Due date</option><option value="priority" ${f.sort === "priority" ? "selected" : ""}>Priority</option><option value="project" ${f.sort === "project" ? "selected" : ""}>Project</option></select></label>
    </div>
  </div>
  <section class="panel">
    <form class="quick" data-quick="tasks">${icon("plus")}<label class="sr" for="qa-t">Quick add a task</label><input id="qa-t" placeholder="Add a task and press Enter${projName ? ` — goes to ${esc(projName)}` : ""}" autocomplete="off"></form>
    <p class="list-count" aria-live="polite">${list.length} ${list.length === 1 ? "task" : "tasks"}${ui.q ? ` matching “${esc(ui.q)}”` : ""}</p>
    ${list.length ? list.map(taskRow).join("") : emptyState("No tasks here", ui.q ? "Nothing matches your search. Try different words." : "This filter is empty — a good sign, or a good place to add something.", `<button class="btn btn-dark btn-sm" data-act="clear-filters">Clear filters</button>`)}
  </section>`;
}

/* ---------- Board ---------- */
function vBoard() {
  let list = S.tasks.filter(matchQ);
  if (ui.boardProject !== "all") list = list.filter(t => t.project === Number(ui.boardProject));
  if (ui.boardMine) list = list.filter(t => t.who === 1);
  const p = ui.boardProject !== "all" ? projectOf(ui.boardProject) : null;
  return `
  <div class="view-head"><div><h3>${p ? esc(p.name) : "All projects"}</h3><p>Drag cards between columns, or use the arrow buttons. Progress updates everywhere.</p></div>
    <div class="selects"><label>Project<select data-sel="boardProject"><option value="all">All projects</option>${S.projects.map(x => `<option value="${x.id}" ${String(ui.boardProject) === String(x.id) ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
    <label class="switch"><input type="checkbox" data-sel="boardMine" ${ui.boardMine ? "checked" : ""}><span class="knob" aria-hidden="true"></span> Only mine</label></div></div>
  <div class="board">${STATUSES.map((s, si) => { const col = list.filter(t => t.status === s.id); return `
    <section class="bcol" data-status="${s.id}" aria-label="${s.label}">
      <h4><i class="d-${s.dot}"></i>${s.label}<b>${col.length}</b><button class="col-add" data-act="new-task" data-status="${s.id}" aria-label="Add a task to ${s.label}">${icon("plus")}</button></h4>
      <div class="bcol-body">${col.map(t => `
        <article class="bcard-t ${t.status === "done" ? "done" : ""}" draggable="true" data-id="${t.id}">
          <button class="bt" data-act="edit-task" data-id="${t.id}">${esc(t.title)}</button>
          <div class="bm">${pTag(t.project)}${priPill(t.pri)}</div>
          <div class="bf">${dueChip(t)}${avatar(t.who)}
            <span class="mv"><button data-act="move" data-dir="-1" data-id="${t.id}" aria-label="Move “${esc(t.title)}” to ${si > 0 ? STATUSES[si - 1].label : "previous column"}" ${si === 0 ? "disabled" : ""}>${icon("chevron-left")}</button><button data-act="move" data-dir="1" data-id="${t.id}" aria-label="Move “${esc(t.title)}” to ${si < 3 ? STATUSES[si + 1].label : "next column"}" ${si === 3 ? "disabled" : ""}>${icon("chevron-right")}</button></span>
          </div>
        </article>`).join("") || `<p class="col-empty">Drop a card here</p>`}</div>
    </section>`; }).join("")}</div>`;
}

/* ---------- Projects ---------- */
function vProjects() {
  const iconFor = p => p.type === "Design" ? "palette" : p.type === "Development" ? "code" : p.type === "Marketing" ? "megaphone" : "briefcase";
  return `
  <div class="view-head"><div><h3>Projects with purpose.</h3><p>A simple overview of the work your team is moving forward.</p></div><button class="btn btn-dark" data-act="new-project">${icon("plus")} Create a project</button></div>
  <div class="pgrid">${S.projects.map(p => {
    const t = projTasks(p.id), done = t.filter(x => x.status === "done").length, pr = progress(p.id), od = t.filter(x => x.status !== "done" && diffDays(x.due) < 0).length;
    const members = [...new Set(t.map(x => x.who))].slice(0, 4);
    const d = dueLabel(p.due, false);
    return `<article class="pcard">
      <div class="pc-top"><span class="pi d-${p.color}-bg">${icon(iconFor(p))}</span><div><h4>${esc(p.name)}</h4><small>${esc(p.type)} · Owner ${esc(person(p.owner).short)}</small></div><button class="icon-btn" data-act="edit-project" data-id="${p.id}" aria-label="Edit ${esc(p.name)}">${icon("sliders")}</button></div>
      <p class="pc-desc">${esc(p.desc || "No description yet.")}</p>
      <div class="pc-prog"><div class="bar"><i style="width:${pr}%"></i></div><b>${pr}%</b></div>
      <p class="pc-stats">${done} of ${t.length} tasks done${od ? ` · <span class="late-t">${od} overdue</span>` : ""}</p>
      <div class="pc-foot"><div class="av-stack sm">${members.map(m => avatar(m, "av")).join("")}</div><span class="chip">Due ${d.t === "Today" || d.t === "Tomorrow" || d.t === "Yesterday" ? d.t : parse(p.due).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span></div>
      <div class="pc-actions"><button class="btn btn-sm btn-outline" data-act="open-project" data-id="${p.id}">Tasks</button><button class="btn btn-sm btn-outline" data-act="open-board" data-id="${p.id}">Board</button></div>
    </article>`; }).join("")}
    <button class="pcard new" data-act="new-project">${icon("plus")}<b>New project</b><span>Start blank or from a template</span></button>
  </div>
  <section class="panel tpl-panel"><div class="panel-h"><h3>Start from a template</h3></div>
    <div class="tpl-mini">${Object.entries(TEMPLATES).map(([k, t]) => `<button class="tpl-chip" data-act="template" data-key="${k}">${icon(t.icon)}<span>${esc(t.name)}<small>${t.tasks.length} tasks</small></span></button>`).join("")}</div></section>`;
}

/* ---------- Calendar ---------- */
function vCalendar() {
  const first = new Date(ui.cal), y = first.getFullYear(), m = first.getMonth();
  const startOffset = (first.getDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(y, m, d));
  while (cells.length % 7) cells.push(null);
  const byDay = {};
  S.tasks.filter(matchQ).forEach(t => (byDay[t.due] = byDay[t.due] || []).push(t));
  const todayIso = iso(TODAY());
  const monthTasks = S.tasks.filter(matchQ).filter(t => t.due.startsWith(`${y}-${String(m + 1).padStart(2, "0")}`)).sort((a, b) => a.due.localeCompare(b.due));
  return `
  <div class="view-head"><div><h3>${first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h3><p>Every task with a due date. Click a day to add one.</p></div>
    <div class="cal-nav"><button class="icon-btn" data-act="cal-prev" aria-label="Previous month">${icon("chevron-left")}</button><button class="btn btn-sm btn-outline" data-act="cal-today">Today</button><button class="icon-btn" data-act="cal-next" aria-label="Next month">${icon("chevron-right")}</button></div></div>
  <div class="cal" role="grid" aria-label="Calendar">
    ${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => `<div class="cal-h" role="columnheader">${d}</div>`).join("")}
    ${cells.map(d => { if (!d) return `<div class="cal-c empty" role="gridcell"></div>`; const k = iso(d), ts = byDay[k] || []; return `
      <div class="cal-c ${k === todayIso ? "today" : ""} ${d.getDay() === 0 || d.getDay() === 6 ? "wknd" : ""}" role="gridcell" data-day="${k}">
        <button class="cal-n" data-act="new-task" data-due="${k}" aria-label="Add a task on ${d.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}">${d.getDate()}</button>
        ${ts.slice(0, 3).map(t => `<button class="cal-t t-${projectOf(t.project)?.color || "slate"} ${t.status === "done" ? "done" : ""}" data-act="edit-task" data-id="${t.id}" title="${esc(t.title)}">${esc(t.title)}</button>`).join("")}
        ${ts.length > 3 ? `<span class="cal-more">+${ts.length - 3} more</span>` : ""}
      </div>`; }).join("")}
  </div>
  <section class="panel cal-agenda"><h3>Tasks this month</h3>${monthTasks.length ? monthTasks.map(taskRow).join("") : `<p class="muted">No tasks with due dates this month.</p>`}</section>`;
}

/* ---------- Team ---------- */
function vTeam() {
  return `
  <div class="view-head"><div><h3>Your team, in balance.</h3><p>Workload is open tasks against a comfortable capacity of eight.</p></div></div>
  <div class="tgrid">${TEAM.map(m => {
    const mine = S.tasks.filter(t => t.who === m.id), open = mine.filter(t => t.status !== "done"), done = mine.length - open.length;
    const load = Math.min(100, Math.round(open.length / 8 * 100));
    const next = open.slice().sort((a, b) => a.due.localeCompare(b.due)).slice(0, 3);
    return `<article class="tcard">
      <div class="tc-top">${avatar(m.id, "av lg")}<div><h4>${esc(m.name)}${m.me ? ` <span class="chip on">You</span>` : ""}</h4><small>${esc(m.role)}</small></div></div>
      <div class="tc-stats"><div><strong>${open.length}</strong><small>Open</small></div><div><strong>${done}</strong><small>Done</small></div><div><strong>${open.filter(t => diffDays(t.due) < 0).length}</strong><small>Overdue</small></div></div>
      <div class="tc-load"><div class="bar ${load > 85 ? "over" : ""}"><i style="width:${load}%"></i></div><b>${load}%</b></div>
      <p class="tc-h">Up next</p>
      <ul class="tc-next">${next.map(t => `<li><button data-act="edit-task" data-id="${t.id}">${esc(t.title)}</button>${dueChip(t)}</li>`).join("") || `<li class="muted">Nothing open</li>`}</ul>
      <button class="btn btn-sm btn-outline" data-act="who-tasks" data-id="${m.id}">View all tasks</button>
    </article>`; }).join("")}</div>`;
}

/* =========================================================================
   FORMS (task + project dialogs)
   ========================================================================= */
const formDialog = $("#formDialog");
function optionList(items, sel) { return items.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(sel) ? "selected" : ""}>${esc(l)}</option>`).join(""); }

function openTaskForm(opts = {}) {
  const t = opts.id ? S.tasks.find(x => x.id === Number(opts.id)) : null;
  const d = t || { title: "", project: opts.project || (ui.filter.project !== "all" ? Number(ui.filter.project) : ui.boardProject !== "all" && ui.view === "board" ? Number(ui.boardProject) : S.projects[0]?.id), status: opts.status || "todo", pri: "med", due: opts.due || iso(addDays(TODAY(), 2)), who: 1, notes: "" };
  if (!S.projects.length) { toast("Create a project first."); return; }
  formDialog.dataset.kind = "task"; formDialog.dataset.id = t ? t.id : "";
  formDialog.innerHTML = `
  <form class="fd" id="taskForm" novalidate>
    <header><h2 id="formTitle">${t ? "Edit task" : "New task"}</h2><button type="button" class="dlg-x" data-close aria-label="Close">${icon("close")}</button></header>
    <label>Task name<input name="title" type="text" value="${esc(d.title)}" placeholder="What needs doing?" required maxlength="120" autocomplete="off"></label>
    <p class="err" id="titleErr" hidden>Please give the task a name.</p>
    <div class="row2"><label>Project<select name="project">${optionList(S.projects.map(p => [p.id, p.name]), d.project)}</select></label>
      <label>Status<select name="status">${optionList(STATUSES.map(s => [s.id, s.label]), d.status)}</select></label></div>
    <div class="row3"><label>Priority<select name="pri">${optionList(Object.entries(PRI), d.pri)}</select></label>
      <label>Due date<input name="due" type="date" value="${esc(d.due)}"></label>
      <label>Assignee<select name="who">${optionList(TEAM.map(m => [m.id, m.name]), d.who)}</select></label></div>
    <label>Notes<textarea name="notes" rows="3" placeholder="Context, links, next steps…" maxlength="600">${esc(d.notes)}</textarea></label>
    <footer>${t ? `<button type="button" class="btn btn-danger" data-act="delete-task">${icon("trash")} Delete</button>` : "<span></span>"}<div><button type="button" class="btn btn-outline" data-close>Cancel</button><button type="submit" class="btn btn-dark">${t ? "Save changes" : "Add task"}</button></div></footer>
  </form>`;
  formDialog.showModal();
  $("input[name=title]", formDialog).focus();
}

function openProjectForm(id) {
  const p = id ? projectOf(id) : null;
  const d = p || { name: "", type: "Design", color: "green", owner: 1, due: iso(addDays(TODAY(), 21)), desc: "" };
  formDialog.dataset.kind = "project"; formDialog.dataset.id = p ? p.id : "";
  formDialog.innerHTML = `
  <form class="fd" id="projectForm" novalidate>
    <header><h2 id="formTitle">${p ? "Edit project" : "New project"}</h2><button type="button" class="dlg-x" data-close aria-label="Close">${icon("close")}</button></header>
    <label>Project name<input name="name" type="text" value="${esc(d.name)}" placeholder="e.g. Spring product launch" required maxlength="60" autocomplete="off"></label>
    <p class="err" id="nameErr" hidden>Please name your project.</p>
    <div class="row2"><label>Type<select name="type">${optionList(TYPES.map(x => [x, x]), d.type)}</select></label>
      <label>Due date<input name="due" type="date" value="${esc(d.due)}"></label></div>
    <div class="row2"><label>Owner<select name="owner">${optionList(TEAM.map(m => [m.id, m.name]), d.owner)}</select></label>
      <fieldset class="swatches"><legend>Colour</legend>${COLORS.map(c => `<label class="sw"><input type="radio" name="color" value="${c}" ${c === d.color ? "checked" : ""}><i class="d-${c}-bg"></i><span class="sr">${c}</span></label>`).join("")}</fieldset></div>
    <label>Description<textarea name="desc" rows="3" placeholder="What's this project about?" maxlength="240">${esc(d.desc)}</textarea></label>
    <footer>${p ? `<button type="button" class="btn btn-danger" data-act="delete-project">${icon("trash")} Delete</button>` : "<span></span>"}<div><button type="button" class="btn btn-outline" data-close>Cancel</button><button type="submit" class="btn btn-dark">${p ? "Save changes" : "Create project"}</button></div></footer>
  </form>`;
  formDialog.showModal();
  $("input[name=name]", formDialog).focus();
}

formDialog.addEventListener("click", e => {
  if (e.target === formDialog || e.target.closest("[data-close]")) { formDialog.close(); return; }
  const del = e.target.closest("[data-act]");
  if (!del) return;
  const id = Number(formDialog.dataset.id);
  if (del.dataset.act === "delete-task") {
    const t = S.tasks.find(x => x.id === id);
    if (t && confirm(`Delete “${t.title}”?`)) { S.tasks = S.tasks.filter(x => x.id !== id); log(`deleted <b>${esc(t.title)}</b>`); commit(); formDialog.close(); toast("Task deleted."); }
  }
  if (del.dataset.act === "delete-project") {
    const p = projectOf(id);
    if (p && confirm(`Delete the project “${p.name}” and its ${projTasks(id).length} tasks?`)) {
      S.projects = S.projects.filter(x => x.id !== id); S.tasks = S.tasks.filter(x => x.project !== id);
      if (String(ui.filter.project) === String(id)) ui.filter.project = "all";
      if (String(ui.boardProject) === String(id)) ui.boardProject = "all";
      log(`deleted the project <b>${esc(p.name)}</b>`); commit(); formDialog.close(); toast("Project deleted.");
    }
  }
});
formDialog.addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target, kind = formDialog.dataset.kind, id = Number(formDialog.dataset.id) || null;
  if (kind === "task") {
    const title = f.title.value.trim();
    if (!title) { $("#titleErr").hidden = false; f.title.setAttribute("aria-invalid", "true"); f.title.focus(); return; }
    const data = { title, project: Number(f.project.value), status: f.status.value, pri: f.pri.value, due: f.due.value || iso(TODAY()), who: Number(f.who.value), notes: f.notes.value.trim() };
    if (id) {
      const t = S.tasks.find(x => x.id === id); const was = t.status;
      Object.assign(t, data, { status: t.status }); setStatus(t, data.status);
      log(was !== data.status ? `moved <b>${esc(t.title)}</b> to ${STATUSES.find(s => s.id === data.status).label}` : `updated <b>${esc(t.title)}</b>`);
      toast("Task updated.");
    } else {
      const t = { id: S.nextTask++, doneAt: null, ...data, status: "todo" }; setStatus(t, data.status); S.tasks.push(t);
      log(`added <b>${esc(title)}</b>`); toast("Task added to your workspace.");
    }
  } else {
    const name = f.name.value.trim();
    if (!name) { $("#nameErr").hidden = false; f.name.setAttribute("aria-invalid", "true"); f.name.focus(); return; }
    const data = { name, type: f.type.value, due: f.due.value || iso(addDays(TODAY(), 21)), owner: Number(f.owner.value), color: f.color.value, desc: f.desc.value.trim() };
    if (id) { Object.assign(projectOf(id), data); log(`updated the project <b>${esc(name)}</b>`); toast("Project updated."); }
    else { S.projects.push({ id: S.nextProject++, ...data }); log(`created the project <b>${esc(name)}</b>`); toast("Project created."); }
  }
  commit(); formDialog.close();
});

function commit() { save(); renderAll(); }

/* =========================================================================
   WORKSPACE EVENTS
   ========================================================================= */
wsApp.addEventListener("click", e => {
  const nav = e.target.closest("[data-nav]");
  if (nav) { if (nav.dataset.nav === "tasks" && nav.classList.contains("link-btn")) { ui.filter = { scope: "all", project: "all", who: "all", sort: "due" }; } setView(nav.dataset.nav); return; }
  const a = e.target.closest("[data-act]");
  if (!a) return;
  const id = Number(a.dataset.id);
  switch (a.dataset.act) {
    case "close": e.preventDefault(); closeWorkspace(); break;
    case "reset": if (confirm("Reset the demo workspace to its original sample data?")) { S = seed(); ui.filter = { scope: "all", project: "all", who: "all", sort: "due" }; ui.boardProject = "all"; ui.boardMine = false; ui.q = ""; const s = $("#wsSearch"); if (s) s.value = ""; commit(); toast("Demo workspace reset."); } break;
    case "new-task": openTaskForm({ status: a.dataset.status, due: a.dataset.due }); break;
    case "new-project": openProjectForm(); break;
    case "edit-task": openTaskForm({ id }); break;
    case "edit-project": openProjectForm(id); break;
    case "open-project": ui.filter = { scope: "all", project: id, who: "all", sort: "due" }; setView("tasks"); break;
    case "open-board": ui.boardProject = id; setView("board"); break;
    case "who-tasks": ui.filter = { scope: "all", project: "all", who: id, sort: "due" }; setView("tasks"); break;
    case "filter": ui.filter.scope = a.dataset.scope; renderView(); break;
    case "clear-filters": ui.filter = { scope: "all", project: "all", who: "all", sort: "due" }; ui.q = ""; { const s = $("#wsSearch"); if (s) s.value = ""; } renderView(); break;
    case "move": { const t = S.tasks.find(x => x.id === id); const i = STATUSES.findIndex(s => s.id === t.status) + Number(a.dataset.dir); if (STATUSES[i]) { setStatus(t, STATUSES[i].id); log(`moved <b>${esc(t.title)}</b> to ${STATUSES[i].label}`); commit(); announce(`${t.title} moved to ${STATUSES[i].label}`); const b = $(`.bcard-t[data-id="${id}"] [data-act="move"]:not([disabled])`, wsApp); if (b) b.focus(); } break; }
    case "cal-prev": ui.cal = new Date(ui.cal.getFullYear(), ui.cal.getMonth() - 1, 1); renderView(); break;
    case "cal-next": ui.cal = new Date(ui.cal.getFullYear(), ui.cal.getMonth() + 1, 1); renderView(); break;
    case "cal-today": ui.cal = new Date(new Date().getFullYear(), new Date().getMonth(), 1); renderView(); break;
    case "template": { const r = addTemplate(a.dataset.key); if (r) { commit(); toast(r.created ? `${r.p.name} added with ${projTasks(r.p.id).length} tasks.` : `${r.p.name} is already in your workspace.`); } break; }
  }
});
wsApp.addEventListener("change", e => {
  const el = e.target;
  if (el.dataset.act === "toggle") {
    const t = S.tasks.find(x => x.id === Number(el.dataset.id));
    setStatus(t, el.checked ? "done" : "todo");
    log(el.checked ? `completed <b>${esc(t.title)}</b>` : `reopened <b>${esc(t.title)}</b>`);
    commit(); announce(el.checked ? `${t.title} marked done` : `${t.title} reopened`);
    if (el.checked) toast("Nice — one more done.");
    return;
  }
  const sel = el.dataset.sel;
  if (!sel) return;
  if (sel === "project" || sel === "who" || sel === "sort") ui.filter[sel] = el.value;
  if (sel === "boardProject") ui.boardProject = el.value;
  if (sel === "boardMine") ui.boardMine = el.checked;
  renderView();
});
wsApp.addEventListener("input", e => {
  if (e.target.id === "wsSearch") {
    ui.q = e.target.value.trim();
    if (!["tasks", "board", "calendar"].includes(ui.view)) { ui.view = "tasks"; renderSide(); }
    renderView();
  }
});
wsApp.addEventListener("submit", e => {
  const f = e.target.closest("[data-quick]");
  if (!f) return;
  e.preventDefault();
  const input = $("input", f), title = input.value.trim();
  if (!title) return;
  const project = ui.filter.project !== "all" ? Number(ui.filter.project) : (S.projects[0] && S.projects[0].id);
  if (!project) { toast("Create a project first."); return; }
  const t = { id: S.nextTask++, project, title, status: "todo", pri: "med", due: iso(f.dataset.quick === "overview" ? TODAY() : addDays(TODAY(), 1)), who: 1, notes: "", doneAt: null };
  S.tasks.push(t); log(`added <b>${esc(title)}</b>`); commit(); toast("Task added.");
  const again = $(`[data-quick="${f.dataset.quick}"] input`, wsApp); if (again) again.focus();
});
/* drag & drop */
let dragId = null;
wsApp.addEventListener("dragstart", e => { const c = e.target.closest(".bcard-t"); if (!c) return; dragId = Number(c.dataset.id); c.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", String(dragId)); } catch (err) { /* ignore */ } });
wsApp.addEventListener("dragend", () => { dragId = null; $$(".dragging, .drop", wsApp).forEach(x => x.classList.remove("dragging", "drop")); });
wsApp.addEventListener("dragover", e => { const c = e.target.closest(".bcol"); if (!c || dragId == null) return; e.preventDefault(); $$(".bcol.drop", wsApp).forEach(x => x !== c && x.classList.remove("drop")); c.classList.add("drop"); });
wsApp.addEventListener("drop", e => {
  const c = e.target.closest(".bcol"); if (!c || dragId == null) return; e.preventDefault();
  const t = S.tasks.find(x => x.id === dragId), to = c.dataset.status;
  if (t && t.status !== to) { setStatus(t, to); log(`moved <b>${esc(t.title)}</b> to ${STATUSES.find(s => s.id === to).label}`); commit(); announce(`${t.title} moved to ${STATUSES.find(s => s.id === to).label}`); toast(`Moved to ${STATUSES.find(s => s.id === to).label}`); }
  dragId = null;
});
/* keyboard shortcuts inside the workspace */
document.addEventListener("keydown", e => {
  if (!ws.open || formDialog.open || infoDialog.open) return;
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
  if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "n" || e.key === "N") { e.preventDefault(); openTaskForm(); }
  if (e.key === "/") { e.preventDefault(); const s = $("#wsSearch"); if (s) s.focus(); }
});
ws.addEventListener("click", e => { if (e.target === ws) closeWorkspace(); });

/* =========================================================================
   MARKETING SITE
   ========================================================================= */
/* open workspace / info / plans */
document.addEventListener("click", e => {
  const o = e.target.closest("[data-open-ws]");
  if (o && !o.closest("#infoDialog")) { e.preventDefault(); if (infoDialog.open) infoDialog.close(); openWorkspace(o.dataset.openWs); return; }
  const i = e.target.closest("[data-info]");
  if (i) { e.preventDefault(); openInfo(i.dataset.info); return; }
  const p = e.target.closest("[data-plan]");
  if (p) { openInfo("plan", planInfo(p.dataset.plan)); return; }
});

/* header */
const header = $("#header"), nav = $("#nav"), burger = $("#hamburger");
const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 8);
window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
function setMenu(open) { nav.classList.toggle("open", open); burger.setAttribute("aria-expanded", String(open)); burger.setAttribute("aria-label", open ? "Close menu" : "Open menu"); burger.innerHTML = icon(open ? "close" : "menu"); }
burger.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.addEventListener("click", e => { if (e.target.closest("a, button")) setMenu(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("open")) { setMenu(false); burger.focus(); } });

/* announcement */
const announceEl = $("#announce");
try { if (sessionStorage.getItem("fs.announce") === "0") announceEl.hidden = true; } catch (e) { /* ignore */ }
$("#announceClose").addEventListener("click", () => { announceEl.hidden = true; try { sessionStorage.setItem("fs.announce", "0"); } catch (e) { /* ignore */ } });

/* tabs (product tour) */
(() => {
  const tabs = $$(".tour .tab"), panels = $$(".tour-panel");
  function activate(tab, focus) {
    tabs.forEach(t => { const on = t === tab; t.classList.toggle("on", on); t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
    panels.forEach(p => { const on = p.id === tab.getAttribute("aria-controls"); p.hidden = !on; p.classList.toggle("on", on); });
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => activate(t));
    t.addEventListener("keydown", e => {
      if (e.key === "ArrowRight") { e.preventDefault(); activate(tabs[(i + 1) % tabs.length], true); }
      if (e.key === "ArrowLeft") { e.preventDefault(); activate(tabs[(i - 1 + tabs.length) % tabs.length], true); }
      if (e.key === "Home") { e.preventDefault(); activate(tabs[0], true); }
      if (e.key === "End") { e.preventDefault(); activate(tabs[tabs.length - 1], true); }
    });
  });
})();

/* solutions */
(() => {
  const panel = $("#solPanel"), tabs = $$(".sol-tab");
  function render(key) {
    const s = SOLUTIONS[key], tpl = TEMPLATES[s.tpl];
    panel.innerHTML = `
      <div class="sol-copy">
        <span class="sol-ic">${icon(s.icon)}</span>
        <h3>${esc(s.head)}</h3>
        <p>${esc(s.body)}</p>
        <ul class="ticks">${s.points.map(p => `<li>${icon("check")} ${esc(p)}</li>`).join("")}</ul>
      </div>
      <div class="sol-card">
        <p class="eyebrow">Recommended starter</p>
        <h4>${icon(tpl.icon)} ${esc(tpl.name)}</h4>
        <p>${esc(tpl.desc)}</p>
        <ol class="sol-tasks">${tpl.tasks.slice(0, 5).map(t => `<li>${esc(t[0])}</li>`).join("")}<li class="more">+ ${tpl.tasks.length - 5} more tasks</li></ol>
        <button class="btn btn-dark" data-template="${s.tpl}">Add to the demo workspace ${icon("arrow-up-right")}</button>
      </div>`;
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => { tabs.forEach(x => { x.classList.toggle("on", x === t); x.setAttribute("aria-selected", x === t); }); render(t.dataset.sol); });
    t.addEventListener("keydown", e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const n = tabs[(i + (e.key === "ArrowDown" ? 1 : -1) + tabs.length) % tabs.length]; n.focus(); n.click(); } });
  });
  render("studio");
})();

/* templates grid */
(() => {
  const grid = $("#tplGrid");
  grid.innerHTML = Object.entries(TEMPLATES).map(([k, t]) => `
    <article class="tpl">
      <div class="tpl-top"><span class="tpl-ic d-${t.color}-bg">${icon(t.icon)}</span><span class="chip">${t.tasks.length} tasks</span></div>
      <h3>${esc(t.name)}</h3>
      <p>${esc(t.desc)}</p>
      <ul>${t.tasks.slice(0, 3).map(x => `<li>${esc(x[0])}</li>`).join("")}</ul>
      <button class="btn btn-outline btn-sm" data-template="${k}">Use this template ${icon("arrow-up-right")}</button>
    </article>`).join("");
})();
document.addEventListener("click", e => {
  const b = e.target.closest("[data-template]");
  if (!b) return;
  const r = addTemplate(b.dataset.template);
  if (!r) return;
  ui.filter = { scope: "all", project: r.p.id, who: "all", sort: "due" };
  openWorkspace("tasks");
  toast(r.created ? `${r.p.name} added with ${projTasks(r.p.id).length} tasks.` : `${r.p.name} is already in your workspace.`);
});

/* pricing */
(() => {
  const PRICES = { USD: { sym: "$", studio: [12, 10], collective: [24, 19] }, NGN: { sym: "₦", studio: [17500, 14000], collective: [35000, 28000] }, GBP: { sym: "£", studio: [10, 8], collective: [19, 15] }, EUR: { sym: "€", studio: [11, 9], collective: [22, 18] } };
  let billing = "monthly";
  const cur = $("#currency");
  function render() {
    const c = PRICES[cur.value], i = billing === "annual" ? 1 : 0;
    const fmt = n => c.sym + n.toLocaleString("en");
    $('[data-price="studio"]').textContent = fmt(c.studio[i]);
    $('[data-price="collective"]').textContent = fmt(c.collective[i]);
    $$("[data-per]").forEach(el => (el.textContent = billing === "annual" ? "per member / month, billed yearly" : "per member / month"));
    $("#priceNote").textContent = `Illustrative prices shown per member per month, billed ${billing === "annual" ? "annually (20% saving)" : "monthly"}. Not a real offer.`;
  }
  $$(".seg button").forEach(b => b.addEventListener("click", () => { billing = b.dataset.billing; $$(".seg button").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); render(); }));
  cur.addEventListener("change", render);
  render();
})();

/* FAQ — one open at a time */
$$(".faq-list details").forEach(d => d.addEventListener("toggle", () => { if (d.open) $$(".faq-list details").forEach(o => { if (o !== d) o.open = false; }); }));

/* newsletter */
$("#newsForm").addEventListener("submit", e => {
  e.preventDefault();
  const input = $("#newsEmail"), msg = $("#newsMsg"), ok = /^\S+@\S+\.\S+$/.test(input.value.trim());
  msg.textContent = ok ? "Thanks — you're on the list! (Demo only: nothing was sent or stored.)" : "Please enter a valid email address.";
  msg.className = "news-msg " + (ok ? "ok" : "err");
  input.setAttribute("aria-invalid", String(!ok));
  if (ok) input.value = "";
});

/* reveal on scroll + active nav link */
(() => {
  const targets = $$(".problem-card, .bcard, .step, .int, .sec-grid article, .voice, .plan, .post, .tpl, .band-grid > div");
  if (!("IntersectionObserver" in window) || reduceMotion) return;
  targets.forEach((el, i) => { el.classList.add("reveal"); el.style.transitionDelay = (i % 4) * 70 + "ms"; });
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  targets.forEach(el => io.observe(el));
  const links = $$('.nav a[href^="#"]'), map = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));
  const so = new IntersectionObserver(es => es.forEach(en => { const a = map.get(en.target.id); if (a && en.isIntersecting) { links.forEach(l => l.classList.remove("on")); a.classList.add("on"); } }), { rootMargin: "-45% 0px -50% 0px" });
  map.forEach((_, id) => { const s = document.getElementById(id); if (s) so.observe(s); });
})();

})();
