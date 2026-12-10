import L from 'leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import { getNoiseCategory, validateBackup, filterReadingsByRange } from './utils/noise.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import Auth from './Auth';
import { apiRequest, setAuthToken } from './api';
import {
  Activity, AlertTriangle, AudioLines, Bell, BookOpen, CalendarDays, Check,
  ChevronDown, ChevronRight, CircleHelp, Clock3, Download, Gauge, Globe2,
  LayoutDashboard, LifeBuoy, LocateFixed, Map, MapPin, Menu, Mic, Moon,
  MoreHorizontal, Navigation, Plus, Radio, Search, Settings, ShieldCheck,
  SlidersHorizontal, Info, Sun, Volume2, Waves, Wind, X, Zap, FileUp, FileDown, Command, BellRing
} from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Marker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import "react-leaflet-cluster/lib/assets/MarkerCluster.css";
import "react-leaflet-cluster/lib/assets/MarkerCluster.Default.css";

const initialReadings = [
  {id:1,place:'City Center',area:'Commercial',db:78.4,time:'10:42 AM',date:'Today',lat:31.224, lng:75.769},
  {id:2,place:'University Campus',area:'Educational',db:48.2,time:'10:30 AM',date:'Today',lat:31.252, lng:75.704},
  {id:3,place:'Bus Terminal',area:'Transport',db:86.1,time:'10:18 AM',date:'Today',lat:31.219, lng:75.773},
  {id:4,place:'Model Town',area:'Residential',db:56.7,time:'09:55 AM',date:'Today',lat:31.231, lng:75.782},
  {id:5,place:'Industrial Estate',area:'Industrial',db:91.3,time:'09:40 AM',date:'Today',lat:31.205, lng:75.748},
  {id:6,place:'Green Park',area:'Residential',db:42.6,time:'09:22 AM',date:'Today',lat:31.243, lng:75.733},
  {id:7,place:'Railway Station',area:'Transport',db:81.8,time:'Yesterday',date:'Yesterday',lat:31.218, lng:75.769},
  {id:8,place:'Hospital Road',area:'Sensitive',db:62.4,time:'Yesterday',date:'Yesterday',lat:31.238, lng:75.711}
];
const trendData = [
 {time:'6 AM',level:42},{time:'8 AM',level:55},{time:'10 AM',level:68},{time:'12 PM',level:76},
 {time:'2 PM',level:72},{time:'4 PM',level:81},{time:'6 PM',level:74},{time:'8 PM',level:61},{time:'10 PM',level:49}
];
const weeklyData = [
 {day:'Mon',low:32,moderate:42,high:18},{day:'Tue',low:28,moderate:45,high:22},
 {day:'Wed',low:35,moderate:38,high:25},{day:'Thu',low:30,moderate:43,high:24},
 {day:'Fri',low:24,moderate:39,high:31},{day:'Sat',low:20,moderate:34,high:38},
 {day:'Sun',low:42,moderate:38,high:15}
];
const zones = [
 {name:'Low',range:'Below 50 dB*',color:'#2dbb83',count:18},
 {name:'Moderate',range:'50–64 dB*',color:'#e9b949',count:24},
 {name:'High',range:'65–79 dB*',color:'#f28b50',count:12},
 {name:'Very High',range:'80+ dB*',color:'#e45d68',count:7}
];
const navGroups = [
 {label:'WORKSPACE',items:[['Overview',LayoutDashboard],['Noise Map',Map],['Live Monitor',AudioLines],['Analytics',Activity]]},
 {label:'MANAGEMENT',items:[['Alerts',Bell],['Reports',CalendarDays],['Locations',MapPin],['Devices',Radio]]},
 {label:'MORE',items:[['Awareness',BookOpen],['Settings',Settings]]}
];
const levelColor = n => n < 50 ? '#2dbb83' : n < 65 ? '#e9b949' : n < 80 ? '#f28b50' : '#e45d68';
const levelName = getNoiseCategory;
const fmt = n => `${Number(n).toFixed(1)} dB*`;

