import { useState } from 'react';
import { api } from '../api';
import { Icon, Page, Spin, Table, Thumb, fmtDate, useAction, useConfirm, useLoad } from '../ui';

const DONE = { confirm: 'confirmed', complete: 'completed', cancel: 'cancelled', accept: 'accepted', reject: 'rejected' };
const Customer = ({ user }) => <td><div className="nm">{user?.name ?? '-'}</div>{user?.phone && <div className="sm">{user.phone}</div>}</td>;
const Badge = ({ status }) => <span className={`badge ${status}`}>{status || '-'}</span>;

// shared list with a status filter and action buttons
function Orders({ path, noun, title, sub, icon, empty, statuses, head, cells, actions }) {
  const [filter, setFilter] = useState('');
  const [cur, setCur] = useState(null);
  const state = useLoad(filter ? `${path}?status=${filter}` : path);
  const [, run] = useAction(state.reload);
  const list = state.data?.[0];
  const act = (id, a) => { setCur(id); run(() => api(`${path}/${id}/${a}`, { method: 'PATCH' }), `${noun} ${DONE[a]}`).finally(() => setCur(null)); };
  return (
    <Page title={title} sub={sub}>
      <div className="chips">{['', ...statuses].map((s) => <button key={s} className={s === filter ? 'chip on' : 'chip'} onClick={() => setFilter(s)}>{s || 'All'}</button>)}</div>
      {state.error ? <p className="err row"><Icon name="error_outline" size={20} />{state.error}</p>
        : !list ? <div className="pad" style={{ paddingTop: 30 }}><Spin /></div>
        : <Table head={['Customer', ...head, 'Status', 'Actions']} icon={icon} empty={empty} rows={list.map((x) => (
          <tr key={x.id}>
            <Customer user={x.user} />
            {cells(x)}
            <td><Badge status={x.status} /></td>
            <td>{cur === x.id ? <Spin cls="s" /> : (actions[x.status] ?? []).map((a) => (
              <button key={a} className={`text ${['cancel', 'reject'].includes(a) ? 'danger' : 'success'}`} onClick={() => act(x.id, a)}>{a}</button>
            ))}</td>
          </tr>
        ))} />}
    </Page>
  );
}

export const Bookings = () => (
  <Orders path="/bookings" noun="Booking" title="Bookings" sub="Customer bookings for decor packages" icon="calendar_today" empty="No bookings found"
    statuses={['pending', 'confirmed', 'completed', 'cancelled']} head={['Package', 'Event Date', 'Venue', 'Guests']}
    actions={{ pending: ['confirm', 'cancel'], confirmed: ['complete', 'cancel'] }}
    cells={(b) => <><td>{b.package?.title ?? '-'}</td><td>{fmtDate(b.eventDate)}</td><td>{b.venue ?? ''}</td><td>{b.guestCount ?? ''}</td></>} />
);

export const Requests = () => (
  <Orders path="/custom-requests" noun="Request" title="Custom Requests" sub="Custom event requests submitted by customers" icon="request_quote" empty="No custom requests found"
    statuses={['pending', 'accepted', 'rejected']} head={['Event Type', 'Budget', 'Event Date', 'Venue', 'Description', 'Images']}
    actions={{ pending: ['accept', 'reject'], accepted: ['complete', 'cancel'] }}
    cells={(r) => {
      const urls = (r.images ?? []).map((i) => i.imageUrl);
      return <>
        <td>{r.eventType ?? ''}</td><td>{r.budget ?? '-'}</td><td>{fmtDate(r.eventDate)}</td><td>{r.venue ?? ''}</td>
        <td><div className="clamp">{r.description || '-'}</div></td>
        <td><div className="thumbs">{urls.map((u, k) => <Thumb key={k} src={u} group={urls} at={k} size={36} r={6} />)}</div></td>
      </>;
    }} />
);

export function Reviews() {
  const state = useLoad('/reviews');
  const [, run] = useAction(state.reload);
  const ask = useConfirm();
  const del = async (id) => (await ask('Delete this review?')) && run(() => api(`/reviews/${id}`, { method: 'DELETE' }), 'Review deleted');
  const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
  return (
    <Page title="Reviews" sub="Customer reviews left on completed bookings" state={state}>
      <Table head={['User', 'Rating', 'Comment', 'Date', 'Actions']} icon="star_border" empty="No reviews yet" rows={(state.data?.[0] ?? []).map((r) => (
        <tr key={r.id}>
          <td className="nm">{r.user?.name ?? '-'}</td>
          <td className="stars">{stars(Math.min(5, Math.max(0, r.rating | 0)))}</td>
          <td><div className="clamp w2">{r.comment || '-'}</div></td>
          <td>{fmtDate(r.createdAt)}</td>
          <td><button className="text danger" onClick={() => del(r.id)}>Delete</button></td>
        </tr>
      ))} />
    </Page>
  );
}
