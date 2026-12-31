import { useState } from 'react';
import { about } from '@shared/config';
import { WhatsAppMe } from './WhatsApp';

export function About() {
  // the box works without a photo until one is added
  const [photo, setPhoto] = useState(!!about.photo);
  return (
    <section className="wide anchor" id="about">
      <div className="about card reveal">
        {photo && <img src={about.photo} alt={about.name ? `Photo of ${about.name}` : 'My photo'} width={180} height={180} onError={() => setPhoto(false)} />}
        <div>
          <h2>About <em>me</em></h2>
          {about.name && <p><b>Hi, I am {about.name}.</b></p>}
          {about.text.map((t) => <p key={t}>{t}</p>)}
          <WhatsAppMe />
        </div>
      </div>
    </section>
  );
}
