# newAPIProject

A small, dependency-free practice project for learning how data travels between a browser and a
backend. A plain Node.js HTTP server serves a single HTML page containing a student registration
form; the page `fetch`es data to the server, the server persists it to a JSON file, and the page
can read it back and render it as a table.

Built with **only Node.js core modules** — no Express, no framework, no build step.

---

## Features

- Serves a static HTML page from a raw `http` server
- `POST` form submissions as JSON via `fetch`
- Persists entries to a JSON file, with **upsert by `id`** (an entry carrying a known `id` updates
  in place instead of duplicating; new entries get a `crypto.randomUUID()`)
- Show / hide toggle that fetches all stored entries and renders them in a styled table
- Themed UI (dark teal palette: `#092328`, `#12544F`, `#2A835F`, `#8BBB92`)

---

## Requirements

- Node.js 18+ (developed on v25) — `fetch`, `crypto.randomUUID` and `fs/promises` are all built in

---

## Getting started

```bash
git clone <repo-url>
cd newAPIProject
node index.js
```

Then open <http://localhost:3000/>.

The port can be overridden:

```bash
PORT=4000 node index.js            # bash
$env:PORT=4000; node index.js      # PowerShell
```

> `npm install` is not required. The single entry in `dependencies` (`http`) is an npm
> placeholder package — the real `http` module ships with Node.

---

## Project structure

```
newAPIProject/
├── index.js                        # HTTP server: routing, file read/write
├── example.html                    # UI + client-side JS (inline <script> and <style>)
├── data_input_output/
│   └── dataStored.json             # persisted submissions (the "database")
├── index.js.bak                    # earlier revision of the server, kept for reference
├── package.json
└── README.md
```

---

## API

| Method | Path                 | Body                | Response                       | Purpose                          |
| ------ | -------------------- | ------------------- | ------------------------------ | -------------------------------- |
| `GET`  | `/`                  | –                   | `text/html` — `example.html`   | Serve the registration page      |
| `POST` | `/api/submit`        | JSON form entry     | `{ "success": true }`           | Create or update an entry        |
| `GET`  | `/showSubmittedData` | –                   | `application/json` — array     | Return every stored entry        |
| *any*  | anything else        | –                   | `404 Not Found..`              | Fallback                         |

### Stored entry shape

```json
{
  "name": "Manish",
  "email": "manish@mail.com",
  "gotAdmission": "Yes",
  "id": "18258988-8029-4fab-be90-25afcd2b2160"
}
```

`gotAdmission` is absent when neither radio is selected. Entries created before the radio buttons
were given `value` attributes store the browser default `"on"`; the table renders any truthy value
as **Yes**.

### Try it from the terminal

```bash
curl -X POST http://localhost:3000/api/submit \
  -H "Content-Type: application/json" \
  -d '{"name":"Ada","email":"ada@mail.com","gotAdmission":"Yes"}'

curl http://localhost:3000/showSubmittedData
```

---

## How the front end works

`example.html` holds all the client logic in one inline `<script>`:

- **Submit** — `submit` is intercepted with `preventDefault()`, the form is read via
  `Object.fromEntries(new FormData(form))`, and `JSON.stringify`'d to `POST /api/submit`.
- **Show / hide** — a `showHideStatus` boolean flips on each click. When showing, it
  `GET`s `/showSubmittedData` and builds a `<table>` (`#`, Name, Email, Got Admission) into a
  reusable container `div`; when hiding, it clears `#SubmittedData`. The button label follows the
  state.

Styling lives in a `<style>` block in `<head>`, with the palette exposed as CSS variables
(`--deep`, `--teal`, `--green`, `--sage`, `--mist`) so colors can be re-themed in one place.

---

## Known limitations

This is a learning project, and a few rough edges are left in on purpose. Worth knowing before
building on it:

- **Fire-and-forget write.** `POST /api/submit` responds before the file write settles, and the
  `if (writeOrAppendDataFile(...) == 1)` check compares a Promise against `1`, so the success log
  never fires. A failed write is invisible to the client.
- **No escaping.** The table is rendered with `innerHTML`, so a name containing HTML would be
  injected into the page. Real use needs escaping or `textContent`.
- **No validation.** The server accepts any JSON body; malformed JSON throws inside the request
  handler.
- **JSON file as storage.** Concurrent submissions can interleave read-modify-write and lose data.
- **No tests.** `npm test` is still the default placeholder.
- **Duplicate email is allowed** — `id` is the only identity, and the client never sends one, so
  every submission from the browser creates a new row.

## Possible next steps

- Return the generated `id` from `POST /api/submit` so the client can update instead of insert
- Add an edit / delete flow (`PUT`, `DELETE`)
- `await` the write and surface real errors with a `500`
- Add a `start` script to `package.json`
- Move to a real datastore once the file starts to hurt

- <img width="1731" height="2152" alt="image" src="https://github.com/user-attachments/assets/6d07d058-e5fa-4902-800a-4d227c47ca66" />

