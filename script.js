/* ============================================================
   n8n RAG Workflow Demo — Simulation Script
   ============================================================ */

'use strict';

// ── Mock Policy Knowledge Base ────────────────────────────────
const POLICY_KB = [
  {
    topic: 'Annual Leave',
    keywords: ['annual leave', 'vacation', 'paid leave', 'holiday', 'days off', 'pto', 'time off', 'leave balance', 'leave entitlement', 'leave days', 'annual', 'leave', 'entitled', 'entitlement', 'carried forward', 'carry forward', 'leave policy'],
    snippet: 'Employees are entitled to 20 days of paid annual leave per calendar year. Leave accrues monthly and unused days (up to 10) may be carried forward to the next year. Leave requests must be submitted at least 3 days in advance via the HR portal.'
  },
  {
    topic: 'Remote Work Policy',
    keywords: ['remote', 'work from home', 'wfh', 'hybrid', 'telecommute', 'home office', 'flexible work', 'work remotely', 'remote work', 'working from home', 'work at home', 'remote policy', 'home working'],
    snippet: 'Employees may work remotely up to 3 days per week, subject to manager approval. A stable internet connection of at least 20 Mbps and a dedicated workspace are required. Remote work requests should be submitted weekly by Friday for the following week.'
  },
  {
    topic: 'Expense Reimbursement',
    keywords: ['expense', 'reimbursement', 'reimburse', 'travel', 'receipt', 'claim', 'business expense', 'out of pocket', 'spend', 'expenses', 'reimbursed', 'claiming', 'travel expense', 'expense policy', 'money back', 'refund'],
    snippet: 'Business expenses up to $500 per transaction may be reimbursed with original receipts submitted within 30 days. Expenses over $500 require pre-approval from a department head. Claims are processed within 10 business days of submission via the expense portal.'
  },
  {
    topic: 'Notice Period',
    keywords: ['notice period', 'resignation', 'quit', 'leaving', 'two weeks', 'last day', 'serving notice', 'terminate employment', 'exit', 'notice', 'resign', 'quitting', 'leave the company', 'hand in notice', 'notice required', 'how long notice'],
    snippet: 'The standard notice period for all employees below senior level is 30 days. Senior and above roles require 60 days notice. Notice periods may be waived by mutual agreement in writing. Please notify your manager and HR simultaneously when resigning.'
  },
  {
    topic: 'Code of Conduct',
    keywords: ['code of conduct', 'conduct', 'harassment', 'discrimination', 'workplace behavior', 'ethics', 'misconduct', 'respect', 'bullying', 'inappropriate', 'complaint', 'report harassment', 'hostile', 'behavior policy', 'workplace'],
    snippet: 'All employees must maintain professional conduct at all times. Harassment, discrimination, or bullying of any kind is strictly prohibited and may result in immediate termination. Incidents should be reported to HR confidentially within 48 hours of occurrence.'
  },
  {
    topic: 'Data Privacy',
    keywords: ['data privacy', 'gdpr', 'personal data', 'confidential', 'data protection', 'information security', 'sensitive data', 'privacy', 'data handling', 'data breach', 'encryption', 'confidentiality', 'data security', 'sharing data'],
    snippet: 'Employee and customer data must be handled per GDPR guidelines. Personal data should not be shared outside authorized channels. All laptops must use full-disk encryption. Data breaches must be reported to the IT security team within 2 hours of detection.'
  },
  {
    topic: 'Working Hours',
    keywords: ['working hours', 'office hours', 'overtime', 'shift', 'core hours', 'flexible hours', 'start time', 'end time', 'schedule', 'flexitime', 'hours', 'work hours', 'start work', 'finish work', 'what time', 'when do', 'work schedule', 'flexible timing'],
    snippet: 'Standard working hours are 9:00 AM – 6:00 PM, Monday to Friday, with a 1-hour unpaid lunch break. Flexible start times (8–10 AM) are permitted with manager approval. Overtime beyond 45 hours/week must be approved and is compensated at 1.5× the hourly rate.'
  },
  {
    topic: 'Sick Leave',
    keywords: ['sick', 'sick leave', 'medical leave', 'ill', 'unwell', 'doctor', 'medical certificate', 'health', 'sick day', 'illness', 'sick days', 'feeling sick', 'not well', 'medical', 'hospital', 'sick policy'],
    snippet: 'Employees are entitled to 12 days of paid sick leave per year. A medical certificate is required for absences of 3 or more consecutive days. Sick leave does not carry forward. Long-term illness may be covered under the company medical assistance program after 12 continuous sick days.'
  }
];

