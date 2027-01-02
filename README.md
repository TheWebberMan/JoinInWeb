# JoinIn – Web (Next.js)

Web-appen til JoinIn. Den bruger backenden i [JoinInNESTJS](https://github.com/TheWebberMan/JoinInNESTJS).

> 📘 **Den samlede guide ligger i [JoinInNESTJS/README.md](https://github.com/TheWebberMan/JoinInNESTJS#readme).**
> Der står alt om projektet: arkitektur, endpoints, testbrugere og hvordan backend og database startes.

## Kør web-appen lokalt

Start backenden først (se den samlede guide). Derefter:

```bash
npm install
npm run dev                 # kører på http://localhost:3001
```

Alle kald til `/api/*` sendes videre til backenden på `http://localhost:3000` (se `next.config.ts`).
Brug en anden backend med `BACKEND_URL=http://... npm run dev`.

Log ind med `anna@joinin.test` / `Test1234`.
