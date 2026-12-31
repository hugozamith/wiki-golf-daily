# Wiki-Golf Daily

Daily Wikipedia link game: start on one article and reach the target using only internal links. Each daily challenge is three runs with different pairs. Every run scores the seconds left on the clock, and the daily score is the sum of those three runs. After the set, the menu shows a standings chart against a simulated field. The result also earns a tier from Oracle to Buffoon. Past editions can be replayed from the archive.

The interface and articles are in English, using the standard English Wikipedia.

## Run

```bash
npm install
npm run dev
```

Open the address Vite prints (usually `http://localhost:5173`).

The public game is at https://hugozamith.github.io/wiki-golf-daily/

## Stack

- React + TypeScript + Vite
- Tailwind CSS
- Public English Wikipedia API
- Progress, history, streak, and best tier in `localStorage`