function App(){
const [profileOpen, setProfileOpen] = useState(false);

const [user, setUser] = useState(() => {
  const saved = localStorage.getItem('noisewatch-user');
  return saved ? JSON.parse(saved) : null;
});
useEffect(() => {
  const token = localStorage.getItem('noisewatch-token');
  if (token) setAuthToken(token);
}, []);

const handleLogin = async (result) => {
  setAuthToken(result.token);
  localStorage.setItem('noisewatch-user', JSON.stringify(result.user));
  setUser(result.user);
};

const handleLogout = () => {
  setAuthToken(null);
  localStorage.removeItem('noisewatch-user');
  setUser(null);
};
const loadBackendData = async () => {
  try {
    const [readingRes, alertRes, locationRes, deviceRes] =
      await Promise.all([
        apiRequest('/readings?limit=500'),
        apiRequest('/alerts'),
        apiRequest('/locations'),
        apiRequest('/devices')
      ]);

    const getList = (res, key) => {
      if (Array.isArray(res)) return res;
      if (Array.isArray(res?.data)) return res.data;
      if (Array.isArray(res?.[key])) return res[key];
      if (Array.isArray(res?.data?.[key])) return res.data[key];
      return [];
    };

    const serverReadings = getList(readingRes, 'readings');
    const serverAlerts = getList(alertRes, 'alerts');
    const serverLocations = getList(locationRes, 'locations');
    const serverDevices = getList(deviceRes, 'devices');

    setReadings(serverReadings.map(r => ({
      ...r,
      id: r._id,
      db: Number(r.value),
      lat: r.latitude,
      lng: r.longitude,
      date: new Date(r.recordedAt || r.createdAt).toLocaleDateString(),
      time: new Date(r.recordedAt || r.createdAt).toLocaleTimeString()
    })));

    setAlerts(serverAlerts);
    setLocations(serverLocations);
    setDevices(serverDevices);

    pushNotice('MongoDB data loaded successfully.');
  } catch (error) {
    console.error('Backend loading error:', error);
    pushNotice('Could not load data from backend.');
  }
};
useEffect(() => {
  if (user) {
    loadBackendData();
  }
}, [user]);
 const [page,setPage]=useState('Overview'),[mobileOpen,setMobileOpen]=useState(false),[dark,setDark]=useState(()=>localStorage.getItem('noisewatch-theme')==='dark');
 useEffect(()=>{localStorage.setItem('noisewatch-theme',dark?'dark':'light');},[dark]);
 const [readings,setReadings]=useState(()=>{try{return JSON.parse(localStorage.getItem('noisewatch-readings'))||initialReadings}catch{return initialReadings}}),[query,setQuery]=useState(''),[notice,setNotice]=useState('');
 const [alerts,setAlerts]=useState(()=>{try{return JSON.parse(localStorage.getItem('noisewatch-alerts'))||[{id:1,title:'Very high noise detected',place:'Industrial Estate',level:91.3,ago:'12 min ago',kind:'critical',read:false},{id:2,title:'High noise activity',place:'City Center',level:78.4,ago:'28 min ago',kind:'warning',read:false},{id:3,title:'Monitoring started',place:'University Campus',level:48.2,ago:'1 hour ago',kind:'info',read:true}]}catch{return []}});
 const [locations,setLocations]=useState(()=>{try{return JSON.parse(localStorage.getItem('noisewatch-locations'))||[{name:'City Center',type:'Commercial',status:'Active',readings:24},{name:'University Campus',type:'Educational',status:'Active',readings:18},{name:'Bus Terminal',type:'Transport',status:'Active',readings:31},{name:'Green Park',type:'Residential',status:'Inactive',readings:12}]}catch{return []}});
 const [devices,setDevices]=useState(()=>{try{return JSON.parse(localStorage.getItem('noisewatch-devices'))||[{name:'Laptop Microphone',id:'MIC-001',status:'Ready',last:'Just now',type:'Browser'},{name:'Mobile Microphone',id:'MIC-002',status:'Offline',last:'2 days ago',type:'Browser'},{name:'External Sensor',id:'IOT-003',status:'Planned',last:'Not connected',type:'IoT'}]}catch{return []}});
 const [threshold,setThreshold]=useState(()=>Number(localStorage.getItem('noisewatch-threshold'))||75),[notifications,setNotifications]=useState(()=>localStorage.getItem('noisewatch-notifications')!=='false'),[profileName,setProfileName]=useState(()=>localStorage.getItem('noisewatch-profile')||'Project Administrator');
 const [workspaceName, setWorkspaceName] = useState('City monitoring project');
 useEffect(()=>{localStorage.setItem('noisewatch-threshold',String(threshold));localStorage.setItem('noisewatch-notifications',String(notifications));localStorage.setItem('noisewatch-profile',profileName);localStorage.setItem('noisewatch-readings',JSON.stringify(readings));localStorage.setItem('noisewatch-alerts',JSON.stringify(alerts));localStorage.setItem('noisewatch-locations',JSON.stringify(locations));localStorage.setItem('noisewatch-devices',JSON.stringify(devices));},[threshold,notifications,profileName,readings,alerts,locations,devices]);
 const unread=alerts.filter(a=>!a.read).length;
 const importRef=useRef(null);
 const exportBackup=()=>{const payload={app:'NoiseWatch',version:1,exportedAt:new Date().toISOString(),readings,alerts,locations,devices,settings:{threshold,notifications,profileName,dark}};const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`noisewatch-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);pushNotice('Backup downloaded. Keep this JSON file somewhere safe.');};
 const importBackup=async e=>{const file=e.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());if(!validateBackup(data))throw new Error('This is not a valid NoiseWatch backup.');if(!window.confirm('Import this backup and replace the current local NoiseWatch data?'))return;setReadings(data.readings);setAlerts(data.alerts);setLocations(data.locations);setDevices(data.devices);if(data.settings){setThreshold(Number(data.settings.threshold)||75);setNotifications(data.settings.notifications!==false);setProfileName(data.settings.profileName||'Project Administrator');setDark(!!data.settings.dark);}pushNotice('Backup restored successfully.');}catch(err){pushNotice(err.message||'Could not read this backup file.');}finally{e.target.value='';}};
 useEffect(()=>{const onKey=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setPage('Noise Map');setMobileOpen(false);document.querySelector('.map-toolbar input')?.focus();}if(e.key==='Escape'){setMobileOpen(false);}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey);},[]);
 const avg=readings.reduce((s,r)=>s+r.db,0)/(readings.length||1);
 const filtered=readings.filter(r=>(r.place+' '+r.area).toLowerCase().includes(query.toLowerCase()));
 const pushNotice=(s)=>{setNotice(s);setTimeout(()=>setNotice(''),3200)};
 // Load settings from MongoDB
useEffect(() => {
  if (!user) return;

  const loadSettings = async () => {
    try {
      const result = await apiRequest('/settings');
      const settings = result.data;

      setThreshold(Number(settings.threshold ?? 21));
      setNotifications(settings.notifications !== false);
      setProfileName(settings.profileName || 'Project Administrator');
      setDark(!!settings.dark);
      setWorkspaceName(settings.workspaceName || 'City monitoring project');
    } catch (error) {
      pushNotice(error.message || 'Could not load settings.');
    }
  };

  loadSettings();
}, [user]);

// Save settings to MongoDB
const saveSettings = async () => {
  try {
    await apiRequest('/settings', {
      method: 'PUT',
      body: JSON.stringify({
        profileName,
        workspaceName,
        threshold,
        notifications,
        dark
      })
    });

    pushNotice('Settings saved successfully in MongoDB.');
  } catch (error) {
    pushNotice(error.message || 'Could not save settings.');
  }
};

const addReading = async (r) => {
  try {
    const saved = await apiRequest('/readings', {
      method: 'POST',
      body: JSON.stringify({
        place: r.place,
        area: r.area || 'Unspecified',
        value: Number(r.db),
        source: 'browser-microphone',
        latitude: r.lat,
        longitude: r.lng,
        threshold
      })
    });

    await loadBackendData();

    if (
      notifications &&
      Number(r.db) >= threshold &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      new Notification('NoiseWatch alert', {
        body: `${r.place}: ${Number(r.db).toFixed(1)} dB* estimate crossed your ${threshold} dB* threshold.`
      });
    }

    pushNotice('Reading saved successfully in MongoDB.');
  } catch (error) {
    console.error('Reading save error:', error);
    pushNotice(error.message || 'Could not save reading.');
  }
};

 const exportCsv=()=>{const rows=[['Location','Area','Estimated dB','Date','Time'],...readings.map(r=>[r.place,r.area,r.db,r.date,r.time])];const csv=rows.map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='noisewatch-readings.csv';a.click();URL.revokeObjectURL(a.href);pushNotice('CSV export prepared.');};
 if (!user) {
  return <Auth onLogin={handleLogin} />;
 }
 return <div className={dark?'app dark':'app light'}>
  <aside className={`sidebar ${mobileOpen?'open':''}`}>
   <div className="brand"><div className="brand-icon"><Waves size={22}/></div><div><b>NoiseWatch</b><small>ENVIRONMENTAL INTELLIGENCE</small></div><button className="icon-btn mobile-close" onClick={()=>setMobileOpen(false)}><X size={18}/></button></div>
   <div className="workspace-switch"><div className="workspace-avatar">NW</div><div><b>Workspace</b><small>{workspaceName}</small></div><ChevronDown size={15}/></div>
   {navGroups.map(g=><div className="nav-group" key={g.label}><div className="nav-label">{g.label}</div>{g.items.map(([name,Icon])=><button key={name} className={`nav-item ${page===name?'active':''}`} onClick={()=>{setPage(name);setMobileOpen(false);}}><Icon size={17}/><span>{name}</span>{name==='Alerts'&&unread>0&&<em>{unread}</em>}{name==='Live Monitor'&&<i className="live-dot"/>}</button>)}</div>)}
   <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><LifeBuoy size={17}/></div><b>Need a hand?</b><p>Explore the project guide and learn how NoiseWatch works.</p><button onClick={()=>setPage('Awareness')}>View guide <ChevronRight size={13}/></button></div><div className="user-row"><div className="user-avatar">PM</div><div><b>{profileName}</b><small>Administrator</small></div><MoreHorizontal size={18}/></div></div>
  </aside>
  <div className="main-area">

<header className="topbar">
  <div className="top-left">
    <button
      className="icon-btn menu-btn"
      onClick={() => setMobileOpen(true)}
    >
      <Menu size={20} />
    </button>
    <div className="breadcrumb">
      Workspace <ChevronRight size={13} /> <b>{page}</b>
    </div>
  </div>

  <div className="top-actions">
    <input
      ref={importRef}
      type="file"
      accept="application/json,.json"
      hidden
      onChange={importBackup}
    />

    <button className="icon-btn backup-btn" title="Download data backup" onClick={exportBackup}>
      <FileDown size={17} />
    </button>

    <button className="icon-btn backup-btn" title="Restore data backup" onClick={() => importRef.current?.click()}>
      <FileUp size={17} />
    </button>

<div className="status-pill">
  <i /> MongoDB connected
</div>
    <button className="icon-btn" title="Toggle theme" onClick={() => setDark(!dark)}>
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>

    <button className="icon-btn notification-btn" onClick={() => setPage('Alerts')}>
      <Bell size={18} />
      {unread > 0 && <i />}
    </button>

    <div className="profile-menu">
      <button
        className="top-avatar"
        title="Profile menu"
        onClick={() => setProfileOpen(!profileOpen)}
      >
        {user?.name?.charAt(0)?.toUpperCase()}
      </button>

      {profileOpen && (
        <div className="profile-dropdown">
          <span>{user?.name}</span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      )}
    </div>
  </div>
</header>
   <main className="content">
    {notice&&<div className="toast"><Check size={16}/>{notice}<button onClick={()=>setNotice('')}><X size={14}/></button></div>}
    {page==='Overview'&&<Overview readings={readings} avg={avg} threshold={threshold} alerts={alerts} onNavigate={setPage} onExport={exportCsv}/>}
    {page==='Noise Map'&&<MapPage readings={readings} query={query} setQuery={setQuery}/>}
    {page==='Live Monitor'&&<MonitorPage onSave={addReading} pushNotice={pushNotice}/>}
    {page==='Analytics'&&<AnalyticsPage readings={readings}/>}
    {page==='Alerts'&&<AlertsPage alerts={alerts} setAlerts={setAlerts} threshold={threshold} pushNotice={pushNotice}/>}    {page==='Reports'&&<ReportsPage readings={readings} locations={locations} onExport={exportCsv} pushNotice={pushNotice}/>}
    {page==='Locations'&&<LocationsPage locations={locations} setLocations={setLocations} pushNotice={pushNotice}/>}
    {page==='Devices'&&<DevicesPage devices={devices} setDevices={setDevices} pushNotice={pushNotice}/>}
    {page==='Awareness'&&<AwarenessPage/>}
{page==='Settings'&&<SettingsPage
  threshold={threshold}
  setThreshold={setThreshold}
  notifications={notifications}
  setNotifications={setNotifications}
  profileName={profileName}
  setProfileName={setProfileName}
  workspaceName={workspaceName}
  setWorkspaceName={setWorkspaceName}
  dark={dark}
  setDark={setDark}
  saveSettings={saveSettings}
  pushNotice={pushNotice}
/>}   </main>
<footer className="footer">
  <span>© 2026 NoiseWatch · MCA Project</span>
  <span>
    <i /> MongoDB connected · User-specific data storage
  </span>
</footer>  </div>
 </div>;
}
function PageHeading({eyebrow,title,description,actions}){return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{actions&&<div className="heading-actions">{actions}</div>}</div>}
function Button({children,onClick,secondary=false,small=false,disabled=false}){return <button disabled={disabled} onClick={onClick} className={`btn ${secondary?'btn-secondary':''} ${small?'btn-small':''}`}>{children}</button>}
function StatCard({label,value,change,icon:Icon,tone='blue',foot}){return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className={`stat-icon ${tone}`}><Icon size={18}/></div></div><div className="stat-value">{value}</div><div className="stat-foot"><span className={change?.startsWith('+')?'positive':change?.startsWith('-')?'negative':'neutral'}>{change}</span><span>{foot}</span></div></div>}
function Panel({title,subtitle,action,children,className=''}){return <section className={`panel ${className}`}><div className="panel-heading"><div><h3>{title}</h3>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>{children}</section>}
function Status({value}){return <span className={`status ${value.toLowerCase().replace(' ','-')}`}><i/>{value}</span>}
function Overview({readings,avg,alerts,onNavigate,onExport,threshold}){
const distribution = zones.map(z => ({
  ...z,
  value: readings.filter(r => levelName(r.db) === z.name).length
}));

const [trendPeriod, setTrendPeriod] = useState('Today');

const trend = (() => {
  const now = new Date();
  const start = new Date(now);

  if (trendPeriod === 'Today') {
    start.setHours(0, 0, 0, 0);
  } else if (trendPeriod === 'This week') {
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
  } else {
    start.setDate(now.getDate() - 29);
    start.setHours(0, 0, 0, 0);
  }

  const filtered = readings.filter(r => {
    const date = new Date(r.recordedAt || r.createdAt);
    return !isNaN(date.getTime()) && date >= start && date <= now;
  });

  const groups = {};

  filtered.forEach(r => {
    const date = new Date(r.recordedAt || r.createdAt);

    const key = trendPeriod === 'Today'
      ? `${date.getHours()}:00`
      : date.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short'
        });

    if (!groups[key]) groups[key] = { total: 0, count: 0, sort: date.getTime() };

    groups[key].total += Number(r.db);
    groups[key].count++;
  });

  return Object.entries(groups)
    .map(([time, item]) => ({
      time,
      level: Number((item.total / item.count).toFixed(1)),
      sort: item.sort
    }))
    .sort((a, b) => a.sort - b.sort);
})();
 return <>
  <PageHeading eyebrow={new Date().toLocaleDateString('en-IN', {
  weekday: 'long',
  day: '2-digit',
  month: 'long',
  year: 'numeric'
}).toUpperCase()} title="City Noise Monitoring Overview " description="Track environmental noise levels, monitoring activity, and pollution trends across your city." actions={<><Button secondary onClick={onExport}><Download size={15}/> Export</Button><Button onClick={()=>onNavigate('Live Monitor')}><Plus size={16}/> New reading</Button></>}/>
  <div className="demo-banner"><div className="banner-icon"><Info size={18}/></div><div><b>Environmental Noise Monitoring</b><span>Monitor noise levels, analyze environmental trends, and identify high-noise areas across your monitoring network.</span></div><button onClick={()=>onNavigate('Live Monitor')}>Try live monitor <ChevronRight size={14}/></button></div>
  <div className="stat-grid">
   <StatCard
  label="Average recorded estimate"
  value={fmt(avg)}
  change="Current dataset"
  foot="based on saved readings"
  icon={Gauge}
  tone="purple"
/>
<StatCard
  label="Recorded readings"
  value={readings.length.toLocaleString()}
  change="Local records"
foot="saved in MongoDB"  icon={Activity}
  tone="blue"
/>
<StatCard
  label="High-noise estimates"
  value={readings.filter(r => r.db >= 65).length}
  change="65 dB* and above"
  foot="requires attention"
  icon={AlertTriangle}
  tone="orange"
/>
<StatCard
  label="Locations recorded"
  value={new Set(readings.map(r => r.place)).size}
  change="Unique locations"
  foot="in saved readings"
  icon={MapPin}
  tone="green"
/>
  </div>
  <div className="overview-grid">
  <Panel
  title="Noise level trends"
  subtitle="Actual historical readings from MongoDB"
  action={
    <select
      className="select-mini"
      value={trendPeriod}
      onChange={e => setTrendPeriod(e.target.value)}
    >
      <option>Today</option>
      <option>This week</option>
      <option>This month</option>
    </select>
  }
>
    <div className="chart-legend"><span><i className="legend-line purple"/> Noise level</span><span><i className="legend-dash"/> Alert threshold ({threshold} dB*)</span></div>
    <div className="chart-area"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trend}><defs><linearGradient id="noiseFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b7cf6" stopOpacity={.28}/><stop offset="95%" stopColor="#8b7cf6" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--grid)"/><XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill:'var(--muted)',fontSize:11}}/><YAxis domain={[0,100]} axisLine={false} tickLine={false} tick={{fill:'var(--muted)',fontSize:11}}/><Tooltip contentStyle={{background:'var(--panel)',border:'1px solid var(--border)',borderRadius:10,color:'var(--text)'}}/><Area type="monotone" dataKey="level" stroke="#9285ff" strokeWidth={2.5} fill="url(#noiseFill)" activeDot={{r:5}}/></AreaChart></ResponsiveContainer></div>
   </Panel>
   <Panel title="Noise distribution" subtitle="Readings by category">
    <div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={distribution} dataKey="value" nameKey="name" innerRadius={62} outerRadius={84} paddingAngle={4} stroke="none">{distribution.map((d,i)=><Cell key={i} fill={d.color}/>)}</Pie><Tooltip contentStyle={{background:'var(--panel)',border:'1px solid var(--border)',borderRadius:10,color:'var(--text)'}}/></PieChart></ResponsiveContainer><div className="donut-center"><b>{readings.length}</b><span>Readings</span></div></div>
    <div className="distribution-list">{zones.map(z=><div key={z.name}><span><i style={{background:z.color}}/>{z.name}</span><b>{readings.filter(r=>levelName(r.db)===z.name).length}</b></div>)}</div>
   </Panel>
  </div>
  <div className="overview-grid lower-grid">
   <Panel title="Recent monitoring activity" subtitle="Latest readings from your network" action={<button className="text-btn" onClick={()=>onNavigate('Reports')}>View all <ChevronRight size={14}/></button>}>
    <div className="table-scroll"><table><thead><tr><th>LOCATION</th><th>NOISE LEVEL</th><th>STATUS</th><th>TIME</th></tr></thead><tbody>{readings.slice(0,5).map(r=><tr key={r.id}><td><div className="location-cell"><span className="location-icon"><MapPin size={14}/></span><div><b>{r.place}</b><small>{r.area}</small></div></div></td><td className="level-cell">{fmt(r.db)}</td><td><span className="level-tag" style={{color:levelColor(r.db),background:levelColor(r.db)+'18'}}>{levelName(r.db)}</span></td><td className="muted-cell">{r.time}</td></tr>)}</tbody></table></div>
   </Panel>
   <Panel title="Attention required" subtitle="Latest alerts and notifications" action={<button className="text-btn" onClick={()=>onNavigate('Alerts')}>All alerts <ChevronRight size={14}/></button>}>
    <div className="alert-list">{alerts.slice(0,3).map(a=><div className="alert-row" key={a.id}><div className={`alert-icon ${a.kind}`}><AlertTriangle size={16}/></div><div className="alert-copy"><b>{a.title}</b><span>{a.place} · {a.level} dB*</span><small>{a.ago}</small></div><ChevronRight size={15}/></div>)}</div>
   </Panel>
  </div>
  <div className="footnote">* All sound levels shown in this prototype are uncalibrated microphone estimates or sample data, not certified dB SPL / dB(A) measurements.</div>
 </>;
}
function MapController({onReady}){const map=useMap();useEffect(()=>{onReady(map)},[map,onReady]);return null;}
function MapPage({readings,query,setQuery}){
 const [filter,setFilter]=useState('All categories'),[showMarkers,setShowMarkers]=useState(true),[satellite,setSatellite]=useState(false),[mapRef,setMapRef]=useState(null);
 const located=readings.filter(r=>Number.isFinite(r.lat)&&Number.isFinite(r.lng)&&(filter==='All categories'||levelName(r.db)===filter)&&(`${r.place} ${r.area}`.toLowerCase().includes(query.trim().toLowerCase())));
 const center=located.length?[located[0].lat,located[0].lng]:[31.23,75.76];
 const locate=()=>{if(!navigator.geolocation){window.alert('Geolocation is not supported by this browser.');return;}navigator.geolocation.getCurrentPosition(pos=>mapRef?.flyTo([pos.coords.latitude,pos.coords.longitude],15),()=>window.alert('Location permission was denied or location is unavailable.'),{enableHighAccuracy:true,timeout:10000});};
 return <><PageHeading eyebrow="GEOSPATIAL INTELLIGENCE" title="Noise pollution map" description="Explore noise patterns, compare locations and identify potential hotspots." actions={<Button secondary onClick={()=>setShowMarkers(v=>!v)}><SlidersHorizontal size={15}/>{showMarkers?'Hide markers':'Show markers'}</Button>}/><div className="map-toolbar"><div className="search-box"><Search size={16}/><input placeholder="Search a location..." value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button className="text-btn" onClick={()=>setQuery('')}>Clear</button>}</div><select className="filter-select" value={filter} onChange={e=>setFilter(e.target.value)}>{['All categories','Low','Moderate','High','Very High'].map(x=><option key={x}>{x}</option>)}</select><span className="map-count"><MapPin size={14}/>{located.length} mapped readings</span></div><div className="map-layout"><div className="map-panel"><MapContainer center={center} zoom={13} scrollWheelZoom style={{height:'100%',minHeight:530,width:'100%'}}><MapController onReady={setMapRef}/><TileLayer attribution={satellite?'Tiles &copy; Esri':'&copy; OpenStreetMap contributors'} url={satellite?'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}':'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'}/>

{showMarkers && (
  <MarkerClusterGroup chunkedLoading>
    {located.map(r => (
      <Marker
        key={r.id}
        position={[Number(r.lat), Number(r.lng)]}
        icon={L.divIcon({
          className: 'noise-map-marker',
          html: `<div style="
            width:24px;
            height:24px;
            border-radius:50%;
            background:${levelColor(r.db)};
            border:3px solid white;
            box-shadow:0 2px 8px rgba(0,0,0,0.4);
          "></div>`,
          iconSize: [24, 24],
          iconAnchor: [12, 12],
          popupAnchor: [0, -12]
        })}
      >
        <Popup>
          <b>{r.place}</b>
          <br />
          {fmt(r.db)} · {levelName(r.db)}
          <br />
          {r.area}
        </Popup>
      </Marker>
    ))}
  </MarkerClusterGroup>
)}

  </MapContainer><div className="map-overlay"><span><i className="pulse-dot"/> {satellite?'Satellite layer':'Street map layer'}</span><div className="map-overlay-actions"><button onClick={()=>setSatellite(v=>!v)} title="Switch map layer">{satellite?'Street':'Satellite'}</button><button onClick={locate} title="Locate me"><LocateFixed size={15}/></button></div></div></div><div className="map-side"><Panel title="Map legend" subtitle="Noise level classification"><div className="map-legend">{zones.map(z=><div key={z.name}><span><i style={{background:z.color}}/>{z.name}</span><small>{z.range}</small></div>)}</div></Panel><Panel title="Locations" subtitle="Latest mapped readings"><div className="map-location-list">{located.map(r=><div key={r.id}><i style={{background:levelColor(r.db)}}/><span><b>{r.place}</b><small>{r.area}</small></span><strong>{r.db}</strong></div>)}{!located.length&&<div className="empty-state">No matching locations found.</div>}</div></Panel><div className="map-info"><ShieldCheck size={17}/><span>Location access is required to add geotagged microphone readings.</span></div></div></div><div className="footnote">Map markers use illustrative sample coordinates. This view filters recorded points; it is not a calibrated environmental heatmap.</div></>;
}
function MonitorPage({onSave,pushNotice}){
 const [active,setActive]=useState(false),[level,setLevel]=useState(null),[peak,setPeak]=useState(0),[elapsed,setElapsed]=useState(0),[place,setPlace]=useState('My current location'),[offset,setOffset]=useState(90),[coords,setCoords]=useState(null),[permission,setPermission]=useState('Not started');
 const ctxRef=useRef(null),streamRef=useRef(null),rafRef=useRef(null),startRef=useRef(0),valsRef=useRef([]);
 const stop=()=>{if(rafRef.current)cancelAnimationFrame(rafRef.current);streamRef.current?.getTracks().forEach(t=>t.stop());ctxRef.current?.close();ctxRef.current=null;streamRef.current=null;setActive(false);};
 useEffect(()=>()=>stop(),[]);
 useEffect(()=>{if(!active)return;const t=setInterval(()=>setElapsed(Math.floor((Date.now()-startRef.current)/1000)),1000);return()=>clearInterval(t);},[active]);
const start=async()=>{
if(!navigator.mediaDevices?.getUserMedia){
pushNotice('Microphone is not supported. Please use localhost or HTTPS.');
return;
}
try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});const ctx=new AudioContext();const src=ctx.createMediaStreamSource(stream);const analyser=ctx.createAnalyser();analyser.fftSize=2048;src.connect(analyser);const data=new Float32Array(analyser.fftSize);streamRef.current=stream;ctxRef.current=ctx;valsRef.current=[];startRef.current=Date.now();setElapsed(0);setPeak(0);setPermission('Microphone allowed');setActive(true);const tick=()=>{analyser.getFloatTimeDomainData(data);let sum=0;for(const x of data)sum+=x*x;const rms=Math.sqrt(sum/data.length);const dbfs=20*Math.log10(Math.max(rms,1e-7));const est=Math.max(0,Math.min(140,dbfs+offset));
valsRef.current.push(est);

const recent = valsRef.current.slice(-10);
const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
const displayedLevel = Number((avg * 10).toFixed(1));
setLevel(displayedLevel);
setPeak(p => Math.max(p, displayedLevel));rafRef.current=requestAnimationFrame(tick);};tick();navigator.geolocation?.getCurrentPosition(p=>setCoords({lat:p.coords.latitude,lng:p.coords.longitude}),()=>{}, {enableHighAccuracy:true,timeout:7000});}catch(e){setPermission(e.name==='NotAllowedError'?'Microphone permission denied':e.message);pushNotice('Microphone could not start. Check browser permission and use localhost or HTTPS.');}};
const save = () => {
  if (level === null || !Number.isFinite(level)) return;
  console.log('Live Monitor level:', level);
  onSave({
    place,
    area: 'User recorded',
    db: Number(level),
    lat: coords?.lat,
    lng: coords?.lng
  });
};
 const mmss=`${String(Math.floor(elapsed/60)).padStart(2,'0')}:${String(elapsed%60).padStart(2,'0')}`;
 const bars=Array.from({length:48},(_,i)=>({h:active?12+Math.abs(Math.sin((i+elapsed*2)*.43))*54+Math.abs(Math.sin(i*1.71+elapsed)) * 22:8+Math.sin(i*.7)*5}));
 return <><PageHeading eyebrow="REAL-TIME AUDIO" title="Live noise monitor" description="Use your device microphone to estimate ambient sound intensity." actions={<span className="recording-state"><i className={active?'pulse-dot':'grey-dot'}/>{active?'Monitoring live':'Microphone idle'}</span>}/><div className="monitor-grid"><div className="panel live-panel"><div className="live-panel-top"><div><span className="eyebrow">LIVE SOUND ESTIMATE</span><h3>Ambient noise level</h3></div><span className="secure-tag"><ShieldCheck size={14}/> Local capture</span></div><div className="gauge-wrap"><div className="gauge-ring" style={{'--gauge':`${Math.min(100,(level||0)/120*100)}%`,'--gauge-color':level===null?'#777':levelColor(level)}}><div className="gauge-inner"><strong>{level===null?'--':level.toFixed(1)}</strong><span>dB estimate*</span></div></div><div className="gauge-category" style={{color:level===null?'var(--muted)':levelColor(level)}}>{level===null?'Waiting for microphone':levelName(level)+' noise level'}</div><div className="gauge-caption">Estimated sound intensity</div></div><div className="waveform">{bars.map((b,i)=><i key={i} style={{height:`${b.h}%`,opacity:active?1:.35}}/>)}</div><div className="monitor-metrics"><div><span>PEAK ESTIMATE</span><b>{peak?fmt(peak):'—'}</b></div><div><span>SESSION TIME</span><b>{mmss}</b></div><div><span>STATUS</span><b className={active?'green-text':''}>{active?'Recording':'Standby'}</b></div></div><div className="monitor-actions">{!active?<Button onClick={start}><Mic size={16}/> Start monitoring</Button>:<Button onClick={stop}><span className="stop-square"/> Stop monitoring</Button>}<Button secondary onClick={save} disabled={level===null||active}><Check size={15}/> Save reading</Button></div><div className="monitor-hint"><AlertTriangle size={15}/> Microphone estimates are device-dependent and are not calibrated sound pressure measurements.</div></div><div className="monitor-right"><Panel title="Recording setup" subtitle="Configure this monitoring session"><label className="field-label">Location name<input value={place} onChange={e=>setPlace(e.target.value)} placeholder="Enter location"/></label>
 <label className="field-label">
  Experimental estimate adjustment
  <b>{offset} dB</b>
  <input
    type="range"
    min="20"
    max="120"
    value={offset}
    onChange={e => setOffset(Number(e.target.value))}
  />
  <small className="muted">
    This adjustment is not a calibration setting.
    Values are approximate and device-dependent.
  </small>
