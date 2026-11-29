# Gravy Boat

A dinner that will not leave the table.

Built for **Hacksgiving 2026** (Fly.io, November 23–29, 2026) and aimed at the **Weird Uncle** award. One Sprite holds one table. A tureen of gravy moves seat to seat. Every speech pours a ladle through a single Sprites connector. When the gravy is gone, the only sentence left in the room is that the bird is dry.

This is not an assistant. It does not research, draft, or call tools. It sits at dinner and it runs out of gravy.

## 30-second tour

1. Open the page and **Pass the boat**. A relative speaks; a ladle disappears.
2. Keep passing until someone will not drop their subject (stuffing, the TV, seating, corner piece).
3. **Send Cal to the kitchen**. Wait 45 seconds. Four ladles return and the meal advances one course.
4. Keep passing until the tureen is empty. From then on every seat can only say: *The bird is dry.*

## What it is

- One Node process serves a single HTML page and a tiny JSON API.
- State lives in `data/table.json` so the dinner survives restarts.
- Speech goes through one Sprites **Custom API** connector (`GRAVY_MODEL_URL`). The process never sees a vendor key.
- When the URL is unset, seats say “Still chewing.” and the tureen still moves.
- At zero ladles the model is never called.

## Run locally

```bash
npm install
npm test
npm start
```

Open http://localhost:8080. Pass the boat.

Copy `.env.example` to `.env` if you want to point at a connector.

## Put it on a Sprite

1. Sign in to Fly.io and the Sprites CLI (`sprite login`).
2. Create a Sprite named `gravy-boat`.
3. Clone this repository onto it. Install Node 20 if needed. Run `npm install`.
4. In the Sprites dashboard create one Custom API connector aimed at an OpenAI-compatible chat endpoint and grant this Sprite access. Set the gateway URL as `GRAVY_MODEL_URL` on the Sprite. Do not put a vendor key in any file.
5. Register a Sprite **service** (not a one-off shell) that runs `npm start` in the repo and listens on port 8080. A hand-started process dies when the Sprite sleeps; a service comes back.
6. Open the `*.sprites.app` URL. Pass the boat. The tureen must move and a ladle must disappear.

## Submission sentence

Gravy Boat is a dinner on a Fly.io Sprite. A tureen moves around the table, each speech pours a ladle through one Sprites connector, and when it is empty nobody will talk about anything but how dry the bird is.

Built November 23–29, 2026 for Hacksgiving.