// ── Layout Constants ──────────────────────────────────────────
const NODE_W   = 180;
const NODE_H   = 62;
const COL_SPAN = 240;  // horizontal distance between left-col x and right-col x
const ROW_SPAN = 130;  // vertical distance between rows

// Returns the top-left origin so the 2-col × 3-row grid is centred in the canvas
function getLayoutOrigin() {
  const canvasW = canvas.offsetWidth  || 500;
  const canvasH = canvas.offsetHeight || 520;
  const contentW = COL_SPAN + NODE_W;        // 420
  const contentH = ROW_SPAN * 2 + NODE_H;    // 322
  return {
    x: Math.max(16, Math.floor((canvasW - contentW) / 2)),
    y: Math.max(16, Math.floor((canvasH - contentH) / 2))
  };
}

// Absolute pixel position of node i, recalculated each time
function getNodePosition(i) {
  const { x: ox, y: oy } = getLayoutOrigin();
  const n = NODES[i];
  return { x: ox + n.col * COL_SPAN, y: oy + n.row * ROW_SPAN };
}

// ── Node Definitions ──────────────────────────────────────────
// col: 0 = left column, 1 = right column
// row: 0 = top, 1 = middle, 2 = bottom
const NODES = [
  {
    id: 'email-trigger',
    title: 'Email Trigger',
    subtitle: 'Watches inbox for queries',
    icon: '✉',
    colorClass: 'node-red',
    tooltip: 'n8n Gmail Trigger node — polls the HR mailbox every 60 seconds using OAuth2. Filters for unread emails with specific subject tags.',
    tooltipBelow: true,
    col: 0, row: 0
  },
  {
    id: 'router',
    title: 'Router / Switch',
    subtitle: 'Checks if HR policy query',
    icon: '⇄',
    colorClass: 'node-blue',
    tooltip: 'n8n IF / Switch node — uses a simple classifier prompt to decide if the email is an HR policy question. Non-policy emails are routed to a human review queue.',
    col: 0, row: 1
  },
  {
    id: 'pinecone',
    title: 'Pinecone Search',
    subtitle: 'Vector similarity search',
    icon: '⬡',
    colorClass: 'node-purple',
    tooltip: 'n8n HTTP Request node calling Pinecone REST API — embeds the query with text-embedding-ada-002, queries the HR policy namespace, and returns the top-3 most relevant chunks.',
    col: 0, row: 2
  },
  {
    id: 'openai',
    title: 'OpenAI GPT-4',
    subtitle: 'Generates policy answer',
    icon: '◈',
    colorClass: 'node-teal',
    tooltip: 'n8n OpenAI node — sends a structured prompt with the retrieved context + original question to GPT-4. Temperature set to 0.3 for factual, consistent answers.',
    col: 1, row: 2
  },
  {
    id: 'compose',
    title: 'Compose Reply',
    subtitle: 'Formats the email body',
    icon: '▤',
    colorClass: 'node-blue',
    tooltip: 'n8n Code node — wraps the AI response in a professional email template, adds a disclaimer, and structures the HTML body for the outgoing message.',
    col: 1, row: 1
  },
  {
    id: 'send-email',
    title: 'Send Email',
    subtitle: 'Delivers reply via Gmail',
    icon: '⚡',
    colorClass: 'node-red',
    tooltip: 'n8n Gmail Send node — delivers the composed reply to the original sender. Attaches the relevant policy PDF section as a reference document.',
    tooltipBelow: true,
    col: 1, row: 0
  }
];

// Connector pairs [fromIndex, toIndex]
const CONNECTIONS = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5]
];

