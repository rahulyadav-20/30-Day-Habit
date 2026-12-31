// Everything you are likely to change lives here: name, prices, promises and program text.
// Safe to import in the browser: no secrets.

export const business = {
  name: 'Thirty Days', // PLACEHOLDER: your business name
  supportEmail: 'support@example.com', // PLACEHOLDER
  whatsapp: '918850819170', // your number with country code and digits only, for example '919876543210'. Empty hides the button.
  deliveryHours: 48,
};

// The "About me" box on the home page. Write it in your own words.
// For your photo, save it as frontend/public/me.jpg (a square picture works best).
export const about = {
  name: '', // PLACEHOLDER: your first name
  text: [
    'I talk with you first, so your plan is about your life and not about someone else\u2019s.',
    'Then I write it, and read every day before you see it.',
    'You can message me on WhatsApp whenever you have a question about your plan.',
  ],
  photo: '/me.jpg',
};

export type Currency = 'INR' | 'USD';

// PLACEHOLDER prices, in the smallest unit (paise, cents)
export const prices: Record<Currency, number> = { INR: 99900, USD: 1900 };

export function formatPrice(amount: number, currency: Currency) {
  return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency', currency, minimumFractionDigits: amount % 100 ? 2 : 0,
  }).format(amount / 100);
}

export const programGroups = ['Love', 'Money and work', 'Healing', 'Self'] as const;
export const programSlugs = ['sp', 'attract', 'intimacy', 'money', 'career', 'breakup', 'healing', 'selflove', 'calm', 'complete'] as const;
export type ProgramSlug = (typeof programSlugs)[number];

export type SampleDay = { day: number; title: string; lines: [string, string, string] };

export type Program = {
  slug: ProgramSlug;
  group: (typeof programGroups)[number];
  name: string;
  color: string;
  headline: string;
  intro: string;
  forYou: string[];
  notThis: string;
  // the topic written for the customer, and the ready-made topics beside it (keys in content/library.json)
  main: { key: string; name: string; brief: string };
  supporting: string[];
  situationLabel: string;
  situationHint: string;
  sample: SampleDay[];
};

