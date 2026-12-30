# Little Wins

A savings app that turns your transaction history into spending insights and savings quests.

**Best Pitch Award**, QUT AIML Society hackathon.

## Demo

![Demo](docs/screenshots/demo.gif)

[Download the video (MP4)](docs/screenshots/demo.mp4)

## Screenshots

Screenshots use sample data.

**Savings goals**

![Savings goals](docs/screenshots/littlewins-dashboard.png)

**After an AI analysis**

![After an AI analysis](docs/screenshots/analysis.png)

**Transactions**

![Transactions](docs/screenshots/transactions.png)

**Savings quests**

![Savings quests](docs/screenshots/quests.png)

**Sign in**

![Sign in](docs/screenshots/littlewins-login.png)

## Features

- Savings goals, plus daily and weekly quests
- AI categorises each transaction and analyses recurring spending
- Sign up and log in with JWT tokens
- Data stored in Supabase, or in a local SQLite file when Supabase is not set up

## Built with

JavaScript, Node.js, Supabase, OpenAI API

## Run locally

Needs Node.js 22.13 or later. There are no packages to install.

```bash
npm run dev
```

Open http://localhost:3000. Without Supabase settings, data is saved to `data/littlewins.db` with sample transactions. Run `npm test` to check that it survives restarts. AI analysis needs `OPENAI_API_KEY`. To configure, create a `.env` file with:

```text
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
JWT_SECRET=
```

Set `JWT_SECRET` to a long random value. Optional: `OPENAI_MODEL` (default `gpt-4o-mini`) and `MAX_TRANSACTIONS_FOR_ANALYSIS` (default 75).

## Team

Aathmika Gokula Krishna, Koko Mclaughlin, Fatima Rana, Anika Nagarajan
