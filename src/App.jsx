import React, { useEffect, useMemo, useState } from 'react';

const dateToISO = (date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const todayISO = dateToISO(new Date());
const addDays = (days) => {
  const date = new Date(`${todayISO}T00:00:00`);
  date.setDate(date.getDate() + days);
  return dateToISO(date);
};
const formatDate = (date, options) => new Intl.DateTimeFormat('en', options).format(new Date(`${date}T00:00:00`));
const dateLabel = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
const emptyData = () => ({ assignments: [], exams: [], planner: [], goals: [], notes: [], profile: { name: '' } });

const demoData = () => ({
  assignments: [
    { id: 1, title: 'Research paper: Climate & Cities', course: 'Environmental Science', due: addDays(5), priority: 'High', done: false },
    { id: 2, title: 'Problem set 08', course: 'Applied Mathematics', due: addDays(7), priority: 'Medium', done: false },
    { id: 3, title: 'Read chapters 4–6', course: 'Modern Literature', due: addDays(8), priority: 'Low', done: true },
    { id: 4, title: 'Lab report: Cell cultures', course: 'Biology 201', due: addDays(11), priority: 'High', done: false },
  ],
  exams: [
    { id: 1, name: 'Calculus II final', course: 'Applied Mathematics', date: addDays(14), color: 'purple' },
    { id: 2, name: 'Biology midterm', course: 'Biology 201', date: addDays(18), color: 'blue' },
  ],
  planner: [
    { id: 1, date: todayISO, time: '09:00', title: 'Review lecture notes', subject: 'Biology 201', done: true },
    { id: 2, date: todayISO, time: '10:30', title: 'Problem set 08', subject: 'Applied Mathematics', done: false },
    { id: 3, date: todayISO, time: '13:00', title: 'Research and outline', subject: 'Environmental Science', done: false },
    { id: 4, date: todayISO, time: '15:30', title: 'Read for seminar', subject: 'Modern Literature', done: false },
  ],
  goals: [
    { id: 1, text: 'Study for 3 focused hours', done: true },
    { id: 2, text: 'Finish math problem set', done: false },
    { id: 3, text: 'Take a proper lunch break', done: false },
  ],
  notes: [
    { id: 1, title: 'Ideas for climate paper', body: 'Look into urban heat islands, green roofs, and the effect of tree cover on neighborhood temperatures.', color: 'lavender' },
    { id: 2, title: 'Remember', body: 'Ask your instructor about office hours this week.', color: 'mint' },
  ],
  profile: { name: '' },
});

const oldDemo = demoData();
function readData() {
  try {
    const savedValue = JSON.parse(localStorage.getItem('campusflow-data') || '{}');
    const saved = savedValue && typeof savedValue === 'object' ? savedValue : {};
    const values = {
      assignments: Array.isArray(saved.assignments) ? saved.assignments : [],
      exams: Array.isArray(saved.exams) ? saved.exams : [],
      planner: Array.isArray(saved.planner) ? saved.planner : [],
      goals: Array.isArray(saved.goals) ? saved.goals : [],
      notes: Array.isArray(saved.notes) ? saved.notes : [],
    };

    // Remove only the original bundled records on upgrade; preserve items the student added.
    if (!localStorage.getItem('campusflow-clean-demo-v1')) {
      values.assignments = values.assignments.filter(item => !oldDemo.assignments.some(seed => item.id === seed.id && item.title === seed.title));
      values.exams = values.exams.filter(item => !oldDemo.exams.some(seed => item.id === seed.id && item.name === seed.name));
      values.planner = values.planner.filter(item => !oldDemo.planner.some(seed => item.id === seed.id && item.title === seed.title));
      values.goals = values.goals.filter(item => !oldDemo.goals.some(seed => item.id === seed.id && item.text === seed.text));
      values.notes = values.notes.filter(item => !oldDemo.notes.some(seed => item.id === seed.id && item.title === seed.title));
      localStorage.setItem('campusflow-clean-demo-v1', '1');
    }

    return {
      ...emptyData(),
      ...values,
      planner: values.planner.map(item => ({ ...item, date: item.date || todayISO })),
      profile: { name: typeof saved.profile?.name === 'string' ? saved.profile.name : '' },
    };
  } catch {
    return emptyData();
  }
}

const navItems = [['Overview', '⌂'], ['Assignments', '▤'], ['Study planner', '◷'], ['Exams', '◉'], ['My notes', '▧']];

function App() {
  const [data, setData] = useState(readData);
  const [page, setPage] = useState('Overview');
  const [dark, setDark] = useState(() => localStorage.getItem('campusflow-theme') === 'dark');
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    try { localStorage.setItem('campusflow-data', JSON.stringify(data)); } catch { /* Keep the app usable if storage is unavailable. */ }
  }, [data]);
  useEffect(() => {
    localStorage.setItem('campusflow-theme', dark ? 'dark' : 'light');
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);

  const update = (key, fn) => setData(current => ({ ...current, [key]: fn(current[key]) }));
  const notify = message => { setToast(message); window.setTimeout(() => setToast(''), 2200); };
  const pending = data.assignments.filter(item => !item.done);
  const completedAssignments = data.assignments.filter(item => item.done).length;
  const progress = data.assignments.length ? Math.round(completedAssignments / data.assignments.length * 100) : 0;
  const todaySessions = useMemo(() => data.planner.filter(item => item.date === todayISO).sort((a, b) => a.time.localeCompare(b.time)), [data.planner]);
  const upcomingAssignments = useMemo(() => pending.filter(item => item.due).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4), [pending]);
  const nextExam = useMemo(() => data.exams.filter(item => item.date >= todayISO).sort((a, b) => a.date.localeCompare(b.date))[0], [data.exams]);
  const completedSessions = todaySessions.filter(item => item.done).length;
  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const studentName = data.profile.name || 'Student';
  const openModal = (type, initial = null) => setModal({ type, initial });
  const closeModal = () => setModal(null);
  const daysUntil = date => Math.max(0, Math.ceil((new Date(`${date}T00:00:00`) - new Date(`${todayISO}T00:00:00`)) / 86400000));

  const toggle = (key, id, property) => update(key, items => items.map(item => item.id === id ? { ...item, [property]: !item[property] } : item));
  const remove = (key, id) => { update(key, items => items.filter(item => item.id !== id)); notify('Removed'); };
  const saveItem = (key, item, initial, create) => {
    update(key, items => initial ? items.map(current => current.id === initial.id ? { ...current, ...item, id: initial.id } : current) : [{ ...item, id: Date.now(), ...create }, ...items]);
    closeModal();
    notify(initial ? 'Changes saved' : 'Added successfully');
  };
  const saveAssignment = item => saveItem('assignments', item, modal.initial, { done: false });
  const saveExam = item => saveItem('exams', item, modal.initial, { color: data.exams.length % 2 ? 'blue' : 'purple' });
  const saveSession = item => saveItem('planner', item, modal.initial, { done: false });
  const saveGoal = item => saveItem('goals', item, modal.initial, { done: false });
  const saveNote = item => saveItem('notes', item, modal.initial, { color: 'lavender' });
  const resetDemo = () => {
    if (!window.confirm('Restore the demo workspace? This replaces your current assignments, exams, sessions, goals, notes, and student name.')) return;
    localStorage.setItem('campusflow-clean-demo-v1', '1');
    setData(demoData());
    setPage('Overview');
    notify('Demo workspace restored');
  };
  const goToOverview = id => {
    setPage('Overview');
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 0);
  };

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark">✳</div><span>campus<span className="brand-light">flow</span></span></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{navItems.map(([name, icon]) => <button key={name} title={name} aria-label={name} className={'nav-link ' + (page === name ? 'active' : '')} onClick={() => setPage(name)}><span className="nav-icon">{icon}</span><span>{name}</span>{name === 'Assignments' && <span className="nav-count">{pending.length}</span>}</button>)}</nav>
      <div className="side-divider" />
      <div className="workspace-label">YOUR SPACE</div>
      <button className="nav-link" title="Daily goals" aria-label="Daily goals" onClick={() => goToOverview('goals-card')}><span className="nav-icon">◇</span><span>Daily goals</span></button>
      <button className="nav-link" title="Progress" aria-label="Progress" onClick={() => goToOverview('progress-card')}><span className="nav-icon">↗</span><span>Progress</span></button>
      <button className={'nav-link ' + (page === 'Profile settings' ? 'active' : '')} onClick={() => setPage('Profile settings')} title="Profile settings"><span className="nav-icon">⚙</span><span>Profile settings</span></button>
      <div className="sidebar-spacer" />
      <div className="focus-card"><div className="focus-icon">✦</div><strong>Small steps add up.</strong><p>Build steady habits, one day at a time.</p><div className="focus-dots"><i /><i /><i /><i /><i /></div></div>
      <button className="profile" onClick={() => setPage('Profile settings')} aria-label="Open profile settings" title="Profile settings"><div className="avatar">{studentName.trim().charAt(0).toUpperCase() || 'S'}</div><div className="profile-meta"><strong>{studentName}</strong><span>Personal workspace</span></div></button>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs">My workspace <span>/</span> <b>{page}</b></div><div className="top-actions"><span className="date-chip">▦ &nbsp;{dateLabel}</span><button className="icon-button theme-top" title="Toggle theme" aria-label="Toggle theme" onClick={() => setDark(!dark)}>{dark ? '☼' : '☾'}</button><button className="avatar top-avatar avatar-button" title="Open profile settings" aria-label="Open profile settings" onClick={() => setPage('Profile settings')}>{studentName.trim().charAt(0).toUpperCase() || 'S'}</button></div></header>
      <div className="page-content">
        {page === 'Overview' && <>
          <div className="welcome-row"><div><div className="eyebrow">{dateLabel.toUpperCase()}</div><h1>{greeting}, {studentName} <span className="wave">✦</span></h1><p className="subhead">A little progress each day adds up to big results.</p></div><button className="primary-button" onClick={() => openModal('assignment')}><span>＋</span> Add assignment</button></div>
          <section className="stats-grid">
            <Stat icon="▤" tint="purple" label="Active assignments" value={pending.length} note="Across all courses" />
            <Stat icon="◷" tint="blue" label="Study sessions today" value={`${completedSessions} / ${todaySessions.length}`} note="Sessions completed" />
            <Stat icon="◉" tint="orange" label="Next exam" value={nextExam ? `${daysUntil(nextExam.date)} days` : '—'} note={nextExam?.name || 'No upcoming exams'} />
            <Stat icon="↗" tint="green" label="Overall progress" value={`${progress}%`} note={`${completedAssignments} of ${data.assignments.length} assignments done`} />
          </section>
          <section className="content-grid">
            <div className="card assignments-card"><div className="card-heading"><div><h2>Upcoming assignments</h2><p>Stay on top of what’s next</p></div><button className="text-button" onClick={() => setPage('Assignments')}>View all <span>→</span></button></div>
              {upcomingAssignments.length ? <div className="assignment-list">{upcomingAssignments.map(item => <AssignmentRow key={item.id} item={item} onToggle={() => toggle('assignments', item.id, 'done')} onEdit={() => openModal('assignment', item)} />)}</div> : <Empty icon="▤" title="No upcoming assignments" body="Add your coursework to keep deadlines in view." action={() => openModal('assignment')} actionLabel="Add assignment" />}</div>
            <div className="card goals-card" id="goals-card"><div className="card-heading"><div><h2>Daily goals</h2><p>{data.goals.filter(goal => goal.done).length} of {data.goals.length} completed</p></div><button className="more-button" title="Add a goal" aria-label="Add a goal" onClick={() => openModal('goal')}>＋</button></div>
              <div className="goal-progress"><div className="goal-progress-track"><i style={{ width: `${data.goals.length ? data.goals.filter(goal => goal.done).length / data.goals.length * 100 : 0}%` }} /></div><span>{data.goals.length ? Math.round(data.goals.filter(goal => goal.done).length / data.goals.length * 100) : 0}%</span></div>
              {data.goals.length ? <div className="goal-list">{data.goals.map(goal => <GoalRow key={goal.id} goal={goal} onToggle={() => toggle('goals', goal.id, 'done')} onEdit={() => openModal('goal', goal)} onDelete={() => remove('goals', goal.id)} />)}</div> : <p className="empty-inline">Add a goal for today and track it here.</p>}
              <button className="add-goal" onClick={() => openModal('goal')}>＋ &nbsp; Add a goal</button>
            </div>
          </section>
          <section className="lower-grid"><div className="card planner-card"><div className="card-heading"><div><h2>Today’s study plan</h2><p>Make today count, one session at a time</p></div><button className="text-button" onClick={() => setPage('Study planner')}>Full planner <span>→</span></button></div>
              {todaySessions.length ? <PlannerList items={todaySessions.slice(0, 4)} onToggle={id => toggle('planner', id, 'done')} onEdit={session => openModal('session', session)} /> : <Empty icon="◷" title="No study sessions today" body="Plan a session when you’re ready." action={() => openModal('session')} actionLabel="Add session" />}</div>
            <div className="card progress-card" id="progress-card"><div className="card-heading"><div><h2>Your progress</h2><p>A snapshot of your semester</p></div><span className="trend">↗ On track</span></div><div className="progress-hero"><div className="progress-ring" style={{ '--progress': `${progress}%` }}><div><strong>{progress}%</strong><span>complete</span></div></div><div className="progress-copy"><strong>Keep your momentum</strong><span>You’ve completed {completedAssignments} assignment{completedAssignments === 1 ? '' : 's'} so far.</span></div></div><div className="mini-metrics"><div><span>Completed</span><strong>{completedAssignments}</strong></div><div><span>In progress</span><strong>{pending.length}</strong></div><div><span>Study sessions</span><strong>{completedSessions}</strong></div></div></div></section>
          <section className="lower-grid last-grid"><div className="card exams-card"><div className="card-heading"><div><h2>Exam countdown</h2><p>Prepare with confidence</p></div><button className="text-button" onClick={() => setPage('Exams')}>All exams <span>→</span></button></div>
              {data.exams.length ? <div className="exam-list">{[...data.exams].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 2).map(exam => <ExamRow key={exam.id} item={exam} days={daysUntil} />)}</div> : <Empty icon="◉" title="No exams added" body="Add an exam to see your countdown." action={() => openModal('exam')} actionLabel="Add exam" />}</div>
            <div className="card notes-preview"><div className="card-heading"><div><h2>Quick notes</h2><p>Little thoughts, saved for later</p></div><button className="more-button" title="Add a note" aria-label="Add a note" onClick={() => openModal('note')}>＋</button></div>
              {data.notes.length ? <div className="note-preview-list">{data.notes.slice(0, 2).map(note => <button className="note-preview" key={note.id} onClick={() => setPage('My notes')}><span className={'note-dot ' + note.color} /><span><strong>{note.title}</strong><small>{note.body}</small></span><b>→</b></button>)}</div> : <Empty icon="▧" title="No quick notes yet" body="Save a reminder or idea for later." action={() => openModal('note')} actionLabel="Add note" />}</div></section>
        </>}

        {page === 'Assignments' && <AssignmentsPage items={data.assignments} onAdd={() => openModal('assignment')} onEdit={item => openModal('assignment', item)} onDelete={id => remove('assignments', id)} onToggle={id => toggle('assignments', id, 'done')} />}
        {page === 'Study planner' && <div className="card full-card"><div className="card-heading"><div><h2>Your study planner</h2><p>Add, update, and check off study sessions.</p></div><button className="primary-button small" onClick={() => openModal('session')}>＋ Add session</button></div>{data.planner.length ? <PlannerList items={[...data.planner].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))} showDate showActions onToggle={id => toggle('planner', id, 'done')} onEdit={item => openModal('session', item)} onDelete={id => remove('planner', id)} /> : <Empty icon="◷" title="Your planner is clear" body="Add a session to make a study plan that works for you." action={() => openModal('session')} actionLabel="Add session" />}</div>}
        {page === 'Exams' && <ExamsPage exams={data.exams} days={daysUntil} onAdd={() => openModal('exam')} onEdit={item => openModal('exam', item)} onDelete={id => remove('exams', id)} />}
        {page === 'My notes' && <NotesPage notes={data.notes} onAdd={() => openModal('note')} onEdit={item => openModal('note', item)} onDelete={id => remove('notes', id)} />}
        {page === 'Profile settings' && <ProfilePage profile={data.profile} dark={dark} onThemeChange={setDark} onSave={profile => { update('profile', () => profile); notify('Profile saved'); }} onResetDemo={resetDemo} />}
      </div>
      <footer className="footer">Made for your next big thing <span>✳</span></footer>
    </main>

    {modal?.type === 'assignment' && <AssignmentModal initial={modal.initial} onClose={closeModal} onSave={saveAssignment} />}
    {modal?.type === 'exam' && <ExamModal initial={modal.initial} onClose={closeModal} onSave={saveExam} />}
    {modal?.type === 'session' && <SessionModal initial={modal.initial} onClose={closeModal} onSave={saveSession} />}
    {modal?.type === 'goal' && <GoalModal initial={modal.initial} onClose={closeModal} onSave={saveGoal} />}
    {modal?.type === 'note' && <NoteModal initial={modal.initial} onClose={closeModal} onSave={saveNote} />}
    {toast && <div className="toast" role="status">✓ &nbsp;{toast}</div>}
  </div>;
}

