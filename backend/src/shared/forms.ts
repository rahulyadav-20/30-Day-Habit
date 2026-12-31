// The enquiry form for each program, and the message it becomes. Safe to import in the browser.
import { programs, type ProgramSlug } from './config';
import type { Lang } from './languages';

export type Question = { label: string; choices?: string[]; hint?: string; long?: boolean; optional?: boolean };
export type EnquiryForm = { title: string; opening: string; questions: Question[] };

export const generalForm: EnquiryForm = {
  title: 'Tell me what you want to work on',
  opening: 'I am not sure which plan fits me. Can you help me choose?',
  questions: [
    { label: 'Which part of life?', choices: ['Love', 'Money and work', 'Healing', 'Myself'] },
    { label: 'What is going on?', long: true, hint: 'A few lines are enough.' },
  ],
};

export const forms: Record<ProgramSlug, EnquiryForm> = {
  sp: {
    title: 'Tell me about you and your person',
    opening: 'I want the “Manifest your SP” plan.',
    questions: [
      { label: 'Where do things stand?', choices: ['We talk often', 'We rarely talk', 'No contact', 'Together, but it is hard'] },
      { label: 'Their first name', optional: true, hint: 'Only if you want it in your lines.' },
      { label: 'How do you want to feel?', long: true, hint: 'For example: calm when they do not reply.' },
    ],
  },
  attract: {
    title: 'Tell me what you are looking for',
    opening: 'I want the “Attract new love” plan.',
    questions: [
      { label: 'How has dating been?', choices: ['Just starting', 'Tiring', 'Taking a break', 'Same pattern again'] },
      { label: 'What kind of relationship do you want?', long: true },
      { label: 'What do you find hardest?', optional: true, hint: 'For example: saying hello first.' },
    ],
  },
  intimacy: {
    title: 'Private and only what you are comfortable with',
    opening: 'I want the “Manifest sex and intimacy” plan.',
    questions: [
      { label: 'Your situation', choices: ['Single', 'In a relationship', 'Married', 'Prefer not to say'] },
      { label: 'What is hardest right now?', choices: ['Body confidence', 'Nervous or worried', 'Saying what I want', 'Low desire'] },
      { label: 'How do you want to feel?', long: true, hint: 'A few lines are enough.' },
    ],
  },
  money: {
    title: 'Tell me about your money goal',
    opening: 'I want the “Manifest money” plan.',
    questions: [
      { label: 'What do you do?', choices: ['Job', 'Own business', 'Freelance', 'Studying', 'Between work'] },
      { label: 'What is your money goal?', hint: 'For example: start saving every month.' },
      { label: 'What worries you about money?', long: true, hint: 'No account numbers, please.' },
    ],
  },
  career: {
    title: 'Tell me about the work you want',
    opening: 'I want the “Dream job and career” plan.',
    questions: [
      { label: 'Where are you now?', choices: ['Looking for a first job', 'Changing jobs', 'Want a promotion', 'Returning to work'] },
      { label: 'What role are you aiming for?' },
      { label: 'What holds you back?', long: true, hint: 'For example: nervous in interviews.' },
    ],
  },
  breakup: {
    title: 'Share only what you want to',
    opening: 'I want the “Breakup healing” plan.',
    questions: [
      { label: 'When did it end?', choices: ['This month', '1 to 6 months ago', 'More than 6 months ago'] },
      { label: 'What is hardest right now?', choices: ['Missing them', 'Anger', 'Wanting to text', 'Feeling alone'] },
      { label: 'Anything else I should know?', long: true, optional: true },
    ],
  },
  healing: {
    title: 'Take your time',
    opening: 'I want the “General healing” plan.',
    questions: [
      { label: 'What feels closest?', choices: ['Stress', 'Burnout', 'Old hurt', 'Always tired'] },
      { label: 'What has been weighing on you?', long: true, hint: 'A few lines are enough.' },
      { label: 'What helps you rest?', optional: true },
    ],
  },
  selflove: {
    title: 'Tell me when you doubt yourself',
    opening: 'I want the “Self-love and confidence” plan.',
    questions: [
      { label: 'Where does it happen most?', choices: ['At work', 'With family', 'With friends', 'Online', 'When alone'] },
      { label: 'What do you tell yourself then?', long: true },
      { label: 'One thing you want to do with more confidence', optional: true },
    ],
  },
  calm: {
    title: 'Tell me what keeps your mind busy',
    opening: 'I want the “Calm mind” plan.',
    questions: [
      { label: 'When is it loudest?', choices: ['Morning', 'During the day', 'At night', 'All day'] },
      { label: 'What goes round in your head?', long: true },
      { label: 'What calms you a little?', optional: true },
    ],
  },
  complete: {
    title: 'Self, love, money and health',
    opening: 'I want the “Self, love, money and health” plan.',
    questions: [
      { label: 'What do you want in love?' },
      { label: 'What do you want with money?' },
      { label: 'What do you want for your health?' },
      { label: 'How do you want to see yourself?' },
      { label: 'What stops you most?', choices: ['I delay things', 'I doubt myself', 'I overthink', 'I give up early'] },
    ],
  },
};