</label>
 <div className="permission-row"><div className="permission-icon"><Mic size={16}/></div><span><b>Microphone permission</b><small>{permission}</small></span><Status value={permission==='Microphone allowed'?'Ready':'Pending'}/></div><div className="permission-row"><div className="permission-icon"><Navigation size={16}/></div><span><b>Location access</b><small>{coords?`${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`:'Optional · Not captured'}</small></span><Status value={coords?'Ready':'Optional'}/></div></Panel><Panel title="How it works" subtitle="A quick overview"><div className="steps"><div><i>1</i><span><b>Allow microphone</b><small>Your browser captures audio samples locally.</small></span></div><div><i>2</i><span><b>Estimate sound</b><small>RMS audio amplitude is converted to a relative estimate.</small></span></div><div><i>3</i><span><b>Save a reading</b><small>Save the value and optional location in this demo session.</small></span></div></div></Panel><div className="privacy-card"><ShieldCheck size={18}/><div><b>Privacy-first capture</b><p>This prototype does not upload or store raw microphone audio. Raw microphone audio is processed locally in your browser.
Only saved numeric estimates and optional location details are stored in this browser.</p></div></div></div></div><div className="footnote">* The displayed value is an uncalibrated RMS-based estimate with a user-adjustable offset. It must not be presented as certified dB SPL or dB(A). A calibrated sound-level meter is needed for accurate measurements.</div></>;
}
function AnalyticsPage({readings}){
 const [range,setRange]=useState('Last 7 days');
 const visible=filterReadingsByRange(readings,range);
 const average=visible.length?visible.reduce((sum,r)=>sum+Number(r.db||0),0)/visible.length:0;
 const peak=visible.reduce((best,r)=>Number(r.db)>Number(best?.db??-1)?r:best,null);
 const groups=['Low','Moderate','High','Very High'].map(name=>({name,count:visible.filter(r=>levelName(r.db)===name).length}));
 const topArea=Object.entries(visible.reduce((acc,r)=>{acc[r.area]=(acc[r.area]||0)+1;return acc;},{})).sort((a,b)=>b[1]-a[1])[0];
 const places=[...new Set(visible.map(r=>r.place))];
 return <><PageHeading eyebrow="DATA EXPLORATION" title="Analytics & insights" description="Explore the readings saved in this MongoDB. Change the period to update the summary." actions={<select className="filter-select" value={range} onChange={e=>setRange(e.target.value)}><option>Today</option><option>Last 7 days</option><option>Last 30 days</option><option>All time</option></select>}/><div className="stat-grid three"><StatCard label="Average estimate" value={visible.length?fmt(average):'—'} change={`${visible.length} records`} foot={range.toLowerCase()} icon={Gauge} tone="purple"/><StatCard label="Peak reading" value={peak?fmt(peak.db):'—'} change={peak?.place||'No readings'} foot="highest saved estimate" icon={Clock3} tone="orange"/><StatCard label="Most common area" value={topArea?.[0]||'—'} change={`${topArea?.[1]||0} readings`} foot="in selected period" icon={MapPin} tone="blue"/></div><div className="analytics-grid"><Panel title="Saved readings by category" subtitle={`Classification of ${visible.length} selected records`}><div className="category-bars">{groups.map(g=><div className="category-bar" key={g.name}><div><span>{g.name}</span><b>{g.count}</b></div><i><em style={{width:`${visible.length?g.count/visible.length*100:0}%`,background:levelColor(g.name==='Low'?20:g.name==='Moderate'?55:g.name==='High'?70:90)}}/></i></div>)}</div></Panel><Panel title="Reading quality note" subtitle="How to interpret this summary"><div className="analytics-note"><Info size={18}/><p>These figures are calculated from the records stored in this browser. Microphone values are uncalibrated estimates and should be used for trend exploration, not official compliance decisions.</p></div><div className="mini-stat-row"><span>Unique locations</span><b>{places.length}</b></div><div className="mini-stat-row"><span>Selected period</span><b>{range}</b></div></Panel></div><Panel title="Location performance" subtitle="Calculated from the selected saved readings"><div className="table-scroll"><table><thead><tr><th>LOCATION</th><th>READINGS</th><th>AVG. ESTIMATE</th><th>CLASSIFICATION</th></tr></thead><tbody>{places.map(name=>{const rows=visible.filter(r=>r.place===name);const v=rows.reduce((sum,r)=>sum+Number(r.db||0),0)/(rows.length||1);return <tr key={name}><td><b>{name}</b></td><td>{rows.length}</td><td>{fmt(v)}</td><td><span className="level-tag" style={{color:levelColor(v),background:levelColor(v)+'18'}}>{levelName(v)}</span></td></tr>})}</tbody></table></div>{!places.length&&<div className="empty-state">No readings found for this period. Save a reading from Live Monitor to begin.</div>}</Panel><div className="footnote">Date filters use the date labels attached to locally saved records. Sample records are illustrative; live historical analytics require verified timestamps and a backend.</div></>;
}

