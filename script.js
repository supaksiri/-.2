// ====================================================
// script.js — ภารกิจพิชิตคำถูก–คำผิด ม.2
// ====================================================

// ===== STATE =====
let state = {
  student: null,
  currentBase: 0,
  currentQIndex: 0,
  hearts: 3,
  baseScores: [0, 0, 0, 0, 0],
  baseCompleted: [false, false, false, false, false],
  hintUsed: false,
  answered: false,
  quizQuestions: []
};

// ===== UTILS =====
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  window.scrollTo(0, 0);
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function getLevel(score) {
  if (score >= 45) return { label: "ดีมาก ⭐⭐⭐", cls: "level-excellent", lv: "lv-excellent" };
  if (score >= 38) return { label: "ดี ⭐⭐", cls: "level-good", lv: "lv-good" };
  if (score >= 30) return { label: "พอใช้ ⭐", cls: "level-fair", lv: "lv-fair" };
  return { label: "ควรพัฒนาเพิ่มเติม", cls: "level-poor", lv: "lv-poor" };
}

function getBaseLevel(score) {
  if (score >= 9) return "ดีมาก";
  if (score >= 7) return "ดี";
  if (score >= 5) return "พอใช้";
  return "ควรพัฒนา";
}

function formatDate(d) {
  const dt = d ? new Date(d) : new Date();
  return dt.toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' });
}

// ===== HOME & AUTH =====
function showTeacherLogin() {
  document.getElementById('teacher-pass').value = '';
  document.getElementById('teacher-pass-error').classList.add('hidden');
  document.getElementById('modal-teacher').classList.remove('hidden');
  setTimeout(() => document.getElementById('teacher-pass').focus(), 100);
}

function checkTeacherPass() {
  const pass = document.getElementById('teacher-pass').value;
  if (pass === '1234') {
    closeModal('modal-teacher');
    showTeacherDashboard();
  } else {
    document.getElementById('teacher-pass-error').classList.remove('hidden');
    document.getElementById('teacher-pass').classList.add('shake');
    setTimeout(() => document.getElementById('teacher-pass').classList.remove('shake'), 400);
  }
}

document.getElementById('teacher-pass').addEventListener('keydown', e => {
  if (e.key === 'Enter') checkTeacherPass();
});

function doLogin() {
  const name = document.getElementById('student-name').value.trim();
  const cls = document.getElementById('student-class').value.trim();
  const no = document.getElementById('student-no').value.trim();
  const err = document.getElementById('login-error');

  if (!name || !cls || !no) {
    err.classList.remove('hidden');
    return;
  }
  err.classList.add('hidden');

  state.student = { name, cls, no, date: new Date().toISOString() };
  state.baseScores = [0, 0, 0, 0, 0];
  state.baseCompleted = [false, false, false, false, false];

  showMapPage();
}

// ===== MAP PAGE =====
function showMapPage() {
  showPage('page-map');
  renderMap();
}

function renderMap() {
  // Student info bar
  document.getElementById('student-info-bar').innerHTML =
    `🧑‍🎓 ${state.student.name} | ${state.student.cls} เลขที่ ${state.student.no}`;

  // Total score
  const total = state.baseScores.reduce((a, b) => a + b, 0);
  const completed = state.baseCompleted.filter(Boolean).length;
  document.getElementById('map-total-score').textContent = `คะแนนรวม: ${total} / ${completed * 10} (ทำไปแล้ว ${completed}/5 ฐาน)`;
  document.getElementById('map-progress').style.width = `${(total / 50) * 100}%`;

  // Render base cards
  const grid = document.getElementById('bases-grid');
  grid.innerHTML = '';
  BASES.forEach((base, i) => {
    const done = state.baseCompleted[i];
    const locked = i > 0 && !state.baseCompleted[i - 1];
    const active = i > 0 ? state.baseCompleted[i - 1] && !done : !done;

    const card = document.createElement('div');
    card.className = `base-card${done ? ' completed' : ''}${locked ? ' locked' : ''}${active ? ' active-base' : ''}`;
    card.innerHTML = `
      <div class="base-icon">${base.icon}</div>
      <div class="base-info">
        <div class="base-num">ฐานที่ ${base.id}</div>
        <div class="base-name">${base.name}</div>
        <div class="base-desc">${base.desc}</div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:center;gap:6px">
        <div class="base-score-badge${done ? '' : ' pending'}">${done ? `${state.baseScores[i]}/10` : '—/10'}</div>
        ${done ? '<div class="base-medal">' + getMedal(state.baseScores[i]) + '</div>' : ''}
        ${locked ? '<div style="font-size:1.5rem">🔒</div>' : ''}
      </div>
    `;
    if (!locked) card.addEventListener('click', () => startBase(i));
    grid.appendChild(card);
  });

  // Show final button if all done
  const allDone = state.baseCompleted.every(Boolean);
  document.getElementById('map-complete-btn').classList.toggle('hidden', !allDone);
}