function Stat({ icon, tint, label, value, note }) { return <div className="stat-card"><div className={'stat-icon ' + tint}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>; }
function Empty({ icon, title, body, action, actionLabel }) { return <div className="empty-state"><span>{icon}</span><strong>{title}</strong><p>{body}</p>{action && <button className="text-button" onClick={action}>{actionLabel} →</button>}</div>; }

function AssignmentRow({ item, onToggle, onEdit }) {
  const days = item.due ? Math.ceil((new Date(`${item.due}T00:00:00`) - new Date(`${todayISO}T00:00:00`)) / 86400000) : null;
  return <div className={'assignment-row ' + (item.done ? 'completed' : '')}><button className={'task-check ' + (item.done ? 'checked' : '')} onClick={onToggle} aria-label={item.done ? 'Mark assignment active' : 'Complete assignment'}>{item.done ? '✓' : ''}</button><div className="assignment-main"><strong>{item.title}</strong><span>{item.course}</span></div><span className={'priority ' + (item.priority || 'Medium').toLowerCase()}>{item.priority || 'Medium'}</span><div className="due-date">{item.due && <><span>Due {formatDate(item.due, { month: 'short', day: 'numeric' })}</span><small className={days !== null && days <= 2 ? 'due-soon' : ''}>{days < 0 ? 'Overdue' : days === 0 ? 'Today' : `${days} days left`}</small></>}</div><button className="row-edit" onClick={onEdit} aria-label="Edit assignment">···</button></div>;
}

