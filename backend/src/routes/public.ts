import express, { Router } from 'express';
import { z } from 'zod';
import { serviceClient, underLimit } from '../lib/supabase';
import { programSlugs } from '../shared/config';

export const publicRoutes = Router();

publicRoutes.get('/posts', async (_req, res) => {
  const { data, error } = await serviceClient().from('posts').select('slug, title, excerpt, published_at').eq('published', true).order('published_at', { ascending: false }).limit(200);
  if (error) throw error;
  res.json({ posts: data });
});

publicRoutes.get('/posts/:slug', async (req, res) => {
  const { data, error } = await serviceClient().from('posts').select('slug, title, excerpt, body, published_at').eq('published', true).eq('slug', req.params.slug).maybeSingle();
  if (error) throw error;
  if (data) res.json(data); else res.status(404).json({ error: 'This article was not found.' });
});

const messageSchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name.').max(60),
  contact: z.string().trim().min(5, 'Please enter a phone number or email.').max(120),
  program: z.union([z.literal(''), z.enum(programSlugs)]),
  message: z.string().trim().min(10, 'Please write a little more.').max(2000),
});

publicRoutes.post('/messages', express.json({ limit: '10kb' }), async (req, res) => {
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) return void res.status(400).json({ error: parsed.error.issues[0].message });
  if (!(await underLimit(`message:${req.ip}`, 5, 3600))) return void res.status(429).json({ error: 'You have sent several messages. Please try again later.' });
  const { program, ...rest } = parsed.data;
  const { error } = await serviceClient().from('messages').insert({ ...rest, program: program || null });
  if (error) throw error;
  res.json({ ok: true });
});