function getMedal(score) {
  if (score >= 9) return '🥇';
  if (score >= 7) return '🥈';
  if (score >= 5) return '🥉';
  return '📋';
}

// ===== QUIZ =====
function startBase(baseIdx) {
  state.currentBase = baseIdx;
  state.hearts = 3;
  state.currentQIndex = 0;
  state.baseScores[baseIdx] = 0;

  // Get questions for this base
  state.quizQuestions = QUESTIONS.filter(q => q.base === baseIdx + 1);

  showPage('page-quiz');
  renderQuestion();
}

function renderQuestion() {
  const q = state.quizQuestions[state.currentQIndex];
  const base = BASES[state.currentBase];
  const total = state.quizQuestions.length;

  // Header
  document.getElementById('quiz-base-label').textContent = base.shortName;
  renderHearts();

  // Progress
  const pct = ((state.currentQIndex) / total) * 100;
  document.getElementById('quiz-progress-text').textContent = `ข้อที่ ${state.currentQIndex + 1} / ${total}`;
  document.getElementById('quiz-progress-bar').style.width = `${pct}%`;

  // Question
  document.getElementById('question-text').textContent = q.question;

  // Choices
  const grid = document.getElementById('choices-grid');
  grid.innerHTML = '';
  const labels = ['ก', 'ข', 'ค', 'ง'];
  q.choices.forEach((choice, i) => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.innerHTML = `<div class="choice-label">${labels[i]}.</div>${choice}`;
    btn.addEventListener('click', () => selectAnswer(choice, btn));
    grid.appendChild(btn);
  });

  // Hint
  state.hintUsed = false;
  state.answered = false;
  document.getElementById('hint-btn').style.display = 'inline-flex';
  document.getElementById('hint-text').classList.add('hidden');
  document.getElementById('hint-text').textContent = '';

  // Feedback
  document.getElementById('answer-feedback').classList.add('hidden');
  document.getElementById('quiz-card').style.display = 'block';
}

function renderHearts() {
  const h = document.getElementById('hearts-display');
  let s = '';
  for (let i = 0; i < 3; i++) {
    s += i < state.hearts ? '❤️' : '🖤';
  }
  h.textContent = s;
}

function showHint() {
  const q = state.quizQuestions[state.currentQIndex];
  document.getElementById('hint-text').textContent = '💡 ' + q.hint;
  document.getElementById('hint-text').classList.remove('hidden');
  document.getElementById('hint-btn').style.display = 'none';
  state.hintUsed = true;
}

function selectAnswer(choice, btn) {
  if (state.answered) return;
  state.answered = true;

  const q = state.quizQuestions[state.currentQIndex];
  const correct = choice === q.answer;

  // Disable all choices
  document.querySelectorAll('.choice-btn').forEach(b => {
    b.disabled = true;
    if (b.textContent.includes(q.answer) || b.innerHTML.includes(q.answer)) {
      b.classList.add('correct');
    }
  });

  if (correct) {
    btn.classList.add('correct');
    state.baseScores[state.currentBase]++;
    showFeedback(true, q);
  } else {
    btn.classList.add('wrong');
    state.hearts--;
    renderHearts();
    showFeedback(false, q);

    if (state.hearts <= 0) {
      setTimeout(() => showGameOver(), 1500);
      return;
    }
  }

  // Show next button
  const nextBtn = document.getElementById('next-btn');
  const isLast = state.currentQIndex === state.quizQuestions.length - 1;
  nextBtn.textContent = isLast ? '🏁 ดูผลคะแนน' : 'ถัดไป →';
}

