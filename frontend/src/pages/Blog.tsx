import { Link, useParams } from 'react-router';
import { useLoad } from '../api';
import { Article } from '../components/Article';
import { Loading, Page } from '../components/Page';
import { PostList, postDate, type PostSummary } from '../components/PostList';

export function Blog() {
  const { data, error } = useLoad<{ posts: PostSummary[] }>('/posts');
  if (!data) return <Loading error={error} />;
  return (
    <Page title="Blog" className="wide">
      <header className="heading"><h1>How manifestation <em>works</em></h1><p>Plain, honest writing about affirmations, habits and daily practice.</p></header>
      {data.posts.length ? <PostList posts={data.posts} /> : <p className="after">The first article is coming soon.</p>}
    </Page>
  );
}

export function Post() {
  const { slug = '' } = useParams();
  const { data, error } = useLoad<PostSummary & { body: string }>(`/posts/${encodeURIComponent(slug)}`);
  if (!data) return <Loading error={error} />;
  return (
    <Page title={data.title} description={data.excerpt} className="narrow post">
      <p><Link to="/blog">← All articles</Link></p>
      <h1>{data.title}</h1>
      <p className="price">{postDate(data.published_at)}</p>
      <Article body={data.body} />
      <aside className="panel"><h2>Want a plan written for you?</h2><p>Tell me what you are working on.</p><Link className="btn" to="/contact">Contact me</Link></aside>
    </Page>
  );
}
