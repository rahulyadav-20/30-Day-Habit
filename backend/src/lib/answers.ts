import { z } from 'zod';
import { programSlugs } from '../shared/config';
import { whatsappNumber } from '../shared/forms';
import { languages, type Lang } from '../shared/languages';
import { passwordSchema, userIdSchema } from './accounts';
import { PERSONAL_MAX } from './fill';

import { tones } from '../shared/tones';
export { tones };

const text = (min: number, max: number, message: string) => z.string().trim().min(min, message).max(max, `Please keep this under ${max} characters.`);

/** Lines written for this customer: up to five each for morning, afternoon and night. */
export const personalSchema = z.array(z.array(z.string().trim().min(1).max(160)).max(PERSONAL_MAX, `Please write at most ${PERSONAL_MAX} lines for each time of day.`)).length(3);

export const answersSchema = z.object({
  name: text(1, 40, 'Please enter your first name.'),
  personName: z.string().trim().max(40).regex(/^[^{}<>]*$/, 'Please use a plain name.').default(''),
  situation: text(20, 1500, 'Please write at least a sentence, so we can make this yours.'),
  goal: text(5, 500, 'Please tell us what you hope for.'),
  struggle: text(5, 500, 'Please tell us what is hardest.'),
  tone: z.enum(Object.keys(tones) as [keyof typeof tones, ...(keyof typeof tones)[]]),
  gender: z.enum(['', 'male', 'female']).default(''), // empty for customers added before this was asked
  language: z.enum(Object.keys(languages) as [Lang, ...Lang[]]).default('en'),
  personal: personalSchema.default([[], [], []]),
});
export type Answers = z.infer<typeof answersSchema>;

// Empty, or a number WhatsApp can open. Saved as digits with the country code.
export const phoneSchema = z.string().trim().max(30).default('')
  .refine((v) => !v || !!whatsappNumber(v), 'Please enter a WhatsApp number with 10 digits, or with the country code.')
  .transform((v) => (v ? whatsappNumber(v) : null));

// What the admin enters after talking with a customer.
export const customerSchema = z
  .object({
    userId: userIdSchema,
    password: z.union([z.literal(''), passwordSchema]), // empty: the customer already has an account
    program: z.enum(programSlugs),
    currency: z.enum(['INR', 'USD']),
    amount: z.number().int().min(1, 'Please enter the amount received.').max(100_000_000),
    adult: z.literal(true, 'Customers must be 18 or older.'),
    answers: answersSchema,
    phone: phoneSchema,
  })
  .refine((v) => v.program !== 'sp' || v.answers.personName.length > 0, { path: ['answers', 'personName'], message: 'Please enter their person\u2019s first name.' });
