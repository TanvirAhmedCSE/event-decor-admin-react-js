import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { BASE, api, session } from '../api';
import { Avatar, Icon, Spin, useToast, useViewer } from '../ui';

export default function Chat() {
  const toast = useToast();
  const view = useViewer();
  const [threads, setThreads] = useState(null);
  const [err, setErr] = useState('');
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [search, setSearch] = useState('');
  const [sending, setSending] = useState(false);
  const socket = useRef(null);
  const activeId = useRef(null);
  const bottom = useRef(null);
  const me = session.get().user.id;

  const loadThreads = () => api('/chat').then((t) => { setThreads(t); setErr(''); }, (e) => setErr(e.message));
  const append = (m) => setMessages((list) => (list.some((x) => x.id === m.id) ? list : [...list, m]));

  useEffect(() => {
    loadThreads();
    const s = io(BASE, { auth: { token: session.get().token }, transports: ['websocket'] });
    socket.current = s;
    s.on('receive_message', (m) => {
      if ([m.senderId, m.receiverId].includes(activeId.current)) append(m);
      loadThreads();
    });
    s.on('connect_error', (e) => toast(`Chat: ${e.message}`, true));
    return () => s.disconnect();
  }, []);

  // Keep the newest message in view
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'nearest' }); }, [messages]);

  async function open(customer) {
    activeId.current = customer.id;
    setActive(customer);
    setMessages([]);
    setLoadingMsgs(true);
    try {
      const list = await api(`/chat/${customer.id}`);
      if (activeId.current === customer.id) setMessages(list);
    } catch (e) { toast(e.message, true); }
    finally { if (activeId.current === customer.id) setLoadingMsgs(false); }
  }

  // Go back to the conversation list (used by the mobile back button)
  function close() {
    activeId.current = null;
    setActive(null);
    setMessages([]);
  }

  function send(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const text = form.elements.text.value.trim();
    if (!text || !active) return;
    setSending(true);
    socket.current.timeout(15000).emit('send_message', { receiverId: active.id, text }, (err, res) => {
      setSending(false);
      if (err || res?.error) return toast(res?.error ?? 'Message not sent. Try again.', true);
      form.reset();
    });
  }

  const q = search.toLowerCase();
  const shown = (threads ?? []).filter(({ customer: c }) => `${c.name} ${c.phone ?? ''}`.toLowerCase().includes(q));

  return (
    <div className="chat-page">
      {/* Title is hidden on mobile via CSS */}
      <div className="chat-title">
        <h1>Chat</h1>
        <p className="sub">Conversations with customers</p>
      </div>
      <div className={active ? 'chat has-active' : 'chat'}>
        <aside className="card">
          <div className="search">
            <div className="inp"><Icon name="search" /><input placeholder="Search name or phone..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          </div>
          <div className="threads">
            {!threads && !err ? <div className="mid"><Spin /></div>
              : err ? <p className="err" style={{ padding: 14 }}>{err}</p>
                : shown.length === 0 ? <div className="mid"><p className="muted">{threads.length ? 'No matches found' : 'No conversations yet'}</p></div>
                  : shown.map(({ customer: c, lastMessage: m }) => (
                    <button key={c.id} className={active?.id === c.id ? 'thread on' : 'thread'} onClick={() => open(c)}>
                      <Avatar url={c.avatarUrl} name={c.name ?? '?'} on={active?.id === c.id} />
                      <div><b>{c.name ?? '-'}</b>{(m?.text || m?.imageUrl) && <small>{m.text || '[Image]'}</small>}</div>
                    </button>
                  ))}
          </div>
        </aside>
        {/* Conversation panel only renders when a chat is selected */}
        {active && (
          <section className="card">
            <div className="chead">
              <button type="button" className="icon back" onClick={close} aria-label="Back to chats">
                <Icon name="arrow_back" size={22} />
              </button>
              <Avatar url={active.avatarUrl} name={active.name ?? '?'} />
              <div><h3>{active.name ?? '-'}</h3>{active.phone && <p className="muted">{active.phone}</p>}</div>
            </div>
            {loadingMsgs ? <div className="msgs sel"><Spin /></div> : (
              <div className="msgs">
                {messages.map((m) => (
                  <div key={m.id} className={m.senderId === me ? 'bubble mine' : 'bubble'}>
                    {m.text && <div>{m.text}</div>}
                    {m.imageUrl && <img src={m.imageUrl} alt="" onClick={() => view([m.imageUrl])} />}
                  </div>
                ))}
                <div ref={bottom} />
              </div>
            )}
            <form className="send" onSubmit={send}>
              <input name="text" placeholder="Type a message..." autoComplete="off" />
              <button className="primary" disabled={sending}>{sending ? <Spin cls="w" /> : <Icon name="send" />}</button>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}