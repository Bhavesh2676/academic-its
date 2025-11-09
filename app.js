/* app.js — Single-file logic (vanilla JS)
   Purpose: Academic Institution Management System (Option B)
   DSA components:
    - Tree (hierarchy): AdminTree class
    - Graph (relationships): RelationGraph class (adj list)
    - HashMap: Maps for quick lookup
    - Arrays: lists for tables
   Data persisted to localStorage (demo)
*/

/* ---------- Utilities & DSA Classes ---------- */

// Simple id generator
function uid(prefix='id'){ return prefix + '-' + Math.random().toString(36).slice(2,8); }

/* ---------- Tree for hierarchical admin structure ---------- */
class AdminNode {
  constructor(id,name,role){
    this.id = id;
    this.name = name;
    this.role = role;
    this.children = [];
  }
}
class AdminTree {
  constructor(rootName='MIT ADT University'){
    this.root = new AdminNode('root', rootName, 'Head');
  }
  // add node under parentId
  addNode(parentId, name, role){
    const parent = this.findNode(parentId);
    if(!parent) return null;
    const node = new AdminNode(uid(role.toLowerCase()), name, role);
    parent.children.push(node);
    return node;
  }
  deleteNode(nodeId){
    if(nodeId === this.root.id) return false;
    const parent = this.findParent(nodeId);
    if(!parent) return false;
    parent.children = parent.children.filter(c => c.id !== nodeId);
    return true;
  }
  // DFS search
  findNode(id, node=this.root){
    if(node.id === id) return node;
    for(const ch of node.children){
      const res = this.findNode(id, ch);
      if(res) return res;
    }
    return null;
  }
  findParent(childId, node=this.root){
    if(!node.children) return null;
    for(const ch of node.children){
      if(ch.id === childId) return node;
      const res = this.findParent(childId, ch);
      if(res) return res;
    }
    return null;
  }
  // For parent dropdown (flatten)
  flatten(node=this.root, depth=0, arr=[]){
    arr.push({id: node.id, name: node.name, role: node.role, depth});
    node.children.forEach(ch=> this.flatten(ch, depth+1, arr));
    return arr;
  }
  // BFS from a faculty node to list students via Graph (done externally)
}

/* ---------- Graph for relationships (course <-> student <-> faculty) ---------- */
class RelationGraph {
  constructor(){
    // nodes: id -> {id,type,label}
    this.nodes = {};
    // adjacency: id -> [ids]
    this.adj = {};
  }
  addNode(id, type, label){
    this.nodes[id] = {id,type,label};
    if(!this.adj[id]) this.adj[id]=[];
  }
  addEdge(a,b){
    if(!this.adj[a]) this.adj[a]=[];
    if(!this.adj[b]) this.adj[b]=[];
    if(!this.adj[a].includes(b)) this.adj[a].push(b);
    if(!this.adj[b].includes(a)) this.adj[b].push(a);
  }
  removeEdge(a,b){
    this.adj[a] = (this.adj[a]||[]).filter(x=>x!==b);
    this.adj[b] = (this.adj[b]||[]).filter(x=>x!==a);
  }
  removeNode(id){
    delete this.nodes[id];
    (this.adj[id]||[]).forEach(nb=> this.adj[nb] = this.adj[nb].filter(x=>x!==id));
    delete this.adj[id];
  }
  // BFS
  bfs(startId){
    const visited = new Set();
    const q = [];
    if(!this.nodes[startId]) return [];
    q.push(startId); visited.add(startId);
    while(q.length){
      const u = q.shift();
      (this.adj[u]||[]).forEach(v=>{
        if(!visited.has(v)){ visited.add(v); q.push(v); }
      });
    }
    return Array.from(visited);
  }
  // DFS
  dfs(startId){
    const visited = new Set();
    const rec = u => {
      visited.add(u);
      (this.adj[u]||[]).forEach(v => { if(!visited.has(v)) rec(v); });
    };
    if(!this.nodes[startId]) return [];
    rec(startId);
    return Array.from(visited);
  }
}

/* ---------- Application State & Sample Data ---------- */

const storageKey = 'ims_demo_v1';
let state = {
  tree: null,      // AdminTree
  graph: null,     // RelationGraph
  departments: [], // array of {id,name,hodId?}
  faculty: [],     // {id,name,deptId}
  students: [],    // {id,name,deptId}
  courses: []      // {id,name,facultyId}
};