// Log messages per step (index = node index)
const STEP_LOGS = [
  [
    ['info', 'Gmail Trigger: Polling inbox...'],
    ['info', 'New email detected from employee@company.com'],
    ['dim',  'Subject: "Question about company policy"'],
    ['info', 'Email Trigger: Execution started ▶']
  ],
  [
    ['info', 'Router: Analysing email content...'],
    ['warn', 'Classifier: Checking for policy intent...'],
    ['info', 'Intent detected: HR_POLICY_QUERY ✓'],
    ['info', 'Router: Routing to RAG pipeline →']
  ],
  [
    ['info', 'Pinecone: Generating query embedding...'],
    ['dim',  'Model: text-embedding-ada-002'],
    ['info', 'Querying namespace: hr-policies'],
    ['info', 'Pinecone: Context retrieved (score 0.91) ✓']
  ],
  [
    ['info', 'OpenAI: Preparing prompt with context...'],
    ['dim',  'Model: gpt-4 | Temp: 0.3 | Max tokens: 512'],
    ['info', 'OpenAI: Generating answer...'],
    ['info', 'OpenAI: Response complete ✓']
  ],
  [
    ['info', 'Compose: Building email template...'],
    ['dim',  'Adding policy disclaimer footer'],
    ['info', 'Email body composed ✓']
  ],
  [
    ['info', 'Gmail Send: Authenticating via OAuth2...'],
    ['info', 'Sending reply to employee@company.com'],
    ['info', 'Email delivered successfully ✓'],
    ['warn', 'Workflow execution complete in 3.2s ✓']
  ]
];

// ── State ─────────────────────────────────────────────────────
let currentStep    = -1;
let isRunning      = false;
let autoPlayTimer  = null;
let matchedSnippet = null;
let userQuery      = '';
let detailCards    = [];

// ── DOM Refs ──────────────────────────────────────────────────
const canvas         = document.getElementById('canvas');
const svgEl          = document.getElementById('connectors-svg');
const nodesContainer = document.getElementById('nodes-container');
const logBody        = document.getElementById('log-body');
const logIndicator   = document.getElementById('log-indicator');
const resultPanel    = document.getElementById('result-panel');
const resultBody     = document.getElementById('result-body');
const emailQuery     = document.getElementById('email-query');
const btnStart       = document.getElementById('btn-start');
const btnPrev        = document.getElementById('btn-prev');
const btnNext        = document.getElementById('btn-next');
const btnReset       = document.getElementById('btn-reset');

// ── Render Nodes ──────────────────────────────────────────────
function renderNodes() {
  nodesContainer.innerHTML = '';
  NODES.forEach((node, i) => {
    const pos = getNodePosition(i);
    const el = document.createElement('div');
    el.className = `n8n-node ${node.colorClass}${node.tooltipBelow ? ' tooltip-below' : ''}`;
    el.id = `node-${node.id}`;
    el.style.left = `${pos.x}px`;
    el.style.top  = `${pos.y}px`;
    el.setAttribute('data-index', i);
    el.innerHTML = `
      <div class="node-icon-strip">${node.icon}</div>
      <div class="node-content">
        <div class="node-title">${node.title}</div>
        <div class="node-subtitle">${node.subtitle}</div>
      </div>
      <div class="node-status-badge">✓</div>
      <div class="node-tooltip">${node.tooltip}</div>
    `;
    nodesContainer.appendChild(el);
  });
}

// ── Render SVG Connectors ─────────────────────────────────────
function getNodeCenter(index) {
  const pos = getNodePosition(index);
  return {
    x: pos.x + NODE_W / 2,
    y: pos.y + NODE_H / 2
  };
}

function renderConnectors() {
  svgEl.innerHTML = '';
  CONNECTIONS.forEach(([fromIdx, toIdx], ci) => {
    const from = getNodeCenter(fromIdx);
    const to   = getNodeCenter(toIdx);

    // Cubic bezier control points
    const midY = (from.y + to.y) / 2;
    const d = `M ${from.x} ${from.y} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y}`;

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('class', 'connector-path');
    path.id = `conn-${ci}`;
    svgEl.appendChild(path);
  });
}

