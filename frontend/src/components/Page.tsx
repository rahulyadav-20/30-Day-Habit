import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { pageText, pageTitle } from '@shared/pages';

/** The page's <main>, with its browser title and description. "busy" marks a page still waiting for its data. */
export function Page({ title, description, busy, ...props }: { title?: string; description?: string; busy?: boolean } & React.HTMLAttributes<HTMLElement>) {
  const { pathname } = useLocation();
  useEffect(() => {
    const text = pageText(pathname);
    document.title = title ? pageTitle(title) : text.title;
    document.querySelector('meta[name=description]')?.setAttribute('content', description || text.description);
  }, [title, description, pathname]);
  return <main aria-busy={busy || undefined} {...props} />;
}

export const Loading = ({ error }: { error?: string }) =>
  <Page className="narrow" busy={!error}>{error ? <p className="alert" role="alert">{error}</p> : <p className="spinner" role="status">Loading…</p>}</Page>;