export const programs: Record<ProgramSlug, Program> = {
  sp: {
    slug: 'sp',
    group: 'Love',
    name: 'Manifest your SP',
    color: '#30b0c7',
    headline: 'Feel secure in love, whatever they do today',
    intro: 'Thirty days of lines about you and your specific person, written around your own story. The work is on your side: calmer thoughts, steadier self-worth, and an open heart.',
    forYou: ['You check your phone and your mood follows', 'You want to feel chosen without chasing', 'You want love lines that sound like you'],
    notThis: 'I do not promise that someone will contact you or come back, and I do not write lines about controlling another person.',
    main: { key: 'person', name: 'Specific Person', brief: 'How the customer feels, thinks and acts in relation to their specific person: calm, secure, open to love, honest, never chasing.' },
    supporting: ['self', 'love'],
    situationLabel: 'What is happening between you now?',
    situationHint: 'For example: how long you have known each other and where things stand.',
    sample: [
      { day: 1, title: 'I Am Worthy of Love', lines: ['I am worthy of a love that feels safe.', 'I can think of Sam and stay calm.', 'I am gentle with my heart tonight.'] },
      { day: 9, title: 'Confidence', lines: ['I am confident in my own presence.', 'I carry myself with ease.', 'I appreciate the person I was today.'] },
      { day: 22, title: 'Authenticity', lines: ['I am proud to be myself.', 'I express myself honestly.', 'I am grateful for my unique qualities.'] },
    ],
  },
  attract: {
    slug: 'attract',
    group: 'Love',
    name: 'Attract new love',
    color: '#d6409f',
    headline: 'Be ready and open to meet someone',
    intro: 'Thirty days of lines for your own side of dating: steadier self-worth, clearer standards and the courage to show up.',
    forYou: ['Dating leaves you tired or doubtful', 'You hide parts of yourself to be liked', 'You want to feel open again without rushing'],
    notThis: 'I do not promise that you will meet anyone by day 30, or at any set time.',
    main: { key: 'meet', name: 'New Love', brief: 'Being ready and open to meet someone: self-worth, honest standards, feeling relaxed and brave around new people. Never promise or suggest that the customer will meet someone, or when.' },
    supporting: ['self', 'love'],
    situationLabel: 'What has dating been like for you?',
    situationHint: 'For example: what you have tried, what keeps repeating and what you are looking for.',
    sample: [
      { day: 1, title: 'I Am Ready', lines: ['I am worthy of meeting someone kind.', 'I am curious about new people.', 'I accept myself as I am tonight.'] },
      { day: 9, title: 'Calm', lines: ['I do not need to rush.', 'I choose calm over overthinking.', 'I release pressure for tonight.'] },
      { day: 22, title: 'Kindness', lines: ['I am gentle with myself.', 'I wish others well.', 'I am glad I was kind today.'] },
    ],
  },
  intimacy: {
    slug: 'intimacy',
    group: 'Love',
    name: 'Manifest sex and intimacy',
    color: '#e0245e',
    headline: 'Feel confident and at ease with intimacy',
    intro: 'Thirty days of lines for your own side of a good sex life: body confidence, less pressure, honest talk about what you like, and clear yes and no. For adults only.',
    forYou: ['You feel shy or unsure about your body', 'Worry about doing it well takes over', 'You find it hard to say what you like or do not like'],
    notThis: 'I do not promise sex or a partner, and I do not write lines about getting a particular person into bed. This is not medical care or sex therapy. For pain or a health problem, see a doctor.',
    main: { key: 'intimacy', name: 'Intimacy', brief: 'The adult customer’s confidence and ease with sex and intimacy: body acceptance, relaxing without pressure to perform, honest communication, consent and respecting both a yes and a no. Keep it tasteful and never explicit or graphic. Never aim a line at getting a particular person, never promise sex or a partner, and make no medical claims.' },
    supporting: ['self', 'love'],
    situationLabel: 'What would you like to feel differently about intimacy?',
    situationHint: 'Share only what you are comfortable with. For example: body confidence, nerves or speaking up.',
    sample: [
      { day: 1, title: 'I Am Worthy', lines: ['I am worthy of closeness and respect.', 'I am allowed to want intimacy.', 'I accept myself as I am tonight.'] },
      { day: 9, title: 'Curiosity', lines: ['I can be curious about what I enjoy.', 'I ask with an open mind.', 'I am glad to keep learning.'] },
      { day: 22, title: 'Positive View', lines: ['I see intimacy as something kind.', 'I focus on connection.', 'I remember a warm moment.'] },
    ],
  },
  money: {
    slug: 'money',
    group: 'Money and work',
    name: 'Manifest money',
    color: '#34c759',
    headline: 'Change how you think and act around money',
    intro: 'Thirty days of lines for your real money situation: the fear you want to drop, the goal you are working toward, and the calm you want to feel.',
    forYou: ['You avoid looking at your balance', 'You undercharge or feel guilty earning more', 'You want a daily push toward one clear goal'],
    notThis: 'I do not promise income, and this is not financial advice.',
    main: { key: 'money', name: 'Money', brief: 'Feeling calm, capable and worthy around earning, saving, charging fairly and receiving money.' },
    supporting: ['self', 'health'],
    situationLabel: 'What is your money situation right now?',
    situationHint: 'For example: your work, what worries you, what you have tried. No account numbers, please.',
    sample: [
      { day: 1, title: 'Money Mindset', lines: ['I have a positive and healthy relationship with money.', 'I make wise financial decisions.', 'I am grateful for the money I have.'] },
      { day: 9, title: 'Saving Money', lines: ['Saving money is a priority for me.', 'I make thoughtful purchases.', 'I appreciate every amount I save.'] },
      { day: 22, title: 'Wealth Mindset', lines: ['I think positively and responsibly about wealth.', 'I focus on value creation.', 'I release limiting beliefs about money.'] },
    ],
  },
  career: {
    slug: 'career',
    group: 'Money and work',
    name: 'Dream job and career',
    color: '#007aff',
    headline: 'Walk into applications and interviews steadier',
    intro: 'Thirty days of lines for the work you want: applying, preparing, interviewing and doing your job with more confidence.',
    forYou: ['You put off sending applications', 'You freeze or ramble in interviews', 'You doubt your work even when it is good'],
    notThis: 'I do not promise that you will get a job, an offer or a promotion.',
    main: { key: 'career', name: 'Career', brief: 'Confidence in applications, interviews and work: feeling prepared, capable and valued, and recovering from rejection. Never say the customer will get a job, offer or promotion.' },
    supporting: ['self', 'money'],
    situationLabel: 'What work do you want, and where are you now?',
    situationHint: 'For example: your experience, the role you are aiming for and what has happened so far. No employer secrets, please.',
    sample: [
      { day: 1, title: 'I Am Capable', lines: ['I am capable of good work.', 'I am proud of my experience.', 'I accept where my career is today.'] },
      { day: 9, title: 'Focus', lines: ['My mind is clear enough to begin.', 'I put distractions aside.', 'I am satisfied with honest effort.'] },
      { day: 22, title: 'Positive Energy', lines: ['I bring steady energy to my day.', 'I protect my mental space.', 'I remember a good moment.'] },
    ],
  },
  breakup: {
    slug: 'breakup',
    group: 'Healing',
    name: 'Breakup healing',
    color: '#ff2d55',
    headline: 'Thirty gentle days of letting go',
    intro: 'Lines for the mornings that feel heavy and the nights you want to text them. Written around your breakup, your pace, and the life you are coming back to.',
    forYou: ['You keep rereading old messages', 'You miss them and are angry at the same time', 'You want to feel like yourself again'],
    notThis: 'I do not write lines about winning someone back, and this is not therapy.',
    main: { key: 'letgo', name: 'Letting go', brief: 'Grieving honestly, feeling steady when they miss the person, releasing blame, and returning to the customer’s own life. Never rush forgiveness or say the pain was a gift.' },
    supporting: ['self', 'love'],
    situationLabel: 'What happened, in your own words?',
    situationHint: 'Share only what you want to. A few lines are enough.',
    sample: [
      { day: 1, title: 'I Am Still Worthy', lines: ['I am still worthy of love.', 'I can take today one hour at a time.', 'I accept how I feel tonight.'] },
      { day: 9, title: 'My People', lines: ['I am not alone.', 'I value people who stayed.', 'I am grateful for a kind voice.'] },
      { day: 22, title: 'Home and Space', lines: ['My space can feel like mine.', 'I fill my evenings with what soothes me.', 'My home holds me tonight.'] },
    ],
  },
  healing: {
    slug: 'healing',
    group: 'Healing',
    name: 'General healing',
    color: '#ff9500',
    headline: 'A thirty-day break for a tired heart',
    intro: 'For stress, burnout or old hurt you have carried too long. Short lines that give you permission to slow down, rest and recover at your own pace.',
    forYou: ['You are tired in a way sleep does not fix', 'You take care of everyone else first', 'You want a small, kind routine to hold on to'],
    notThis: 'This is not therapy or medical care, and it does not replace either.',
    main: { key: 'rest', name: 'Rest and recovery', brief: 'Rest without guilt, gentleness, boundaries, and recovering a little at a time. Make no medical claims and never say a condition is cured or healing by itself.' },
    supporting: ['self', 'forgive'],
    situationLabel: 'What has been weighing on you?',
    situationHint: 'Share only what you want to. A few lines are enough.',
    sample: [
      { day: 1, title: 'I Deserve Rest', lines: ['I am allowed to rest.', 'I can begin this day slowly.', 'I did enough today.'] },
      { day: 9, title: 'Old Hurt', lines: ['My hurt is real.', 'I approach it gently.', 'I set it down for tonight.'] },
      { day: 22, title: 'Emotional Strength', lines: ['I can feel and stay steady.', 'I do not let one moment ruin my day.', 'I release emotional burdens.'] },
    ],
  },
  selflove: {
    slug: 'selflove',
    group: 'Self',
    name: 'Self-love and confidence',
    color: '#af52de',
    headline: 'Trust yourself a little more each day',
    intro: 'Thirty days of lines for the moments you doubt yourself, written to build self-worth without pretending to feel perfect.',
    forYou: ['You replay what you said for hours', 'You apologize when nothing is your fault', 'You find it hard to take a compliment'],
    notThis: 'This is not about being better than other people, and it is not therapy.',
    main: { key: 'worth', name: 'Self-worth', brief: 'Self-worth and self-trust: speaking kindly to oneself, keeping small promises, setting boundaries and accepting mistakes. Never compare the customer with other people or say they are better than anyone.' },
    supporting: ['love', 'forgive'],
    situationLabel: 'When do you doubt yourself most?',
    situationHint: 'For example: at work, around family, online or when you are alone.',
    sample: [
      { day: 1, title: 'I Am Worthy', lines: ['I am worthy of love, respect, success and happiness.', 'I am proud of who I am becoming.', 'I accept myself exactly as I am.'] },
      { day: 9, title: 'Independence', lines: ['I am capable of building a life I love.', 'I take responsibility for my choices.', 'I appreciate my ability to handle life.'] },
      { day: 22, title: 'Positive Energy', lines: ['I bring positive energy into my day.', 'I focus on solutions, not just problems.', 'I remember the good moments of today.'] },
    ],
  },
  calm: {
    slug: 'calm',
    group: 'Self',
    name: 'Calm mind',
    color: '#5856d6',
    headline: 'Give your busy mind somewhere softer to rest',
    intro: 'Thirty days of short lines for worry and overthinking: noticing the loop and coming back to now.',
    forYou: ['Your thoughts keep going when you lie down', 'You prepare for the worst again and again', 'You want a simple pause you can repeat'],
    notThis: 'This does not cure anxiety and is not medical care. Keep taking any medicine and seeing anyone who treats you.',
    main: { key: 'calm', name: 'Calm Mind', brief: 'Less worry and overthinking: noticing thoughts, slow breathing, and returning to the present. Make no medical claims, never say anxiety is cured or gone, and never mention stopping, changing or not needing medicine or therapy.' },
    supporting: ['self', 'health'],
    situationLabel: 'What do you worry about most?',
    situationHint: 'For example: what goes round in your head, and when it is loudest.',
    sample: [
      { day: 1, title: 'I Can Be Calm', lines: ['I can meet today one thing at a time.', 'I can pause and breathe.', 'I accept today as it was.'] },
      { day: 9, title: 'Morning Ease', lines: ['I wake without rushing.', 'I choose one priority.', 'I slowed down today where I could.'] },
      { day: 22, title: 'Positive Energy', lines: ['I bring gentle energy into my day.', 'I encourage myself.', 'I recall a pleasant moment.'] },
    ],
  },
  complete: {
    slug: 'complete',
    group: 'Self',
    name: 'Self, love, money and health',
    color: '#0d9488',
    headline: 'One plan for yourself, your heart, your money and your health',
    intro: 'Thirty days of short, simple lines for self-concept, love, money and health.',
    forYou: ['You want to work on more than one part of life', 'You want simple words that are easy to say', 'You want one routine instead of three'],
    notThis: 'I do not promise love, income or any set result. This is not therapy, medical care or financial advice.',
    main: { key: 'self', name: 'Self-Concept', brief: 'Self-concept and confidence, self-love and healthy relationships, a calm and responsible way with money, and caring for body and mind. Simple lines.' },
    supporting: ['love', 'money', 'health'],
    situationLabel: 'What do you want to change in yourself, love, money and health?',
    situationHint: 'A few lines about each is enough.',
    sample: [
      { day: 1, title: 'I Am Worthy', lines: ['I am worthy of love, respect, success and happiness.', 'I am proud of who I am becoming.', 'I accept myself exactly as I am.'] },
      { day: 9, title: 'Independence', lines: ['I am capable of building a life I love.', 'I take responsibility for my choices.', 'I appreciate my ability to handle life.'] },
      { day: 22, title: 'Positive Energy', lines: ['I bring positive energy into my day.', 'I focus on solutions, not just problems.', 'I remember the good moments of today.'] },
    ],
  },
};

export const isProgram = (s: string): s is ProgramSlug => (programSlugs as readonly string[]).includes(s);