// Create instances
function freshSetup(){
  state.tree = new AdminTree('MIT ADT University');
  state.graph = new RelationGraph();
  // sample departments
  addDepartment('CSE'); addDepartment('AIML'); addDepartment('ENTC');
  // sample faculty
  addFaculty('Prof. Pooja Oza','CSE');
  addFaculty('Prof. Moushmee Kuri','CSE');
  addFaculty('Dr. Arjun Patil','AIML');
  // sample students
  addStudent('Bhavesh Shelar','CSE');
  addStudent('Sumit Birajdar','CSE');
  addStudent('Riya Sharma','AIML');
  // sample courses
  addCourse('Data Structures','Prof. Pooja Oza');
  addCourse('Algorithms','Prof. Pooja Oza');
  addCourse('Intro to AI','Dr. Arjun Patil');
  // create relationships: enroll students to courses
  enrollStudentToCourse(findStudentByName('Bhavesh Shelar').id, findCourseByName('Data Structures').id);
  enrollStudentToCourse(findStudentByName('Sumit Birajdar').id, findCourseByName('Data Structures').id);
  enrollStudentToCourse(findStudentByName('Riya Sharma').id, findCourseByName('Intro to AI').id);
}

/* ---------- Helper API (wrap state operations) ---------- */

function persist(){ localStorage.setItem(storageKey, JSON.stringify(state)); }
function loadState(){
  const raw = localStorage.getItem(storageKey);
  if(!raw) return false;
  try{
    const parsed = JSON.parse(raw);
    // rebuild DSA structures
    state.departments = parsed.departments || [];
    state.faculty = parsed.faculty || [];
    state.students = parsed.students || [];
    state.courses = parsed.courses || [];
    // tree
    const tree = new AdminTree(parsed.tree?.root?.name || 'MIT ADT University');
    tree.root = parsed.tree.root || tree.root;
    state.tree = tree;
    // graph
    const graph = new RelationGraph();
    Object.entries(parsed.graph?.nodes||{}).forEach(([k,v])=> graph.addNode(k,v.type,v.label));
    Object.entries(parsed.graph?.adj||{}).forEach(([k,arr])=> arr.forEach(nb=> graph.addEdge(k,nb)));
    state.graph = graph;
    return true;
  }catch(e){ console.error('load failed',e); return false;}
}

/* Department operations */
function addDepartment(name){
  const id = uid('dept');
  state.departments.push({id,name,hodId:null});
  // also add to tree under root
  state.tree.addNode(state.tree.root.id, name, 'Department');
  persist();
  return id;
}
function removeDepartment(id){
  state.departments = state.departments.filter(d=>d.id!==id);
  // remove from tree (match by name)
  const arr = state.tree.flatten();
  const node = arr.find(x => x.name === (state.departments.find(d=>d.id===id)?.name));
  persist();
}

/* Faculty operations */
function addFaculty(name, deptName){
  const id = uid('fac');
  // find dept id by name (or first matching)
  const dept = state.departments.find(d => d.name === deptName) || state.departments[0] || {id:'dept-unknown',name:deptName};
  state.faculty.push({id,name,deptId:dept.id});
  // add to tree under department: find tree node with name == dept.name
  const leaf = state.tree.flatten().find(n=>n.name === dept.name);
  const parentId = leaf ? leaf.id : state.tree.root.id;
  const node = state.tree.addNode(parentId, name, 'Faculty');
  // graph node
  state.graph.addNode(id,'faculty',name);
  persist();
  return id;
}
function findFacultyByName(name){ return state.faculty.find(f=>f.name===name) || null; }

/* Student operations */
function addStudent(name, deptName){
  const id = uid('stu');
  const dept = state.departments.find(d => d.name === deptName) || state.departments[0] || {id:'dept-unknown'};
  state.students.push({id,name,deptId:dept.id});
  // graph node
  state.graph.addNode(id,'student',name);
  persist();
  return id;
}
function findStudentByName(name){ return state.students.find(s=>s.name===name) || null; }

/* Course operations */
function addCourse(title, facultyName){
  const id = uid('course');
  const fac = state.faculty.find(f=>f.name===facultyName) || state.faculty[0] || {id:'fac-unknown', name: facultyName};
  state.courses.push({id,title,facultyId:fac.id});
  state.graph.addNode(id,'course',title);
  // link course <-> faculty
  state.graph.addEdge(id, fac.id);
  persist();
  return id;
}
function findCourseByName(name){ return state.courses.find(c=>c.title===name) || null; }

/* Enrollment (graph edge course <-> student) */
function enrollStudentToCourse(studentId, courseId){
  state.graph.addEdge(studentId, courseId);
  persist();
}

