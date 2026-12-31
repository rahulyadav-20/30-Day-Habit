// Free affirmations shown on the website. Edit the words here. Safe to import in the browser.
import type { ProgramSlug } from './config';

/** Morning, afternoon, night. */
export type ByTime = [string[], string[], string[]];

/** For everyone: start with Basic, move to Intermediate when Basic feels easy. */
export const general: { topic: string; basic: ByTime; intermediate: ByTime }[] = [
  {
    topic: 'Self-concept',
    basic: [['I love myself.', 'I am confident.'], ['I am enough.', 'I am worthy.'], ['I like who I am.', 'I did my best.']],
    intermediate: [['I am confident in who I am becoming.', 'I speak to myself with kindness.'], ['I am enough exactly as I am.', 'My worth stays when I make mistakes.'], ['I love myself even on hard days.', 'I end this day as my own friend.']],
  },
  {
    topic: 'Love',
    basic: [['My heart is open.', 'I am loved.'], ['I am lovable.', 'I give love freely.'], ['I am safe in love.', 'I deserve good love.']],
    intermediate: [['My life is full while love grows.', 'My day begins with love for myself.'], ['I am loved as my real self.', 'I give love and I stay true to me.'], ['I am calm while I wait for a reply.', 'I choose love that is honest and kind.']],
  },
  {
    topic: 'Money',
    basic: [['Money is welcome in my life.', 'I deserve money.'], ['I am good with money.', 'My work has value.'], ['I am calm about money.', 'I have enough tonight.']],
    intermediate: [['I am open to new ways of earning.', 'I am calm when I look at my money.'], ['I know what my work is worth.', 'I make calm choices with what I have.'], ['I am learning to keep and grow my money.', 'My future is bigger than one hard month.']],
  },
  {
    topic: 'Calm mind',
    basic: [['I am calm.', 'My breath is slow.'], ['I am safe right now.', 'This moment is enough.'], ['I am ready to rest.', 'My mind is quiet now.']],
    intermediate: [['I trust myself with today.', 'My morning is slow and clear.'], ['I feel worried sometimes, and I am still safe.', 'A worry is only a thought.'], ['My worries can wait until tomorrow.', 'I come back to calm in my own time.']],
  },
];

/** For the person each program is written for: one line for morning, one for afternoon, one for night. */
export const targeted: Record<ProgramSlug, [string, string, string]> = {
  sp: ['I am whole this morning.', 'I am calm when I think of them.', 'I deserve to be chosen clearly.'],
  attract: ['I am ready to meet someone kind.', 'I am good company.', 'The real me is lovable.'],
  intimacy: ['I am comfortable in my body.', 'I choose what feels right for me.', 'My pace is the right pace for me.'],
  money: ['I am building my savings slowly.', 'I deserve to be paid fairly.', 'I am calm when I check my money.'],
  career: ['I am ready for better work.', 'I am good at what I do.', 'My worth is bigger than one rejection.'],
  breakup: ['My life is still mine.', 'I am okay today.', 'I miss them, and I am healing.'],
  healing: ['I am gentle with myself.', 'I am healing at my own pace.', 'I am allowed to rest.'],
  selflove: ['I am on my own side.', 'I am lovable as I am.', 'I am proud of who I am.'],
  calm: ['I start this day gently.', 'This thought is passing.', 'I am at rest tonight.'],
  complete: ['I am becoming who I want to be.', 'I trust myself.', 'I deserve love, money and good health.'],
};
