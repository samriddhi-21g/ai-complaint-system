import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  AlertTriangle, List, LogOut, Home, ArrowLeft, 
  ShieldCheck, Settings, Upload, Image as ImageIcon, X
} from 'lucide-react';

axios.defaults.baseURL = 'http://localhost:5000';

const LOCATION_GROUPS = {
  "Hostel Rooms": ["H1-101", "H1-102", "H2-201", "H2-202", "H3-301"],
  "Campus Locations": ["Library", "Cafeteria", "Gym", "Hallway", "Parking"],
  "Classrooms": ["Lec Hall 1", "Lec Hall 2", "Lab 101", "Lab 102"]
};

const REPAIR_DATA = {
  "Electrician": ["Tubelight", "Fan", "AC", "Short Circuit", "Switchboard"],
  "Plumbing": ["Tap Leak", "No Water", "No Hot Water", "Drainage"],
  "Carpenter": ["Broken Chair", "Broken Table", "Door Lock", "Cupboard"],
  "Cleanliness": ["Floor Cleaning", "Trash Removal", "Washroom Cleaning"]
};

function App() {
  const [view, setView] = useState('landing'); 
  const [adminTab, setAdminTab] = useState('home'); 
  const [studentAuth, setStudentAuth] = useState({ name: '', roll: '' });
  const [folderView, setFolderView] = useState(null); 
  const [selectedLoc, setSelectedLoc] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [studentForm, setStudentForm] = useState({ group: '', loc: '', cat: '', sub: '', desc: '' });
  const [imageFile, setImageFile] = useState(null); // Image state
  const [pwdForm, setPwdForm] = useState({ old: '', newP: '' });

  useEffect(() => { refreshData(); }, [view]);

  const refreshData = async () => {
    try {
      const res = await axios.get('/api/complaints/all');
      setComplaints(res.data);
    } catch (e) { console.error("Fetch failed"); }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB Limit
        alert("File is too large! Maximum size is 5MB.");
        e.target.value = null;
        setImageFile(null);
      } else {
        setImageFile(file);
      }
    }
  };

  const handleAdminLogin = async () => {
    const pw = prompt("Enter Admin Password:");
    if (!pw) return;
    try {
      const res = await axios.post('/api/complaints/admin-login', { password: pw });
      if (res.data.success) setView('admin-dashboard');
    } catch (e) { alert("Invalid Admin Password"); }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/complaints/admin/change-password', { 
        oldPassword: pwdForm.old, 
        newPassword: pwdForm.newP 
      });
      alert("Password Updated!");
      setPwdForm({ old: '', newP: '' });
    } catch (e) { alert("Failed to update password"); }
  };

  const handleResolve = async (id) => {
    if (window.confirm("Mark as resolved?")) {
      await axios.delete(`/api/complaints/${id}`);
      refreshData();
    }
  };

  // --- STUDENT VIEWS ---
  if (view === 'student-login') return (
    <div style={styles.fullCenter}>
      <div style={styles.card}>
        <ShieldCheck size={40} color="#2563eb" />
        <h2>Student Login</h2>
        <input placeholder="Name" style={styles.input} onChange={e=>setStudentAuth({...studentAuth, name: e.target.value})} />
        <input placeholder="Roll Number" style={styles.input} onChange={e=>setStudentAuth({...studentAuth, roll: e.target.value})} />
        <button style={styles.btn} onClick={() => setView('student-form')}>Login</button>
      </div>
    </div>
  );

  if (view === 'student-form') {
    return (
      <div style={{maxWidth:'500px', margin:'40px auto', padding:'20px'}}>
        <div style={styles.formBox}>
          <h2>New Report</h2>
          <form onSubmit={async (e) => {
            e.preventDefault();
            const formData = new FormData();
            formData.append('group', studentForm.group);
            formData.append('location', studentForm.loc);
            formData.append('category', studentForm.cat);
            formData.append('subCategory', studentForm.sub);
            formData.append('description', studentForm.desc);
            formData.append('studentDetails', JSON.stringify({ name: studentAuth.name, rollNumber: studentAuth.roll }));
            if (imageFile) formData.append('image', imageFile);

            await axios.post('/api/complaints/submit', formData, {
              headers: { 'Content-Type': 'multipart/form-data' }
            });
            alert("Submitted Successfully!");
            setImageFile(null);
            setView('landing');
          }} style={{display:'flex', flexDirection:'column', gap:10}}>
            
            <select style={styles.input} required onChange={e=>setStudentForm({...studentForm, group:e.target.value})}>
              <option value="">-- Sector --</option>
              {Object.keys(LOCATION_GROUPS).map(g => <option key={g} value={g}>{g}</option>)}
            </select>
            <select style={styles.input} required onChange={e=>setStudentForm({...studentForm, loc:e.target.value})}>
              <option value="">-- Location --</option>
              {studentForm.group && LOCATION_GROUPS[studentForm.group].map(l => <option key={l} value={l}>{l}</option>)}
            </select>
            <select style={styles.input} required onChange={e=>setStudentForm({...studentForm, cat:e.target.value})}>
              <option value="">-- Main Category --</option>
              {Object.keys(REPAIR_DATA).map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select style={styles.input} required onChange={e=>setStudentForm({...studentForm, sub:e.target.value})}>
              <option value="">-- Specific Problem --</option>
              {studentForm.cat && REPAIR_DATA[studentForm.cat].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <textarea placeholder="Details..." style={{...styles.input, height:80}} required onChange={e=>setStudentForm({...studentForm, desc:e.target.value})}></textarea>
            
            <div style={styles.fileUploadArea}>
               <label style={styles.fileLabel}>
                 <Upload size={18} /> {imageFile ? imageFile.name : "Upload Evidence (Max 5MB)"}
                 <input type="file" accept="image/*" onChange={handleFileChange} style={{display:'none'}} />
               </label>
               {imageFile && <X size={18} color="red" cursor="pointer" onClick={() => setImageFile(null)} />}
            </div>

            <button type="submit" style={styles.btn}>Submit Report</button>
          </form>
        </div>
      </div>
    );
  }

  // --- ADMIN DASHBOARD ---
  if (view === 'admin-dashboard') {
    return (
      <div style={{maxWidth:'950px', margin:'auto', padding:'20px'}}>
        <header style={styles.header}>
          <h2>Admin Management</h2>
          <button onClick={() => setView('landing')} style={styles.logout}><LogOut size={16}/> Logout</button>
        </header>
        
        <nav style={styles.nav}>
          <button onClick={() => {setAdminTab('home'); setFolderView(null); setSelectedLoc(null);}} style={styles.navTab(adminTab === 'home')}><Home size={18}/> Home</button>
          <button onClick={() => setAdminTab('priority')} style={styles.navTab(adminTab === 'priority')}><AlertTriangle size={18}/> Priority</button>
          <button onClick={() => setAdminTab('all')} style={styles.navTab(adminTab === 'all')}><List size={18}/> All Issues</button>
          <button onClick={() => setAdminTab('security')} style={styles.navTab(adminTab === 'security')}><Settings size={18}/> Security</button>
        </nav>

        {adminTab === 'security' && (
          <div style={styles.formBox}>
            <h3>Account Settings</h3>
            <form onSubmit={handlePasswordChange} style={{marginTop:15}}>
              <input type="password" placeholder="Old Password" style={styles.input} onChange={e=>setPwdForm({...pwdForm, old: e.target.value})} />
              <input type="password" placeholder="New Password" style={styles.input} onChange={e=>setPwdForm({...pwdForm, newP: e.target.value})} />
              <button type="submit" style={styles.btn}>Change Password</button>
            </form>
          </div>
        )}

        {adminTab === 'priority' && (
          <div>
            <h3><AlertTriangle color="#ef4444" inline /> Top 5 Urgent Tasks</h3>
            {[...complaints]
              .sort((a,b) => (b.calculatedPriority || 0) - (a.calculatedPriority || 0))
              .slice(0, 5) 
              .map(c => <ComplaintCard key={c._id} data={c} onResolve={handleResolve} />)}
          </div>
        )}

        {adminTab === 'all' && (
          <div>
            <h3>All Active Reports</h3>
            {complaints.map(c => <ComplaintCard key={c._id} data={c} onResolve={handleResolve} />)}
          </div>
        )}

        {adminTab === 'home' && (
          !folderView ? (
            <div style={styles.grid3}>
              {Object.keys(LOCATION_GROUPS).map(g => (
                <div key={g} onClick={() => setFolderView(g)} style={styles.statCard}>
                   <h3>{g}</h3>
                   <div style={styles.countCircle(complaints.filter(c => c.group === g).length)}>
                     {complaints.filter(c => c.group === g).length}
                   </div>
                </div>
              ))}
            </div>
          ) : !selectedLoc ? (
            <div>
              <button onClick={() => setFolderView(null)} style={styles.backBtn}><ArrowLeft size={16}/> Back</button>
              <div style={styles.grid3}>{LOCATION_GROUPS[folderView].map(l => (
                <div key={l} onClick={() => setSelectedLoc(l)} style={styles.statCard}>
                  <h4>{l}</h4>
                  <div style={styles.countCircle(complaints.filter(c => c.location?.trim() === l).length)}>
                    {complaints.filter(c => c.location?.trim() === l).length}
                  </div>
                </div>
              ))}</div>
            </div>
          ) : (
            <div>
              <button onClick={() => setSelectedLoc(null)} style={styles.backBtn}><ArrowLeft size={16}/> Back</button>
              {complaints.filter(c => c.location?.trim() === selectedLoc).map(c => (
                <ComplaintCard key={c._id} data={c} onResolve={handleResolve} />
              ))}
            </div>
          )
        )}
      </div>
    );
  }

  return (
    <div style={styles.fullCenter}>
      <div style={styles.card}>
        <h1>Uni-Resolve</h1>
        <button style={styles.btn} onClick={() => setView('student-login')}>Student Portal</button>
        <button style={{...styles.btn, background:'#1e293b', marginTop:10}} onClick={handleAdminLogin}>Admin Portal</button>
      </div>
    </div>
  );
}

const ComplaintCard = ({ data, onResolve }) => (
  <div style={styles.compCard(data.calculatedPriority || data.priorityScore)}>
    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
      <span style={styles.categoryBadge}>{data.category || 'Issue'}</span>
      <span style={styles.reportCountBadge}>👥 {data.reportCount || 1} Reports</span>
    </div>
    
    {data.image && (
      <div style={styles.imageContainer}>
         <img src={`http://localhost:5000${data.image}`} alt="Issue" style={styles.previewImage} />
      </div>
    )}

    <h4 style={{margin:'10px 0 5px'}}>{data.subCategory}</h4>
    <p style={{fontSize:'0.85rem', color:'#64748b'}}>📍 {data.location} | Priority: {Math.round(data.calculatedPriority || data.priorityScore)}%</p>
    <p style={{margin:'10px 0', fontSize:'0.9rem'}}>{data.description}</p>
    <button onClick={() => onResolve(data._id)} style={styles.resolveBtn}>Mark Resolved</button>
  </div>
);

const styles = {
  fullCenter: { height:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#f1f5f9' },
  card: { background:'white', padding:'40px', borderRadius:'20px', textAlign:'center', width:'350px', boxShadow:'0 4px 10px rgba(0,0,0,0.1)' },
  btn: { width:'100%', padding:'12px', background:'#2563eb', color:'white', border:'none', borderRadius:'10px', cursor:'pointer', fontWeight:'bold' },
  formBox: { background:'white', padding:'25px', borderRadius:'15px', border:'1px solid #e2e8f0' },
  input: { width:'100%', padding:'12px', borderRadius:'8px', border:'1px solid #cbd5e1', marginBottom:'10px' },
  fileUploadArea: { display:'flex', alignItems:'center', gap:10, padding:'10px', background:'#f8fafc', border:'1px dashed #cbd5e1', borderRadius:'8px', marginBottom:'10px' },
  fileLabel: { flex:1, cursor:'pointer', display:'flex', alignItems:'center', gap:8, fontSize:'0.85rem', color:'#475569' },
  imageContainer: { marginTop:10, borderRadius:8, overflow:'hidden', border:'1px solid #e2e8f0' },
  previewImage: { width:'100%', maxHeight:'200px', objectFit:'cover' },
  header: { display:'flex', justifyContent:'space-between', marginBottom:'20px' },
  nav: { display:'flex', gap:'8px', marginBottom:'20px' },
  navTab: (active) => ({ flex:1, padding:'10px', borderRadius:'8px', border:'none', background:active?'#2563eb':'#fff', color:active?'#fff':'#64748b', fontWeight:'bold', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:5 }),
  grid3: { display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px, 1fr))', gap:'15px' },
  statCard: { background:'white', padding:'20px', borderRadius:'12px', textAlign:'center', border:'1px solid #e2e8f0', cursor:'pointer' },
  countCircle: (c) => ({ width:'30px', height:'30px', borderRadius:'50%', background:c>0?'#fee2e2':'#f1f5f9', display:'inline-flex', alignItems:'center', justifyContent:'center', margin:'10px auto 0', color:c>0?'#ef4444':'#94a3b8', fontWeight:'bold' }),
  backBtn: { background:'none', border:'none', color:'#2563eb', cursor:'pointer', marginBottom:10, fontWeight:'bold', display:'flex', alignItems:'center', gap:5 },
  compCard: (s) => ({ background:'white', padding:'15px', borderRadius:'12px', marginBottom:'10px', borderLeft:`6px solid ${s>70?'#ef4444':'#f59e0b'}`, boxShadow:'0 2px 4px rgba(0,0,0,0.05)' }),
  categoryBadge: { background:'#e0f2fe', color:'#0369a1', padding:'3px 8px', borderRadius:'5px', fontSize:'0.75rem', fontWeight:'bold' },
  reportCountBadge: { background:'#f3f4f6', color:'#374151', padding:'3px 8px', borderRadius:'5px', fontSize:'0.75rem' },
  resolveBtn: { background:'#10b981', color:'white', border:'none', padding:'6px 14px', borderRadius:6, marginTop:10, cursor:'pointer', fontWeight:'bold' },
  logout: { background:'none', border:'none', color:'#ef4444', cursor:'pointer', fontWeight:'bold', display:'flex', alignItems:'center', gap:5 }
};

export default App;