// ── Animate Packet Along Path ─────────────────────────────────
function animatePacket(connectionIndex, callback) {
  const path = document.getElementById(`conn-${connectionIndex}`);
  if (!path) { if (callback) callback(); return; }

  path.classList.add('active');

  const totalLen = path.getTotalLength();
  const circle   = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circle.classList.add('packet-circle');
  svgEl.appendChild(circle);

  let start = null;
  const duration = 600; // ms

  function step(timestamp) {
    if (!start) start = timestamp;
    const elapsed  = timestamp - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased    = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    const pt       = path.getPointAtLength(eased * totalLen);
    circle.setAttribute('cx', pt.x);
    circle.setAttribute('cy', pt.y);

    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      svgEl.removeChild(circle);
      if (callback) callback();
    }
  }
  requestAnimationFrame(step);
}

// ── Policy Matching ───────────────────────────────────────────
// Words too common to signal intent
const STOP_WORDS = new Set([
  'how','what','when','where','why','who','which','is','are','do','does',
  'can','will','the','a','an','of','in','to','for','on','at','by','with',
  'about','if','it','was','were','be','have','has','get','many','much',
  'our','your','this','that','we','you','they','i','my','me','and','or',
  'but','not','need','want','know','tell','long','should','would','could'
]);

function matchQueryToPolicy(query) {
  if (!query || !query.trim()) return null;
  // Normalise: lowercase, strip punctuation
  const q = query.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');

  // Meaningful words from the user query
  const qWords = new Set(
    q.split(/\s+/).filter(w => w.length > 2 && !STOP_WORDS.has(w))
  );

  let bestEntry = null;
  let bestScore = 0;

  POLICY_KB.forEach(entry => {
    let score = 0;

    entry.keywords.forEach(kw => {
      if (q.includes(kw)) {
        // Exact phrase match — reward by phrase length so multi-word phrases beat single words
        score += kw.split(/\s+/).length * 4;
      } else {
        // Word-level match — each keyword word that appears in the query adds 1 point
        kw.split(/\s+/).forEach(kwWord => {
          if (kwWord.length > 2 && qWords.has(kwWord)) score += 1;
        });
      }
    });

    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  });

  return bestScore > 0 ? bestEntry : null;
}

// ── Reply Generation ──────────────────────────────────────────
function generateReplyText(query, entry) {
  if (!entry) {
    return `Hi,\n\nThank you for reaching out to HR.\n\nI wasn't able to find a specific policy entry matching your question. I've flagged your query for a member of the HR team, who will follow up with you within 1 business day.\n\nBest regards,\nHR Policy Assistant (Automated)`;
  }
  return `Hi,\n\nThank you for your question about our ${entry.topic} policy.\n\n${entry.snippet}\n\nIf you have further questions or need clarification, please don't hesitate to reply to this email or reach out directly to the HR team.\n\nBest regards,\nHR Policy Assistant (Automated)`;
}

// ── Execution Log ─────────────────────────────────────────────
function clearLog() {
  logBody.innerHTML = '<div class="log-idle">Waiting for execution to start…</div>';
}