function showFeedback(correct, q) {
  const fb = document.getElementById('answer-feedback');
  fb.classList.remove('hidden');

  document.getElementById('feedback-icon').textContent = correct ? '🎉' : '😢';
  const ftEl = document.getElementById('feedback-text');
  ftEl.textContent = correct ? 'ถูกต้อง!' : 'ไม่ถูกต้อง';
  ftEl.className = `feedback-text ${correct ? 'correct' : 'wrong'}`;
  document.getElementById('explanation-text').textContent = '📖 ' + q.explanation;
}

function nextQuestion() {
  if (state.hearts <= 0) return;
  const isLast = state.currentQIndex === state.quizQuestions.length - 1;
  if (isLast) {
    showBaseResult();
    return;
  }
  state.currentQIndex++;
  renderQuestion();
}

// ===== GAME OVER =====
function showGameOver() {
  showPage('page-gameover');
  document.getElementById('gameover-base-name').textContent =
    `ฐานที่ ${state.currentBase + 1}: ${BASES[state.currentBase].name}`;
}

function retryCurrentBase() {
  startBase(state.currentBase);
}

function confirmLeaveQuiz() {
  if (confirm('ต้องการออกจากฐานนี้? คะแนนในฐานนี้จะหายไป')) {
    showMapPage();
  }
}

// ===== BASE RESULT =====
function showBaseResult() {
  const baseIdx = state.currentBase;
  const score = state.baseScores[baseIdx];
  const base = BASES[baseIdx];
  state.baseCompleted[baseIdx] = true;

  // Save to localStorage
  saveStudentData();

  showPage('page-base-result');

  const medal = getMedal(score);
  const lvl = getBaseLevel(score);
  let msg = '';
  if (score >= 9) msg = 'ยอดเยี่ยม! คุณเก่งมาก 🎊';
  else if (score >= 7) msg = 'ทำได้ดีมาก! ฝึกต่อไปนะ';
  else if (score >= 5) msg = 'พอใช้ได้ ลองฝึกเพิ่มเติมอีกสักนิด';
  else msg = base.weakAdvice;

  const isLast = baseIdx === 4;
  const nextBtn = isLast
    ? `<button class="btn btn-gold btn-xl" onclick="showFinalResult()">🏆 ดูผลสรุปรวม</button>`
    : `<button class="btn btn-primary btn-xl" onclick="goNextBase()">➡️ ไปฐานถัดไป</button>`;

  document.getElementById('base-result-content').innerHTML = `
    <div class="result-medal coin-pop">${medal}</div>
    <div class="result-title">ฐานที่ ${base.id} ผ่านแล้ว!</div>
    <div class="result-score">${score}<span>/10 คะแนน</span></div>
    <div style="font-size:1.1rem;font-weight:700;margin-bottom:8px;color:var(--purple)">${lvl}</div>
    <div class="result-msg">${msg}</div>
    <div class="result-skill-tags"><span class="skill-tag">${base.name}</span></div>
    <div class="result-actions">
      ${nextBtn}
      <button class="btn btn-ghost" style="color:var(--text);border-color:var(--border);background:var(--bg)" onclick="showMapPage()">📍 กลับแผนที่</button>
    </div>
  `;
}

function goNextBase() {
  if (state.currentBase < 4) startBase(state.currentBase + 1);
  else showFinalResult();
}