/* Quick HashMap lookups (Map for O(1)-like behavior) */
function buildMaps(){
  const facById = new Map(), facByName = new Map();
  state.faculty.forEach(f=>{ facById.set(f.id,f); facByName.set(f.name.toLowerCase(),f); });
  const stuById = new Map(), stuByName = new Map();
  state.students.forEach(s=>{ stuById.set(s.id,s); stuByName.set(s.name.toLowerCase(),s); });
  return {facById, facByName, stuById, stuByName};
}

/* ---------- Activity log ---------- */
function pushActivity(text){
  const list = document.getElementById('activity-list');
  const li = document.createElement('li'); li.textContent = `${new Date().toLocaleString()}: ${text}`;
  list.prepend(li);
}

/* ---------- UI binding ---------- */

const loginScreen = document.getElementById('login-screen');
const appNode = document.getElementById('app');
const userWelcome = document.getElementById('user-welcome');
const pageTitle = document.getElementById('page-title');

function showPage(name){
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  const el = document.getElementById(name);
  if(el) el.classList.add('active');
  // highlight button
  document.querySelectorAll('.side-btn').forEach(b=>b.classList.remove('active'));
  document.querySelectorAll(`.side-btn[data-page="${name}"]`).forEach(b=>b.classList.add('active'));
  pageTitle.textContent = name.charAt(0).toUpperCase() + name.slice(1);
}

document.getElementById('login-btn').addEventListener('click', ()=>{
  const user = document.getElementById('login-username').value || 'Admin';
  // demo login: show app shell
  loginScreen.classList.remove('active');
  loginScreen.classList.add('hidden');
  appNode.classList.remove('hidden');
  appNode.classList.add('app');
  userWelcome.textContent = `Welcome, ${user}`;
  // load or init
  if(!loadState()){
    freshSetup();
    persist();
  }
  rerenderAll();
});

document.getElementById('logout').addEventListener('click', ()=>{
  location.reload();
});

/* sidebar clicks */
document.querySelectorAll('.side-btn[data-page]').forEach(btn=>{
  btn.addEventListener('click', ()=> showPage(btn.dataset.page));
});

/* Quick action bindings */
document.getElementById('qa-add-dept').addEventListener('click', ()=> showPage('departments'));
document.getElementById('qa-add-fac').addEventListener('click', ()=> showPage('faculty'));
document.getElementById('qa-add-stud').addEventListener('click', ()=> showPage('students'));
document.getElementById('qa-add-course').addEventListener('click', ()=> showPage('courses'));

/* Dashboard stats */
function updateStats(){
  document.getElementById('stat-depts').textContent = state.departments.length;
  document.getElementById('stat-fac').textContent = state.faculty.length;
  document.getElementById('stat-stud').textContent = state.students.length;
  document.getElementById('stat-courses').textContent = state.courses.length;
}

/* Search (hashmap lookup) */
document.getElementById('btn-search').addEventListener('click', ()=>{
  const q = document.getElementById('quick-search').value.trim().toLowerCase();
  if(!q){ document.getElementById('quick-search-output').textContent = 'Enter a name or id'; return; }
  const maps = buildMaps();
  const fac = maps.facByName.get(q) || maps.facById.get(q);
  const stu = maps.stuByName.get(q) || maps.stuById.get(q);
  if(fac) document.getElementById('quick-search-output').textContent = `Faculty found: ${fac.name} (id: ${fac.id})`;
  else if(stu) document.getElementById('quick-search-output').textContent = `Student found: ${stu.name} (id: ${stu.id})`;
  else document.getElementById('quick-search-output').textContent = 'No matches';
});

/* Departments page */
document.getElementById('add-dept-btn').addEventListener('click', ()=>{
  const name = document.getElementById('dept-name').value.trim();
  if(!name) return alert('Enter department name');
  addDepartment(name);
  pushActivity(`Department added: ${name}`);
  rerenderAll();
  document.getElementById('dept-name').value='';
});

/* Faculty page */
function buildDeptOptions(selectEl){
  selectEl.innerHTML='';
  state.departments.forEach(d=>{
    const opt = document.createElement('option'); opt.value = d.name; opt.textContent = d.name;
    selectEl.appendChild(opt);
  });
}
document.getElementById('add-fac-btn').addEventListener('click', ()=>{
  const name = document.getElementById('fac-name').value.trim();
  const dept = document.getElementById('fac-dept').value;
  if(!name) return alert('Enter faculty name');
  addFaculty(name, dept);
  pushActivity(`Faculty added: ${name}`);
  rerenderAll();
  document.getElementById('fac-name').value='';
});

