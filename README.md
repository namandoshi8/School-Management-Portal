## School Portal for Students, Teachers, Parents and Admin Dashboard

## Getting Started

Copy `.env.example` to `.env`, fill it in, and start MongoDB:

```bash
docker compose up -d mongo
```

Then fill the database in one of these ways:

```bash
# Demo data; every demo user (admin1, teacher1, student1, parentId1, ...) gets this password
SEED_PASSWORD=choose-one npm run db:seed

# Data from the old Postgres database (needs DATABASE_URL). The Clerk CSV export
# is optional and carries over existing passwords.
npm run db:migrate-from-postgres -- --clerk-export users.csv
```

Set a password for an existing user, or create an admin:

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
