This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started
First, install the needed node-modules:

```bash
npm install
```

Second, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3001](http://localhost:3001) with your browser to see the result.

## Backend (JoinInNESTJS)

Frontenden kører på **port 3001**, og backenden (JoinInNESTJS) på **port 3009** (`PORT` i dens `.env`).
Alle kald til `/api/*` proxies videre til backenden via `rewrites` i `next.config.ts`,
så der er ingen CORS-opsætning nødvendig. Brug en anden backend-adresse med `BACKEND_URL=http://... npm run dev`.

1. Start Neo4j
2. Start backenden: `npm run start:dev` i JoinInNESTJS
3. Start frontenden: `npm run dev` her

Sider:
- `/` – events (alle kan se; logget ind kan oprette/deltage; værten kan redigere/slette; admins kan se deltagere)
- `/login` – log ind / opret konto
- `/admin/users` – brugeroversigt (kun ADMIN: ban/unban, gør til admin, rapporter)

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