export const genders = { male: 'Male', female: 'Female' } as const;
export type Gender = keyof typeof genders | '';

/** The message the customer sends. Questions left empty are not included. */
export function enquiryText(slug: ProgramSlug | '', name: string, answers: string[], language?: string, gender?: Gender) {
  const form = slug ? forms[slug] : generalForm;
  const lines = form.questions.flatMap((q, i) => (answers[i]?.trim() ? [`• ${q.label.replace(/\?$/, '')}: ${answers[i].trim()}`] : []));
  if (gender) lines.unshift(`• Gender: ${genders[gender]}`);
  if (language) lines.push(`• Language: ${language}`);
  return [`Hi, I am ${name.trim() || '...'}. ${form.opening}`, lines.join('\n'), 'I am 18 or older.'].filter(Boolean).join('\n\n');
}

export const whatsappLink = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
export const programName = (slug: ProgramSlug | '') => (slug ? programs[slug].name : 'Not sure yet');

/** A phone number as WhatsApp wants it (country code, digits only), or null. Ten digits are taken as Indian. */
export function whatsappNumber(contact: string) {
  if (contact.includes('@') || /[a-z]{3}/i.test(contact)) return null;
  let d = contact.replace(/\D/g, '').replace(/^00/, '');
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (d.length === 10) d = `91${d}`;
  return d.length >= 11 && d.length <= 15 ? d : null;
}

const GOAL = /how do you want|what do you want (in|with)|money goal|aiming|kind of relationship|more confidence/i;
const HARD = /hard|worr|holds you|stops you|weigh|keeps|goes round|tell yourself/i;

/** Reads a message made by enquiryText(), so the admin does not type the details again. */
export function parseEnquiry(text: string) {
  const slug = (Object.keys(forms) as ProgramSlug[]).find((s) => text.includes(forms[s].opening)) ?? null;
  const answers = [...text.matchAll(/^\s*• (.+?): (.+)$/gm)].map((m) => ({ label: m[1].trim(), value: m[2].trim() }));
  const pick = (test: RegExp) => answers.filter((a) => test.test(a.label)).map((a) => a.value).join('. ');
  return {
    name: /Hi, I am (?!\.\.\.)([^.\n]{1,40})\./.exec(text)?.[1].trim() ?? '',
    slug,
    person: pick(/their first name/i),
    gender: ({ male: 'male', female: 'female' } as Record<string, Gender>)[pick(/^gender$/i).toLowerCase()] ?? ('' as Gender),
    // the person's name is kept out of the story, which is used for writing
    details: answers.filter((a) => !/their first name|^language$|^gender$/i.test(a.label)).map((a) => `${a.label}: ${a.value}`).join('\n'),
    language: (/hinglish/i.test(pick(/^language$/i)) ? 'hinglish' : 'en') as Lang,
    goal: pick(GOAL),
    struggle: pick(HARD),
    // present when the message was copied out of WhatsApp with its time and sender
    phone: whatsappNumber(/\]\s*(\+[\d\s-]{10,18}):/.exec(text)?.[1] ?? '') ?? '',
  };
}
