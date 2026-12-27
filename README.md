# Ecogni
Study site for students in Ghana: 513 courses of about 24 lessons each in five programmes, with accounts, AI-written lessons prepared in advance, an AI tutor, flashcards, exams, offline lessons, a lecturer and admin area, and paid plans.

- `public/` the site (no build step). `netlify/functions/` the server side. `supabase/migrations/` the database.
- `catalogue/` course outlines and `content/` finished lessons. The combined files are already built, so there is nothing to run. `build-content.mjs` also needs the Synapse source folder as its argument.

## Settings in Netlify (environment variables)
| Name | Needed for |
| --- | --- |
| `SUPABASE_SECRET_KEY` | Required. Supabase, Project Settings, API Keys, Secret key |
| `PAYSTACK_SECRET_KEY` | Only when charging. Start with a test key |

AI uses Netlify AI Gateway and needs no key. Paystack webhook address: `/api/paystack`. Never put keys in this repository.
