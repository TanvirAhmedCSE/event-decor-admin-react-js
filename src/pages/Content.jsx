import { useState } from 'react';
import { api } from '../api';
import { Categories, Dialog, Field, FilePick, Icon, Page, Spin, Table, Thumb, catLabel, useAction, useConfirm, useLoad, useToast } from '../ui';

const formOf = (e) => { e.preventDefault(); return [new FormData(e.currentTarget), e.currentTarget]; };
const Submit = ({ busy, w, children }) => <button className="primary" style={{ width: w, height: 46 }} disabled={busy}>{busy ? <Spin cls="w" /> : children}</button>;
const Images = ({ max }) => (
  <Field label={`Images (up to ${max})`}>
    <FilePick name="images" multiple>{(f) => <><Icon name="image" size={18} />{f.length ? `${f.length} image(s) selected` : 'Choose images'}</>}</FilePick>
  </Field>
);

export function Company() {
  const state = useLoad('/company');
  const [busy, run] = useAction(state.reload);
  const c = state.data?.[0] ?? {};
  const save = (e) => {
    const [body, form] = formOf(e);
    body.set('services', JSON.stringify(body.get('services').split(',').map((s) => s.trim()).filter(Boolean)));
    if (!body.get('logo').size) body.delete('logo');
    run(() => api('/company', { method: 'PUT', body }), 'Company profile updated').then((ok) => ok && form.reset());
  };
  const f = (k, label, icon) => <Field key={k} label={label} icon={icon}><input name={k} defaultValue={c[k] ?? ''} /></Field>;
  return (
    <Page title="Company Profile" sub="This information is shown to customers in the app" state={state}>
      <form className="card" onSubmit={save}>
        <div className="co">
          <div>
            <span className="field"><span>Logo</span></span>
            <div className="logobox">{c.logoUrl ? <img src={c.logoUrl} alt="" /> : <Icon name="storefront" />}</div>
            <FilePick name="logo" className="lbtn" names>{(files) => <>{files.length ? 'Change' : 'Upload'}</>}</FilePick>
          </div>
          <div>
            <div className="r2">{f('name', 'Name', 'storefront')}{f('email', 'Email', 'mail_outline')}</div>
            <div className="r2">{f('phone', 'Phone', 'call')}{f('address', 'Address', 'location_on')}</div>
          </div>
        </div>
        <div className="sec">Social & Contact</div>
        <div className="r2">{f('facebook', 'Facebook', 'facebook')}{f('instagram', 'Instagram', 'camera_alt')}</div>
        <div className="r2">{f('whatsapp', 'WhatsApp', 'chat')}<span /></div>
        <div className="sec">About</div>
        <textarea name="about" rows="3" placeholder="A short description of the business" defaultValue={c.about ?? ''} />
        <div className="sec" style={{ marginTop: 16 }}>Services (comma separated)</div>
        <input name="services" placeholder="Wedding decor, Birthday setup, Corporate events" defaultValue={c.services?.join(', ') ?? ''} />
        <div style={{ height: 22 }} />
        <Submit busy={busy} w={160}>Save Changes</Submit>
      </form>
    </Page>
  );
}