// ===== FINAL RESULT =====
function showFinalResult() {
  const total = state.baseScores.reduce((a, b) => a + b, 0);
  const pct = Math.round((total / 50) * 100);
  const lv = getLevel(total);
  const student = state.student;

  showPage('page-final');

  // Student info
  document.getElementById('report-student').innerHTML = `
    <div class="report-student-row"><span>ชื่อ–สกุล</span><strong>${student.name}</strong></div>
    <div class="report-student-row"><span>ชั้น</span><strong>${student.cls}</strong></div>
    <div class="report-student-row"><span>เลขที่</span><strong>${student.no}</strong></div>
    <div class="report-student-row"><span>วันที่ทำ</span><strong>${formatDate(student.date)}</strong></div>
  `;

  // Scores
  let scoresHtml = '';
  BASES.forEach((base, i) => {
    const s = state.baseScores[i];
    const pct = (s / 10) * 100;
    scoresHtml += `
      <div class="score-row">
        <div class="score-row-label">${base.icon} ${base.name}</div>
        <div class="score-bar-mini"><div class="score-bar-fill" style="width:${pct}%"></div></div>
        <div class="score-row-val">${s}/10</div>
      </div>
    `;
  });
  scoresHtml += `
    <div class="score-total-row">
      <div class="label">คะแนนรวม</div>
      <div class="value">${total}/50 (${pct}%)</div>
    </div>
  `;
  document.getElementById('report-scores').innerHTML = scoresHtml;

  // Level
  const medals = state.baseScores.map(s => getMedal(s)).join(' ');
  document.getElementById('report-level').innerHTML = `
    <div class="level-badge ${lv.cls}">${lv.label}</div>
    <div class="report-medals" style="margin-top:12px">${medals}</div>
  `;

  // Advice
  let adviceHtml = '<h4>📊 ผลการวิเคราะห์</h4>';
  let strengths = [];
  let weaknesses = [];
  BASES.forEach((base, i) => {
    const s = state.baseScores[i];
    if (s >= 8) strengths.push(base.name);
    else if (s < 6) weaknesses.push({ name: base.name, advice: base.weakAdvice });
  });

  if (strengths.length > 0) {
    adviceHtml += `<div class="advice-item good">✅ จุดแข็ง: ${strengths.join(', ')}</div>`;
  }
  if (weaknesses.length > 0) {
    adviceHtml += `<div class="advice-item" style="margin-top:8px;font-weight:700;color:var(--text)">⚠️ ควรพัฒนาเพิ่มเติม:</div>`;
    weaknesses.forEach(w => {
      adviceHtml += `<div class="advice-item needs-work">• ${w.name}: ${w.advice}</div>`;
    });
  }
  if (strengths.length === 5) {
    adviceHtml += `<div class="advice-item good">🌟 ยอดเยี่ยม! ทำได้ดีทุกฐาน</div>`;
  }
  document.getElementById('report-advice').innerHTML = adviceHtml;
}

// ===== LOCAL STORAGE =====
function saveStudentData() {
  const total = state.baseScores.reduce((a, b) => a + b, 0);
  const allDone = state.baseCompleted.every(Boolean);

  const record = {
    name: state.student.name,
    cls: state.student.cls,
    no: state.student.no,
    date: state.student.date,
    scores: [...state.baseScores],
    total,
    completed: allDone
  };

  let records = JSON.parse(localStorage.getItem('thaiSpellingGame') || '[]');
  // Replace if same student (same name+class+no) or add new
  const existIdx = records.findIndex(r => r.name === record.name && r.cls === record.cls && r.no === record.no);
  if (existIdx >= 0) records[existIdx] = record;
  else records.push(record);
  localStorage.setItem('thaiSpellingGame', JSON.stringify(records));
}

// ===== TEACHER DASHBOARD =====
function showTeacherDashboard() {
  showPage('page-teacher');
  renderTeacherTable();
}

