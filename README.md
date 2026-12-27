<p align="center">
  <img src="design/logos/cap-temple/icon-512.png" alt="" width="96">
</p>

<h1 align="center">Athenaeum School Portal</h1>

<p align="center">
  One place for a school's students, teachers, parents and admins:<br>
  timetables, exams, assignments, results, attendance, events and announcements.
</p>

![The sign-in page, with a 3D school campus beside four cards: student, teacher, parent and admin](docs/sign-in.png)

## Features

- **A home page for each role**, with a drawing of the campus that follows the school day. Every building is a class and every window a student, lit while they are in a lesson.
- **Records in one place**: people, classes, subjects, lessons, exams, assignments, results, attendance, events and announcements, with search and paging.
- **Attendance registers** that start with everyone present, so only absences need a tap.
- **Access by role**, checked on the server for every page and every change.
- **A 3D campus** on the sign-in page that you can drag to look around.
- **Works on phones**, and turns animations off for people who ask their device for less motion.

| Home | Students |
| --- | --- |
| ![A student's home page, with the campus, attendance and results](docs/home.png) | ![The list of students](docs/students.png) |

All names and details in the pictures are made up.

## Who can do what

| Role | Can see | Can change |
| --- | --- | --- |
| Student | Their own timetable, exams, assignments, results and attendance | Nothing |
| Parent | The same, for their children | Nothing |
| Teacher | People, classes and lessons, plus records for the classes they teach | Exams, assignments, results and attendance for their own lessons |
| Admin | Everything | Everything |

Everyone also sees the events and announcements meant for them.

## Built with

[Next.js 16](https://nextjs.org) (App Router and server actions), React 19, TypeScript, Tailwind CSS, MongoDB with Mongoose, Zod and three.js.

## Getting started

You need [Node.js 22](https://nodejs.org) and a MongoDB database. The steps below run MongoDB with [Docker](https://www.docker.com); a hosted one such as MongoDB Atlas works too.

1. Clone this repository, then install the packages from inside its folder:

   ```bash
   npm install
   ```

2. Create your settings file, and set `AUTH_SECRET` in it to the output of the second command:

   ```bash
   cp .env.example .env
   openssl rand -base64 32
   ```

3. Start MongoDB:

   ```bash
   docker compose up -d mongo
   ```

4. Fill the empty database with demo data. The password you choose here, at least 8 characters, is the admin's:

   ```bash
   SEED_PASSWORD=choose-a-password npm run db:seed
   ```

5. Start the app and open [http://localhost:3000](http://localhost:3000):

   ```bash
   npm run dev
   ```

## Signing in

> [!WARNING]
> The student, teacher and parent cards sign in **without a password**. Anyone who can open the site can see what those accounts see, and change records as the teacher. This suits a demo. Don't use it with real people's data.

The admin card asks for a password, and locks for 15 minutes after 10 wrong tries. The accounts behind the cards are listed in [`src/lib/quickAccounts.ts`](src/lib/quickAccounts.ts). They can't be renamed, deleted or given a new password from the portal.

To change the admin's password, run `npm run user:set -- admin1`, using your admin's username if it is different.

## Settings

| Variable | Needed | What it is |
| --- | --- | --- |
| `MONGODB_URI` | Yes | Address of the MongoDB database |
| `AUTH_SECRET` | Yes | Signs the session cookies; at least 32 characters |
| `SCHOOL_TIME_ZONE` | No | Time zone that lesson and exam times are shown in. Defaults to `Asia/Kolkata` |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | No | [Cloudinary](https://cloudinary.com) account for profile photos. Photo upload is hidden without it |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app for development |
| `npm run build` | Builds the app for production |
| `npm start` | Runs the production build |
| `npm run lint` | Checks the code with ESLint |
| `npm run db:seed` | Fills an empty database with demo data |
| `npm run db:demo-data -- --replace` | Gives an existing database new demo data around today's date. **Overwrites people's details and deletes the old timetable, exams, assignments, results, attendance, events and announcements** |
| `npm run user:set -- <username>` | Sets a user's password. Add `--create-admin` to create an admin |

## Deploying to Vercel

1. Import the repository in Vercel.
2. Add `MONGODB_URI` and `AUTH_SECRET` to the project's environment variables.
3. Allow Vercel to reach your database. In MongoDB Atlas this is under **Network Access**.
4. Deploy.

## Project structure

```
src/
  app/            Pages: sign-in, a home page per role, and the lists
  components/     Shared interface, forms and the campus drawing
  lib/            Database models, sessions, access rules and server actions
  proxy.ts        Sends people away from pages their role can't open
scripts/          Demo data, user accounts and the old Postgres import
design/logos/     Logo files
```
