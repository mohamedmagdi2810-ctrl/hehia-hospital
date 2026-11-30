(() => {
  let state = Store.load();
  let currentUser = loadSession();
  let activePortal = currentUser ? (currentUser.role === 'admin' ? 'admin' : 'staff') : 'public';
  let deptFilter = 'all';
  let deptQuery = '';

  const STATUS_LABELS = {
    available: 'متاح',
    busy: 'مزدحم',
    unavailable: 'غير متاح اليوم'
  };

  const PATIENT_STATUS_LABELS = {
    waiting: 'في الانتظار',
    in_exam: 'تحت الكشف',
    admitted: 'محجوز بالقسم',
    discharged: 'تم الخروج'
  };

  const TRIAGE_LABELS = {
    critical: { label: 'حرجة (فورية)', badge: 'badge-danger', pct: 100, liquid: 'liquid-red' },
    urgent: { label: 'طارئة (عاجلة)', badge: 'badge-warning', pct: 80, liquid: 'liquid-orange' },
    moderate: { label: 'متوسطة (هامة)', badge: 'badge-warning', pct: 55, liquid: 'liquid-amber' },
    stable: { label: 'مستقرة', badge: 'badge-success', pct: 30, liquid: 'liquid-green' },
    routine: { label: 'روتينية', badge: 'badge-info', pct: 15, liquid: 'liquid-blue' }
  };

  function getDeptOperationalMetrics(d) {
    if (d.status === 'unavailable') {
      return { pct: 0, liquid: 'liquid-red', caption: 'غير متاح' };
    }
    if (d.totalBeds > 0) {
      const freePct = Math.round(((d.totalBeds - d.occupiedBeds) / d.totalBeds) * 100);
      const liquid = freePct >= 40 ? 'liquid-teal' : freePct >= 20 ? 'liquid-amber' : 'liquid-red';
      return { pct: freePct, liquid, caption: 'أسرة متاحة' };
    }
    if (d.status === 'busy') {
      return { pct: 60, liquid: 'liquid-amber', caption: 'تشغيل مزدحم' };
    }
    return { pct: 100, liquid: 'liquid-teal', caption: 'تشغيل كامل' };
  }

  function renderLiquidCircle(pct, liquidClass, small = false, caption = '') {
    const safePct = Math.max(0, Math.min(100, pct));
    return `
      <div style="display:flex; flex-direction:column; align-items:center;">
        <div class="liquid-circle ${small ? 'liquid-circle-sm' : ''} ${liquidClass}" style="--fill-pct:${safePct}%;">
          <div class="liquid-fill"></div>
          <span class="liquid-label">${safePct}%</span>
        </div>
        ${caption ? `<span class="liquid-caption">${caption}</span>` : ''}
      </div>
    `;
  }

  const ROLE_LABELS = {
    admin: 'مدير المستشفى',
    doctor: 'طبيب',
    nurse: 'تمريض'
  };

  function loadSession() {
    try {
      const raw = sessionStorage.getItem('hehia_session');
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return state.users.find((u) => u.username === parsed.username) || null;
    } catch {
      return null;
    }
  }

  function saveSession(user) {
    if (user) sessionStorage.setItem('hehia_session', JSON.stringify(user));
    else sessionStorage.removeItem('hehia_session');
  }

  function showToast(msg) {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function getDeptName(deptId) {
    const d = state.departments.find((x) => x.id === deptId);
    return d ? d.name : 'غير محدد';
  }

  function openModal(id) {
    const m = document.getElementById(id);
    if (m) {
      m.classList.add('open');
      m.setAttribute('aria-hidden', 'false');
    }
  }

  function closeModal(id) {
    const m = document.getElementById(id);
    if (m) {
      m.classList.remove('open');
      m.setAttribute('aria-hidden', 'true');
    }
  }

  function switchPortal(portalName) {
    activePortal = portalName;
    document.querySelectorAll('.portal').forEach((p) => p.classList.remove('active'));
    const map = {
      admin: 'adminPortal',
      staff: 'staffPortal',
      guidelines: 'guidelinesPortal',
      public: 'publicPortal'
    };
    const target = document.getElementById(map[portalName] || 'publicPortal');
    if (target) target.classList.add('active');
    renderNavActions();
    renderActivePortal();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderNavActions() {
    const navActions = document.getElementById('navActions');
    if (!currentUser) {
      navActions.innerHTML = `<button class="btn btn-outline-primary" id="openLoginBtn">دخول الإدارة والطاقم</button>`;
      document.getElementById('openLoginBtn').addEventListener('click', () => openModal('loginModal'));
      return;
    }

    const dashboardLabel = currentUser.role === 'admin' ? 'لوحة المدير' : 'لوحة الطاقم';
    const targetPortal = currentUser.role === 'admin' ? 'admin' : 'staff';
    const switchBtn =
      activePortal === 'public'
        ? `<button class="btn btn-primary btn-sm" id="goDashboardBtn">${dashboardLabel}</button>`
        : `<button class="btn btn-outline-primary btn-sm" id="goPublicBtn">عرض الموقع للمرضى</button>`;

    navActions.innerHTML = `
      <span class="user-pill">${currentUser.fullName}</span>
      ${switchBtn}
      <button class="btn btn-outline-danger btn-sm" id="logoutBtn">خروج</button>
    `;

    const goDash = document.getElementById('goDashboardBtn');
    if (goDash) goDash.addEventListener('click', () => switchPortal(targetPortal));
    const goPub = document.getElementById('goPublicBtn');
    if (goPub) goPub.addEventListener('click', () => switchPortal('public'));
    document.getElementById('logoutBtn').addEventListener('click', () => {
      currentUser = null;
      saveSession(null);
      showToast('تم تسجيل الخروج');
      switchPortal('public');
    });
  }

  // ==================== PUBLIC PORTAL ====================
  function renderPublicPortal() {
    renderPublicStats();
    renderPublicDepartments();
    renderEmergencyServices();
    renderTriageAndGuidelines();
  }

  function renderPublicStats() {
    const totalDepts = state.departments.length;
    const availableDepts = state.departments.filter((d) => d.status !== 'unavailable').length;
    const totalFreeBeds = state.departments.reduce(
      (sum, d) => sum + Math.max(0, (d.totalBeds || 0) - (d.occupiedBeds || 0)),
      0
    );
    const emDept = state.departments.find((d) => d.id === 'emergency');
    const emStatus = emDept && emDept.status === 'busy' ? 'مزدحمة (تعمل 24 ساعة)' : 'متاحة 24 ساعة';

    document.getElementById('publicStatsGrid').innerHTML = `
      <div class="stat-card">
        <div class="stat-value">${availableDepts} / ${totalDepts}</div>
        <div class="stat-label">قسم متاح الآن</div>
      </div>
      <div class="stat-card">
        <div class="stat-value text-success">${emStatus}</div>
        <div class="stat-label">حالة الاستقبال والطوارئ</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${totalFreeBeds}</div>
        <div class="stat-label">سرير متاح حالياً بالأقسام</div>
      </div>
    `;
  }

  function renderPublicDepartments() {
    const grid = document.getElementById('publicDepartmentsGrid');
    const q = deptQuery.trim().toLowerCase();

    const filtered = state.departments.filter((d) => {
      if (deptFilter === 'available' && d.status !== 'available') return false;
      if (deptFilter === 'busy' && d.status !== 'busy') return false;
      if (deptFilter === 'unavailable' && d.status !== 'unavailable') return false;
      if (deptFilter === '24h' && !d.is24h) return false;

      if (!q) return true;
      const haystack = `${d.name} ${d.location} ${d.doctor} ${d.keywords || ''}`.toLowerCase();
      return haystack.includes(q);
    });

    if (!filtered.length) {
      grid.innerHTML = `<div class="card" style="grid-column: 1 / -1; text-align:center;">لا توجد أقسام مطابقة لبحثك "${deptQuery}". جرّب كلمة أخرى مثل: باطنة، رمد، أسنان، حروق، كلى.</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((d) => {
        const freeBeds = d.totalBeds > 0 ? Math.max(0, d.totalBeds - d.occupiedBeds) : null;
        const metrics = getDeptOperationalMetrics(d);
        return `
          <article class="dept-card" data-dept-id="${d.id}">
            <div class="dept-card-header-row">
              <div class="dept-card-title-group">
                <h3 class="dept-name">${d.name}</h3>
                <div><span class="badge badge-${d.status}">${STATUS_LABELS[d.status]}</span></div>
              </div>
              ${renderLiquidCircle(metrics.pct, metrics.liquid, false, metrics.caption)}
            </div>
            <div class="dept-meta">
              <div><strong>المواعيد اليوم:</strong> ${d.hours}</div>
              <div><strong>المكان:</strong> ${d.location}</div>
              <div><strong>الطبيب المناوب:</strong> ${d.doctor}</div>
              <div><strong>الانتظار التقريبي:</strong> ${d.waitTime}</div>
              ${freeBeds !== null ? `<div><strong>الأسرة المتاحة:</strong> ${freeBeds} من ${d.totalBeds}</div>` : ''}
            </div>
            <div class="dept-card-footer">
              <span>عرض التفاصيل والخدمات المتاحة</span>
              <span>←</span>
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('.dept-card').forEach((card) => {
      card.addEventListener('click', () => openDepartmentDetail(card.dataset.deptId));
    });
  }

  function openDepartmentDetail(deptId) {
    const d = state.departments.find((x) => x.id === deptId);
    if (!d) return;
    const subServices = state.services.filter((s) => s.deptId === deptId);
    const freeBeds = d.totalBeds > 0 ? Math.max(0, d.totalBeds - d.occupiedBeds) : null;

    document.getElementById('deptDetailTitle').textContent = d.name;
    document.getElementById('deptDetailBody').innerHTML = `
      <div style="display:flex; gap:10px; align-items:center; margin-bottom:14px;">
        <span class="badge badge-${d.status}">${STATUS_LABELS[d.status]}</span>
        ${d.is24h ? '<span class="badge badge-primary">يعمل 24 ساعة</span>' : ''}
      </div>
      <div class="dept-meta" style="font-size:0.96rem; gap:8px; margin-bottom:16px;">
        <div><strong>المكان داخل المستشفى:</strong> ${d.location}</div>
        <div><strong>مواعيد العمل اليوم:</strong> ${d.hours}</div>
        <div><strong>الطبيب المناوب:</strong> ${d.doctor}</div>
        <div><strong>الانتظار التقريبي:</strong> ${d.waitTime}</div>
        ${freeBeds !== null ? `<div><strong>الأسرة:</strong> ${freeBeds} سرير متاح (إجمالي ${d.totalBeds})</div>` : ''}
      </div>
      ${
        subServices.length
          ? `<h4 style="margin:12px 0 8px;">الخدمات والعيادات التابعة للقسم:</h4>
             <div style="display:flex; flex-direction:column; gap:8px;">
               ${subServices
                 .map(
                   (s) => `
                   <div style="padding:10px 12px; border:1px solid var(--border); border-radius:8px; display:flex; justify-content:space-between; align-items:center; gap:10px;">
                     <div>
                       <strong>${s.name}</strong>
                       <div style="font-size:0.84rem; color:var(--text-muted);">${s.hours} • ${s.location}</div>
                     </div>
                     <span class="badge badge-${s.status}">${STATUS_LABELS[s.status] || s.status}</span>
                   </div>`
                 )
                 .join('')}
             </div>`
          : `<p style="color:var(--text-muted); font-size:0.9rem;">الخدمات الأساسية للقسم متاحة في المواعيد الموضحة أعلاه.</p>`
      }
    `;
    openModal('deptDetailModal');
  }

  function renderEmergencyServices() {
    document.getElementById('emergencyServicesGrid').innerHTML = state.emergencyServices
      .map(
        (item) => `
        <div class="em-card-detailed">
          <div class="em-card-head">
            <div class="em-card-title">
              <span class="em-dot"></span>
              <span>${item.title}</span>
            </div>
            <span class="badge badge-danger">${item.urgency}</span>
          </div>
          <p class="em-card-desc">${item.desc}</p>
        </div>`
      )
      .join('');
  }

  function renderGuidelinesPortal() {
    const dutiesEl = document.getElementById('patientDutiesGrid');
    if (dutiesEl) {
      dutiesEl.innerHTML = (state.patientDuties || [])
        .map(
          (d) => `
          <div class="duty-card">
            <h3>${d.title}</h3>
            <ul>${d.items.map((it) => `<li>${it}</li>`).join('')}</ul>
          </div>`
        )
        .join('');
    }

    const triageHtml = state.triageLevels
      .map(
        (t) => `
        <div class="triage-item ${t.cls}">
          <strong>${t.title}</strong>
          <span>${t.desc}</span>
        </div>`
      )
      .join('');

    const stepsHtml = state.guidelines
      .map(
        (g) => `
        <div class="guideline-step">
          <div class="step-num">${g.step}</div>
          <div>
            <h4>${g.title}</h4>
            <p>${g.desc}</p>
          </div>
        </div>`
      )
      .join('');

    const gTriage = document.getElementById('guidelinesPageTriageList');
    const gSteps = document.getElementById('guidelinesPageStepsList');
    if (gTriage) gTriage.innerHTML = triageHtml;
    if (gSteps) gSteps.innerHTML = stepsHtml;
  }

  function renderTriageAndGuidelines() {
    document.getElementById('triageLevelsList').innerHTML = state.triageLevels
      .map(
        (t) => `
        <div class="triage-item ${t.cls}">
          <strong>${t.title}</strong>
          <span>${t.desc}</span>
        </div>`
      )
      .join('');

    document.getElementById('guidelinesList').innerHTML = state.guidelines
      .map(
        (g) => `
        <div class="guideline-step">
          <div class="step-num">${g.step}</div>
          <div>
            <h4>${g.title}</h4>
            <p>${g.desc}</p>
          </div>
        </div>`
      )
      .join('');
  }

  // ==================== STAFF PORTAL ====================
  function renderStaffPortal() {
    if (!currentUser) return;
    document.getElementById('staffRoleBadge').textContent = ROLE_LABELS[currentUser.role] || 'طاقم طبي';
    document.getElementById('staffWelcomeTitle').textContent = `أهلاً ${currentUser.fullName}`;
    document.getElementById('staffSubTitle').textContent =
      currentUser.deptId === 'all'
        ? 'صلاحية شاملة لجميع الأقسام'
        : `القسم المختص: ${getDeptName(currentUser.deptId)} (يمكنك متابعة المرضى وتحديث الخدمات)`;

    populateDeptSelect('staffPatientDeptFilter', true);
    renderStaffPatients();
    renderStaffSchedule();
    renderStaffDepartments();
    renderStaffServices();
  }

  function renderStaffSchedule() {
    const staffSel = document.getElementById('schedStaffSelect');
    const deptSel = document.getElementById('schedDeptSelect');
    if (staffSel && deptSel) {
      const staffUsers = state.users.filter((u) => u.role === 'doctor' || u.role === 'nurse');
      staffSel.innerHTML = staffUsers
        .map((u) => `<option value="${u.id}">${u.fullName} (${ROLE_LABELS[u.role]})</option>`)
        .join('');
      populateDeptSelect('schedDeptSelect');
    }

    const tbody = document.getElementById('staffScheduleTableBody');
    if (!tbody) return;
    const list = state.shiftSchedule || [];
    tbody.innerHTML = list
      .map(
        (s) => `
        <tr>
          <td><strong>${s.name}</strong></td>
          <td>${s.jobTitle}</td>
          <td>${getDeptName(s.deptId)}</td>
          <td>${s.shift}</td>
          <td>
            <span class="badge ${s.attendance === 'present' ? 'badge-success' : 'badge-danger'}">
              ${s.attendance === 'present' ? 'حاضر / شغال الآن' : 'غائب'}
            </span>
          </td>
          <td><small>${s.addedBy}</small></td>
          <td>
            <div style="display:flex; gap:6px;">
              <button class="btn btn-sm btn-outline-primary toggle-sched-btn" data-id="${s.id}">تبديل الحالة</button>
              <button class="btn btn-sm btn-outline-danger delete-sched-btn" data-id="${s.id}">حذف</button>
            </div>
          </td>
        </tr>
      `
      )
      .join('');

    tbody.querySelectorAll('.toggle-sched-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = state.shiftSchedule.find((x) => x.id === btn.dataset.id);
        if (!item) return;
        item.attendance = item.attendance === 'present' ? 'absent' : 'present';
        const usr = state.users.find((u) => u.id === item.userId);
        if (usr) usr.attendance = item.attendance;
        Store.save(state);
        renderStaffSchedule();
        showToast(`تم تحديث حالة ${item.name} إلى ${item.attendance === 'present' ? 'حاضر' : 'غائب'}`);
      });
    });

    tbody.querySelectorAll('.delete-sched-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.shiftSchedule = (state.shiftSchedule || []).filter((x) => x.id !== btn.dataset.id);
        Store.save(state);
        renderStaffSchedule();
        showToast('تم حذف السجل من الجدول');
      });
    });
  }

  function renderStaffPatients() {
    const search = (document.getElementById('staffPatientSearch').value || '').trim().toLowerCase();
    const deptF = document.getElementById('staffPatientDeptFilter').value;
    const statusF = document.getElementById('staffPatientStatusFilter').value;

    const list = state.patients.filter((p) => {
      if (deptF !== 'all' && p.deptId !== deptF) return false;
      if (statusF !== 'all' && p.status !== statusF) return false;
      if (!search) return true;
      return `${p.name} ${getDeptName(p.deptId)} ${p.notes}`.toLowerCase().includes(search);
    });

    const tbody = document.getElementById('staffPatientsTableBody');
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-muted);">لا توجد حالات مطابقة</td></tr>`;
      return;
    }

    tbody.innerHTML = list
      .map((p) => {
        const tri = TRIAGE_LABELS[p.triage] || TRIAGE_LABELS.stable;
        return `
          <tr>
            <td>
              <div style="display:flex; align-items:center; gap:10px;">
                ${renderLiquidCircle(tri.pct, tri.liquid, true)}
                <div>
                  <strong>${p.name}</strong><br>
                  <small style="color:var(--text-muted);">${p.age} سنة</small>
                </div>
              </div>
            </td>
            <td>${getDeptName(p.deptId)}</td>
            <td><span class="badge ${tri.badge}">${tri.label}</span></td>
            <td>
              <select class="inline-status-select" data-patient-id="${p.id}">
                ${Object.entries(PATIENT_STATUS_LABELS)
                  .map(([k, v]) => `<option value="${k}" ${p.status === k ? 'selected' : ''}>${v}</option>`)
                  .join('')}
              </select>
            </td>
            <td>${p.notes || '—'}</td>
            <td><small>${p.updatedAt}<br>${p.addedBy}</small></td>
            <td>
              <button class="btn btn-outline-primary btn-sm edit-patient-btn" data-id="${p.id}">تعديل</button>
            </td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('.inline-status-select').forEach((sel) => {
      sel.addEventListener('change', (e) => {
        const p = state.patients.find((x) => x.id === e.target.dataset.patientId);
        if (p) {
          p.status = e.target.value;
          p.updatedAt = 'الآن';
          Store.save(state);
          showToast(`تم تحديث حالة ${p.name}`);
        }
      });
    });

    tbody.querySelectorAll('.edit-patient-btn').forEach((btn) => {
      btn.addEventListener('click', () => openPatientModal(btn.dataset.id));
    });
  }

  function renderStaffDepartments() {
    const grid = document.getElementById('staffDepartmentsGrid');
    grid.innerHTML = state.departments
      .map(
        (d) => `
        <form class="card staff-dept-form" data-dept-id="${d.id}">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
            <h3 style="margin:0;">${d.name}</h3>
            <span class="badge badge-${d.status}">${STATUS_LABELS[d.status]}</span>
          </div>
          <div class="form-group">
            <label>حالة القسم الآن</label>
            <select name="status">
              <option value="available" ${d.status === 'available' ? 'selected' : ''}>متاح</option>
              <option value="busy" ${d.status === 'busy' ? 'selected' : ''}>مزدحم</option>
              <option value="unavailable" ${d.status === 'unavailable' ? 'selected' : ''}>غير متاح اليوم</option>
            </select>
          </div>
          <div class="form-group">
            <label>مواعيد العمل اليوم</label>
            <input type="text" name="hours" value="${d.hours}" required />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>الانتظار التقريبي</label>
              <input type="text" name="waitTime" value="${d.waitTime}" />
            </div>
            <div class="form-group">
              <label>الأسرة المشغولة (من ${d.totalBeds})</label>
              <input type="number" name="occupiedBeds" min="0" max="${d.totalBeds || 100}" value="${d.occupiedBeds}" ${d.totalBeds === 0 ? 'disabled' : ''} />
            </div>
          </div>
          <div class="form-group">
            <label>الطبيب المناوب</label>
            <input type="text" name="doctor" value="${d.doctor}" />
          </div>
          <button type="submit" class="btn btn-primary btn-block btn-sm">حفظ التعديلات على الموقع</button>
        </form>
      `
      )
      .join('');

    grid.querySelectorAll('.staff-dept-form').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const dept = state.departments.find((x) => x.id === form.dataset.deptId);
        if (!dept) return;
        const fd = new FormData(form);
        dept.status = fd.get('status');
        dept.hours = fd.get('hours');
        dept.waitTime = fd.get('waitTime');
        dept.doctor = fd.get('doctor');
        if (dept.totalBeds > 0) {
          dept.occupiedBeds = Math.min(dept.totalBeds, Math.max(0, Number(fd.get('occupiedBeds')) || 0));
        }
        Store.save(state);
        renderStaffDepartments();
        showToast(`تم تحديث بيانات قسم ${dept.name} بنجاح`);
      });
    });
  }

  function renderStaffServices() {
    const tbody = document.getElementById('staffServicesTableBody');
    tbody.innerHTML = state.services
      .map(
        (s) => `
        <tr>
          <td><strong>${s.name}</strong></td>
          <td>${getDeptName(s.deptId)}</td>
          <td>${s.location}</td>
          <td>${s.hours}</td>
          <td><span class="badge badge-${s.status}">${STATUS_LABELS[s.status] || s.status}</span></td>
          <td>
            <button class="btn btn-outline-primary btn-sm edit-service-btn" data-id="${s.id}">تعديل</button>
          </td>
        </tr>
      `
      )
      .join('');

    tbody.querySelectorAll('.edit-service-btn').forEach((btn) => {
      btn.addEventListener('click', () => openServiceModal(btn.dataset.id));
    });
  }

  // ==================== ADMIN PORTAL ====================
  function renderAdminPortal() {
    if (!currentUser || currentUser.role !== 'admin') return;
    renderAdminKpis();
    renderAdminCharts();
    renderAdminDepartments();
    renderAdminAttendance();
    renderAdminPatients();
    renderAdminUsers();
  }

  function renderAdminAttendance() {
    const grid = document.getElementById('adminAttendanceGrid');
    if (grid) {
      grid.innerHTML = state.departments
        .map((d) => {
          const deptStaff = state.users.filter((u) => (u.role === 'doctor' || u.role === 'nurse') && u.deptId === d.id);
          const presentCount = deptStaff.filter((u) => u.attendance !== 'absent').length;
          const absentCount = deptStaff.filter((u) => u.attendance === 'absent').length;
          return `
            <div class="card">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <h3 style="margin:0;">${d.name}</h3>
                <span class="badge badge-primary">${presentCount} شغال • ${absentCount} غائب</span>
              </div>
              ${
                deptStaff.length
                  ? `<div class="staff-chip-list">
                      ${deptStaff
                        .map(
                          (u) => `
                          <div class="staff-chip-row">
                            <span><strong>${u.fullName}</strong> (${ROLE_LABELS[u.role]})</span>
                            <span class="badge ${u.attendance === 'absent' ? 'badge-danger' : 'badge-success'}">
                              ${u.attendance === 'absent' ? 'غائب' : 'شغال الآن'}
                            </span>
                          </div>`
                        )
                        .join('')}
                    </div>`
                  : `<p style="font-size:0.85rem; color:var(--text-muted); margin:6px 0 0;">لا يوجد طاقم مسجل مباشرة لهذا القسم</p>`
              }
            </div>
          `;
        })
        .join('');
    }

    const schedBody = document.getElementById('adminScheduleTableBody');
    if (schedBody) {
      schedBody.innerHTML = (state.shiftSchedule || [])
        .map(
          (s) => `
          <tr>
            <td><strong>${s.name}</strong></td>
            <td>${s.jobTitle}</td>
            <td>${getDeptName(s.deptId)}</td>
            <td>${s.shift}</td>
            <td>
              <span class="badge ${s.attendance === 'present' ? 'badge-success' : 'badge-danger'}">
                ${s.attendance === 'present' ? 'حاضر / شغال الآن' : 'غائب'}
              </span>
            </td>
            <td><small>${s.addedBy}</small></td>
          </tr>
        `
        )
        .join('');
    }
  }

  function renderAdminKpis() {
    const totalBeds = state.departments.reduce((s, d) => s + (d.totalBeds || 0), 0);
    const occupiedBeds = state.departments.reduce((s, d) => s + (d.occupiedBeds || 0), 0);
    const occRate = totalBeds ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
    const activePatients = state.patients.filter((p) => p.status !== 'discharged').length;
    const criticalCount = state.patients.filter((p) => p.triage === 'critical' || p.triage === 'urgent').length;
    const activeStaff = state.users.filter((u) => u.active && u.role !== 'admin' && u.attendance !== 'absent').length;
    const absentStaff = state.users.filter((u) => u.active && u.role !== 'admin' && u.attendance === 'absent').length;
    const availableDepts = state.departments.filter((d) => d.status !== 'unavailable').length;

    document.getElementById('adminKpiGrid').innerHTML = `
      <div class="stat-card">
        <div class="stat-value">${activePatients}</div>
        <div class="stat-label">مرضى قيد المتابعة الآن</div>
      </div>
      <div class="stat-card">
        <div class="stat-value text-danger">${criticalCount}</div>
        <div class="stat-label">حالات حرجة وعاجلة</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${occRate}%</div>
        <div class="stat-label">إشغال الأسرة (${occupiedBeds}/${totalBeds})</div>
      </div>
      <div class="stat-card">
        <div class="stat-value text-success">${activeStaff}</div>
        <div class="stat-label">أطباء وتمريض شغالين الآن</div>
      </div>
      <div class="stat-card">
        <div class="stat-value text-danger">${absentStaff}</div>
        <div class="stat-label">حالات غياب بالمناوبة</div>
      </div>
    `;
  }

  function renderAdminCharts() {
    const bedDepts = state.departments.filter((d) => d.totalBeds > 0);
    document.getElementById('occupancyBarsContainer').innerHTML = bedDepts
      .map((d) => {
        const pct = Math.round((d.occupiedBeds / d.totalBeds) * 100);
        return `
          <div>
            <div class="bar-item-head">
              <span>${d.name}</span>
              <span>${d.occupiedBeds} / ${d.totalBeds} (${pct}%)</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width:${pct}%; background:${pct > 85 ? 'var(--danger)' : 'var(--primary)'};"></div>
            </div>
          </div>
        `;
      })
      .join('');

    const totalP = state.patients.length || 1;
    document.getElementById('triageBreakdownContainer').innerHTML = state.triageLevels
      .map((t) => {
        const count = state.patients.filter((p) => p.triage === t.key).length;
        const pct = Math.round((count / totalP) * 100);
        return `
          <div>
            <div class="bar-item-head">
              <span>${t.title}</span>
              <span>${count} حالة (${pct}%)</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width:${pct}%;"></div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderAdminDepartments() {
    const grid = document.getElementById('adminDepartmentsGrid');
    grid.innerHTML = state.departments
      .map((d) => {
        const deptPatients = state.patients.filter((p) => p.deptId === d.id && p.status !== 'discharged').length;
        const deptStaffPresent = state.users.filter((u) => u.deptId === d.id && u.active && u.attendance !== 'absent').length;
        const metrics = getDeptOperationalMetrics(d);
        return `
          <div class="card" style="display:flex; flex-direction:column; gap:8px;">
            <div class="dept-card-header-row">
              <div class="dept-card-title-group">
                <h3 style="margin:0;">${d.name}</h3>
                <div><span class="badge badge-${d.status}">${STATUS_LABELS[d.status]}</span></div>
              </div>
              ${renderLiquidCircle(metrics.pct, metrics.liquid, true, metrics.caption)}
            </div>
            <div style="font-size:0.88rem; color:var(--text-muted);">
              <div>المرضى الحاليون: <strong>${deptPatients}</strong></div>
              <div>الطاقم الشغال حالياً: <strong>${deptStaffPresent}</strong></div>
              <div>المناوب: <strong>${d.doctor}</strong></div>
              ${d.totalBeds > 0 ? `<div>الأسرة: <strong>${d.occupiedBeds}/${d.totalBeds}</strong></div>` : ''}
            </div>
            <button class="btn btn-outline-primary btn-sm admin-drill-btn" data-dept-id="${d.id}" style="margin-top:auto;">دخول تفاصيل القسم</button>
          </div>
        `;
      })
      .join('');

    grid.querySelectorAll('.admin-drill-btn').forEach((btn) => {
      btn.addEventListener('click', () => openAdminDeptDrilldown(btn.dataset.deptId));
    });
  }

  function openAdminDeptDrilldown(deptId) {
    const d = state.departments.find((x) => x.id === deptId);
    if (!d) return;
    const pts = state.patients.filter((p) => p.deptId === deptId);
    const staff = state.users.filter((u) => u.deptId === deptId);

    document.getElementById('deptDetailTitle').textContent = `تفاصيل قسم: ${d.name}`;
    document.getElementById('deptDetailBody').innerHTML = `
      <div style="margin-bottom:14px;">
        <span class="badge badge-${d.status}">${STATUS_LABELS[d.status]}</span>
        <span style="margin-right:8px; font-size:0.9rem;">المواعيد: <strong>${d.hours}</strong> • المكان: <strong>${d.location}</strong></span>
      </div>
      <h4>الطاقم الطبي المسجل بالقسم (${staff.length})</h4>
      ${
        staff.length
          ? `<ul>${staff.map((u) => `<li>${u.fullName} (${ROLE_LABELS[u.role]}) - <code>${u.username}</code></li>`).join('')}</ul>`
          : `<p style="color:var(--text-muted);">لا يوجد طاقم مخصص لهذا القسم بعد.</p>`
      }
      <h4 style="margin-top:16px;">المرضى المسجلون بالقسم (${pts.length})</h4>
      ${
        pts.length
          ? `<div style="display:flex; flex-direction:column; gap:8px;">
              ${pts
                .map(
                  (p) => `
                  <div style="padding:10px; border:1px solid var(--border); border-radius:8px;">
                    <strong>${p.name}</strong> (${p.age} سنة) — <span class="badge ${TRIAGE_LABELS[p.triage].badge}">${TRIAGE_LABELS[p.triage].label}</span>
                    <div style="font-size:0.85rem; color:var(--text-muted); margin-top:4px;">${PATIENT_STATUS_LABELS[p.status]} • ${p.notes}</div>
                  </div>`
                )
                .join('')}
             </div>`
          : `<p style="color:var(--text-muted);">لا يوجد مرضى مسجلون حالياً في هذا القسم.</p>`
      }
    `;
    openModal('deptDetailModal');
  }

  function renderAdminPatients() {
    const q = (document.getElementById('adminPatientSearch').value || '').trim().toLowerCase();
    const list = state.patients.filter((p) =>
      !q ? true : `${p.name} ${getDeptName(p.deptId)} ${p.notes}`.toLowerCase().includes(q)
    );
    document.getElementById('adminPatientsTableBody').innerHTML = list
      .map((p) => {
        const tri = TRIAGE_LABELS[p.triage] || TRIAGE_LABELS.stable;
        return `
        <tr>
          <td>
            <div style="display:flex; align-items:center; gap:10px;">
              ${renderLiquidCircle(tri.pct, tri.liquid, true)}
              <strong>${p.name}</strong>
            </div>
          </td>
          <td>${p.age}</td>
          <td>${getDeptName(p.deptId)}</td>
          <td><span class="badge ${tri.badge}">${tri.label}</span></td>
          <td>${PATIENT_STATUS_LABELS[p.status]}</td>
          <td><small>${p.addedBy}</small></td>
          <td><button class="btn btn-outline-primary btn-sm admin-edit-patient" data-id="${p.id}">تعديل</button></td>
        </tr>
      `;
      })
      .join('');

    document.querySelectorAll('.admin-edit-patient').forEach((b) => {
      b.addEventListener('click', () => openPatientModal(b.dataset.id));
    });
  }

  function renderAdminUsers() {
    document.getElementById('adminUsersTableBody').innerHTML = state.users
      .map(
        (u) => `
        <tr>
          <td><strong>${u.fullName}</strong></td>
          <td><code>${u.username}</code></td>
          <td><span class="badge badge-primary">${ROLE_LABELS[u.role]}</span></td>
          <td>${u.deptId === 'all' ? 'جميع الأقسام' : getDeptName(u.deptId)}</td>
          <td><span class="badge ${u.active ? 'badge-success' : 'badge-danger'}">${u.active ? 'نشط' : 'موقوف'}</span></td>
          <td>
            ${
              u.username === 'admin'
                ? '<small style="color:var(--text-muted);">حساب أساسي</small>'
                : `<button class="btn btn-sm ${u.active ? 'btn-outline-danger' : 'btn-outline-primary'} toggle-user-btn" data-id="${u.id}">
                    ${u.active ? 'إيقاف' : 'تفعيل'}
                  </button>`
            }
          </td>
        </tr>
      `
      )
      .join('');

    document.querySelectorAll('.toggle-user-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const u = state.users.find((x) => x.id === btn.dataset.id);
        if (u) {
          u.active = !u.active;
          Store.save(state);
          renderAdminUsers();
          renderAdminKpis();
          showToast(`تم ${u.active ? 'تفعيل' : 'إيقاف'} حساب ${u.fullName}`);
        }
      });
    });
  }

  // ==================== MODALS & FORMS ====================
  function populateDeptSelect(selectId, includeAll = false) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    const opts = includeAll ? ['<option value="all">كل الأقسام</option>'] : [];
    state.departments.forEach((d) => opts.push(`<option value="${d.id}">${d.name}</option>`));
    sel.innerHTML = opts.join('');
  }

  function openPatientModal(patientId = null) {
    populateDeptSelect('patientDeptInput');
    const p = patientId ? state.patients.find((x) => x.id === patientId) : null;
    document.getElementById('patientModalTitle').textContent = p ? 'تعديل بيانات مريض' : 'تسجيل مريض جديد';
    document.getElementById('patientIdInput').value = p ? p.id : '';
    document.getElementById('patientNameInput').value = p ? p.name : '';
    document.getElementById('patientAgeInput').value = p ? p.age : '';
    document.getElementById('patientDeptInput').value =
      p ? p.deptId : currentUser && currentUser.deptId !== 'all' ? currentUser.deptId : state.departments[0].id;
    document.getElementById('patientTriageInput').value = p ? p.triage : 'stable';
    document.getElementById('patientStatusInput').value = p ? p.status : 'waiting';
    document.getElementById('patientNotesInput').value = p ? p.notes : '';
    openModal('patientModal');
  }

  function openServiceModal(serviceId = null) {
    populateDeptSelect('serviceDeptInput');
    const s = serviceId ? state.services.find((x) => x.id === serviceId) : null;
    document.getElementById('serviceModalTitle').textContent = s ? 'تعديل خدمة' : 'إضافة خدمة جديدة';
    document.getElementById('serviceIdInput').value = s ? s.id : '';
    document.getElementById('serviceNameInput').value = s ? s.name : '';
    document.getElementById('serviceDeptInput').value = s ? s.deptId : state.departments[0].id;
    document.getElementById('serviceStatusInput').value = s ? s.status : 'available';
    document.getElementById('serviceHoursInput').value = s ? s.hours : '9 ص - 2 م';
    document.getElementById('serviceLocationInput').value = s ? s.location : '';
    openModal('serviceModal');
  }

  function renderActivePortal() {
    if (activePortal === 'admin') renderAdminPortal();
    else if (activePortal === 'staff') renderStaffPortal();
    else if (activePortal === 'guidelines') renderGuidelinesPortal();
    else renderPublicPortal();
  }

  function initEvents() {
    // Nav links
    document.querySelectorAll('#mainNav .nav-link').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#mainNav .nav-link').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const targetView = btn.dataset.view || 'public';
        if (activePortal !== targetView) switchPortal(targetView);
        const sec = document.getElementById(btn.dataset.section);
        if (sec) sec.scrollIntoView({ behavior: 'smooth' });
      });
    });

    // Search & filter
    document.getElementById('deptSearchInput').addEventListener('input', (e) => {
      deptQuery = e.target.value;
      renderPublicDepartments();
    });

    document.querySelectorAll('#deptFilterBar .filter-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#deptFilterBar .filter-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        deptFilter = chip.dataset.filter;
        renderPublicDepartments();
      });
    });

    // Close modals
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
    });
    document.querySelectorAll('.modal-backdrop').forEach((bd) => {
      bd.addEventListener('click', (e) => {
        if (e.target === bd) closeModal(bd.id);
      });
    });

    // Demo login chips
    document.querySelectorAll('.demo-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.getElementById('loginUsername').value = chip.dataset.user;
        document.getElementById('loginPassword').value = chip.dataset.pass;
      });
    });

    // Login form
    document.getElementById('loginForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const uname = document.getElementById('loginUsername').value.trim();
      const pass = document.getElementById('loginPassword').value;
      const errEl = document.getElementById('loginError');

      const user = state.users.find((u) => u.username === uname && u.password === pass);
      if (!user) {
        errEl.textContent = 'اسم المستخدم أو كلمة المرور غير صحيحة';
        return;
      }
      if (!user.active) {
        errEl.textContent = 'هذا الحساب موقوف حالياً من قبل الإدارة';
        return;
      }
      errEl.textContent = '';
      currentUser = user;
      saveSession(user);
      closeModal('loginModal');
      showToast(`مرحباً ${user.fullName}`);
      switchPortal(user.role === 'admin' ? 'admin' : 'staff');
    });

    // Tabs (Staff & Admin)
    document.querySelectorAll('.tabs-bar').forEach((bar) => {
      bar.querySelectorAll('.tab-btn').forEach((tab) => {
        tab.addEventListener('click', () => {
          const portal = bar.closest('.portal');
          bar.querySelectorAll('.tab-btn').forEach((t) => t.classList.remove('active'));
          tab.classList.add('active');
          portal.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
          const target = document.getElementById(`tab-${tab.dataset.tab}`);
          if (target) target.classList.add('active');
        });
      });
    });

    // Shift Schedule Form Submit (Head Nurse / Nurse)
    const schedForm = document.getElementById('shiftScheduleForm');
    if (schedForm) {
      schedForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const userId = document.getElementById('schedStaffSelect').value;
        const deptId = document.getElementById('schedDeptSelect').value;
        const shift = document.getElementById('schedShiftSelect').value;
        const attendance = document.getElementById('schedAttendanceSelect').value;
        const usr = state.users.find((u) => u.id === userId);
        if (!usr) return;

        usr.attendance = attendance;
        usr.deptId = deptId;
        state.shiftSchedule = state.shiftSchedule || [];

        const alreadyExists = state.shiftSchedule.some(
          (item) => item.userId === usr.id && item.shift === shift
        );
        if (alreadyExists) {
          showToast(`⚠️ ${usr.fullName} مضاف بالفعل في هذا الشيفت!`);
          return;
        }

        state.shiftSchedule.unshift({
          id: `sh_${Date.now()}`,
          userId: usr.id,
          name: usr.fullName,
          jobTitle: usr.jobTitle || ROLE_LABELS[usr.role],
          deptId,
          shift,
          attendance,
          addedBy: currentUser ? currentUser.fullName : 'رئيسة التمريض'
        });
        Store.save(state);
        renderStaffSchedule();
        showToast(`تمت إضافة ${usr.fullName} إلى جدول المناوبات`);
      });
    }

    // Staff filters & buttons
    document.getElementById('staffPatientSearch').addEventListener('input', renderStaffPatients);
    document.getElementById('staffPatientDeptFilter').addEventListener('change', renderStaffPatients);
    document.getElementById('staffPatientStatusFilter').addEventListener('change', renderStaffPatients);
    document.getElementById('staffAddPatientBtn').addEventListener('click', () => openPatientModal());
    document.getElementById('staffAddServiceBtn').addEventListener('click', () => openServiceModal());

    // Admin filters & buttons
    document.getElementById('adminPatientSearch').addEventListener('input', renderAdminPatients);
    document.getElementById('adminAddPatientBtn').addEventListener('click', () => openPatientModal());
    document.getElementById('adminAddUserBtn').addEventListener('click', () => {
      populateDeptSelect('newUserDept', true);
      openModal('userModal');
    });
    document.getElementById('resetDemoDataBtn').addEventListener('click', () => {
      if (confirm('هل تريد إعادة ضبط كل البيانات التجريبية للوضع الافتراضي؟')) {
        state = Store.reset();
        renderActivePortal();
        showToast('تمت إعادة ضبط البيانات بنجاح');
      }
    });

    // Patient Form Submit
    document.getElementById('patientForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('patientIdInput').value;
      const payload = {
        id: id || `p_${Date.now()}`,
        name: document.getElementById('patientNameInput').value.trim(),
        age: Number(document.getElementById('patientAgeInput').value),
        deptId: document.getElementById('patientDeptInput').value,
        triage: document.getElementById('patientTriageInput').value,
        status: document.getElementById('patientStatusInput').value,
        notes: document.getElementById('patientNotesInput').value.trim(),
        addedBy: currentUser ? currentUser.fullName : 'الإدارة',
        updatedAt: 'الآن'
      };
      if (id) {
        const idx = state.patients.findIndex((x) => x.id === id);
        if (idx !== -1) state.patients[idx] = payload;
      } else {
        state.patients.unshift(payload);
      }
      Store.save(state);
      closeModal('patientModal');
      renderActivePortal();
      showToast(id ? 'تم تحديث بيانات المريض' : 'تم تسجيل المريض بنجاح');
    });

    // Service Form Submit
    document.getElementById('serviceForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('serviceIdInput').value;
      const payload = {
        id: id || `s_${Date.now()}`,
        name: document.getElementById('serviceNameInput').value.trim(),
        deptId: document.getElementById('serviceDeptInput').value,
        status: document.getElementById('serviceStatusInput').value,
        hours: document.getElementById('serviceHoursInput').value.trim(),
        location: document.getElementById('serviceLocationInput').value.trim()
      };
      if (id) {
        const idx = state.services.findIndex((x) => x.id === id);
        if (idx !== -1) state.services[idx] = payload;
      } else {
        state.services.unshift(payload);
      }
      Store.save(state);
      closeModal('serviceModal');
      renderActivePortal();
      showToast(id ? 'تم تحديث الخدمة' : 'تمت إضافة الخدمة بنجاح');
    });

    // User Form Submit (Admin)
    document.getElementById('userForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const username = document.getElementById('newUsername').value.trim();
      if (state.users.some((u) => u.username === username)) {
        showToast('اسم المستخدم موجود بالفعل!');
        return;
      }
      state.users.push({
        id: `u_${Date.now()}`,
        fullName: document.getElementById('newUserFullName').value.trim(),
        username,
        password: document.getElementById('newPassword').value,
        role: document.getElementById('newUserRole').value,
        deptId: document.getElementById('newUserDept').value,
        active: true
      });
      Store.save(state);
      closeModal('userModal');
      e.target.reset();
      renderAdminPortal();
      showToast('تم إنشاء الحساب بنجاح');
    });
  }

  initEvents();
  switchPortal(activePortal);
})();