function GoalRow({ goal, onToggle, onEdit, onDelete }) {
  return <div className={'goal-item ' + (goal.done ? 'is-done' : '')}><label className="goal-toggle"><input type="checkbox" checked={goal.done} onChange={onToggle} /><span className="fake-check">✓</span><span>{goal.text}</span></label><div className="goal-actions"><button className="goal-edit" onClick={onEdit} aria-label="Edit goal">···</button><button className="tiny-delete" onClick={onDelete} aria-label="Delete goal">×</button></div></div>;
}

function PlannerList({ items, onToggle, onEdit, onDelete, showDate = false, showActions = false }) {
  return <div className="timeline">{items.map((item, index) => <div className={'timeline-row ' + (item.done ? 'session-done' : '')} key={item.id}><div className="timeline-time">{showDate ? <><span>{formatDate(item.date, { month: 'short', day: 'numeric' })}</span><small>{item.time}</small></> : item.time}</div><div className="timeline-rail"><span className={item.done ? 'rail-dot done' : index === 0 ? 'rail-dot current' : 'rail-dot'} />{index < items.length - 1 && <i />}</div><div className="session-line"><button className="session-content" onClick={() => onToggle(item.id)} aria-label={item.done ? `Mark ${item.title} not done` : `Mark ${item.title} complete`}><span className="session-title">{item.done && <b>✓ </b>}{item.title}</span><span className="session-subject">{item.subject}</span></button>{showActions && <div className="session-actions"><button onClick={() => onEdit(item)}>Edit</button><button onClick={() => onDelete(item.id)}>Delete</button></div>}</div></div>)}</div>;
}

