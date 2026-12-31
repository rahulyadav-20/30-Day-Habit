import { useState } from 'react';
import { Link } from 'react-router';
import { business as b, programs, programSlugs, type ProgramSlug } from '@shared/config';
import { Icon, programIcons } from '../components/Icon';
import { Page } from '../components/Page';
import { EnquiryForm } from '../enquiry/EnquiryForm';

export function Contact() {
  const [slug, setSlug] = useState<ProgramSlug | ''>('');
  const option = (s: ProgramSlug | '', label: string) => (
    <li key={s} style={{ '--c': s ? programs[s].color : '#4f43d6' } as React.CSSProperties}>
      <button type="button" aria-pressed={slug === s} onClick={() => {
        setSlug(s);
        // on a phone the form is below the list, so bring it into view
        if (matchMedia('(max-width: 800px)').matches) document.querySelector('.enquiry')?.scrollIntoView({ behavior: 'smooth' });
      }}><Icon name={s ? programIcons[s] : 'chat'} />{label}</button>
    </li>
  );
  // a placeholder address is not shown to visitors
  const email = !b.supportEmail.endsWith('@example.com') && b.supportEmail;
  return (
    <Page title="Contact me" className="wide contact-page" style={{ '--c': slug ? programs[slug].color : '#4f43d6' } as React.CSSProperties}>
      <div>
        <h1>Contact <em>me</em></h1>
        <p className="lead">Pick what you want to work on and answer a few questions. We talk it through, I write your plan, and you get a user ID and password.</p>
        <ul className="picker">{programSlugs.map((s) => option(s, programs[s].name))}{option('', 'Not sure yet')}</ul>
        <p className="contact">
          {b.whatsapp && <a className="btn quiet" href={`https://wa.me/${b.whatsapp}`} target="_blank" rel="noreferrer">Just chat on WhatsApp</a>}
          {email && <a className="btn quiet" href={`mailto:${email}`}>{email}</a>}
        </p>
      </div>
      <EnquiryForm slug={slug} />
    </Page>
  );
}

export const NotFound = () => (
  <Page title="Page not found" className="narrow"><h1>Page not found</h1><p className="lead"><Link to="/">Go to the home page</Link> or <Link to="/my-plan">open your plan</Link>.</p></Page>
);
