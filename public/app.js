const state = {
  view: 'dashboard',
  data: null,
  search: '',
  taskLayout: 'list',
  taskFilter: 'all',
  msgFolder: 'inbox',
  resourceFilter: 'all',
  selectedSubject: null
};

const TITLES = {
  dashboard: 'Vue d’ensemble',
  schedule: 'Agenda & Horaire',
  assignments: 'Devoirs & Travaux',
  resources: 'Contenus de cours',
  grades: 'Résultats & Bulletin',
  messages: 'Messagerie',
  notes: 'Notes personnelles',
  attendance: 'Assiduité',
  announcements: 'Communiqués'
};

const STATUS_LABEL = {
  todo: 'À faire',
  in_progress: 'En cours',
  submitted: 'Remis'
};

function esc(str = '') {
  return String(str).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { el.hidden = true; }, 2600);
}

async function api(url, opts = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...opts
  });
  if (!res.ok) throw new Error('Erreur réseau');
  return res.json();
}

async function loadData() {
  state.data = await api('/api/data');
  document.getElementById('school-name').textContent = state.data.student.school;
  document.getElementById('student-name').textContent = state.data.student.name;
  document.getElementById('student-grade').textContent = state.data.student.grade;
  document.getElementById('term-label').textContent = state.data.student.term;

  const todo = state.data.assignments.filter(a => a.status !== 'submitted').length;
  const unread = state.data.messages.filter(m => m.folder === 'inbox' && m.unread).length;
  document.getElementById('count-todo').textContent = todo;
  document.getElementById('count-unread').textContent = unread;
  render();
}

function matchQuery(text) {
  const q = state.search.trim().toLowerCase();
  if (!q) return true;
  return String(text).toLowerCase().includes(q);
}

/* ---------- VUES ---------- */

function viewDashboard() {
  const { schedule, assignments, grades, messages, events, attendance } = state.data;
  const todo = assignments.filter(a => a.status !== 'submitted');
  const avg = Math.round(grades.reduce((s, g) => s + g.avg, 0) / grades.length);
  const classAvg = Math.round(grades.reduce((s, g) => s + g.classAvg, 0) / grades.length);
  const unread = messages.filter(m => m.folder === 'inbox' && m.unread).length;
  const monday = schedule.filter(s => s.day === 'Lun');

  return `
    <div class="kpi-strip">
      <div class="kpi-cell">
        <div class="kpi-label">Moyenne générale</div>
        <div class="kpi-value">${avg}%</div>
        <div class="kpi-foot">+${avg - classAvg} pts vs groupe (${classAvg}%)</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Travaux actifs</div>
        <div class="kpi-value">${todo.length}</div>
        <div class="kpi-foot">${assignments.filter(a => a.status === 'submitted').length} remis cette étape</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Messages non lus</div>
        <div class="kpi-value">${unread}</div>
        <div class="kpi-foot">Boîte de réception</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Assiduité</div>
        <div class="kpi-value">${attendance.length}</div>
        <div class="kpi-foot">${attendance.filter(a => !a.justified).length} non justifié</div>
      </div>
    </div>

    <div class="grid-main-side">
      <div style="display:flex; flex-direction:column; gap:20px;">
        <div class="panel">
          <div class="panel-head">
            <h2>Horaire de la journée (Lundi)</h2>
            <button class="btn-ghost" onclick="go('schedule')">Semaine complète →</button>
          </div>
          ${monday.map(s => `
            <div class="list-row">
              <div>
                <div class="list-title">${esc(s.period)} · ${esc(s.subject)}</div>
                <div class="list-meta">${esc(s.teacher)} · Local ${esc(s.room)}</div>
              </div>
              <span class="tag tag-neutral tabular">${esc(s.time)}</span>
            </div>
          `).join('')}
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2>Échéances à venir</h2>
            <button class="btn-ghost" onclick="go('assignments')">Voir tout →</button>
          </div>
          ${todo.filter(a => matchQuery(a.title + ' ' + a.subject)).slice(0, 4).map(a => `
            <div class="list-row">
              <div>
                <div class="list-title">${esc(a.title)}</div>
                <div class="list-meta">${esc(a.subject)} · Pondération ${esc(a.weight)} · ${esc(a.due)}</div>
              </div>
              <span class="tag tag-${a.status}">${STATUS_LABEL[a.status]}</span>
            </div>
          `).join('') || '<div class="empty">Aucun travail en attente.</div>'}
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:20px;">
        <div class="panel">
          <div class="panel-head">
            <h2>Prochains événements</h2>
          </div>
          ${events.slice(0, 4).map(e => `
            <div class="list-row">
              <div>
                <div class="list-title">${esc(e.title)}</div>
                <div class="list-meta">${esc(e.date)} · ${esc(e.time)} · ${esc(e.place)}</div>
              </div>
              <span class="tag tag-neutral">${esc(e.category)}</span>
            </div>
          `).join('')}
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2>Aperçu des matières</h2>
            <button class="btn-ghost" onclick="go('grades')">Bulletin →</button>
          </div>
          <div class="panel-body" style="display:flex; flex-direction:column; gap:12px;">
            ${grades.map(g => `
              <div>
                <div style="display:flex; justify-content:space-between; font-size:12.5px;">
                  <span style="font-weight:600;">${esc(g.subject)}</span>
                  <span class="tabular"><strong>${g.avg}%</strong> <span style="color:var(--muted)">/ ${g.classAvg}%</span></span>
                </div>
                <div class="meter">
                  <div class="meter-fill" style="width:${g.avg}%"></div>
                  <div class="meter-marker" style="left:${g.classAvg}%" title="Moyenne du groupe"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
}