function ExamRow({ item, days }) { return <div className="exam-row"><div className={'exam-date ' + (item.color || 'purple')}><strong>{formatDate(item.date, { day: '2-digit' })}</strong><span>{formatDate(item.date, { month: 'short' })}</span></div><div className="exam-meta"><strong>{item.name}</strong><span>{item.course}</span></div><div className="exam-count"><strong>{days(item.date)}</strong><span>days</span></div></div>; }

function AssignmentsPage({ items, onAdd, onEdit, onDelete, onToggle }) {
  const [filter, setFilter] = useState('All');
  const filtered = items.filter(item => filter === 'All' || (filter === 'Active' ? !item.done : item.done));
  return <div className="card full-card"><div className="card-heading"><div><h2>All assignments</h2><p>{items.filter(item => !item.done).length} active · {items.filter(item => item.done).length} completed</p></div><button className="primary-button small" onClick={onAdd}>＋ Add assignment</button></div><div className="filter-tabs">{['All', 'Active', 'Completed'].map(value => <button key={value} className={filter === value ? 'selected' : ''} onClick={() => setFilter(value)}>{value}</button>)}</div>{filtered.length ? <div className="assignment-list">{filtered.map(item => <div className="manage-row" key={item.id}><AssignmentRow item={item} onToggle={() => onToggle(item.id)} onEdit={() => onEdit(item)} /><button className="delete-button" onClick={() => onDelete(item.id)}>Delete</button></div>)}</div> : <Empty icon="✦" title="Nothing here yet" body="Add an assignment to see it here." action={onAdd} actionLabel="Add assignment" />}</div>;
}

