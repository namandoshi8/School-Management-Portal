# Athenaeum

A school portal for students, teachers, parents and admins.

## Getting Started

Copy `.env.example` to `.env`, fill it in, and start MongoDB:

```bash
docker compose up -d mongo
```

Then fill the database in one of these ways:

```bash
# Demo data; every demo user, including the admin (admin1), gets this password
SEED_PASSWORD=choose-one npm run db:seed

# Data from the old Postgres database (needs DATABASE_URL). The Clerk CSV export
# is optional and carries over existing passwords.
npm run db:migrate-from-postgres -- --clerk-export users.csv
```

Make an existing database presentable: realistic names, contact details and
birthdays for every student, teacher and parent, and a fresh timetable, exams,
results, attendance, events and announcements around today's date. This
OVERWRITES people's details and deletes the old records of those other kinds:

```bash
npm run db:demo-data -- --replace
```

The portal has two looks, Campus and Orbit. Only Campus is offered at the moment;
add `"orbit"` to `LOOKS` in `src/lib/look.ts` to bring back the switch between them.

### Signing in

The sign-in page has four cards. Student, teacher and parent sign in **without a
password**, so anyone who can open the site can see what they see and, as the
teacher, change that teacher's records. Admin asks for a password. The accounts
behind the cards are listed in `src/lib/quickAccounts.ts`; they can't be renamed,
deleted or given a new password from the portal.

To set the admin's password, or create an admin:

```bash
npm run user:set -- <username>
npm run user:set -- <username> --create-admin
```

Run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js](https://nextjs.org/learn)
