# Vaguecine

Turns a vague client message into a client-confirmed project brief.

1. Paste the client's message; Gemini diagnoses what is confirmed, unclear and missing.
2. Send the client an expiring questionnaire link.
3. Add their answers to the brief and export it.

## Run

    npm install
    # put GEMINI_API_KEY in .env
    npm run dev

Production: `npm run build && npm start`. Tests: `npm test`.

Data is stored in `.data/store.json` (use a persistent disk when hosting).