function ExamsPage({ exams, days, onAdd, onEdit, onDelete }) {
  return <div className="card full-card"><div className="card-heading"><div><h2>Your exams</h2><p>Countdowns to keep your preparation on track</p></div><button className="primary-button small" onClick={onAdd}>＋ Add exam</button></div>{exams.length ? <div className="exam-manage-list">{[...exams].sort((a, b) => a.date.localeCompare(b.date)).map(exam => <div className="exam-manage" key={exam.id}><ExamRow item={exam} days={days} /><div className="record-actions"><button onClick={() => onEdit(exam)}>Edit</button><button onClick={() => onDelete(exam.id)}>Delete</button></div></div>)}</div> : <Empty icon="◉" title="No exams added" body="Add your exam dates to see countdowns here." action={onAdd} actionLabel="Add exam" />}</div>;
}

function NotesPage({ notes, onAdd, onEdit, onDelete }) {
  return <div className="notes-page-head"><div className="notes-toolbar"><div><h2>Your quick notes</h2><p>Capture thoughts before they get away.</p></div><button className="primary-button small" onClick={onAdd}>＋ New note</button></div>{notes.length ? <div className="notes-grid">{notes.map(note => <article className={'note-card ' + note.color} key={note.id}><span className="note-pin">✳</span><h3>{note.title}</h3><p>{note.body || 'No note text yet.'}</p><div className="note-card-actions"><button onClick={() => onEdit(note)}>Edit note</button><button onClick={() => onDelete(note.id)}>Delete</button></div></article>)}</div> : <div className="card"><Empty icon="▧" title="Your notes live here" body="Save an idea, reminder, or useful detail." action={onAdd} actionLabel="New note" /></div>}</div>;
}

