import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  AlertTriangle, List, LogOut, Home, ArrowLeft, 
  ShieldCheck, Settings, Upload, Image as ImageIcon, X, Sparkles, AlertOctagon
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
  const [imageFile, setImageFile] = useState(null);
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
    if (file && file.size > 5 * 1024 * 1024) {
      alert("File too large! Max 5MB.");
      e.target.value = null;
      setImageFile(null);
    } else {
      setImageFile(file);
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
      await axios.put('/api/complaints/change-password', { 
        currentPassword: pwdForm.old, 
        newPassword: pwdForm.newP 
      });
      alert("Password Updated!");
      setPwdForm({ old: '', newP: '' });
    } catch (e) { alert("Update failed"); }
  };

  const handleResolve = async (id) => {
    if (window.confirm("Mark as resolved?")) {
      await axios.delete(`/api/complaints/${id}`);
      refreshData();
    }
  };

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

  if (view === 'student-form') return (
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

          await axios.post('/api/complaints/submit', formData);
          alert("Submitted Successfully! AI is analyzing your report...");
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
          <textarea placeholder="Describe the issue... AI will detect urgency automatically." style={{...styles.input, height:80}} required onChange={e=>setStudentForm({...studentForm, desc:e.target.value})}></textarea>
          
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

  if (view === 'admin-dashboard') return (
    <div style={{maxWidth:'950px', margin:'auto', padding:'20px'}}>
      <header style={styles.header}>
        <h2 style={{display:'flex', alignItems:'center', gap:10}}><Sparkles color="#2563eb" fill="#2563eb" size={20}/> AI-Admin Dashboard</h2>
        <button onClick={() => setView('landing')} style={styles.logout}><LogOut size={16}/> Logout</button>
      </header>
      
      <nav style={styles.nav}>
        <button onClick={() => {setAdminTab('home'); setFolderView(null); setSelectedLoc(null);}} style={styles.navTab(adminTab === 'home')}><Home size={18}/> Home</button>
        <button onClick={() => setAdminTab('priority')} style={styles.navTab(adminTab === 'priority')}><AlertTriangle size={18}/> AI Priority</button>
        <button onClick={() => setAdminTab('all')} style={styles.navTab(adminTab === 'all')}><List size={18}/> All Issues</button>
        <button onClick={() => setAdminTab('security')} style={styles.navTab(adminTab === 'security')}><Settings size={18}/> Security</button>
      </nav>

      {adminTab === 'security' && (
        <div style={styles.formBox}>
          <h3>Account Settings</h3>
          <form onSubmit={handlePasswordChange} style={{marginTop:15}}>
            <input type="password" placeholder="Old Password" style={styles.input} onChange={e=>setPwdForm({...pwdForm, old: e.target.value})} />
            <input type="password" placeholder="New Password" style={styles.input} onChange={e=>setPwdForm({...pwdForm, newP: e.target.value})} />
            <button type="submit" style={styles.btn}>Update Security</button>
          </form>
        </div>
      )}

      {adminTab === 'priority' && (
        <div>
          <h3 style={{color:'#ef4444', display:'flex', alignItems:'center', gap:8}}><AlertOctagon /> Critical Tasks (AI Filtered)</h3>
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

  return (
    <div style={styles.fullCenter}>
      <div style={styles.card}>
        <h1 style={{color:'#1e293b', marginBottom:5}}>Uni-Resolve</h1>
        <p style={{fontSize:'0.85rem', color:'#64748b', marginBottom:25}}>AI-Powered Complaint System</p>
        <button style={styles.btn} onClick={() => setView('student-login')}>Student Portal</button>
        <button style={{...styles.btn, background:'#1e293b', marginTop:10}} onClick={handleAdminLogin}>Admin Portal</button>
      </div>
    </div>
  );
}

const ComplaintCard = ({ data, onResolve }) => {
  const score = Math.round(data.calculatedPriority || data.priorityScore);
  const isEmergency = score >= 85;

  return (
    <div style={styles.compCard(score)}>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start'}}>
        <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
          <span style={styles.categoryBadge}>{data.category}</span>
          {isEmergency && (
            <span style={styles.dangerBadge}><AlertOctagon size={12}/> AI: SAFETY RISK</span>
          )}
        </div>
        <span style={styles.reportCountBadge}>👥 {data.reportCount} Reports</span>
      </div>
      
      {data.image && (
        <div style={styles.imageContainer}>
           <img src={`http://localhost:5000${data.image}`} alt="Issue" style={styles.previewImage} />
        </div>
      )}

      <h4 style={{margin:'12px 0 5px'}}>{data.subCategory}</h4>
      <p style={{fontSize:'0.85rem', color:'#64748b', fontWeight:'500'}}>
        📍 {data.location} | <span style={{color: score > 70 ? '#ef4444' : '#f59e0b'}}>Urgency: {score}%</span>
      </p>
      <p style={{margin:'10px 0', fontSize:'0.9rem', color:'#334155', lineHeight:'1.4'}}>{data.description}</p>
      
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginTop:15}}>
        <button onClick={() => onResolve(data._id)} style={styles.resolveBtn}>Resolve Issue</button>
        {isEmergency && <small style={{color:'#ef4444', fontStyle:'italic'}}>*AI escalated due to hazard detection</small>}
      </div>
    </div>
  );
};

const styles = {
  fullCenter: { height:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#f1f5f9' },
  card: { background:'white', padding:'40px', borderRadius:'24px', textAlign:'center', width:'380px', boxShadow:'0 10px 25px -5px rgba(0,0,0,0.1)' },
  btn: { width:'100%', padding:'14px', background:'#2563eb', color:'white', border:'none', borderRadius:'12px', cursor:'pointer', fontWeight:'bold', transition:'0.2s' },
  formBox: { background:'white', padding:'25px', borderRadius:'15px', border:'1px solid #e2e8f0', boxShadow:'0 4px 6px -1px rgba(0,0,0,0.05)' },
  input: { width:'100%', padding:'12px', borderRadius:'8px', border:'1px solid #cbd5e1', marginBottom:'10px', fontSize:'0.95rem' },
  fileUploadArea: { display:'flex', alignItems:'center', gap:10, padding:'12px', background:'#f8fafc', border:'2px dashed #cbd5e1', borderRadius:'10px', marginBottom:'10px' },
  fileLabel: { flex:1, cursor:'pointer', display:'flex', alignItems:'center', gap:8, fontSize:'0.85rem', color:'#475569', fontWeight:'500' },
  imageContainer: { marginTop:12, borderRadius:12, overflow:'hidden', border:'1px solid #e2e8f0', maxHeight:'250px' },
  previewImage: { width:'100%', height:'100%', objectFit:'cover' },
  header: { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'25px' },
  nav: { display:'flex', gap:'10px', marginBottom:'25px', background:'#fff', padding:'5px', borderRadius:'12px', boxShadow:'0 1px 3px rgba(0,0,0,0.1)' },
  navTab: (active) => ({ flex:1, padding:'12px', borderRadius:'10px', border:'none', background:active?'#2563eb':'transparent', color:active?'#fff':'#64748b', fontWeight:'bold', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }),
  grid3: { display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(220px, 1fr))', gap:'20px' },
  statCard: { background:'white', padding:'25px', borderRadius:'16px', textAlign:'center', border:'1px solid #e2e8f0', cursor:'pointer', transition:'0.2s' },
  countCircle: (c) => ({ width:'35px', height:'35px', borderRadius:'50%', background:c>0?'#fee2e2':'#f1f5f9', display:'inline-flex', alignItems:'center', justifyContent:'center', margin:'12px auto 0', color:c>0?'#ef4444':'#94a3b8', fontWeight:'bold' }),
  backBtn: { background:'none', border:'none', color:'#2563eb', cursor:'pointer', marginBottom:15, fontWeight:'bold', display:'flex', alignItems:'center', gap:5 },
  compCard: (s) => ({ background:'white', padding:'20px', borderRadius:'16px', marginBottom:'15px', borderLeft:`8px solid ${s>80?'#ef4444': s>50 ? '#f59e0b' : '#10b981'}`, boxShadow:'0 4px 6px -1px rgba(0,0,0,0.1)' }),
  categoryBadge: { background:'#e0f2fe', color:'#0369a1', padding:'4px 10px', borderRadius:'6px', fontSize:'0.75rem', fontWeight:'bold' },
  dangerBadge: { background:'#fee2e2', color:'#b91c1c', padding:'4px 10px', borderRadius:'6px', fontSize:'0.75rem', fontWeight:'bold', display:'flex', alignItems:'center', gap:4, border:'1px solid #fca5a5' },
  reportCountBadge: { background:'#f3f4f6', color:'#374151', padding:'4px 10px', borderRadius:'6px', fontSize:'0.75rem', fontWeight:'600' },
  resolveBtn: { background:'#10b981', color:'white', border:'none', padding:'8px 18px', borderRadius:8, cursor:'pointer', fontWeight:'bold' },
  logout: { background:'none', border:'none', color:'#ef4444', cursor:'pointer', fontWeight:'bold', display:'flex', alignItems:'center', gap:5 }
};

export default App;