function viewSchedule() {
  const days = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'];
  const { schedule, events } = state.data;

  return `
    <div class="week-grid" style="margin-bottom:22px;">
      ${days.map(day => {
        const slots = schedule.filter(s => s.day === day);
        return `
          <div class="day-col">
            <div class="day-head">${day}</div>
            ${slots.map(s => `
              <div class="slot">
                <div class="slot-time">${esc(s.period)} ·${esc(s.time)}</div>
                <div class="slot-sub">${esc(s.subject)}</div>
                <div class="slot-meta">Local ${esc(s.room)} ·${esc(s.teacher)}</div>
              </div>
            `).join('')}
          </div>
        `;
      }).join('')}
    </div>

    <div class="grid-main-side">
      <div class="panel">
        <div class="panel-head"><h2>Événements et échéances</h2></div>
        ${events.filter(e => matchQuery(e.title + ' ' + e.category)).map(e => `
          <div class="list-row">
            <div>
              <div class="list-title">${esc(e.title)}</div>
              <div class="list-meta">${esc(e.date)} · ${esc(e.time)} · ${esc(e.place)}</div>
            </div>
            <span class="tag tag-neutral">${esc(e.category)}</span>
          </div>
        `).join('')}
      </div>

      <div class="panel">
        <div class="panel-head"><h2>Ajouter un rappel à l’agenda</h2></div>
        <form id="event-form" class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
          <input name="title" placeholder="Titre (ex. Étude groupe maths)" required />
          <div class="form-grid">
            <input name="date" type="date" required />
            <input name="time" placeholder="Heure (ex. 12:15)" />
          </div>
          <div class="form-grid">
            <input name="place" placeholder="Local / Lieu" />
            <select name="category">
              <option>Personnel</option>
              <option>Soutien</option>
              <option>Examen</option>
              <option>Parascolaire</option>
            </select>
          </div>
          <button class="btn" type="submit" style="align-self:flex-start;">Ajouter à l’agenda</button>
        </form>
      </div>
    </div>
  `;
}

