import { useState } from 'react';
import { api, session } from '../api';
import { Icon, Spin } from '../ui';

const API = { login: '/auth/login', forgot: '/auth/forgot-password', reset: '/auth/reset-password' };
const COPY = {
  login: ['Login', 'Sign in with your admin account', 'Login'],
  forgot: ['Forgot Password', "Enter your email and we'll send you a reset code", 'Send Reset Code'],
  reset: ['Reset Password', 'Enter the code sent to your email and choose a new password', 'Reset Password'],
};

function Input({ name, hint, icon, toggle }) {
  const [show, setShow] = useState(false);
  return (
    <div className="inp">
      <Icon name={icon} />
      <input name={name} placeholder={hint} type={toggle && !show ? 'password' : 'text'} />
      {toggle && <button type="button" className="eye" onClick={() => setShow(!show)}><Icon name={show ? 'visibility_off' : 'visibility'} /></button>}
    </div>
  );
}

export default function Login({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [msg, setMsg] = useState({ text: '' });
  const [busy, setBusy] = useState(false);
  const go = (m) => { setMode(m); setMsg({ text: '' }); };
  const [title, sub, cta] = COPY[mode];

  async function submit(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    body.email = body.email.trim();
    if (body.code) body.code = body.code.trim();
    setBusy(true); setMsg({ text: '' });
    try {
      const data = await api(API[mode], { method: 'POST', body });
      if (mode === 'login') {
        if (data.user.role !== 'admin') throw new Error('This account is not an admin.');
        session.set(data);
        return onLogin(data.user);
      }
      if (mode === 'reset') { setMsg({ text: `${data.message || 'Password reset.'} Login now.` }); setTimeout(() => go('login'), 1200); return; }
      setMsg({ text: data.message || 'Reset code sent.' });
    } catch (err) { setMsg({ text: err.message, bad: true }); }
    finally { setBusy(false); }
  }

  return (
    <div className="lw"><div className="lbox">
      <div className="mark"><Icon name="admin_panel_settings" /></div>
      <h1>Event Decorator Admin</h1>
      <p className="sub" style={{ marginTop: 0 }}>Manage packages, bookings & requests</p>
      <form key={mode} className="card login" onSubmit={submit}>
        <h2>{title}</h2>
        <p className="sub">{sub}</p>
        <Input name="email" hint="Email" icon="mail_outline" />
        {mode === 'login' && <Input name="password" hint="Password" icon="lock_outline" toggle />}
        {mode === 'reset' && <>
          <Input name="code" hint="OTP Code" icon="pin" />
          <Input name="newPassword" hint="New Password" icon="lock_outline" toggle />
        </>}
        <button className="primary full" disabled={busy}>{busy ? <Spin cls="w" /> : cta}</button>
        <div className="alt">
          {mode === 'login' && <button type="button" className="text" onClick={() => go('forgot')}>Forgot password?</button>}
          {mode === 'forgot' && <><button type="button" className="text" onClick={() => go('reset')}>Already have a code?</button><span>  •  </span></>}
          {mode !== 'login' && <button type="button" className="text" onClick={() => go('login')}>Back to login</button>}
        </div>
        {msg.text && <div className={`msg ${msg.bad ? 'err' : 'ok'}`}><Icon name={msg.bad ? 'error_outline' : 'check_circle_outline'} /><span>{msg.text}</span></div>}
      </form>
    </div></div>
  );
}