/* Students page */
document.getElementById('add-stud-btn').addEventListener('click', ()=>{
  const name = document.getElementById('stud-name').value.trim();
  const dept = document.getElementById('stud-dept').value;
  if(!name) return alert('Enter student name');
  addStudent(name, dept);
  pushActivity(`Student added: ${name}`);
  rerenderAll();
  document.getElementById('stud-name').value='';
});

/* Courses page */
document.getElementById('add-course-btn').addEventListener('click', ()=>{
  const title = document.getElementById('course-name').value.trim();
  const facName = document.getElementById('course-fac').value;
  if(!title) return alert('Enter course title');
  addCourse(title, facName);
  pushActivity(`Course created: ${title} (faculty: ${facName})`);
  rerenderAll();
  document.getElementById('course-name').value='';
});

/* Graph run */
document.getElementById('graph-run').addEventListener('click', ()=>{
  const start = document.getElementById('graph-start').value;
  const op = document.getElementById('graph-op').value;
  if(!start) return alert('Choose start node');
  const arr = (op==='bfs') ? state.graph.bfs(start) : state.graph.dfs(start);
  const labels = arr.map(id => state.graph.nodes[id] ? `${state.graph.nodes[id].label} (${state.graph.nodes[id].type})` : id);
  document.getElementById('graph-output').textContent = `${op.toUpperCase()} visited (${arr.length}):\n` + labels.join('\n');
});
document.getElementById('graph-reset').addEventListener('click', ()=> document.getElementById('graph-output').textContent='');

/* Export / Import JSON */
document.getElementById('export-data').addEventListener('click', ()=>{
  const dump = JSON.stringify({
    departments: state.departments,
    faculty: state.faculty,
    students: state.students,
    courses: state.courses,
    tree: state.tree,
    graph: { nodes: state.graph.nodes, adj: state.graph.adj }
  }, null, 2);
  const blob = new Blob([dump], {type:'application/json'}), url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'ims_data.json'; a.click();
  URL.revokeObjectURL(url);
});
document.getElementById('import-data').addEventListener('click', ()=> document.getElementById('import-file').click());
document.getElementById('import-file').addEventListener('change', (e)=>{
  const f = e.target.files[0];
  if(!f) return;
  const reader = new FileReader();
  reader.onload = () => {
    try{
      const parsed = JSON.parse(reader.result);
      localStorage.setItem(storageKey, JSON.stringify(parsed));
      alert('Imported. Reloading...');
      location.reload();
    }catch(err){ alert('Invalid JSON'); }
  };
  reader.readAsText(f);
});

/* Tree UI (render and operations) */
let selectedTreeNodeId = null;
function renderTreeView(){
  const view = document.getElementById('tree-view');
  view.innerHTML = '';
  function build(node){
    const el = document.createElement('div');
    el.className = 'tree-node';
    el.innerHTML = `<div class="tn-header"><strong>${node.name}</strong> <span class="muted">(${node.role})</span></div>`;
    el.addEventListener('click', (e)=>{ e.stopPropagation(); selectedTreeNodeId = node.id; document.getElementById('tree-selected').textContent = `${node.name} • ${node.role} • ${node.id}`; });
    if(node.children && node.children.length){
      const children = document.createElement('div');
      children.className = 'tn-children';
      node.children.forEach(ch => children.appendChild(build(ch)));
      el.appendChild(children);
    }
    return el;
  }
  view.appendChild(build(state.tree.root));
  // populate parent dropdown
  const sel = document.getElementById('new-node-parent');
  sel.innerHTML='';
  state.tree.flatten().forEach(x=>{
    const opt = document.createElement('option');
    opt.value = x.id; opt.textContent = `${'—'.repeat(x.depth)} ${x.name} (${x.role})`;
    sel.appendChild(opt);
  });
}
document.getElementById('add-tree-node').addEventListener('click', ()=>{
  const name = document.getElementById('new-node-name').value.trim();
  const role = document.getElementById('new-node-role').value;
  const parent = document.getElementById('new-node-parent').value;
  if(!name) return alert('Enter name');
  state.tree.addNode(parent, name, role);
  pushActivity(`Tree node added: ${name} (${role})`);
  persist(); rerenderAll();
  document.getElementById('new-node-name').value='';
});
document.getElementById('del-tree-node').addEventListener('click', ()=>{
  if(!selectedTreeNodeId) return alert('Select a node first');
  if(selectedTreeNodeId === state.tree.root.id) return alert('Cannot delete root');
  state.tree.deleteNode(selectedTreeNodeId);
  selectedTreeNodeId = null; document.getElementById('tree-selected').textContent='None';
  persist(); rerenderAll();
});

