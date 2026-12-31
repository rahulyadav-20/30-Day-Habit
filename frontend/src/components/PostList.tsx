import { Link } from 'react-router';

export type PostSummary = { slug: string; title: string; excerpt: string; published_at: string };
export const postDate = (s: string) => new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

export function PostList({ posts }: { posts: PostSummary[] }) {
  return (
    <ul className="posts">{posts.map((p) => (
      <li key={p.slug}><Link to={`/blog/${p.slug}`}>
        <small>{postDate(p.published_at)}</small><h3>{p.title}</h3><p>{p.excerpt}</p><span>Read article →</span>
      </Link></li>
    ))}</ul>
  );
}