function viewAssignments() {
  const all = state.data.assignments.filter(a => {
    const okFilter = state.taskFilter === 'all' || a.status === state.taskFilter;
    return okFilter && matchQuery(a.title + ' ' + a.subject + ' ' + a.details);
  });

  const listHtml = `
    <div class="panel">
      <table class="data-table">
        <thead>
          <tr>
            <th>Travail</th>
            <th>Matière</th>
            <th>Échéance</th>
            <th>Priorité</th>
            <th>Statut</th>
            <th class="num">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${all.map(a => `
            <tr>
              <td>
                <div class="list-title">${esc(a.title)}</div>
                <div class="list-meta">${esc(a.details || '')}</div>
              </td>
              <td>${esc(a.subject)}</td>
              <td class="tabular">${esc(a.due)}</td>
              <td><span class="tag ${a.priority === 'Haute' ? 'tag-bad' : 'tag-neutral'}">${esc(a.priority)}</span></td>
              <td>
                <select onchange="updateTask(${a.id}, this.value)" style="width:auto; padding:4px 8px;">
                  <option value="todo" ${a.status === 'todo' ? 'selected' : ''}>À faire</option>
                  <option value="in_progress" ${a.status === 'in_progress' ? 'selected' : ''}>En cours</option>
                  <option value="submitted" ${a.status === 'submitted' ? 'selected' : ''}>Remis</option>
                </select>
              </td>
              <td class="num">
                <button class="btn-ghost" onclick="deleteTask(${a.id})">Suppr.</button>
              </td>
            </tr>
          `).join('') || '<tr><td colspan="6" class="empty">Aucun travail trouvé.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;

  const kanbanHtml = `
    <div class="kanban">
      ${['todo', 'in_progress', 'submitted'].map(col => {
        const items = all.filter(a => a.status === col);
        return `
          <div class="kanban-col">
            <div class="kanban-col-head">
              <span>${STATUS_LABEL[col]}</span>
              <span class="tag tag-neutral">${items.length}</span>
            </div>
            ${items.map(a => `
              <div class="kanban-card">
                <div class="list-meta">${esc(a.subject)} ·${esc(a.due)}</div>
                <div class="list-title" style="margin:4px 0 6px;">${esc(a.title)}</div>
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                  <select onchange="updateTask(${a.id}, this.value)" style="width:auto; padding:3px 6px; font-size:12px;">
                    <option value="todo" ${a.status === 'todo' ? 'selected' : ''}>À faire</option>
                    <option value="in_progress" ${a.status === 'in_progress' ? 'selected' : ''}>En cours</option>
                    <option value="submitted" ${a.status === 'submitted' ? 'selected' : ''}>Remis</option>
                  </select>
                  <button class="btn-ghost" onclick="deleteTask(${a.id})">Suppr.</button>
                </div>
              </div>
            `).join('') || '<div class="empty">Vide</div>'}
          </div>
        `;
      }).join('')}
    </div>
  `;

  return `
    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head"><h2>Nouvelle tâche ou devoir personnel</h2></div>
      <form id="task-form" class="panel-body">
        <div class="form-grid" style="margin-bottom:10px;">
          <input name="title" placeholder="Titre du travail" required />
          <input name="subject" placeholder="Matière" required />
          <input name="due" type="date" required />
          <select name="priority">
            <option value="Normale">Priorité normale</option>
            <option value="Haute">Priorité haute</option>
            <option value="Basse">Priorité basse</option>
          </select>
        </div>
        <div style="display:flex; gap:10px; align-items:center;">
          <input name="details" placeholder="Consignes ou notes rapides (optionnel)" />
          <button class="btn" type="submit" style="white-space:nowrap;">Ajouter</button>
        </div>
      </form>
    </div>

    <div class="toolbar">
      <div class="segmented">
        <button class="${state.taskFilter === 'all' ? 'active' : ''}" onclick="setTaskFilter('all')">Tous</button>
        <button class="${state.taskFilter === 'todo' ? 'active' : ''}" onclick="setTaskFilter('todo')">À faire</button>
        <button class="${state.taskFilter === 'in_progress' ? 'active' : ''}" onclick="setTaskFilter('in_progress')">En cours</button>
        <button class="${state.taskFilter === 'submitted' ? 'active' : ''}" onclick="setTaskFilter('submitted')">Remis</button>
      </div>
      <div class="segmented">
        <button class="${state.taskLayout === 'list' ? 'active' : ''}" onclick="setTaskLayout('list')">Liste</button>
        <button class="${state.taskLayout === 'kanban' ? 'active' : ''}" onclick="setTaskLayout('kanban')">Kanban</button>
      </div>
    </div>

    ${state.taskLayout === 'list' ? listHtml : kanbanHtml}
  `;
}

function viewResources() {
  const subjects = [...new Set(state.data.resources.map(r => r.subject))];
  const items = state.data.resources.filter(r =>
    (state.resourceFilter === 'all' || r.subject === state.resourceFilter) &&
    matchQuery(r.title + ' ' + r.subject + ' ' + r.teacher)
  );

  return `
    <div class="toolbar">
      <div class="segmented">
        <button class="${state.resourceFilter === 'all' ? 'active' : ''}" onclick="setResourceFilter('all')">Toutes les matières</button>
        ${subjects.map(s => `<button class="${state.resourceFilter === s ? 'active' : ''}" onclick="setResourceFilter('${esc(s)}')">${esc(s)}</button>`).join('')}
      </div>
    </div>

    <div class="panel">
      <table class="data-table">
        <thead>
          <tr>
            <th>Document / Lien</th>
            <th>Matière</th>
            <th>Enseignant</th>
            <th>Type</th>
            <th class="num">Taille / Durée</th>
            <th class="num">Publié le</th>
          </tr>
        </thead>
        <tbody>
          ${items.map(r => `
            <tr>
              <td class="list-title">${esc(r.title)}</td>
              <td>${esc(r.subject)}</td>
              <td>${esc(r.teacher)}</td>
              <td><span class="tag tag-neutral">${esc(r.type)}</span></td>
              <td class="num">${esc(r.size)}</td>
              <td class="num">${esc(r.updatedAt)}</td>
            </tr>
          `).join('') || '<tr><td colspan="6" class="empty">Aucune ressource trouvée.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}

function viewGrades() {
  const { grades, student } = state.data;
  const active = grades.find(g => g.subject === state.selectedSubject) || grades[0];
  const overall = Math.round(grades.reduce((s, g) => s + g.avg, 0) / grades.length);

  return `
    <div class="toolbar no-print">
      <div style="font-size:13px; color:var(--muted);">
        ${esc(student.name)} ·${esc(student.grade)} · Moyenne cumulative : <strong style="color:var(--ink)">${overall}%</strong>
      </div>
      <button class="btn btn-outline" onclick="window.print()">Imprimer le bulletin</button>
    </div>

    <div class="grid-main-side">
      <div class="panel">
        <div class="panel-head"><h2>Synthèse par matière</h2></div>
        <table class="data-table">
          <thead>
            <tr>
              <th>Matière</th>
              <th class="num">Élève</th>
              <th class="num">Groupe</th>
              <th class="num">Écart</th>
            </tr>
          </thead>
          <tbody>
            ${grades.map(g => {
              const diff = g.avg - g.classAvg;
              return `
                <tr style="cursor:pointer; ${active.subject === g.subject ? 'background:var(--accent-tint);' : ''}" onclick="selectSubject('${esc(g.subject)}')">
                  <td>
                    <div class="list-title">${esc(g.subject)}</div>
                    <div class="list-meta">${esc(g.teacher)}</div>
                  </td>
                  <td class="num"><strong>${g.avg}%</strong></td>
                  <td class="num">${g.classAvg}%</td>
                  <td class="num"><span class="tag ${diff >= 0 ? 'tag-submitted' : 'tag-bad'}">${diff >= 0 ? '+' : ''}${diff}</span></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h2>Détail — ${esc(active.subject)}</h2>
          <span class="tag tag-in_progress tabular">${active.avg}%</span>
        </div>
        ${active.items.map(it => `
          <div class="list-row">
            <div>
              <div class="list-title">${esc(it.title)}</div>
              <div class="list-meta">${esc(it.date)} · Pondération ${esc(it.weight)}</div>
            </div>
            <strong class="tabular">${it.score}%</strong>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function viewMessages() {
  const list = state.data.messages.filter(m =>
    m.folder === state.msgFolder && matchQuery(m.subject + ' ' + m.from + ' ' + m.body)
  );

  return `
    <div class="grid-main-side">
      <div>
        <div class="toolbar">
          <div class="segmented">
            <button class="${state.msgFolder === 'inbox' ? 'active' : ''}" onclick="setMsgFolder('inbox')">Boîte de réception</button>
            <button class="${state.msgFolder === 'sent' ? 'active' : ''}" onclick="setMsgFolder('sent')">Envoyés</button>
          </div>
        </div>

        <div class="panel">
          ${list.map(m => `
            <div class="list-row" style="align-items:flex-start;">
              <div style="flex:1;">
                <div style="display:flex; align-items:center; gap:8px;">
                  <span class="list-title">${esc(m.subject)}</span>
                  ${m.unread ? '<span class="tag tag-in_progress">Non lu</span>' : ''}
                </div>
                <div class="list-meta">${state.msgFolder === 'inbox' ? esc(m.from) : 'À : ' + esc(m.to)} · ${esc(m.date)}</div>
                <p style="margin-top:8px; font-size:13px; white-space:pre-line; color:var(--ink-soft);">${esc(m.body)}</p>
              </div>
              ${m.folder === 'inbox' ? `<button class="btn-outline btn" onclick="toggleRead(${m.id})">${m.unread ? 'Marquer lu' : 'Non lu'}</button>` : ''}
            </div>
          `).join('') || '<div class="empty">Aucun message dans ce dossier.</div>'}
        </div>
      </div>

      <div class="panel" style="align-self:start;">
        <div class="panel-head"><h2>Nouveau message</h2></div>
        <form id="msg-form" class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
          <input name="to" placeholder="Destinataire (ex. M. Gagnon)" required />
          <input name="subject" placeholder="Objet" required />
          <textarea name="body" rows="5" placeholder="Rédige ton message..." required></textarea>
          <button class="btn" type="submit" style="align-self:flex-start;">Envoyer</button>
        </form>
      </div>
    </div>
  `;
}

function viewNotes() {
  const notes = [...state.data.notes]
    .filter(n => matchQuery(n.title + ' ' + n.content + ' ' + n.tag))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  return `
    <div class="panel" style="margin-bottom:18px;">
      <div class="panel-head"><h2>Nouvelle note personnelle</h2></div>
      <form id="note-form" class="panel-body" style="display:flex; flex-direction:column; gap:10px;">
        <div class="form-grid">
          <input name="title" placeholder="Titre" required />
          <select name="tag">
            <option>Général</option>
            <option>Examen</option>
            <option>Projet</option>
            <option>Rappel</option>
          </select>
        </div>
        <textarea name="content" rows="2" placeholder="Contenu de ta note..." required></textarea>
        <button class="btn" type="submit" style="align-self:flex-start;">Enregistrer</button>
      </form>
    </div>

    <div class="grid-3">
      ${notes.map(n => `
        <div class="panel">
          <div class="panel-head">
            <span class="tag ${n.pinned ? 'tag-in_progress' : 'tag-neutral'}">${esc(n.tag)}</span>
            <div style="display:flex; gap:4px;">
              <button class="btn-ghost" onclick="togglePin(${n.id})">${n.pinned ? 'Détacher' : 'Épingler'}</button>
              <button class="btn-ghost" onclick="deleteNote(${n.id})">Suppr.</button>
            </div>
          </div>
          <div class="panel-body">
            <div class="list-title" style="margin-bottom:6px;">${n.pinned ? '★ ' : ''}${esc(n.title)}</div>
            <p style="font-size:13px; color:var(--ink-soft);">${esc(n.content)}</p>
            <div class="list-meta" style="margin-top:10px;">Mis à jour le ${esc(n.updatedAt)}</div>
          </div>
        </div>
      `).join('') || '<div class="empty">Aucune note enregistrée.</div>'}
    </div>
  `;
}

function viewAttendance() {
  const { attendance } = state.data;
  const justified = attendance.filter(a => a.justified).length;
  return `
    <div class="kpi-strip" style="grid-template-columns:repeat(3,1fr);">
      <div class="kpi-cell">
        <div class="kpi-label">Total des mentions</div>
        <div class="kpi-value">${attendance.length}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">Justifiées</div>
        <div class="kpi-value" style="color:var(--ok)">${justified}</div>
      </div>
      <div class="kpi-cell">
        <div class="kpi-label">En attente</div>
        <div class="kpi-value" style="color:var(--bad)">${attendance.length - justified}</div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head"><h2>Historique complet</h2></div>
      <table class="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Période</th>
            <th>Matière</th>
            <th>Mention</th>
            <th>Note</th>
            <th>Statut</th>
          </tr>
        </thead>
        <tbody>
          ${attendance.map(a => `
            <tr>
              <td class="tabular">${esc(a.date)}</td>
              <td>${esc(a.period)}</td>
              <td>${esc(a.subject)}</td>
              <td class="list-title">${esc(a.type)}</td>
              <td style="color:var(--muted)">${esc(a.note)}</td>
              <td><span class="tag ${a.justified ? 'tag-submitted' : 'tag-bad'}">${a.justified ? 'Justifié' : 'Non justifié'}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function viewAnnouncements() {
  return `
    <div style="display:flex; flex-direction:column; gap:14px;">
      ${state.data.announcements.filter(a => matchQuery(a.title + ' ' + a.body)).map(a => `
        <article class="panel">
          <div class="panel-head">
            <h2>${esc(a.title)}</h2>
            <span class="tag tag-neutral">${esc(a.category)} · ${esc(a.date)}</span>
          </div>
          <div class="panel-body">
            <p style="font-size:13.5px; color:var(--ink-soft); margin-bottom:8px;">${esc(a.body)}</p>
            <div class="list-meta">Publié par ${esc(a.author)}</div>
          </div>
        </article>
      `).join('')}
    </div>
  `;
}

/* ---------- RENDU & ACTIONS ---------- */

function render() {
  document.getElementById('page-title').textContent = TITLES[state.view];
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === state.view);
  });

  const map = {
    dashboard: viewDashboard,
    schedule: viewSchedule,
    assignments: viewAssignments,
    resources: viewResources,
    grades: viewGrades,
    messages: viewMessages,
    notes: viewNotes,
    attendance: viewAttendance,
    announcements: viewAnnouncements
  };

  document.getElementById('view-root').innerHTML = map[state.view]();
  bindForms();
}

function bindForms() {
  const tf = document.getElementById('task-form');
  if (tf) tf.onsubmit = async e => {
    e.preventDefault();
    await api('/api/assignments', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(tf))) });
    toast('Devoir ajouté');
    await loadData();
  };

  const ef = document.getElementById('event-form');
  if (ef) ef.onsubmit = async e => {
    e.preventDefault();
    await api('/api/events', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(ef))) });
    toast('Événement ajouté à l’agenda');
    await loadData();
  };

  const mf = document.getElementById('msg-form');
  if (mf) mf.onsubmit = async e => {
    e.preventDefault();
    await api('/api/messages', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(mf))) });
    state.msgFolder = 'sent';
    toast('Message envoyé');
    await loadData();
  };

  const nf = document.getElementById('note-form');
  if (nf) nf.onsubmit = async e => {
    e.preventDefault();
    await api('/api/notes', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(nf))) });
    toast('Note enregistrée');
    await loadData();
  };
}

window.go = v => { state.view = v; render(); };
window.setTaskLayout = l => { state.taskLayout = l; render(); };
window.setTaskFilter = f => { state.taskFilter = f; render(); };
window.setResourceFilter = f => { state.resourceFilter = f; render(); };
window.setMsgFolder = f => { state.msgFolder = f; render(); };
window.selectSubject = s => { state.selectedSubject = s; render(); };

window.updateTask = async (id, status) => {
  await api(`/api/assignments/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
  toast('Statut mis à jour');
  await loadData();
};

window.deleteTask = async id => {
  await api(`/api/assignments/${id}`, { method: 'DELETE' }); toast('Travail supprimé'); await loadData(); };  window.toggleRead = async id => { await api(`/api/messages/${id}/read`, { method: 'PATCH' });
  await loadData();
};

window.togglePin = async id => {
  await api(`/api/notes/${id}/pin`, { method: 'PATCH' }); await loadData(); };  window.deleteNote = async id => { await api(`/api/notes/${id}`, { method: 'DELETE' });
  toast('Note supprimée');
  await loadData();
};

document.querySelectorAll('.nav-item').forEach(btn => {
  btn.addEventListener('click', () => {
    state.view = btn.dataset.view;
    render();
  });
});

document.getElementById('global-search').addEventListener('input', e => {
  state.search = e.target.value;
  render();
});

loadData().catch(() => toast('Impossible de contacter server.js'));