/* Tree DSA op: list students under selected faculty using BFS on graph */
document.getElementById('list-under-faculty').addEventListener('click', ()=>{
  if(!selectedTreeNodeId) return alert('Select faculty in tree');
  // confirm node is faculty
  const node = state.tree.findNode(selectedTreeNodeId);
  if(!node || node.role.toLowerCase()!=='faculty') return alert('Select a faculty node in the tree');
  // find faculty id in state.faculty by name
  const fac = state.faculty.find(f=>f.name === node.name);
  if(!fac) return alert('Faculty not found in records');
  const visited = state.graph.bfs(fac.id);
  // filter students
  const students = visited.filter(id => state.graph.nodes[id] && state.graph.nodes[id].type === 'student')
                          .map(id => state.graph.nodes[id].label);
  document.getElementById('tree-op-output').textContent = `Students taught (via BFS):\n` + (students.length? students.join('\n') : 'None');
});

/* Graph dropdowns population */
function populateGraphStart(){
  const sel = document.getElementById('graph-start');
  sel.innerHTML='';
  Object.values(state.graph.nodes).forEach(n=>{
    const opt = document.createElement('option'); opt.value=n.id; opt.textContent=`${n.label} — ${n.type}`;
    sel.appendChild(opt);
  });
}

/* Render tables */
function renderTables(){
  // Depts
  const dt = document.querySelector('#dept-table tbody'); dt.innerHTML='';
  state.departments.forEach(d=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${d.id}</td><td>${d.name}</td><td>${d.hodId || '-'}</td><td><button data-id="${d.id}" class="btn small">Edit</button></td>`;
    dt.appendChild(tr);
  });
  // Faculty
  const ft = document.querySelector('#fac-table tbody'); ft.innerHTML='';
  state.faculty.forEach(f=>{
    const dept = state.departments.find(d=>d.id===f.deptId);
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${f.id}</td><td>${f.name}</td><td>${dept?dept.name:'-'}</td><td><button data-id="${f.id}" class="btn small">View</button></td>`;
    ft.appendChild(tr);
  });
  // Students
  const st = document.querySelector('#stud-table tbody'); st.innerHTML='';
  state.students.forEach(s=>{
    const dept = state.departments.find(d=>d.id===s.deptId);
    const enrolled = Object.keys(state.graph.adj).filter(k=>{
      return (state.graph.nodes[k] && state.graph.nodes[k].type==='course') && (state.graph.adj[s.id]||[]).includes(k);
    });
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${s.id}</td><td>${s.name}</td><td>${dept?dept.name:'-'}</td><td>${enrolled.length}</td>`;
    st.appendChild(tr);
  });
  // Courses
  const ct = document.querySelector('#course-table tbody'); ct.innerHTML='';
  state.courses.forEach(c=>{
    const fac = state.faculty.find(f=>f.id===c.facultyId);
    const enrolled = (state.graph.adj[c.id]||[]).filter(id => state.graph.nodes[id] && state.graph.nodes[id].type === 'student');
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${c.id}</td><td>${c.title}</td><td>${fac?fac.name:'-'}</td><td>${enrolled.length}</td><td><button class="btn small" data-id="${c.id}">View</button></td>`;
    ct.appendChild(tr);
  });
}

/* populate selects (department/faculty lists) */
function populateSelects(){
  buildDeptOptions(document.getElementById('fac-dept'));
  buildDeptOptions(document.getElementById('stud-dept'));
  // faculty select for course creation
  const courseFac = document.getElementById('course-fac'); courseFac.innerHTML='';
  state.faculty.forEach(f=>{
    const opt = document.createElement('option'); opt.value = f.name; opt.textContent = f.name;
    courseFac.appendChild(opt);
  });
  populateGraphStart();
}

/* rebuild all UI */
function rerenderAll(){
  updateStats();
  renderTreeView();
  renderTables();
  populateSelects();
  populateGraphStart();
}

/* init app either from storage or fresh data */
(function boot(){
  if(!loadState()){
    freshSetup();
    persist();
  }
  // If login already in session (not implemented), show app; else wait for login.
  // But pre-fill some UI elements so when user logs in things are ready
  rerenderAll();
})();