function ProfilePage({ profile, dark, onThemeChange, onSave, onResetDemo }) {
  const [name, setName] = useState(profile.name || '');
  useEffect(() => setName(profile.name || ''), [profile.name]);
  return <div className="card profile-settings"><div className="card-heading"><div><h2>Profile settings</h2><p>Personalize your CampusFlow workspace.</p></div></div><form onSubmit={event => { event.preventDefault(); const fields = new FormData(event.currentTarget); onSave({ name: String(fields.get('name') || '').trim() }); }}><label className="profile-name-field">Student name<input name="name" autoComplete="name" maxLength={40} value={name} onChange={event => setName(event.target.value)} placeholder="Enter your name"/><small>This name appears in your dashboard greeting.</small></label><label className="appearance-setting"><span><strong>Dark appearance</strong><small>Use a darker color theme across CampusFlow.</small></span><input type="checkbox" checked={dark} onChange={event => onThemeChange(event.target.checked)} /></label><div className="profile-save"><button className="primary-button">Save profile</button></div></form><div className="demo-reset"><div><strong>Demo data</strong><p>Restore a sample workspace. This replaces the information currently saved in CampusFlow.</p></div><button className="secondary-button" type="button" onClick={onResetDemo}>Reset demo data</button></div></div>;
}

function ModalFrame({ title, subtitle, onClose, onSubmit, children, submitLabel }) {
  return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}><form className="modal" role="dialog" aria-modal="true" aria-label={title} onSubmit={onSubmit}><div className="modal-head"><div><h2>{title}</h2><p>{subtitle}</p></div><button type="button" className="close-button" aria-label="Close" onClick={onClose}>×</button></div>{children}<div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button">{submitLabel}</button></div></form></div>;
}

