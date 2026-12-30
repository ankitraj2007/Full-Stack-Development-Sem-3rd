const { useState, useEffect } = React;
const socket = io();
const box = 'bg-white rounded-xl shadow p-4 space-y-2';
const inp = 'border rounded p-2 w-full';
const btn = 'bg-teal-700 text-white rounded px-4 py-2';

async function api(url, method = 'GET', body) {
  const res = await fetch('/api' + url, { method, body: body && JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sessionStorage.token } });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}
const run = fn => fn().catch(e => alert(e.message));

function Form({ title, fields, action, onSubmit }) {
  const [v, setV] = useState({});
  return (
    <form className={box} onSubmit={e => { e.preventDefault(); run(() => onSubmit(v)); }}>
      <h2 className="font-bold">{title}</h2>
      {fields.map(([key, label]) => <input key={key} className={inp} placeholder={label}
        value={v[key] || ''} onChange={e => setV({ ...v, [key]: e.target.value })} />)}
      <button className={btn}>{action}</button>
    </form>
  );
}

function Login({ onLogin }) {
  const [phone, setPhone] = useState('');
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <Form title="Create Health ID" action="Register"
        fields={[['name', 'Full name'], ['phone', '10-digit phone'], ['doctorCode', 'Doctor code (doctors only)']]}
        onSubmit={async v => alert('Your Health ID: ' + (await api('/auth/register', 'POST', v)).healthId)} />
      <div className="space-y-4">
        <Form title="Login" action="Send OTP" fields={[['phone', 'Registered phone']]}
          onSubmit={async v => { const d = await api('/auth/send-otp', 'POST', v); setPhone(v.phone); alert('Demo OTP: ' + d.demoOtp); }} />
        {phone && <Form title={'OTP for ' + phone} action="Verify" fields={[['otp', '6-digit OTP']]}
          onSubmit={async v => { const d = await api('/auth/verify-otp', 'POST', { phone, otp: v.otp }); sessionStorage.token = d.token; onLogin(d.user); }} />}
      </div>
    </div>
  );
}

function Home({ user }) {
  const isDoc = user.role === 'doctor';
  const [tokens, setTokens] = useState([]);
  const [records, setRecords] = useState([]);
  const load = () => run(async () => {
    setTokens(await api('/tokens'));
    if (!isDoc) setRecords(await api('/records'));
  });
  useEffect(() => { load(); socket.on('queue:update', load); return () => socket.off('queue:update', load); }, []);

  return (
    <div className="grid md:grid-cols-2 gap-4 items-start">
      {isDoc ?
        <Form title="Add visit record" action="Save"
          fields={[['healthId', 'Patient Health ID'], ['hospital', 'Hospital'], ['diagnosis', 'Diagnosis'], ['prescriptions', 'Prescriptions (comma separated)']]}
          onSubmit={async v => { await api('/records', 'POST', v); alert('Record saved'); }} /> :
        <Form title="Book OPD token" action="Book" fields={[['hospital', 'Hospital'], ['department', 'Department']]}
          onSubmit={async v => { await api('/tokens', 'POST', v); load(); }} />}
      <div className={box}>
        <h2 className="font-bold">Today's live queue</h2>
        {!tokens.length && <p>No tokens yet.</p>}
        {tokens.map(t => <div key={t._id} className="border-b py-2">
          <b>#{t.tokenNo}</b> {t.hospital}, {t.department}: {t.status}
          {isDoc ? <div className="space-x-2">{t.patientId?.name} ({t.patientId?.healthId})
            {['serving', 'done'].map(s => <button key={s} className="underline text-teal-700"
              onClick={() => run(() => api('/tokens/' + t._id, 'PATCH', { status: s }))}>{s}</button>)}</div>
            : t.status === 'waiting' && <div>{t.ahead} ahead of you</div>}
        </div>)}
      </div>
      {!isDoc && <div className={box + ' md:col-span-2'}>
        <h2 className="font-bold">Health timeline</h2>
        {!records.length && <p>No visits yet. A doctor can add one using your Health ID.</p>}
        {records.map(r => <div key={r._id} className="border-l-4 border-teal-600 pl-3">
          <b>{new Date(r.visitDate).toLocaleDateString('en-IN')}</b> · {r.hospital}
          <div>{r.diagnosis}</div><div className="text-sm">{r.prescriptions.join(', ')}</div>
        </div>)}
      </div>}
    </div>
  );
}

function App() {
  const [user, setUser] = useState(null);
  return (
    <main className="max-w-4xl mx-auto p-4 space-y-4">
      <header className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-teal-800">Swasth Setu</h1>
        {user && <div>{user.name} · {user.healthId} <button className={btn} onClick={() => { sessionStorage.clear(); setUser(null); }}>Logout</button></div>}
      </header>
      {user ? <Home user={user} /> : <Login onLogin={setUser} />}
    </main>
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