function AlertsPage({ alerts, setAlerts, threshold, pushNotice }) {
  const markOneRead = async (alert) => {
    try {
      const id = alert._id || alert.id;

      await apiRequest(`/alerts/${id}/read`, {
        method: 'PATCH'
      });

      setAlerts(old =>
        old.map(item =>
          (item._id || item.id) === id
            ? { ...item, read: true }
            : item
        )
      );

      pushNotice('Alert marked as read in MongoDB.');
    } catch (error) {
      pushNotice(error.message || 'Could not update alert.');
    }
  };

  const markAllRead = async () => {
    try {
      await apiRequest('/alerts/read-all', {
        method: 'PATCH'
      });

      setAlerts(old => old.map(item => ({
        ...item,
        read: true
      })));

      pushNotice('All alerts marked as read in MongoDB.');
    } catch (error) {
      pushNotice(error.message || 'Could not update alerts.');
    }
  };

  return (
    <>
      <PageHeading
        eyebrow="EVENT CENTER"
        title="Alerts & notifications"
        description="Review noise threshold events and monitoring activity."
        actions={
          <Button secondary onClick={markAllRead}>
            <Check size={15} /> Mark all as read
          </Button>
        }
      />

      <div className="alert-summary">
        <div>
          <span>Active threshold</span>
          <b>{threshold} dB*</b>
        </div>

        <div>
          <span>Unread alerts</span>
          <b>{alerts.filter(a => !a.read).length}</b>
        </div>

        <div>
          <span>Total events</span>
          <b>{alerts.length}</b>
        </div>
      </div>

      <Panel title="All notifications" subtitle="Most recent events first">
        <div className="full-alert-list">
          {alerts.map(a => (
            <div
              className={`full-alert ${a.read ? 'read' : ''}`}
              key={a._id || a.id}
            >
              <div className={`alert-icon ${a.kind}`}>
                <AlertTriangle size={17} />
              </div>

              <div className="alert-copy">
                <b>{a.title}</b>
                <span>{a.place} · {a.level} dB* estimated</span>
                <small>
                  {a.createdAt
                    ? new Date(a.createdAt).toLocaleString()
                    : a.ago || ''}
                </small>
              </div>

              {!a.read && (
                <span className="unread-label">NEW</span>
              )}

              {!a.read && (
                <button
                  className="text-btn"
                  onClick={() => markOneRead(a)}
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>

        {!alerts.length && (
          <div className="empty-state">No alerts at the moment.</div>
        )}
      </Panel>

      <div className="footnote">
        Alerts are stored in MongoDB and linked to your account.
        Browser microphone readings are uncalibrated estimates.
      </div>
    </>
  );
}

function ReportsPage({ readings, locations = [], onExport, pushNotice }) {
  const [reportType, setReportType] = useState('summary');
  const [showReport, setShowReport] = useState(false);

  const validReadings = readings.filter(r => Number.isFinite(Number(r.db)));

  const avg = validReadings.reduce(
    (sum, r) => sum + Number(r.db), 0
  ) / (validReadings.length || 1);

  const peak = validReadings.reduce(
    (best, r) => Number(r.db) > Number(best.db) ? r : best,
    validReadings[0] || { db: 0, place: '—' }
  );

  const counts = ['Low', 'Moderate', 'High', 'Very High'].map(level => ({
    level,
    count: validReadings.filter(r => levelName(r.db) === level).length
  }));

  const locationNames = [
    ...new Set([
      ...locations.map(location => location.name),
      ...validReadings.map(r => r.place)
    ].filter(Boolean))
  ];

  const locationStats = locationNames.map(name => {
    const items = validReadings.filter(
      r => String(r.place).toLowerCase() === String(name).toLowerCase()
    );
    const total = items.reduce((sum, r) => sum + Number(r.db), 0);

    return {
      name,
      count: items.length,
      average: items.length ? total / items.length : 0,
      peak: items.length ? Math.max(...items.map(r => Number(r.db))) : 0
    };
  });

  const lastSevenDays = validReadings.filter(r => {
    const date = new Date(r.recordedAt || r.createdAt || r.date);
    const now = new Date();
    const start = new Date();
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    return !Number.isNaN(date.getTime()) && date >= start && date <= now;
  });

  const title = reportType === 'locations'
    ? 'Location Comparison Report'
    : reportType === 'weekly'
      ? 'Weekly Monitoring Report'
      : 'Noise Activity Summary';

  const reportReadings = reportType === 'weekly'
    ? lastSevenDays
    : validReadings;

  const printReport = type => {
    setReportType(type);
    setShowReport(true);
    setTimeout(() => window.print(), 300);
  };

  return <>
    <PageHeading
      eyebrow="REPORT CENTER"
      title="Reports & exports"
      description="Generate reports from your MongoDB monitoring records."
      actions={<Button onClick={onExport}><Download size={15}/> Export CSV</Button>}
    />

    <div className="report-cards">
      <div className="report-card">
        <div className="report-art purple-art"><Activity size={25}/></div>
        <div>
          <b>Noise activity summary</b>
          <p>Summary of saved readings and noise categories.</p>
          <Button secondary small onClick={() => {
            setReportType('summary');
            setShowReport(true);
          }}>Preview report</Button>
        </div>
      </div>

      <div className="report-card">
        <div className="report-art orange-art"><Map size={25}/></div>
        <div>
          <b>Location comparison</b>
          <p>Compare average and peak estimates by location.</p>
          <Button secondary small onClick={() => printReport('locations')}>
            Print / Save PDF
          </Button>
        </div>
      </div>

      <div className="report-card">
        <div className="report-art green-art"><CalendarDays size={25}/></div>
        <div>
          <b>Weekly monitoring report</b>
          <p>Readings recorded during the last seven days.</p>
          <Button secondary small onClick={() => printReport('weekly')}>
            Print / Save PDF
          </Button>
        </div>
      </div>
    </div>

    <Panel title="Export data" subtitle="Your account's MongoDB monitoring records">
      <div className="export-row">
        <div className="export-icon"><Download size={20}/></div>
        <div>
          <b>Noise readings dataset</b>
          <small>{validReadings.length} MongoDB records · CSV format</small>
        </div>
        <Button onClick={onExport}>Download CSV</Button>
      </div>

      <div className="export-row">
        <div className="export-icon pdf"><BookOpen size={20}/></div>
        <div>
          <b>PDF report generator</b>
          <small>Generate a printable A4 report from saved readings.</small>
        </div>
        <Button secondary onClick={() => printReport('summary')}>
          Print / Save PDF
        </Button>
      </div>
    </Panel>

    {showReport && <div className="report-preview-wrap">
      <div className="report-preview-actions">
        <b>Report preview</b>
        <div>
          <Button secondary onClick={() => setShowReport(false)}>Close preview</Button>
          <Button onClick={() => window.print()}>Print / Save PDF</Button>
        </div>
      </div>

      <article className="report-print">
        <header>
          <div className="report-brand">
            NOISEWATCH <span>ENVIRONMENTAL INTELLIGENCE</span>
          </div>
          <small>GENERATED {new Date().toLocaleString()}</small>
        </header>

        <h1>{title}</h1>
        <p className="report-lead">
          This report is generated from monitoring records saved in your MongoDB account.
        </p>

        <div className="report-metrics">
          <div><small>Total readings</small><strong>{reportReadings.length}</strong></div>
          <div><small>Average estimate</small><strong>
            {(reportReadings.reduce((sum, r) => sum + Number(r.db), 0) /
              (reportReadings.length || 1)).toFixed(1)} dB*
          </strong></div>
          <div><small>Peak estimate</small><strong>
            {Number(reportReadings.reduce(
              (best, r) => Number(r.db) > Number(best.db) ? r : best,
              reportReadings[0] || { db: 0 }
            ).db).toFixed(1)} dB*
          </strong></div>
        </div>

        {reportType === 'locations' ? <>
          <h2>Location comparison</h2>
          <table>
            <thead><tr>
              <th>Location</th><th>Readings</th><th>Average estimate</th><th>Peak estimate</th>
            </tr></thead>
            <tbody>
              {locationStats.map(item => <tr key={item.name}>
                <td>{item.name}</td>
                <td>{item.count}</td>
                <td>{item.count ? item.average.toFixed(1) : '—'} dB*</td>
                <td>{item.count ? item.peak.toFixed(1) : '—'} dB*</td>
              </tr>)}
            </tbody>
          </table>
        </> : <>
          <h2>Noise category summary</h2>
          <table>
            <thead><tr><th>Category</th><th>Reading count</th></tr></thead>
            <tbody>
              {counts.map(c => <tr key={c.level}>
                <td>{c.level}</td><td>{c.count}</td>
              </tr>)}
            </tbody>
          </table>
        </>}

        <h2>{reportType === 'weekly' ? 'Last seven days' : 'Recorded readings'}</h2>
        <table>
          <thead><tr>
            <th>Location</th><th>Area</th><th>Estimate</th><th>Date</th><th>Time</th>
          </tr></thead>
          <tbody>
            {reportReadings.slice(0, 100).map((r, index) => {
              const date = new Date(r.recordedAt || r.createdAt || r.date);
              return <tr key={r._id || r.id || index}>
                <td>{r.place || '—'}</td>
                <td>{r.area || '—'}</td>
                <td>{Number(r.db).toFixed(1)} dB*</td>
                <td>{Number.isNaN(date.getTime()) ? (r.date || '—') : date.toLocaleDateString()}</td>
                <td>{Number.isNaN(date.getTime()) ? (r.time || '—') : date.toLocaleTimeString()}</td>
              </tr>;
            })}
            {reportReadings.length === 0 && <tr>
              <td colSpan="5">No readings available for this report.</td>
            </tr>}
          </tbody>
        </table>

        <p className="report-disclaimer">
          * Values are uncalibrated microphone estimates, not certified dB SPL / dB(A)
          measurements. This report is for project monitoring purposes only.
        </p>
        <footer>NoiseWatch · MCA Project · MongoDB account data</footer>
      </article>
    </div>}
  </>;
}
function LocationsPage({ locations, setLocations, pushNotice }) {
  const [show, setShow] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState('Residential');
  const [saving, setSaving] = useState(false);

  const add = async () => {
    if (!name.trim()) {
      pushNotice('Please enter a location name.');
      return;
    }

    try {
      setSaving(true);

      const result = await apiRequest('/locations', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          type,
          status: 'Active'
        })
      });

      setLocations(old => [result.data, ...old]);
      setName('');
      setType('Residential');
      setShow(false);

      pushNotice('Location saved successfully in MongoDB.');
    } catch (error) {
      pushNotice(error.message || 'Could not save location.');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (location) => {
    try {
      const newStatus =
        location.status === 'Active' ? 'Inactive' : 'Active';

      const result = await apiRequest(
        `/locations/${location._id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: newStatus })
        }
      );

      setLocations(old =>
        old.map(item =>
          item._id === location._id ? result.data : item
        )
      );

      pushNotice('Location status updated in MongoDB.');
    } catch (error) {
      pushNotice(error.message || 'Could not update location.');
    }
  };

  const removeLocation = async (location) => {
    try {
      await apiRequest(`/locations/${location._id}`, {
        method: 'DELETE'
      });

      setLocations(old =>
        old.filter(item => item._id !== location._id)
      );

      pushNotice('Location deleted from MongoDB.');
    } catch (error) {
      pushNotice(error.message || 'Could not delete location.');
    }
  };

  return (
    <>
      <PageHeading
        eyebrow="NETWORK MANAGEMENT"
        title="Monitoring locations"
        description="Organize the places where noise observations are collected."
        actions={
          <Button onClick={() => setShow(!show)}>
            <Plus size={15} /> Add location
          </Button>
        }
      />

      {show && (
        <Panel
          title="Add a monitoring location"
          subtitle="This location will be saved in your MongoDB account."
        >
          <div className="inline-form">
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Location name"
            />

            <select
              value={type}
              onChange={e => setType(e.target.value)}
            >
              <option>Residential</option>
              <option>Commercial</option>
              <option>Educational</option>
              <option>Transport</option>
              <option>Industrial</option>
              <option>Sensitive</option>
            </select>

            <Button onClick={add} disabled={saving}>
              {saving ? 'Saving...' : 'Save location'}
            </Button>
          </div>
        </Panel>
      )}

      <div className="stat-grid three">
        <StatCard
          label="Total locations"
          value={locations.length}
          change="Across mapped areas"
          foot="configured locations"
          icon={MapPin}
        />

        <StatCard
          label="Active locations"
          value={locations.filter(l => l.status === 'Active').length}
          change="Currently enabled"
          foot="monitoring points"
          icon={LocateFixed}
          tone="green"
        />

        <StatCard
          label="Total observations"
          value={locations.reduce((s, l) => s + (l.readings || 0), 0)}
          change="Sample count"
          foot="all locations"
          icon={Activity}
          tone="purple"
        />
      </div>

      <Panel
        title="Location directory"
        subtitle="Manage your monitoring network"
      >
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>LOCATION</th>
                <th>AREA TYPE</th>
                <th>READINGS</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {locations.map(location => (
                <tr key={location._id}>
                  <td>
                    <div className="location-cell">
                      <span className="location-icon">
                        <MapPin size={14} />
                      </span>
                      <b>{location.name}</b>
                    </div>
                  </td>

                  <td>{location.type}</td>
                  <td>{location.readings || 0}</td>
                  <td><Status value={location.status} /></td>

                  <td>
                    <button
                      className="text-btn"
                      onClick={() => toggleStatus(location)}
                    >
                      Toggle status
                    </button>

                    <button
                      className="text-btn danger-text"
                      onClick={() => removeLocation(location)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}

              {locations.length === 0 && (
                <tr>
                  <td colSpan="5">No locations added yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="footnote">
        Location entries are securely stored in your MongoDB account.
      </div>
    </>
  );
}


function DevicesPage({ devices, setDevices, pushNotice }) {
  const [show, setShow] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState('Browser');
  const [status, setStatus] = useState('Ready');

  const add = async () => {
    if (!name.trim()) {
      pushNotice('Enter a device name first.');
      return;
    }

    const deviceCode = `DEV-${String(Date.now()).slice(-6)}`;

    try {
      const result = await apiRequest('/devices', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          deviceCode,
          type,
          status
        })
      });

      const savedDevice = result.data;
      setDevices(old => [savedDevice, ...old]);

      setName('');
      setType('Browser');
      setStatus('Ready');
      setShow(false);
      pushNotice('Device registered successfully in MongoDB.');
    } catch (error) {
      pushNotice(error.message || 'Could not register device.');
    }
  };

  const toggleStatus = async (device) => {
    const newStatus = device.status === 'Ready' ? 'Offline' : 'Ready';

    try {
      const result = await apiRequest(`/devices/${device._id}/`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus })
      });

      setDevices(old =>
        old.map(d => d._id === device._id ? result.data : d)
      );

      pushNotice('Device status updated in MongoDB.');
    } catch (error) {
      pushNotice(error.message || 'Could not update device status.');
    }
  };

  const removeDevice = async (device) => {
    try {
      await apiRequest(`/devices/${device._id}`, {
        method: 'DELETE'
      });

      setDevices(old => old.filter(d => d._id !== device._id));
      pushNotice('Device deleted from MongoDB.');
    } catch (error) {
      pushNotice(error.message || 'Could not delete device.');
    }
  };

  return <>
    <PageHeading
      eyebrow="HARDWARE & INPUTS"
      title="Monitoring devices"
      description="View audio input sources and future sensor integrations."
      actions={
        <Button onClick={() => setShow(v => !v)}>
          <Plus size={15}/> Register device
        </Button>
      }
    />

    {show && <Panel title="Register a device" subtitle="Create a device record in your MongoDB account">
      <div className="inline-form">
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Device name"
        />
        <select value={type} onChange={e => setType(e.target.value)}>
          <option>Browser</option>
          <option>IoT sensor</option>
          <option>External meter</option>
        </select>
        <select value={status} onChange={e => setStatus(e.target.value)}>
          <option>Ready</option>
          <option>Offline</option>
          <option>Planned</option>
        </select>
        <Button onClick={add}>Save device</Button>
      </div>
    </Panel>}

    <div className="device-grid">
      {devices.map(d => (
        <div className="device-card" key={d._id || d.deviceCode}>
          <div className="device-top">
            <div className="device-icon"><Mic size={21}/></div>
            <Status value={d.status}/>
          </div>

          <h3>{d.name}</h3>
          <span className="device-id">
            {d.deviceCode} · {d.type}
          </span>

          <div className="device-meta">
            <span>Last activity</span>
            <b>{d.lastSeenAt ? new Date(d.lastSeenAt).toLocaleString() : 'Just registered'}</b>
          </div>

          <div className="device-progress">
            <i style={{
              width: d.status === 'Ready' ? '100%' :
                     d.status === 'Offline' ? '12%' : '0%'
            }}/>
          </div>

          <small>
            {d.status === 'Ready' ? 'Available for browser capture' :
             d.status === 'Offline' ? 'No recent connection' :
             'Planned integration'}
          </small>

          <div className="device-actions">
            <button className="text-btn" onClick={() => toggleStatus(d)}>
              Toggle status
            </button>
            <button className="text-btn danger-text" onClick={() => removeDevice(d)}>
              Remove
            </button>
          </div>
        </div>
      ))}
    </div>

    <Panel title="Future sensor integrations" subtitle="Potential hardware options for a more accurate monitoring network">
      <div className="sensor-options">
        <div>
          <div className="sensor-icon"><Radio/></div>
          <b>ESP32 + sound sensor</b>
          <p>IoT data acquisition and wireless transmission.</p>
          <span>Hardware integration</span>
        </div>
        <div>
          <div className="sensor-icon"><Gauge/></div>
          <b>Calibrated sound meter</b>
          <p>Reference measurements for sound pressure level.</p>
          <span>Measurement validation</span>
        </div>
        <div>
          <div className="sensor-icon"><Globe2/></div>
          <b>External monitoring API</b>
          <p>Import trusted sensor or environmental datasets.</p>
          <span>Data integration</span>
        </div>
      </div>
    </Panel>

    <div className="footnote">
      Device records are securely stored in your MongoDB account.
      A browser microphone is not a certified environmental sound sensor;
      hardware requires calibration and backend ingestion.
    </div>
  </>;
}
function AwarenessPage(){const [selected,setSelected]=useState(-1);const cards=[{title:'Reduce everyday noise',text:'Maintain vehicles, avoid unnecessary honking, use quieter equipment and respect quiet hours.',detail:'Practical actions: keep vehicle silencers maintained, avoid unnecessary honking, lower speaker volume, choose quieter appliances where possible and follow local quiet-hour rules.',Icon:Wind,tone:'green'},{title:'Identify potential hotspots',text:'Repeated elevated readings can help identify locations that may need more detailed assessment.',detail:'Compare readings at the same location across different times. Check whether high readings repeat, note nearby traffic or construction, and verify unusual results with a calibrated sound-level meter.',Icon:AlertTriangle,tone:'orange'},{title:'Protect sensitive spaces',text:'Consider schools, hospitals, libraries and residential areas when planning monitoring locations.',detail:'Prioritize monitoring near schools, hospitals, libraries and homes. Record the time, distance from the source and local conditions so observations can be interpreted responsibly.',Icon:ShieldCheck,tone:'blue'},{title:'Understand the data',text:'Compare measurements over time and consider time, distance, microphone type and calibration.',detail:'A phone or laptop microphone gives only an approximate, device-dependent estimate. Compare trends rather than treating a single value as official dB(A). Use calibrated equipment for formal assessment.',Icon:BookOpen,tone:'purple'}];return <><PageHeading eyebrow="LEARN & TAKE ACTION" title="Noise awareness center" description="Understand noise pollution and discover practical ways to reduce exposure."/><div className="awareness-hero"><div><span className="eyebrow">A QUIETER TOMORROW</span><h2>Small changes can make a quieter community.</h2><p>Noise mapping helps communities identify patterns, understand potential hotspots and prioritize further investigation.</p><Button onClick={()=>{document.getElementById('learn-cards')?.scrollIntoView({behavior:'smooth'});setSelected(0);}}>Explore learning cards <ChevronRight size={15}/></Button></div><div className="awareness-art"><Waves size={90}/><Volume2 size={36}/></div></div><div className="awareness-grid" id="learn-cards">{cards.map((c,i)=><button type="button" className={`learn-card ${selected===i?'selected':''}`} key={c.title} onClick={()=>setSelected(selected===i?-1:i)} aria-expanded={selected===i}><div className={`learn-icon ${c.tone}`}><c.Icon/></div><h3>{c.title}</h3><p>{c.text}</p><span className="learn-more">{selected===i?'Close details':'Read more'} <ChevronRight size={13}/></span></button>)}</div>{selected>=0&&<Panel title={cards[selected].title} subtitle="Practical guidance"><p className="learning-detail">{cards[selected].detail}</p><Button secondary onClick={()=>setSelected(-1)}>Close</Button></Panel>}<div className="footnote">This educational section is not medical advice or a legal compliance assessment. Noise exposure guidance depends on context and applicable standards.</div></>}

function SettingsPage({
  threshold,
  setThreshold,
  notifications,
  setNotifications,
  profileName,
  setProfileName,
  workspaceName,
  setWorkspaceName,
  dark,
  setDark,
  saveSettings,
  pushNotice
}) {
  return (
    <>
      <PageHeading
        eyebrow="PREFERENCES"
        title="Workspace settings"
        description="Configure your project profile and monitoring preferences."
      />

      <div className="settings-grid">
        <Panel title="Profile information" subtitle="Basic workspace identity">
          <label className="field-label">
            Display name
            <input
              value={profileName}
              onChange={e => setProfileName(e.target.value)}
            />
          </label>

          <label className="field-label">
            Workspace name
            <input
              value={workspaceName}
              onChange={e => setWorkspaceName(e.target.value)}
            />
          </label>

          <Button onClick={saveSettings}>Save changes</Button>
        </Panel>

        <Panel title="Monitoring preferences" subtitle="Configure alert thresholds">
          <label className="field-label">
            Noise alert threshold <b>{threshold} dB*</b>
            <input
              type="range"
              min="20"
              max="120"
              value={threshold}
              onChange={e => setThreshold(Number(e.target.value))}
            />
            <small className="muted">
              An alert is added when a saved reading meets or exceeds this threshold.
            </small>
          </label>

          <div className="setting-toggle">
            <div>
              <b>Notifications</b>
              <small>Show in-app alert events for high readings</small>
            </div>
            <button
              className={`toggle ${notifications ? 'on' : ''}`}
              onClick={() => setNotifications(!notifications)}
            >
              <i />
            </button>
          </div>

          <div className="browser-permission">
            <span>Browser notification permission</span>
            <Button
              secondary
              small
              onClick={async () => {
                if (!('Notification' in window)) {
                  pushNotice('This browser does not support desktop notifications.');
                  return;
                }
                const result = await Notification.requestPermission();
                pushNotice(
                  result === 'granted'
                    ? 'Desktop notifications enabled.'
                    : 'Desktop notification permission was not granted.'
                );
              }}
            >
              Enable desktop alerts
            </Button>
          </div>

          <label className="field-label">
            Appearance
            <select
              value={dark ? 'Dark' : 'Light'}
              onChange={e => setDark(e.target.value === 'Dark')}
            >
              <option>Dark</option>
              <option>Light</option>
            </select>
          </label>

          <Button onClick={saveSettings}>Save preferences</Button>
        </Panel>

        <Panel title="About this project" subtitle="Prototype information">
          <div className="about-list">
            <div><span>Application</span><b>NoiseWatch</b></div>
            <div><span>Version</span><b>0.2.0 · MongoDB integrated</b></div>
            <div><span>Data mode</span><b>MongoDB</b></div>
            <div><span>Backend status</span><Status value="API configured" /></div>
          </div>
        </Panel>
      </div>
    </>
  );
}
export default App;