export function Packages() {
  const state = useLoad('/packages', '/categories');
  const [busy, run] = useAction(state.reload);
  const toast = useToast();
  const ask = useConfirm();
  const [edit, setEdit] = useState(null);
  const [list = [], cats = []] = state.data ?? [];

  const add = (e) => {
    const [body, form] = formOf(e);
    if (!body.get('title').trim() || !body.get('price').trim()) return toast('Title and price required', true);
    if (form.elements.images.files.length > 8) return toast('Choose up to 8 images', true);
    if (!form.elements.images.files.length) body.delete('images');
    run(() => api('/packages', { method: 'POST', body }), 'Package added').then((ok) => ok && form.reset());
  };
  const update = (e) => {
    const [body] = formOf(e);
    run(() => api(`/packages/${edit.id}`, { method: 'PUT', body }), 'Package updated').then((ok) => ok && setEdit(null));
  };
  const remove = async (id) => (await ask('Delete this package?')) && run(() => api(`/packages/${id}`, { method: 'DELETE' }), 'Package deleted');

  return (
    <Page title="Packages" sub="Bookable decor packages shown to customers" state={state}>
      <form className="card" onSubmit={add}>
        <h3>Add Package</h3>
        <div className="r2">
          <Field label="Title" icon="label_outline"><input name="title" /></Field>
          <Field label="Price" icon="payments"><input name="price" inputMode="decimal" /></Field>
        </div>
        <div className="r2">
          <Field label="Category"><Categories list={cats} /></Field>
          <Field label="Featured"><select name="isFeatured"><option value="false">No</option><option value="true">Yes</option></select></Field>
        </div>
        <div style={{ marginBottom: 14 }}><Field label="Description"><textarea name="description" rows="2" /></Field></div>
        <div style={{ marginBottom: 18 }}><Images max={8} /></div>
        <Submit busy={busy} w={170}>Add Package</Submit>
      </form>
      <Table title="All Packages" icon="shopping_bag" empty="No packages yet" head={['Image', 'Title', 'Price', 'Category', 'Featured', 'Actions']} rows={list.map((p) => {
        const urls = (p.images ?? []).map((i) => i.imageUrl);
        return (
          <tr key={p.id}>
            <td>{urls.length ? <Thumb src={urls[0]} group={urls} /> : <div className="ph"><Icon name="image" /></div>}</td>
            <td>{p.title ?? ''}</td>
            <td className="price">৳{p.price ?? ''}</td>
            <td>{catLabel(p.category, cats)}</td>
            <td>{p.isFeatured === true ? <span className="badge feat">Yes</span> : <span className="muted">No</span>}</td>
            <td><button className="text" onClick={() => setEdit(p)}>Edit</button><button className="text danger" onClick={() => remove(p.id)}>Delete</button></td>
          </tr>
        );
      })} />
      {edit && (
        <Dialog wide title="Edit Package" onClose={() => setEdit(null)}>
          <form onSubmit={update}>
            <div className="stack">
              <input name="title" placeholder="Title" defaultValue={edit.title ?? ''} />
              <input name="price" placeholder="Price" inputMode="decimal" defaultValue={edit.price ?? ''} />
              <Categories list={cats} ph="Category" defaultValue={edit.category ?? ''} />
            </div>
            <div className="actions">
              <button type="button" className="text" onClick={() => setEdit(null)}>Cancel</button>
              <button className="primary" disabled={busy}>Save</button>
            </div>
          </form>
        </Dialog>
      )}
    </Page>
  );
}

export function Gallery() {
  const state = useLoad('/gallery', '/categories');
  const [busy, run] = useAction(state.reload);
  const toast = useToast();
  const ask = useConfirm();
  const [list = [], cats = []] = state.data ?? [];
  const urls = list.map((g) => g.imageUrl);
  const upload = (e) => {
    const [body, form] = formOf(e);
    const n = form.elements.images.files.length;
    if (!n) return toast('Select at least one image', true);
    if (n > 20) return toast('Choose up to 20 images', true);
    run(() => api('/gallery', { method: 'POST', body }), 'Images uploaded').then((ok) => ok && form.reset());
  };
  const remove = async (id) => (await ask('Delete this image?')) && run(() => api(`/gallery/${id}`, { method: 'DELETE' }), 'Image deleted');
  return (
    <Page title="Gallery" sub="Photos shown to customers in the app" state={state}>
      <form className="card" onSubmit={upload}>
        <h3>Upload Images</h3>
        <div className="r2">
          <Field label="Category"><Categories list={cats} /></Field>
          <Field label="Caption"><input name="caption" /></Field>
        </div>
        <div style={{ marginBottom: 18 }}><Images max={20} /></div>
        <Submit busy={busy} w={140}>Upload</Submit>
      </form>
      <Table full title="All Images" icon="image" empty="No images yet" head={['Image', 'Category', 'Caption', 'Actions']} rows={list.map((g, i) => (
        <tr key={g.id}>
          <td><Thumb src={g.imageUrl} group={urls} at={i} /></td>
          <td>{catLabel(g.category, cats)}</td>
          <td className="muted">{g.caption || '-'}</td>
          <td><button className="text danger" onClick={() => remove(g.id)}>Delete</button></td>
        </tr>
      ))} />
    </Page>
  );
}
