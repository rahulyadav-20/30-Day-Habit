-- Blog posts written by the admin, and messages from the contact page. Only the server can reach them.
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null default '',
  body text not null,
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  contact text not null,
  program text,
  message text not null
);

alter table public.posts enable row level security;
alter table public.messages enable row level security;
revoke all on public.posts, public.messages from anon, authenticated;
grant all on public.posts, public.messages to service_role;

-- starter articles; edit or delete them in the admin panel
insert into public.posts (slug, title, excerpt, body, published, published_at) values
  ('what-is-manifestation', 'What is manifestation, really?', 'A simple, honest explanation of what manifestation can do for you, and what it cannot.', 'Manifestation means choosing what you want, keeping it in view, and letting it shape how you think and act each day.

## What people often hear

Many videos say that if you think about something strongly enough, it will arrive. There is no good evidence that thoughts alone bring money, a job or a person to you. Nobody can promise that, and we do not.

## What it can do

- **Attention.** When you name what you want, you notice chances you used to walk past.
- **Behaviour.** The way you speak to yourself changes what you try.
- **Steadiness.** A daily practice gives a hard week something to hold on to.

## Three parts that work together

- A clear wish: what do you want, in one plain sentence?
- An honest look: what stands in the way today?
- One small action: what will you do about it before tonight?

A wish without action stays a wish. A wish with a small step, repeated for thirty days, becomes a habit.

## One thing it never means

If something painful happens, it is not because you thought the wrong thought. You do not have to be positive all day. Sad and angry days are part of a normal life.', true, now() - interval '0 minutes'),
  ('how-affirmations-work', 'How affirmations work, and what research says', 'Why some affirmations help, why others backfire, and how to choose lines that are good for you.', 'An affirmation is a short sentence you say to yourself on purpose. It is practice for the voice in your head.

## What research supports

Psychologists have studied self-affirmation since the 1980s. Reflecting on what matters to you can make it easier to face a threat or hard news without shutting down. The effects are real but modest. It is a support, not a cure.

## When affirmations backfire

In a 2009 study by Joanne Wood and colleagues, people with low self-esteem who repeated "I am a lovable person" felt worse, not better. A line that is too far from what you believe invites an argument in your own mind.

## Choose lines you can believe

- Instead of "I am completely confident", try "I can speak even while I feel nervous".
- Instead of "Money flows to me", try "I can look at my money calmly today".
- Instead of "I am over it", try "I can miss them and still care for myself".

## Make them count

Say the line slowly. Then ask: what would I do in the next hour if this were true? Do that one thing.

Affirmations do not replace medical care or therapy. If you are struggling to get through the day, please speak to a professional.', true, now() - interval '1 minutes'),
  ('write-an-affirmation', 'How to write an affirmation you can believe', 'A short, practical method with examples for love, work, healing and calm.', 'Good affirmations are small, true enough to say today, and pointed at something you can do.

## Five simple rules

- Write in the first person: start with "I".
- Keep it short enough to remember.
- Use words you would really say.
- Prefer "I can", "I choose" and "I am learning" to big claims.
- Keep it about you, not about controlling another person.

## Examples

- **Love:** I say what I feel once, clearly, and then I breathe.
- **Work:** I send one application without waiting to feel perfect.
- **Healing:** I am allowed to begin this day slowly.
- **Calm:** A worried thought is not the same as a fact.

## Test your line

Read it aloud. If something inside you says "that is not true", make it smaller until you can say it honestly. "I love my life" may become "I can find one good thing in today".', true, now() - interval '2 minutes'),
  ('morning-afternoon-night', 'A simple routine: morning, afternoon and night', 'How to use a 30-day plan in a few minutes a day, even when you are busy.', 'A routine works when it is easy enough to do on a bad day.

## Morning: set the direction

Before you pick up your phone, read your two morning lines. Choose one small action for the day.

## Afternoon: return

Take one minute after lunch. Read your lines, breathe slowly and ask what you can still do today.

## Night: let it rest

Read your night lines. Write one thing you did, however small. Then stop working on yourself and sleep.

## If you miss a day

Nothing is lost. Start again with the next line. Coming back is the habit.', true, now() - interval '3 minutes'),
  ('wishing-and-doing', 'Why wishing is not enough, and what to add', 'Dreaming feels good. Looking at the obstacle is what gets you moving.', 'Picturing a happy ending feels lovely. On its own, it can make you feel as if you have already arrived.

## What research found

The psychologist Gabriele Oettingen found that people who only enjoyed positive fantasies often put in less effort. What helped more was to picture the wish and then look honestly at what stands in the way.

## Try this in two minutes

- **Wish:** what do you want this month?
- **Outcome:** how would it feel?
- **Obstacle:** what in you tends to get in the way?
- **Plan:** if that happens, what will you do?

For example: "If I start putting off the application, I will open the file and write only the first line."

This is the part of manifestation that asks something of you, and it is the part you control.', true, now() - interval '4 minutes');