function updateLog(message, type = '') {
  // Remove idle message on first real log
  const idle = logBody.querySelector('.log-idle');
  if (idle) idle.remove();

  const now  = new Date();
  const ts   = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}.${String(now.getMilliseconds()).padStart(3,'0')}`;

  const line = document.createElement('div');
  line.className = 'log-line';
  line.innerHTML = `<span class="log-ts">${ts}</span><span class="log-msg ${type}">${escapeHtml(message)}</span>`;
  logBody.appendChild(line);
  logBody.scrollTop = logBody.scrollHeight;
}

function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ── Remove Detail Cards ───────────────────────────────────────
function removeAllDetailCards() {
  detailCards.forEach(el => el.remove());
  detailCards = [];
}

// ── Show Detail Card ──────────────────────────────────────────
const CARD_W   = 224;
const CARD_GAP = 14;

function cardPosition(nodeIndex) {
  const pos  = getNodePosition(nodeIndex);
  const node = NODES[nodeIndex];
  // Left column (stages 1-3): card to the LEFT — canvas is overflow:visible so no clipping
  // Right column (stages 4-6): card to the RIGHT
  if (node.col === 0) {
    return { left: pos.x - CARD_W - CARD_GAP, top: pos.y };
  }
  return { left: pos.x + NODE_W + CARD_GAP, top: pos.y };
}

function showDetailCard(nodeIndex, type, content) {
  const { left, top } = cardPosition(nodeIndex);

  const card = document.createElement('div');
  card.className = `node-detail-card card-${type}`;
  card.style.left  = `${left}px`;
  card.style.top   = `${top}px`;
  card.style.width = `${CARD_W}px`;
  card.innerHTML = `
    <div class="card-label">${type === 'context' ? '⬡ Context Retrieved' : type === 'reply' ? '◈ Generated Reply' : '✉ Sent'}</div>
    <div class="card-text">${escapeHtml(content)}</div>
  `;
  nodesContainer.appendChild(card);
  detailCards.push(card);
}

// ── Typewriter Effect ─────────────────────────────────────────
function typewriterEffect(nodeIndex, text, doneCallback) {
  const { left, top } = cardPosition(nodeIndex);

  const card = document.createElement('div');
  card.className = 'node-detail-card card-reply';
  card.style.left  = `${left}px`;
  card.style.top   = `${top}px`;
  card.style.width = `${CARD_W}px`;
  card.innerHTML = `
    <div class="card-label">◈ Generating Answer…</div>
    <div class="card-text typewriter-cursor" id="typewriter-target"></div>
  `;
  nodesContainer.appendChild(card);
  detailCards.push(card);

  const target = card.querySelector('#typewriter-target');
  // Shorten for display
  const display = text.length > 200 ? text.substring(0, 200) + '…' : text;
  let i = 0;

  function type() {
    if (i < display.length) {
      target.textContent += display[i];
      i++;
      setTimeout(type, 18);
    } else {
      target.classList.remove('typewriter-cursor');
      card.querySelector('.card-label').textContent = '◈ Answer Ready';
      if (doneCallback) doneCallback();
    }
  }
  type();
}

// ── Activate Node ─────────────────────────────────────────────
function setNodeState(index, state) {
  const el = document.querySelector(`[data-index="${index}"]`);
  if (!el) return;
  el.classList.remove('state-active', 'state-done');
  if (state) el.classList.add(`state-${state}`);
}

// ── Mark Connector Done ───────────────────────────────────────
function setConnectorDone(connIndex) {
  const path = document.getElementById(`conn-${connIndex}`);
  if (path) { path.classList.remove('active'); path.classList.add('done'); }
}

// ── Run a Single Step ─────────────────────────────────────────
function runStep(stepIndex, callback) {
  if (stepIndex < 0 || stepIndex >= NODES.length) {
    if (callback) callback();
    return;
  }

  // Mark previous node as done
  if (stepIndex > 0) {
    setNodeState(stepIndex - 1, 'done');
    setConnectorDone(stepIndex - 1);
  }

  // Activate current node
  setNodeState(stepIndex, 'active');

  // Log lines for this step
  (STEP_LOGS[stepIndex] || []).forEach(([type, msg]) => updateLog(msg, type));

  // Special handling per node
  if (stepIndex === 2) {
    // Pinecone — show context card
    setTimeout(() => {
      const entry = matchQueryToPolicy(userQuery);
      matchedSnippet = entry;
      const text = entry
        ? `Topic: ${entry.topic}\n\n"${entry.snippet.substring(0, 120)}…"`
        : 'No exact match. Returning low-confidence result.';
      showDetailCard(2, 'context', text);
      if (callback) callback();
    }, 900);
    return;
  }

  if (stepIndex === 3) {
    // OpenAI — typewriter
    const reply = generateReplyText(userQuery, matchedSnippet);
    typewriterEffect(3, reply, () => {
      if (callback) callback();
    });
    return;
  }

  if (stepIndex === 5) {
    // Send Email — show final reply card + reveal result panel
    setNodeState(5, 'active');
    setTimeout(() => {
      setNodeState(5, 'done');
      const reply = generateReplyText(userQuery, matchedSnippet);
      resultBody.textContent = reply;
      resultPanel.hidden = false;
      resultPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      logIndicator.className = 'log-indicator done';
      updateLog('─────────────────────────────────', 'dim');
      updateLog('Workflow completed successfully.', 'info');
      if (callback) callback();
    }, 1000);
    return;
  }

  // Default — just wait then continue
  setTimeout(() => {
    if (callback) callback();
  }, 800);
}

// ── Auto-Play ─────────────────────────────────────────────────
function runFullAutoPlay() {
  if (isRunning) return;

  userQuery = emailQuery.value.trim();
  if (!userQuery) {
    emailQuery.focus();
    emailQuery.placeholder = '⚠ Please enter a policy question first!';
    setTimeout(() => {
      emailQuery.placeholder = 'Type your HR policy question here\ne.g. How many days of annual leave do I get?';
    }, 2500);
    return;
  }

  resetAll(false);
  isRunning = true;
  logIndicator.className = 'log-indicator running';
  btnStart.disabled = true;
  btnPrev.disabled  = false;
  btnNext.disabled  = false;

  // Animate connector then run next step in sequence
  function doStep(i) {
    if (!isRunning) return;
    currentStep = i;

    if (i > 0) {
      animatePacket(i - 1, () => {
        runStep(i, () => {
          if (i < NODES.length - 1 && isRunning) {
            autoPlayTimer = setTimeout(() => doStep(i + 1), 600);
          } else {
            isRunning = false;
            btnStart.disabled = false;
          }
        });
      });
    } else {
      runStep(i, () => {
        if (isRunning) {
          autoPlayTimer = setTimeout(() => doStep(i + 1), 600);
        }
      });
    }
  }

  doStep(0);
}

// ── Manual Step Navigation ────────────────────────────────────
function stepForward() {
  // Pause auto-play
  if (autoPlayTimer) { clearTimeout(autoPlayTimer); autoPlayTimer = null; }
  isRunning = false;
  btnStart.disabled = false;

  if (currentStep >= NODES.length - 1) return;

  userQuery = userQuery || emailQuery.value.trim();

  const next = currentStep + 1;
  if (next > 0) {
    animatePacket(next - 1, () => {
      runStep(next, () => {});
    });
  } else {
    runStep(next, () => {});
  }
  currentStep = next;
  logIndicator.className = 'log-indicator running';
}

function stepBackward() {
  if (autoPlayTimer) { clearTimeout(autoPlayTimer); autoPlayTimer = null; }
  isRunning = false;
  btnStart.disabled = false;

  if (currentStep <= 0) return;

  // Visual only: mark current node idle, step back
  setNodeState(currentStep, '');
  // Connector: remove active/done
  const connIdx = currentStep - 1;
  const path = document.getElementById(`conn-${connIdx}`);
  if (path) { path.classList.remove('active', 'done'); }

  currentStep -= 1;
  // Remove last-added detail cards
  if (detailCards.length) {
    const last = detailCards.pop();
    last.remove();
  }
}

// ── Reset ─────────────────────────────────────────────────────
function resetAll(clearQuery = true) {
  if (autoPlayTimer) { clearTimeout(autoPlayTimer); autoPlayTimer = null; }
  isRunning     = false;
  currentStep   = -1;
  matchedSnippet = null;

  // Clear node states
  document.querySelectorAll('.n8n-node').forEach(el => {
    el.classList.remove('state-active', 'state-done');
  });

  // Reset connectors
  document.querySelectorAll('.connector-path').forEach(p => {
    p.classList.remove('active', 'done');
  });

  // Remove detail cards
  removeAllDetailCards();

  // Clear log
  clearLog();
  logIndicator.className = 'log-indicator';

  // Hide result
  resultPanel.hidden = true;
  resultBody.textContent = '';

  // Buttons
  btnStart.disabled = false;
  btnPrev.disabled  = true;
  btnNext.disabled  = true;

  if (clearQuery) emailQuery.value = '';
}

// ── Sample Messages ───────────────────────────────────────────
const SAMPLE_MESSAGES = [
  {
    label: 'Annual Leave',
    icon: '📅',
    preview: 'How many paid leave days per year…',
    text:
`Hi HR team,