function AssignmentModal({ initial, onClose, onSave }) {
  const [title, setTitle] = useState(initial?.title || '');
  const [course, setCourse] = useState(initial?.course || '');
  const [due, setDue] = useState(initial?.due || todayISO);
  const [priority, setPriority] = useState(initial?.priority || 'Medium');
  return <ModalFrame title={initial ? 'Edit assignment' : 'New assignment'} subtitle="Keep your coursework in one place." onClose={onClose} onSubmit={event => { event.preventDefault(); const fields = new FormData(event.currentTarget); onSave({ title: String(fields.get('title') || '').trim(), course: String(fields.get('course') || '').trim(), due: String(fields.get('due') || todayISO), priority: String(fields.get('priority') || 'Medium') }); }} submitLabel={initial ? 'Save changes' : 'Add assignment'}><label>Assignment name<input name="title" autoFocus required maxLength={100} value={title} onChange={event => setTitle(event.target.value)} /></label><label>Course or class<input name="course" required maxLength={80} value={course} onChange={event => setCourse(event.target.value)} /></label><div className="form-row"><label>Due date<input name="due" required type="date" value={due} onChange={event => setDue(event.target.value)} /></label><label>Priority<select name="priority" value={priority} onChange={event => setPriority(event.target.value)}><option>Low</option><option>Medium</option><option>High</option></select></label></div></ModalFrame>;
}