function renderTeacherTable() {
  const records = JSON.parse(localStorage.getItem('thaiSpellingGame') || '[]');
  const tbody = document.getElementById('teacher-tbody');
  const emptyEl = document.getElementById('teacher-empty');

  // Summary
  const summary = document.getElementById('teacher-summary');
  if (records.length === 0) {
    summary.innerHTML = '';
    tbody.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }

  emptyEl.classList.add('hidden');

  const avgTotal = Math.round(records.reduce((a, r) => a + r.total, 0) / records.length * 10) / 10;
  const passCount = records.filter(r => r.total >= 30).length;

  summary.innerHTML = `
    <div class="summary-card"><div class="val">${records.length}</div><div class="lbl">นักเรียนทั้งหมด</div></div>
    <div class="summary-card"><div class="val">${avgTotal}</div><div class="lbl">คะแนนเฉลี่ย</div></div>
    <div class="summary-card"><div class="val">${passCount}</div><div class="lbl">ผ่านเกณฑ์ (≥30)</div></div>
    <div class="summary-card"><div class="val">${records.length - passCount}</div><div class="lbl">ต้องพัฒนาเพิ่ม</div></div>
  `;

  tbody.innerHTML = '';
  records.forEach(r => {
    const lv = getLevel(r.total);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="text-align:left;font-weight:700">${r.name}</td>
      <td>${r.cls}</td>
      <td>${r.no}</td>
      ${r.scores.map(s => `<td>${s}/10</td>`).join('')}
      <td style="font-weight:800">${r.total}/50</td>
      <td><span class="level-pill ${lv.lv}">${lv.label.replace(/⭐/g, '').trim()}</span></td>
      <td style="font-size:0.8rem">${formatDate(r.date)}</td>
    `;
    tbody.appendChild(tr);
  });
}

function exportCSV() {
  const records = JSON.parse(localStorage.getItem('thaiSpellingGame') || '[]');
  if (records.length === 0) { alert('ไม่มีข้อมูลนักเรียน'); return; }

  const header = 'ชื่อ-สกุล,ชั้น,เลขที่,วันที่,ฐานที่ 1 รร,ฐานที่ 2 ญ ณ น,ฐานที่ 3 ศ ษ ส,ฐานที่ 4 คำยาก,ฐานที่ 5 แก้ไขข้อความ,คะแนนรวม,ร้อยละ,ระดับผล,ข้อเสนอแนะ';

  const rows = records.map(r => {
    const lv = getLevel(r.total);
    const pct = Math.round((r.total / 50) * 100);
    const weakBases = BASES.filter((b, i) => r.scores[i] < 6).map(b => b.weakAdvice).join(' / ');
    const advice = weakBases || 'ทำได้ดีทุกฐาน';
    return [
      `"${r.name}"`, r.cls, r.no,
      formatDate(r.date),
      ...r.scores,
      r.total, `${pct}%`,
      lv.label.replace(/⭐/g, '').trim(),
      `"${advice}"`
    ].join(',');
  });

  const csvContent = '\ufeff' + [header, ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `คะแนน_ภาษาไทย_${new Date().toLocaleDateString('th-TH')}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function clearAllData() {
  if (confirm('⚠️ ต้องการลบข้อมูลนักเรียนทั้งหมด?\nการกระทำนี้ไม่สามารถเรียกคืนได้')) {
    localStorage.removeItem('thaiSpellingGame');
    renderTeacherTable();
    alert('ลบข้อมูลเรียบร้อยแล้ว');
  }
}

// ===== RESTART =====
function restartGame() {
  state = {
    student: null,
    currentBase: 0,
    currentQIndex: 0,
    hearts: 3,
    baseScores: [0, 0, 0, 0, 0],
    baseCompleted: [false, false, false, false, false],
    hintUsed: false,
    answered: false,
    quizQuestions: []
  };
  document.getElementById('student-name').value = '';
  document.getElementById('student-class').value = '';
  document.getElementById('student-no').value = '';
  showPage('page-login');
}

// ===== INIT =====
showPage('page-home');

/* =====================================================
 * คำแนะนำการใช้งาน
 * =====================================================
 *
 * 1. วิธีนำไฟล์ขึ้น GitHub
 *    - สร้าง Repository ใหม่บน GitHub
 *    - อัปโหลดไฟล์ทั้ง 3: index.html, style.css, script.js, questions.js
 *    - (questions.js ต้องอยู่ในโฟลเดอร์เดียวกัน)
 *
 * 2. วิธีเปิด GitHub Pages
 *    - ไปที่ Settings → Pages
 *    - เลือก Source: Deploy from branch → main → / (root)
 *    - บันทึกแล้วรอ 1-2 นาที
 *    - ลิงก์จะปรากฏในหน้า Pages
 *
 * 3. วิธีแก้ไขหรือเพิ่มข้อสอบ
 *    - เปิดไฟล์ questions.js
 *    - เพิ่ม object ใหม่ใน array QUESTIONS
 *    - ระบุ: id, base (1-5), question, choices (4 ตัวเลือก),
 *      answer, hint, explanation, skillTag
 *
 * 4. วิธีดูผลนักเรียน
 *    - กดปุ่ม "ครูผู้สอน" ที่หน้าแรก
 *    - กรอกรหัส 1234
 *    - ดูตารางคะแนนได้ทันที
 *
 * 5. วิธีส่งออกคะแนนเป็น CSV
 *    - ในหน้าแดชบอร์ดครู กด "ส่งออก CSV"
 *    - ไฟล์จะดาวน์โหลดอัตโนมัติ
 *    - เปิดด้วย Excel หรือ Google Sheets ได้เลย
 *
 * หมายเหตุ: ข้อมูลเก็บใน LocalStorage ของเบราว์เซอร์
 * ข้อมูลจะหายถ้าล้าง cache หรือเปลี่ยนเบราว์เซอร์
 * =====================================================
 */
