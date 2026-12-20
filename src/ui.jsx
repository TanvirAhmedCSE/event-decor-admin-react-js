import { useCallback, useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router';
import { api } from './api';

export const money = (v) => '৳' + Math.round(v).toLocaleString('en-US');
export const fmtDate = (d) => {
  const t = d && new Date(d);
  if (!t || isNaN(t)) return '-';
  const p = (n) => String(n).padStart(2, '0');
  return `${p(t.getDate())}/${p(t.getMonth() + 1)}/${t.getFullYear()} ${t.getHours() % 12 || 12}:${p(t.getMinutes())} ${t.getHours() >= 12 ? 'PM' : 'AM'}`;
};
export const catLabel = (v, cats) => (!v ? '-' : cats.find((c) => c.value === v)?.label ?? v);

export const useToast = () => useOutletContext().toast;
export const useConfirm = () => useOutletContext().confirm;
export const useViewer = () => useOutletContext().view;

export function useLoad(...paths) {
  const [state, setState] = useState({ data: null, error: '' });
  const latest = useRef(0);
  const key = paths.join('|');
  const reload = useCallback(() => {
    const id = ++latest.current; // ignore stale responses
    return Promise.all(key.split('|').map((p) => api(p))).then(
      (data) => id === latest.current && setState({ data, error: '' }),
      (e) => id === latest.current && setState({ data: null, error: e.message }),
    );
  }, [key]);
  useEffect(() => { setState({ data: null, error: '' }); reload(); }, [reload]);
  return { ...state, reload };
}

// run an API call, show a toast, then refresh
export function useAction(reload) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = async (fn, done) => {
    setBusy(true);
    try { await fn(); toast(done); await reload?.(); return true; }
    catch (e) { toast(e.message, true); return false; }
    finally { setBusy(false); }
  };
  return [busy, run];
}

export const Icon = ({ name, filled, size }) => (
  <i className={filled ? 'mi f' : 'mi'} style={size ? { fontSize: size } : undefined}>{name}</i>
);
export const Spin = ({ cls = '' }) => <span className={`spin ${cls}`} />;

export function Page({ title, sub, state, action, tall, gap = 18, children }) {
  if (state?.error) {
    return tall
      ? <div className="tall"><span className="err"><Icon name="error_outline" size={32} /></span><p className="muted">{state.error}</p><button onClick={state.reload}>Retry</button></div>
      : <p className="err row pad" style={{ justifyContent: 'flex-start' }}><Icon name="error_outline" size={20} />{state.error}</p>;
  }
  if (state && !state.data) return <div className={tall ? 'tall' : 'pad'}><Spin /></div>;
  return (
    <>
      <div className="head" style={{ marginBottom: gap }}>
        <div><h1>{title}</h1>{sub && <p className="sub">{sub}</p>}</div>
        {action}
      </div>
      {children}
    </>
  );
}

export const Table = ({ head, rows, empty, icon, title, full }) => (
  <div className="card">
    {title && <h3>{title}</h3>}
    {rows.length === 0 ? <div className="empty"><Icon name={icon} size={26} /><p>{empty}</p></div> : (
      <div className="scroll"><table className={full ? 'full' : ''}><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows}</tbody></table></div>
    )}
  </div>
);

export const Field = ({ label, icon, children }) => (
  <div className="field">
    <span>{label}</span>
    {icon ? <div className="inp"><Icon name={icon} />{children}</div> : children}
  </div>
);

export const Categories = ({ list, ph = 'Select category', ...props }) => (
  <select name="category" {...props}>
    <option value="">{ph}</option>
    {list.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
  </select>
);

// file button; children(files) renders the label
export function FilePick({ name, multiple, names, className = '', children }) {
  const [files, setFiles] = useState([]);
  const ref = useRef();
  useEffect(() => {
    const f = ref.current.form;
    const h = () => setFiles([]);
    f.addEventListener('reset', h);
    return () => f.removeEventListener('reset', h);
  }, []);
  return (
    <>
      <label className={`btn pick ${className}`}>
        <input ref={ref} type="file" name={name} accept="image/*" multiple={multiple} onChange={(e) => setFiles([...e.target.files])} />
        {children(files)}
      </label>
      {names && files[0] && <div className="fname">{files[0].name}</div>}
    </>
  );
}

export function Thumb({ src, group = [src], at = 0, size = 42, r = 8 }) {
  const view = useViewer();
  return <img className="thumb" style={{ width: size, height: size, borderRadius: r }} src={src} alt="" onClick={() => view(group, at)} />;
}

export function Avatar({ url, name = '?', on }) {
  const [bad, setBad] = useState(false);
  useEffect(() => { setBad(false); }, [url]);
  return (
    <span className={on ? 'av on' : 'av'}>
      {url && !bad ? <img src={url} alt="" onError={() => setBad(true)} /> : (name.trim()[0] || '?').toUpperCase()}
    </span>
  );
}

export const Dialog = ({ title, onClose, wide, children }) => (
  <div className="scrim" onClick={onClose}>
    <div className={wide ? 'dialog wide' : 'dialog'} role="dialog" onClick={(e) => e.stopPropagation()}>
      <h2>{title}</h2>
      {children}
    </div>
  </div>
);

export function Viewer({ urls, start, onClose }) {
  const [i, setI] = useState(start);
  const go = (d) => setI((x) => Math.min(urls.length - 1, Math.max(0, x + d)));
  useEffect(() => {
    const k = (e) => (e.key === 'Escape' ? onClose() : e.key === 'ArrowRight' ? go(1) : e.key === 'ArrowLeft' && go(-1));
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);
  return (
    <div className="viewer">
      <img src={urls[i]} alt="" />
      {i > 0 && <button className="vnav l" onClick={() => go(-1)}><Icon name="chevron_left" size={28} /></button>}
      {i < urls.length - 1 && <button className="vnav r" onClick={() => go(1)}><Icon name="chevron_right" size={28} /></button>}
      {urls.length > 1 && <span className="vcount">{i + 1} / {urls.length}</span>}
      <button className="vclose" onClick={onClose}><Icon name="close" size={28} /></button>
    </div>
  );
}
