import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { api, useLoad } from '../api';
import { Article } from '../components/Article';
import { Loading, Page } from '../components/Page';

type Post = { id: string; slug: string; title: string; excerpt: string; body: string; published: boolean; created_at: string };

export function BlogAdmin() {
  const { data, error } = useLoad<{ posts: Post[] }>('/admin/posts');
  if (!data) return <Loading error={error} />;
  return (
    <Page title="Blog">
      <h1>Blog</h1>
      <p><Link className="btn small" to="/admin/blog/new">Write a new article</Link></p>
      {data.posts.length ? <ul className="list">{data.posts.map((p) => (
        <li key={p.id}><Link to={`/admin/blog/${p.id}`}><span><b>{p.title}</b><small>/blog/{p.slug}</small></span><span className={`badge ${p.published ? 'delivered' : ''}`}>{p.published ? 'Published' : 'Draft'}</span><span className="chevron" aria-hidden="true">›</span></Link></li>
      ))}</ul> : <p className="card">No articles yet.</p>}
    </Page>
  );
}

export function PostEditor() {
  const { postId } = useParams();
  return postId === 'new' ? <Editor key="new" /> : <Existing key={postId} id={postId!} />;
}

function Existing({ id }: { id: string }) {
  const { data, error } = useLoad<Post>(`/admin/posts/${id}`);
  return data ? <Editor post={data} /> : <Loading error={error} />;
}

function Editor({ post }: { post?: Post }) {
  const go = useNavigate();
  const [title, setTitle] = useState(post?.title ?? '');
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? '');
  const [body, setBody] = useState(post?.body ?? '');
  const [published, setPublished] = useState(post?.published ?? false);
  const [busy, setBusy] = useState(false);
  const location = useLocation(); // carries the message across from the "new article" address
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(location.state);
  async function save(publish: boolean) {
    setBusy(true); setMsg(null);
    try {
      const { id } = await api(post ? `/admin/posts/${post.id}` : '/admin/posts', post ? 'PUT' : 'POST', { title, excerpt, body, published: publish });
      const done = { ok: true, text: publish ? 'Published' : 'Saved as draft' };
      setPublished(publish); setMsg(done);
      if (!post) go(`/admin/blog/${id}`, { replace: true, state: done });
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
    setBusy(false);
  }
  const remove = async () => {
    if (!post || !window.confirm('Delete this article? This cannot be undone.')) return;
    await api(`/admin/posts/${post.id}`, 'DELETE'); go('/admin/blog');
  };
  return (
    <Page title={post ? 'Edit article' : 'New article'}>
      <p><Link to="/admin/blog">‹ All articles</Link></p>
      <h1>{post ? 'Edit article' : 'New article'}</h1>
      <form className="form wide-form" onSubmit={(e) => { e.preventDefault(); void save(true); }}>
        <label className="field"><span>Title</span><input name="title" required minLength={3} maxLength={140} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="field"><span>Short summary</span><textarea name="excerpt" rows={2} maxLength={300} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} /></label>
        <label className="field"><span>Article</span><small>Leave an empty line between paragraphs. Start a heading with ## and a list item with - . Put **two stars** around bold words.</small><textarea name="body" required minLength={20} maxLength={30000} rows={16} value={body} onChange={(e) => setBody(e.target.value)} /></label>
        <div className="actions">
          <button className="btn" disabled={busy}>{published ? 'Save changes' : 'Publish'}</button>
          <button type="button" className="btn quiet" disabled={busy} onClick={() => save(false)}>{published ? 'Unpublish' : 'Save draft'}</button>
          {post && <button type="button" className="btn danger" disabled={busy} onClick={remove}>Delete</button>}
          {msg && <span role="status" className={msg.ok ? 'good' : 'bad'}>{msg.text}</span>}
        </div>
      </form>
      {body && <><h2>Preview</h2><div className="card"><h1>{title}</h1><Article body={body} /></div></>}
    </Page>
  );
}