I would like to understand our annual leave entitlement. How many days of paid annual leave am I entitled to per year? Can I carry forward any unused leave days to the following year, and if so, is there a cap?

Also, what is the process for submitting a leave request — do I go through the HR portal or notify my manager directly?

Thanks,
Employee`
  },
  {
    label: 'Remote Work',
    icon: '🏠',
    preview: 'How many WFH days per week allowed…',
    text:
`Hello,

I wanted to check the remote work policy. How many days per week am I allowed to work from home? Is manager approval required in advance, or is it a standing arrangement?

Are there any equipment or connectivity requirements I need to meet for a home office setup?

Best regards`
  },
  {
    label: 'Expense Claim',
    icon: '💳',
    preview: 'Reimbursement process for travel…',
    text:
`Hi,

I attended an out-of-town client meeting last week and paid for travel and meals out of my own pocket. I'd like to claim reimbursement.

What is the expense reimbursement process? Are there spending limits per transaction, and do I need pre-approval for any amounts? How long does it take for claims to be processed?

Thanks`
  },
  {
    label: 'Resignation Notice',
    icon: '📋',
    preview: 'Notice period when resigning…',
    text:
`Hello HR,

I have a question about the resignation and notice period policy. If I decide to leave the company, how much notice do I need to give? Is the notice period the same for all roles, or does it differ for senior positions?