function ExamModal({ initial, onClose, onSave }) {
  const [name, setName] = useState(initial?.name || '');
  const [course, setCourse] = useState(initial?.course || '');
  const [date, setDate] = useState(initial?.date || todayISO);
  return <ModalFrame title={initial ? 'Edit exam' : 'Add an exam'} subtitle="Keep your exam dates in view." onClose={onClose} onSubmit={event => { event.preventDefault(); const fields = new FormData(event.currentTarget); onSave({ name: String(fields.get('name') || '').trim(), course: String(fields.get('course') || '').trim(), date: String(fields.get('date') || todayISO) }); }} submitLabel={initial ? 'Save changes' : 'Add exam'}><label>Exam name<input name="name" required autoFocus maxLength={100} value={name} onChange={event => setName(event.target.value)} /></label><label>Course or class<input name="course" required maxLength={80} value={course} onChange={event => setCourse(event.target.value)} /></label><label>Exam date<input name="date" required type="date" value={date} onChange={event => setDate(event.target.value)} /></label></ModalFrame>;
}

function SessionModal({ initial, onClose, onSave }) {
  const [title, setTitle] = useState(initial?.title || '');
  const [subject, setSubject] = useState(initial?.subject || '');
  const [date, setDate] = useState(initial?.date || todayISO);
  const [time, setTime] = useState(initial?.time || '09:00');
  return <ModalFrame title={initial ? 'Edit study session' : 'Add study session'} subtitle="Plan a focused block that fits your day." onClose={onClose} onSubmit={event => { event.preventDefault(); const fields = new FormData(event.currentTarget); onSave({ title: String(fields.get('title') || '').trim(), subject: String(fields.get('subject') || '').trim(), date: String(fields.get('date') || todayISO), time: String(fields.get('time') || '09:00') }); }} submitLabel={initial ? 'Save changes' : 'Add session'}><label>Session name<input name="title" required autoFocus maxLength={100} value={title} onChange={event => setTitle(event.target.value)} /></label><label>Course or subject<input name="subject" required maxLength={80} value={subject} onChange={event => setSubject(event.target.value)} /></label><div className="form-row"><label>Date<input name="date" required type="date" value={date} onChange={event => setDate(event.target.value)} /></label><label>Start time<input name="time" required type="time" value={time} onChange={event => setTime(event.target.value)} /></label></div></ModalFrame>;
}

function GoalModal({ initial, onClose, onSave }) {
  const [text, setText] = useState(initial?.text || '');
  return <ModalFrame title={initial ? 'Edit daily goal' : 'Add a daily goal'} subtitle="Choose one clear step to focus on today." onClose={onClose} onSubmit={event => { event.preventDefault(); const fields = new FormData(event.currentTarget); onSave({ text: String(fields.get('text') || '').trim() }); }} submitLabel={initial ? 'Save changes' : 'Add goal'}><label>Goal<input name="text" required autoFocus maxLength={120} value={text} onChange={event => setText(event.target.value)} placeholder="What would you like to get done?" /></label></ModalFrame>;
}

function NoteModal({ initial, onClose, onSave }) {
  const [title, setTitle] = useState(initial?.title || '');
  const [body, setBody] = useState(initial?.body || '');
  return <ModalFrame title={initial ? 'Edit note' : 'New quick note'} subtitle="Capture a thought and keep it close." onClose={onClose} onSubmit={event => { event.preventDefault(); const fields = new FormData(event.currentTarget); onSave({ title: String(fields.get('title') || '').trim(), body: String(fields.get('body') || '').trim() }); }} submitLabel={initial ? 'Save changes' : 'Save note'}><label>Note title<input name="title" required autoFocus maxLength={100} value={title} onChange={event => setTitle(event.target.value)} /></label><label>Note<textarea name="body" rows="5" maxLength={2000} value={body} onChange={event => setBody(event.target.value)} placeholder="Write a reminder or idea…" /></label></ModalFrame>;
}

export default App;
