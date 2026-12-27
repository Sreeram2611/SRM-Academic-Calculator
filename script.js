/**
 * SRM Academic Calculator 2.0 — Version 1 Inspired UI Controller
 * Session-only privacy: No localStorage, no IndexedDB, no permanent storage.
 */
(function () {
  'use strict';

  const Core = window.SRMCore;
  if (!Core) {
    throw new Error('SRMCore failed to load.');
  }

  const SESSION_KEY = 'srm_academic_calc_session_v2';
  const VALID_TABS = ['gpa', 'cgpa', 'predictor'];

  function createDefaultCgpaSemesters(dept) {
    return [1, 2, 3, 4].map(sem => {
      const def = Core.getDepartmentSemesterCredits(dept, sem);
      return {
        semester: sem,
        gpa: '',
        credits: String(def),
        defaultCredits: def,
        isOverridden: false
      };
    });
  }

  function computeRemainingCreditsForDept(dept, semestersList) {
    const validSems = (semestersList || [])
      .filter(s => String(s.gpa).trim() !== '')
      .map(s => Number(s.semester));
    const activeSems = (semestersList || []).map(s => Number(s.semester));
    const completedSet = new Set(validSems.length > 0 ? validSems : activeSems);

    let remaining = 0;
    for (let sem = 1; sem <= 8; sem += 1) {
      if (!completedSet.has(sem)) {
        remaining += Core.getDepartmentSemesterCredits(dept, sem);
      }
    }
    return remaining;
  }

  function createFreshState() {
    const defaultDept = 'CSE';
    const defaultSems = createDefaultCgpaSemesters(defaultDept);
    return {
      activeTab: 'gpa',
      gpa: {
        department: '',
        semester: '',
        grades: {}
      },
      cgpa: {
        department: defaultDept,
        semesters: defaultSems
      },
      planner: {
        currentCgpa: '',
        completedCredits: '',
        targetCgpa: '',
        remainingCredits: String(computeRemainingCreditsForDept(defaultDept, defaultSems)),
        remainingEdited: false
      },
      predictor: {
        internalMarks: '',
        targetTotal: '91'
      }
    };
  }

  function loadSessionState() {
    const fresh = createFreshState();
    try {
      const raw = window.sessionStorage ? sessionStorage.getItem(SESSION_KEY) : null;
      if (!raw) return fresh;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fresh;

      if (VALID_TABS.includes(parsed.activeTab)) fresh.activeTab = parsed.activeTab;

      if (parsed.gpa && typeof parsed.gpa === 'object') {
        fresh.gpa.department = Core.COURSE_DATA[parsed.gpa.department] ? parsed.gpa.department : '';
        fresh.gpa.semester = fresh.gpa.department && Core.COURSE_DATA[fresh.gpa.department][String(parsed.gpa.semester)]
          ? String(parsed.gpa.semester)
          : '';
        fresh.gpa.grades = parsed.gpa.grades && typeof parsed.gpa.grades === 'object' ? parsed.gpa.grades : {};
      }

      if (parsed.cgpa && typeof parsed.cgpa === 'object') {
        const dept = Core.COURSE_DATA[parsed.cgpa.department] ? parsed.cgpa.department : 'CSE';
        fresh.cgpa.department = dept;
        if (Array.isArray(parsed.cgpa.semesters)) {
          fresh.cgpa.semesters = parsed.cgpa.semesters
            .filter(s => s && Number.isInteger(Number(s.semester)) && Number(s.semester) >= 1 && Number(s.semester) <= 8)
            .map(s => {
              const semNum = Number(s.semester);
              const def = Core.getDepartmentSemesterCredits(dept, semNum);
              const credStr = s.credits !== undefined ? String(s.credits) : String(def);
              return {
                semester: semNum,
                gpa: s.gpa !== undefined ? String(s.gpa) : '',
                credits: credStr,
                defaultCredits: def,
                isOverridden: String(credStr).trim() !== '' && Number(credStr) !== def
              };
            })
            .sort((a, b) => a.semester - b.semester);
        }
      }

      if (parsed.planner && typeof parsed.planner === 'object') {
        fresh.planner.currentCgpa = parsed.planner.currentCgpa !== undefined ? String(parsed.planner.currentCgpa) : '';
        fresh.planner.completedCredits = parsed.planner.completedCredits !== undefined ? String(parsed.planner.completedCredits) : '';
        fresh.planner.targetCgpa = parsed.planner.targetCgpa !== undefined ? String(parsed.planner.targetCgpa) : '';
        fresh.planner.remainingEdited = Boolean(parsed.planner.remainingEdited);
        fresh.planner.remainingCredits = parsed.planner.remainingCredits !== undefined
          ? String(parsed.planner.remainingCredits)
          : String(computeRemainingCreditsForDept(fresh.cgpa.department, fresh.cgpa.semesters));
      }

      if (parsed.predictor && typeof parsed.predictor === 'object') {
        fresh.predictor.internalMarks = parsed.predictor.internalMarks !== undefined ? String(parsed.predictor.internalMarks) : '';
        fresh.predictor.targetTotal = parsed.predictor.targetTotal !== undefined ? String(parsed.predictor.targetTotal) : '91';
      }
    } catch (e) {
      return fresh;
    }
    return fresh;
  }

  let state = loadSessionState();

  function saveSessionState() {
    try {
      if (window.sessionStorage) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
      }
    } catch (e) {}
  }

  function showToast(message) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);
    window.setTimeout(() => toast.remove(), 2600);
  }

  function pulseScore(el) {
    if (!el) return;
    el.classList.remove('score-pop');
    void el.offsetWidth;
    el.classList.add('score-pop');
  }

  // =========================================================================
  // Tab Navigation
  // =========================================================================
  const TAB_PANEL_IDS = {
    gpa: 'gpa-calculator',
    cgpa: 'cgpa-calculator',
    predictor: 'grade-predictor'
  };

  function switchTab(tabName) {
    if (!VALID_TABS.includes(tabName)) tabName = 'gpa';
    state.activeTab = tabName;
    saveSessionState();

    document.querySelectorAll('.tab').forEach(btn => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    Object.entries(TAB_PANEL_IDS).forEach(([key, panelId]) => {
      const panel = document.getElementById(panelId);
      if (!panel) return;
      const active = key === tabName;
      panel.hidden = !active;
      panel.classList.toggle('active', active);
    });
  }

  // =========================================================================
  // 1. GPA Calculator
  // =========================================================================
  function getGradeKey(dept, sem, idx) {
    return `${dept}::${sem}::${idx}`;
  }

  function populateGpaSemesters(dept) {
    const semSelect = document.getElementById('gpa-semester');
    semSelect.innerHTML = '';

    if (!dept || !Core.COURSE_DATA[dept]) {
      semSelect.disabled = true;
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = '-- Select Course First --';
      semSelect.appendChild(opt);
      return;
    }

    semSelect.disabled = false;
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = '-- Select Semester --';
    semSelect.appendChild(placeholder);

    Core.getSemestersForDepartment(dept).forEach(sem => {
      const cr = Core.getDepartmentSemesterCredits(dept, sem);
      const opt = document.createElement('option');
      opt.value = sem;
      opt.textContent = `Semester ${sem} (${cr} Credits)`;
      semSelect.appendChild(opt);
    });

    semSelect.value = state.gpa.semester;
  }

  function renderGpaSubjects() {
    const dept = state.gpa.department;
    const sem = state.gpa.semester;
    const emptyBox = document.getElementById('gpa-empty-state');
    const tableWrap = document.getElementById('gpa-table-wrap');
    const tbody = document.getElementById('gpa-subjects-body');
    const resultBox = document.getElementById('gpa-result');

    tbody.innerHTML = '';

    if (!dept || !sem) {
      emptyBox.hidden = false;
      tableWrap.hidden = true;
      resultBox.hidden = true;
      document.getElementById('gpa-reset-grades-btn').disabled = true;
      return;
    }

    const subjects = Core.getSubjects(dept, sem);
    emptyBox.hidden = true;
    tableWrap.hidden = false;
    resultBox.hidden = false;

    subjects.forEach((subj, idx) => {
      const key = getGradeKey(dept, sem, idx);
      const selectedGrade = state.gpa.grades[key] || '';

      const tr = document.createElement('tr');

      const tdName = document.createElement('td');
      tdName.className = 'col-name';
      tdName.textContent = subj.name;

      const tdCred = document.createElement('td');
      tdCred.className = 'col-credits';
      const pill = document.createElement('span');
      pill.className = 'credit-pill tabular-nums';
      pill.textContent = `${subj.credits} Cr`;
      tdCred.appendChild(pill);

      const tdGrade = document.createElement('td');
      tdGrade.className = 'col-grade';
      const select = document.createElement('select');
      select.className = `grade-select${selectedGrade ? ' is-selected' : ''}`;
      select.dataset.subjectIdx = String(idx);
      select.setAttribute('aria-label', `Grade for ${subj.name}`);

      const emptyOpt = document.createElement('option');
      emptyOpt.value = '';
      emptyOpt.textContent = '-- Select Grade --';
      select.appendChild(emptyOpt);

      Core.GRADE_ORDER.forEach(g => {
        const opt = document.createElement('option');
        opt.value = g;
        opt.textContent = `${g} (${Core.GRADE_POINTS[g]})`;
        select.appendChild(opt);
      });

      select.value = selectedGrade;
      tdGrade.appendChild(select);

      tr.appendChild(tdName);
      tr.appendChild(tdCred);
      tr.appendChild(tdGrade);
      tbody.appendChild(tr);
    });

    renderGpaResult();
  }

  function renderGpaResult() {
    const dept = state.gpa.department;
    const sem = state.gpa.semester;
    if (!dept || !sem) return;

    const subjects = Core.getSubjects(dept, sem);
    const entries = subjects.map((s, idx) => ({
      credits: s.credits,
      grade: state.gpa.grades[getGradeKey(dept, sem, idx)] || ''
    }));
    const res = Core.calculateGpa(entries);

    const box = document.getElementById('gpa-result');
    const scoreEl = document.getElementById('gpa-score-main');
    const pillEl = document.getElementById('gpa-status-pill');
    const noteEl = document.getElementById('gpa-status-note');
    const creditsEl = document.getElementById('gpa-credits-val');
    const pointsEl = document.getElementById('gpa-points-val');
    const subjEl = document.getElementById('gpa-subjects-val');
    const resetBtn = document.getElementById('gpa-reset-grades-btn');

    creditsEl.textContent = `${res.selectedCredits} / ${res.totalPossibleCredits}`;
    pointsEl.textContent = res.totalWeightedPoints.toFixed(2);
    subjEl.textContent = `${res.selectedCount} / ${res.totalSubjectCount}`;
    resetBtn.disabled = !res.hasSelections;

    box.classList.remove('is-success', 'is-warning');

    if (!res.hasSelections) {
      scoreEl.textContent = '--';
      pillEl.textContent = 'Waiting';
      noteEl.textContent = 'Select grades for your subjects above.';
      return;
    }

    const nextScore = res.gpa.toFixed(2);
    if (scoreEl.textContent !== nextScore) {
      scoreEl.textContent = nextScore;
      pulseScore(scoreEl);
    }

    if (res.isComplete) {
      box.classList.add('is-success');
      pillEl.textContent = 'Complete';
      noteEl.textContent = `Your GPA: ${res.gpa.toFixed(3)} (${res.selectedCredits} credits)`;
    } else {
      box.classList.add('is-warning');
      pillEl.textContent = 'Partial';
      noteEl.textContent = `Calculated from ${res.selectedCount} of ${res.totalSubjectCount} subjects (unselected excluded).`;
    }
  }

  // =========================================================================
  // 2. CGPA Calculator
  // =========================================================================
  function showDeptNotice(message, showResetOverrides) {
    const notice = document.getElementById('cgpa-dept-notice');
    notice.innerHTML = '';

    const text = document.createElement('span');
    text.textContent = message;
    notice.appendChild(text);

    const actions = document.createElement('div');
    actions.className = 'header-btn-group';

    if (showResetOverrides) {
      const resetAll = document.createElement('button');
      resetAll.type = 'button';
      resetAll.className = 'btn btn-secondary btn-sm';
      resetAll.textContent = `Sync all to ${state.cgpa.department}`;
      resetAll.addEventListener('click', () => {
        state.cgpa.semesters.forEach(s => {
          const def = Core.getDepartmentSemesterCredits(state.cgpa.department, s.semester);
          s.defaultCredits = def;
          s.credits = String(def);
          s.isOverridden = false;
        });
        if (!state.planner.remainingEdited) {
          state.planner.remainingCredits = String(computeRemainingCreditsForDept(state.cgpa.department, state.cgpa.semesters));
        }
        saveSessionState();
        renderCgpaAll();
        renderPlannerAll();
        notice.hidden = true;
      });
      actions.appendChild(resetAll);
    }

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn btn-outline btn-sm';
    closeBtn.textContent = 'Dismiss';
    closeBtn.addEventListener('click', () => { notice.hidden = true; });
    actions.appendChild(closeBtn);

    notice.appendChild(actions);
    notice.hidden = false;
  }

  function handleDepartmentChange(newDept) {
    if (!Core.COURSE_DATA[newDept]) return;
    const hadGpas = state.cgpa.semesters.some(s => String(s.gpa).trim() !== '');
    let overrideCount = 0;

    state.cgpa.department = newDept;
    state.cgpa.semesters.forEach(s => {
      const def = Core.getDepartmentSemesterCredits(newDept, s.semester);
      s.defaultCredits = def;
      if (s.isOverridden) {
        if (Number(s.credits) === def) {
          s.isOverridden = false;
        } else {
          overrideCount += 1;
        }
      } else {
        s.credits = String(def);
      }
    });

    if (!state.planner.remainingEdited) {
      state.planner.remainingCredits = String(computeRemainingCreditsForDept(newDept, state.cgpa.semesters));
    }

    saveSessionState();
    renderCgpaAll();
    renderPlannerAll();

    if (hadGpas || overrideCount > 0) {
      let msg = `Department changed to ${newDept}. Semester credits updated.`;
      if (overrideCount > 0) {
        msg += ` ${overrideCount} manual credit edit${overrideCount > 1 ? 's' : ''} kept.`;
      }
      showDeptNotice(msg, overrideCount > 0);
    }
  }

  function updateAddSemesterSelect() {
    const select = document.getElementById('cgpa-add-sem-select');
    const addBtn = document.getElementById('cgpa-add-sem-btn');
    const used = new Set(state.cgpa.semesters.map(s => s.semester));
    const available = [1, 2, 3, 4, 5, 6, 7, 8].filter(n => !used.has(n));

    select.innerHTML = '';
    if (available.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'All 8 semesters added';
      select.appendChild(opt);
      select.disabled = true;
      addBtn.disabled = true;
    } else {
      select.disabled = false;
      addBtn.disabled = false;
      available.forEach(n => {
        const cr = Core.getDepartmentSemesterCredits(state.cgpa.department, n);
        const opt = document.createElement('option');
        opt.value = String(n);
        opt.textContent = `Semester ${n} (${cr} Credits)`;
        select.appendChild(opt);
      });
    }
  }

  function validateSemEntry(entry) {
    const gpaStr = String(entry.gpa).trim();
    const credStr = String(entry.credits).trim();
    const credNum = Number(credStr);
    if (credStr === '' || !Number.isFinite(credNum) || credNum <= 0 || credNum > 60) {
      return 'Credits must be between 1 and 60.';
    }
    if (gpaStr !== '') {
      const gpaNum = Number(gpaStr);
      if (!Number.isFinite(gpaNum) || gpaNum < 0 || gpaNum > 10) {
        return 'GPA must be between 0.00 and 10.00.';
      }
    }
    return '';
  }

  function renderCgpaSemesters() {
    const list = document.getElementById('cgpa-semesters-list');
    const empty = document.getElementById('cgpa-empty-semesters');
    list.innerHTML = '';

    if (state.cgpa.semesters.length === 0) {
      empty.hidden = false;
      updateAddSemesterSelect();
      return;
    }

    empty.hidden = true;
    state.cgpa.semesters.forEach(entry => {
      const err = validateSemEntry(entry);
      const card = document.createElement('div');
      card.className = `semester-card${err ? ' has-error' : ''}`;
      card.dataset.semester = String(entry.semester);

      const head = document.createElement('div');
      head.className = 'sem-card-head';

      const titleWrap = document.createElement('div');
      titleWrap.className = 'sem-card-title';
      const title = document.createElement('span');
      title.textContent = `Semester ${entry.semester}`;
      titleWrap.appendChild(title);

      if (entry.isOverridden) {
        const badge = document.createElement('span');
        badge.className = 'override-badge';
        badge.textContent = 'Edited';
        titleWrap.appendChild(badge);
      }

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn btn-ghost-danger btn-sm';
      removeBtn.dataset.cgpaAction = 'remove';
      removeBtn.textContent = 'Remove';

      head.appendChild(titleWrap);
      head.appendChild(removeBtn);

      const fields = document.createElement('div');
      fields.className = 'sem-fields';

      // GPA input
      const gpaGroup = document.createElement('div');
      gpaGroup.className = 'form-group';
      const gpaLabel = document.createElement('label');
      const gpaId = `cgpa-gpa-${entry.semester}`;
      gpaLabel.setAttribute('for', gpaId);
      gpaLabel.textContent = 'GPA (0–10):';
      const gpaInput = document.createElement('input');
      gpaInput.id = gpaId;
      gpaInput.type = 'number';
      gpaInput.className = `field-control tabular-nums${err && err.includes('GPA') ? ' is-invalid' : ''}`;
      gpaInput.min = '0';
      gpaInput.max = '10';
      gpaInput.step = '0.01';
      gpaInput.placeholder = 'e.g. 8.50';
      gpaInput.value = entry.gpa;
      gpaInput.dataset.cgpaField = 'gpa';
      gpaGroup.appendChild(gpaLabel);
      gpaGroup.appendChild(gpaInput);

      // Credits input
      const credGroup = document.createElement('div');
      credGroup.className = 'form-group';
      const credLabel = document.createElement('label');
      const credId = `cgpa-cred-${entry.semester}`;
      credLabel.setAttribute('for', credId);
      credLabel.textContent = `Credits (Def: ${entry.defaultCredits}):`;

      const credRow = document.createElement('div');
      credRow.className = 'credit-row';
      const credInput = document.createElement('input');
      credInput.id = credId;
      credInput.type = 'number';
      credInput.className = `field-control tabular-nums${err && err.includes('Credits') ? ' is-invalid' : ''}`;
      credInput.min = '1';
      credInput.max = '60';
      credInput.step = '0.5';
      credInput.value = entry.credits;
      credInput.dataset.cgpaField = 'credits';
      credRow.appendChild(credInput);

      if (entry.isOverridden) {
        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'btn btn-outline btn-sm';
        resetBtn.dataset.cgpaAction = 'reset-credits';
        resetBtn.textContent = 'Reset';
        credRow.appendChild(resetBtn);
      }

      credGroup.appendChild(credLabel);
      credGroup.appendChild(credRow);

      fields.appendChild(gpaGroup);
      fields.appendChild(credGroup);

      const errEl = document.createElement('div');
      errEl.className = 'sem-error';
      errEl.hidden = !err;
      errEl.textContent = err;

      card.appendChild(head);
      card.appendChild(fields);
      card.appendChild(errEl);
      list.appendChild(card);
    });

    updateAddSemesterSelect();
  }

  function refreshSingleSemCard(card, entry) {
    const err = validateSemEntry(entry);
    card.classList.toggle('has-error', Boolean(err));

    const errEl = card.querySelector('.sem-error');
    if (errEl) {
      errEl.hidden = !err;
      errEl.textContent = err;
    }

    const titleWrap = card.querySelector('.sem-card-title');
    if (titleWrap) {
      let badge = titleWrap.querySelector('.override-badge');
      if (entry.isOverridden) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'override-badge';
          badge.textContent = 'Edited';
          titleWrap.appendChild(badge);
        }
      } else if (badge) {
        badge.remove();
      }
    }

    const credRow = card.querySelector('.credit-row');
    if (credRow) {
      let resetBtn = credRow.querySelector('[data-cgpa-action="reset-credits"]');
      if (entry.isOverridden && !resetBtn) {
        resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'btn btn-outline btn-sm';
        resetBtn.dataset.cgpaAction = 'reset-credits';
        resetBtn.textContent = 'Reset';
        credRow.appendChild(resetBtn);
      } else if (!entry.isOverridden && resetBtn) {
        resetBtn.remove();
      }
    }
  }

  function renderCgpaResult() {
    const res = Core.calculateCgpa(state.cgpa.semesters);
    const scoreEl = document.getElementById('cgpa-score-main');
    const statusEl = document.getElementById('cgpa-status-text');
    const creditsEl = document.getElementById('cgpa-credits-val');
    const pointsEl = document.getElementById('cgpa-points-val');
    const countEl = document.getElementById('cgpa-sem-count-val');
    const valAlert = document.getElementById('cgpa-validation-alert');

    creditsEl.textContent = res.totalCredits % 1 === 0 ? String(res.totalCredits) : res.totalCredits.toFixed(1);
    pointsEl.textContent = res.totalWeightedPoints.toFixed(2);
    countEl.textContent = `${res.validCount} / ${res.totalRows}`;

    if (res.hasAnyInvalid) {
      valAlert.hidden = false;
      valAlert.textContent = 'Please fix invalid GPA (0–10) or credit (> 0) entries above.';
    } else {
      valAlert.hidden = true;
    }

    if (res.cgpa === null) {
      scoreEl.textContent = '--';
      statusEl.textContent = 'Enter at least one semester GPA above.';
      return;
    }

    const nextScore = res.cgpa.toFixed(2);
    if (scoreEl.textContent !== nextScore) {
      scoreEl.textContent = nextScore;
      pulseScore(scoreEl);
    }

    statusEl.textContent = res.pendingCount > 0
      ? `Exact: ${res.cgpa.toFixed(3)} • ${res.pendingCount} semester${res.pendingCount > 1 ? 's' : ''} pending GPA`
      : `Your CGPA: ${res.cgpa.toFixed(2)} (${state.cgpa.department})`;
  }

  function renderCgpaAll() {
    document.getElementById('cgpa-department').value = state.cgpa.department;
    renderCgpaSemesters();
    renderCgpaResult();
  }

  // =========================================================================
  // Compact Target CGPA Planner
  // =========================================================================
  function renderPlannerAll() {
    const curInp = document.getElementById('planner-current-cgpa');
    const compInp = document.getElementById('planner-completed-credits');
    const targInp = document.getElementById('planner-target-cgpa');
    const remInp = document.getElementById('planner-remaining-credits');
    const remHint = document.getElementById('planner-rem-hint');

    if (document.activeElement !== curInp) curInp.value = state.planner.currentCgpa;
    if (document.activeElement !== compInp) compInp.value = state.planner.completedCredits;
    if (document.activeElement !== targInp) targInp.value = state.planner.targetCgpa;
    if (document.activeElement !== remInp) remInp.value = state.planner.remainingCredits;

    remHint.textContent = state.planner.remainingEdited
      ? 'Custom'
      : `Auto (${state.cgpa.department})`;

    renderPlannerResult();
  }

  function renderPlannerResult() {
    const box = document.getElementById('planner-result');
    const reqEl = document.getElementById('planner-required-gpa');
    const feasEl = document.getElementById('planner-feasibility-text');
    const statComp = document.getElementById('planner-stat-comp');
    const statRem = document.getElementById('planner-stat-rem');
    const statTotal = document.getElementById('planner-stat-total');

    box.classList.remove('is-success', 'is-warning', 'is-danger');

    const hasAll =
      String(state.planner.currentCgpa).trim() !== '' &&
      String(state.planner.completedCredits).trim() !== '' &&
      String(state.planner.targetCgpa).trim() !== '' &&
      String(state.planner.remainingCredits).trim() !== '';

    if (!hasAll) {
      reqEl.textContent = '--';
      feasEl.textContent = 'Enter your current and target CGPA above.';
      statComp.textContent = '--';
      statRem.textContent = '--';
      statTotal.textContent = '--';
      return;
    }

    const plan = Core.calculateTargetPlan({
      currentCgpa: state.planner.currentCgpa,
      completedCredits: state.planner.completedCredits,
      targetCgpa: state.planner.targetCgpa,
      remainingCredits: state.planner.remainingCredits
    });

    if (!plan.valid) {
      box.classList.add('is-danger');
      reqEl.textContent = '--';
      feasEl.textContent = plan.errors[0] || 'Check input values.';
      return;
    }

    statComp.textContent = String(plan.completedCredits);
    statRem.textContent = String(plan.remainingCredits);
    statTotal.textContent = String(plan.totalGraduationCredits);

    if (plan.status === 'no_remaining_credits') {
      box.classList.add('is-warning');
      reqEl.textContent = '--';
      feasEl.textContent = 'Remaining credits must be greater than 0.';
      return;
    }

    const nextReq = plan.requiredGpa.toFixed(2);
    if (reqEl.textContent !== nextReq) {
      reqEl.textContent = nextReq;
      pulseScore(reqEl);
    }

    if (plan.status === 'unreachable') {
      box.classList.add('is-danger');
      feasEl.textContent = 'Not achievable (exceeds 10.00 GPA scale).';
    } else if (plan.status === 'already_achieved') {
      box.classList.add('is-success');
      feasEl.textContent = 'Target already reached or exceeded.';
    } else {
      box.classList.add('is-success');
      feasEl.textContent = `Achievable — maintain ${plan.requiredGpa.toFixed(2)} average GPA.`;
    }
  }

  function applyCurrentCgpaToPlanner() {
    const res = Core.calculateCgpa(state.cgpa.semesters);
    if (res.cgpa === null) {
      showToast('Enter at least one semester GPA above first.');
      return;
    }
    state.planner.currentCgpa = res.cgpa.toFixed(2);
    state.planner.completedCredits = String(res.totalCredits);
    state.planner.remainingEdited = false;
    state.planner.remainingCredits = String(computeRemainingCreditsForDept(state.cgpa.department, state.cgpa.semesters));
    saveSessionState();
    renderPlannerAll();
    showToast(`Filled ${res.cgpa.toFixed(2)} CGPA (${res.totalCredits} credits).`);
  }

  // =========================================================================
  // 3. Grade Predictor (Simple Version 1 Output)
  // =========================================================================
  function renderPredictor() {
    const intInput = document.getElementById('pred-internal');
    const targetSelect = document.getElementById('pred-target');
    const resultBox = document.getElementById('grade-result');

    if (document.activeElement !== intInput) {
      intInput.value = state.predictor.internalMarks;
    }
    targetSelect.value = state.predictor.targetTotal;
    resultBox.classList.remove('is-success', 'is-danger');
    resultBox.innerHTML = '';

    if (String(state.predictor.internalMarks).trim() === '') {
      const p = document.createElement('p');
      p.className = 'pred-empty';
      p.textContent = 'Enter your internal marks (0–60) to see required exam marks.';
      resultBox.appendChild(p);
      return;
    }

    const res = Core.predictGrade({
      internalMarks: state.predictor.internalMarks,
      targetTotalMarks: state.predictor.targetTotal,
      maxExternalMarks: 40
    });

    if (!res.valid) {
      resultBox.classList.add('is-danger');
      const p = document.createElement('p');
      p.className = 'pred-status-heading';
      p.textContent = res.error;
      resultBox.appendChild(p);
      return;
    }

    const statusEl = document.createElement('div');
    statusEl.className = 'pred-status-heading';

    const linesEl = document.createElement('div');
    linesEl.className = 'pred-lines';

    const gradeLine = document.createElement('div');
    gradeLine.textContent = `Target Grade: ${res.targetLabel}`;

    const extLine = document.createElement('div');
    const semLine = document.createElement('div');

    if (res.status === 'secured') {
      resultBox.classList.add('is-success');
      statusEl.textContent = 'Achievable — You already have enough marks!';
      extLine.innerHTML = 'External Marks Needed: <strong>0 / 40</strong>';
      semLine.innerHTML = `Semester Marks Needed: <strong>${res.requiredEndSem75} / 75</strong>`;
    } else if (res.status === 'unreachable') {
      resultBox.classList.add('is-danger');
      statusEl.textContent = `Not Possible — Exceeds 40 max external marks`;
      extLine.innerHTML = `External Marks Needed: <strong>${res.requiredExternal} / 40</strong>`;
      semLine.innerHTML = `Semester Marks Needed: <strong>${res.requiredEndSem75} / 75</strong>`;
    } else {
      resultBox.classList.add('is-success');
      statusEl.textContent = 'Achievable Target Grade';
      extLine.innerHTML = `External Marks Needed: <strong>${res.requiredExternal} / 40</strong>`;
      semLine.innerHTML = `Semester Marks Needed: <strong>${res.requiredEndSem75} / 75</strong>`;
    }

    linesEl.appendChild(gradeLine);
    linesEl.appendChild(extLine);
    linesEl.appendChild(semLine);

    resultBox.appendChild(statusEl);
    resultBox.appendChild(linesEl);

    if (res.status === 'unreachable') {
      const hint = document.createElement('p');
      hint.className = 'pred-sub-hint';
      hint.textContent = 'Try aiming for a lower grade.';
      resultBox.appendChild(hint);
    }
  }

  // =========================================================================
  // Clear All / New Student Modal
  // =========================================================================
  let lastFocus = null;

  function openClearModal() {
    lastFocus = document.activeElement;
    document.getElementById('confirm-modal').hidden = false;
    document.getElementById('modal-cancel-btn').focus();
  }

  function closeClearModal() {
    document.getElementById('confirm-modal').hidden = true;
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  function clearAllSessionData() {
    const activeTab = state.activeTab;
    state = createFreshState();
    state.activeTab = activeTab;

    try {
      if (window.sessionStorage) sessionStorage.removeItem(SESSION_KEY);
    } catch (e) {}

    document.getElementById('gpa-course').value = '';
    populateGpaSemesters('');
    renderGpaSubjects();

    document.getElementById('cgpa-dept-notice').hidden = true;
    renderCgpaAll();
    renderPlannerAll();
    renderPredictor();

    closeClearModal();
    showToast('Session cleared for a new student.');
  }

  // =========================================================================
  // Event Binding
  // =========================================================================
  function bindEvents() {
    document.querySelector('.tab-container').addEventListener('click', e => {
      const btn = e.target.closest('.tab');
      if (btn && btn.dataset.tab) switchTab(btn.dataset.tab);
    });

    document.getElementById('clear-all-btn').addEventListener('click', openClearModal);
    document.getElementById('modal-cancel-btn').addEventListener('click', closeClearModal);
    document.getElementById('modal-confirm-btn').addEventListener('click', clearAllSessionData);
    document.getElementById('confirm-modal').addEventListener('click', e => {
      if (e.target.id === 'confirm-modal') closeClearModal();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !document.getElementById('confirm-modal').hidden) {
        closeClearModal();
      }
    });

    // GPA Events
    document.getElementById('gpa-course').addEventListener('change', e => {
      state.gpa.department = e.target.value;
      state.gpa.semester = '';
      populateGpaSemesters(state.gpa.department);
      saveSessionState();
      renderGpaSubjects();
    });

    document.getElementById('gpa-semester').addEventListener('change', e => {
      state.gpa.semester = e.target.value;
      saveSessionState();
      renderGpaSubjects();
    });

    document.getElementById('gpa-subjects-body').addEventListener('change', e => {
      const sel = e.target.closest('.grade-select');
      if (!sel) return;
      const key = getGradeKey(state.gpa.department, state.gpa.semester, Number(sel.dataset.subjectIdx));
      if (sel.value) state.gpa.grades[key] = sel.value;
      else delete state.gpa.grades[key];
      sel.classList.toggle('is-selected', Boolean(sel.value));
      saveSessionState();
      renderGpaResult();
    });

    document.getElementById('gpa-reset-grades-btn').addEventListener('click', () => {
      const prefix = `${state.gpa.department}::${state.gpa.semester}::`;
      Object.keys(state.gpa.grades).forEach(k => {
        if (k.startsWith(prefix)) delete state.gpa.grades[k];
      });
      saveSessionState();
      renderGpaSubjects();
    });

    document.getElementById('gpa-clear-btn').addEventListener('click', () => {
      state.gpa = { department: '', semester: '', grades: {} };
      document.getElementById('gpa-course').value = '';
      populateGpaSemesters('');
      saveSessionState();
      renderGpaSubjects();
    });

    // CGPA Events
    document.getElementById('cgpa-department').addEventListener('change', e => {
      handleDepartmentChange(e.target.value);
    });

    document.getElementById('cgpa-add-sem-btn').addEventListener('click', () => {
      const semNum = Number(document.getElementById('cgpa-add-sem-select').value);
      if (!semNum || state.cgpa.semesters.some(s => s.semester === semNum)) return;
      const def = Core.getDepartmentSemesterCredits(state.cgpa.department, semNum);
      state.cgpa.semesters.push({
        semester: semNum,
        gpa: '',
        credits: String(def),
        defaultCredits: def,
        isOverridden: false
      });
      state.cgpa.semesters.sort((a, b) => a.semester - b.semester);
      if (!state.planner.remainingEdited) {
        state.planner.remainingCredits = String(computeRemainingCreditsForDept(state.cgpa.department, state.cgpa.semesters));
      }
      saveSessionState();
      renderCgpaAll();
      renderPlannerAll();
    });

    document.getElementById('cgpa-reset-btn').addEventListener('click', () => {
      state.cgpa.semesters = createDefaultCgpaSemesters(state.cgpa.department);
      document.getElementById('cgpa-dept-notice').hidden = true;
      if (!state.planner.remainingEdited) {
        state.planner.remainingCredits = String(computeRemainingCreditsForDept(state.cgpa.department, state.cgpa.semesters));
      }
      saveSessionState();
      renderCgpaAll();
      renderPlannerAll();
    });

    document.getElementById('cgpa-semesters-list').addEventListener('input', e => {
      const card = e.target.closest('.semester-card');
      if (!card) return;
      const entry = state.cgpa.semesters.find(s => s.semester === Number(card.dataset.semester));
      if (!entry) return;

      const field = e.target.dataset.cgpaField;
      if (field === 'gpa') {
        entry.gpa = e.target.value;
        if (!state.planner.remainingEdited) {
          state.planner.remainingCredits = String(computeRemainingCreditsForDept(state.cgpa.department, state.cgpa.semesters));
          renderPlannerAll();
        }
      } else if (field === 'credits') {
        entry.credits = e.target.value;
        entry.isOverridden = String(e.target.value).trim() !== '' && Number(e.target.value) !== entry.defaultCredits;
      }

      saveSessionState();
      refreshSingleSemCard(card, entry);
      renderCgpaResult();
    });

    document.getElementById('cgpa-semesters-list').addEventListener('click', e => {
      const btn = e.target.closest('[data-cgpa-action]');
      if (!btn) return;
      const card = btn.closest('.semester-card');
      if (!card) return;
      const semNum = Number(card.dataset.semester);

      if (btn.dataset.cgpaAction === 'remove') {
        state.cgpa.semesters = state.cgpa.semesters.filter(s => s.semester !== semNum);
      } else if (btn.dataset.cgpaAction === 'reset-credits') {
        const entry = state.cgpa.semesters.find(s => s.semester === semNum);
        if (entry) {
          entry.credits = String(entry.defaultCredits);
          entry.isOverridden = false;
        }
      }

      if (!state.planner.remainingEdited) {
        state.planner.remainingCredits = String(computeRemainingCreditsForDept(state.cgpa.department, state.cgpa.semesters));
      }
      saveSessionState();
      renderCgpaAll();
      renderPlannerAll();
    });

    // Target CGPA Planner Events
    document.getElementById('planner-use-cgpa-btn').addEventListener('click', applyCurrentCgpaToPlanner);

    document.getElementById('planner-reset-btn').addEventListener('click', () => {
      state.planner = {
        currentCgpa: '',
        completedCredits: '',
        targetCgpa: '',
        remainingCredits: String(computeRemainingCreditsForDept(state.cgpa.department, state.cgpa.semesters)),
        remainingEdited: false
      };
      saveSessionState();
      renderPlannerAll();
    });

    ['planner-current-cgpa', 'planner-completed-credits', 'planner-target-cgpa', 'planner-remaining-credits'].forEach(id => {
      document.getElementById(id).addEventListener('input', e => {
        if (id === 'planner-current-cgpa') state.planner.currentCgpa = e.target.value;
        if (id === 'planner-completed-credits') state.planner.completedCredits = e.target.value;
        if (id === 'planner-target-cgpa') state.planner.targetCgpa = e.target.value;
        if (id === 'planner-remaining-credits') {
          state.planner.remainingCredits = e.target.value;
          state.planner.remainingEdited = true;
          document.getElementById('planner-rem-hint').textContent = 'Custom';
        }
        saveSessionState();
        renderPlannerResult();
      });
    });

    // Grade Predictor Events
    document.getElementById('pred-internal').addEventListener('input', e => {
      state.predictor.internalMarks = e.target.value;
      saveSessionState();
      renderPredictor();
    });

    document.getElementById('pred-target').addEventListener('change', e => {
      state.predictor.targetTotal = e.target.value;
      saveSessionState();
      renderPredictor();
    });

    document.getElementById('predictor-reset-btn').addEventListener('click', () => {
      state.predictor = { internalMarks: '', targetTotal: '91' };
      document.getElementById('pred-internal').value = '';
      saveSessionState();
      renderPredictor();
    });
  }

  function init() {
    document.getElementById('gpa-course').value = state.gpa.department;
    populateGpaSemesters(state.gpa.department);
    renderGpaSubjects();

    renderCgpaAll();
    renderPlannerAll();
    renderPredictor();

    bindEvents();
    switchTab(state.activeTab);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