Can the notice period be shortened by mutual agreement, and who should I inform first — my manager or HR?

Regards`
  }
];

// ── Sample Messages Card ──────────────────────────────────────
function initSamplesCard() {
  const btnSamples  = document.getElementById('btn-samples');
  const samplesCard = document.getElementById('samples-card');
  const samplesGrid = document.getElementById('samples-grid');
  const samplesClose = document.getElementById('samples-close');

  // Build grid items
  SAMPLE_MESSAGES.forEach(msg => {
    const item = document.createElement('button');
    item.className = 'sample-item';
    item.type = 'button';
    item.innerHTML = `
      <div class="sample-item-top">
        <span class="sample-icon">${msg.icon}</span>
        <span class="sample-label">${msg.label}</span>
      </div>
      <div class="sample-preview">${escapeHtml(msg.preview)}</div>
      <div class="sample-use">↗ Use this message</div>
    `;
    item.addEventListener('click', () => {
      emailQuery.value = msg.text;
      btnPrev.disabled = false;
      btnNext.disabled = false;
      samplesCard.hidden = true;
      btnSamples.classList.remove('active');
      emailQuery.focus();
      // Scroll textarea into view on mobile
      emailQuery.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    samplesGrid.appendChild(item);
  });

  // Toggle card
  btnSamples.addEventListener('click', () => {
    const isHidden = samplesCard.hidden;
    samplesCard.hidden = !isHidden;
    btnSamples.classList.toggle('active', isHidden);
  });

  // Close button
  samplesClose.addEventListener('click', () => {
    samplesCard.hidden = true;
    btnSamples.classList.remove('active');
  });
}

// ── Button Wiring ─────────────────────────────────────────────
btnStart.addEventListener('click', runFullAutoPlay);
btnNext.addEventListener('click',  stepForward);
btnPrev.addEventListener('click',  stepBackward);
btnReset.addEventListener('click', () => resetAll(true));

// Enable Prev/Next as soon as user types
emailQuery.addEventListener('input', () => {
  btnPrev.disabled = false;
  btnNext.disabled = false;
});

// Allow Enter in textarea to NOT submit but just add newline (default)
emailQuery.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.ctrlKey) {
    e.preventDefault();
    runFullAutoPlay();
  }
});

// ── Resize: re-centre nodes + connectors when canvas size changes ─
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    renderNodes();
    renderConnectors();
  }, 150);
});

// ── Init ──────────────────────────────────────────────────────
(function init() {
  renderNodes();
  renderConnectors();
  initSamplesCard();

  // Pre-fill with a sample question
  emailQuery.value = 'How many days of annual leave am I entitled to per year?';
  btnPrev.disabled = false;
  btnNext.disabled = false;
})();
