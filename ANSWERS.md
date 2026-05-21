# Answers

## 1. How to run

Install Node.js if you do not already have it, then run `npm install` and `npm run dev` from the repo root. Vite will print a local URL such as `http://localhost:5173/`; open that in your browser. The deployed app is here: https://habit-tracker-khaki-nine.vercel.app/

## 2. Stack & design choices

I picked vanilla JavaScript with Vite because this task is mostly about information design, state handling, and persistence, not framework complexity. A beginner can read the whole app in a few files, and Vite keeps the local run story simple.

One visual choice was the sticky left habit column in the weekly grid. That part of the app keeps the habit name and streak visible while the user scans across the seven days, which matters more as the list grows from a few habits to a dozen or more.

Another interaction choice was highlighting the current day column instead of every checked cell with the same visual weight. The checked cells get the strongest treatment, but today still gets a quiet background tint so the user can orient themselves immediately when the week view opens.

## 3. Responsive & accessibility

On a 360px-wide phone, the top cards stack into one column and the weekly grid becomes horizontally scrollable so the seven day columns do not collapse into unreadable slivers. On a 1440px laptop, the hero splits into two columns and the grid stretches wide enough to show the whole week comfortably without scrolling.

For accessibility, I handled keyboard use with real buttons and inputs, clear focus states, and `aria-label` text on the day toggles so the control purpose is announced cleanly. I knowingly skipped drag-and-drop reordering because it would add a lot of keyboard and screen-reader complexity that is not essential to the core habit-tracking flow.

## 4. AI usage

I used GitHub Copilot in VS Code to draft the initial app structure, the localStorage state model, and the first pass of the weekly grid. I asked for a beginner-friendly single-page habit tracker with add, rename, delete, checkmarks, week navigation, and persistence; it gave me a Vite-based vanilla app skeleton and a grid/rendering approach.

I changed a few parts of that output. The first pass used a simpler grid layout, and I switched it to a scrollable CSS grid with a sticky habit column so the left side stays readable on narrow screens. I also adjusted the streak logic so the current streak counts through today when today is checked, or through yesterday when today is still blank, which makes the number feel more useful day to day.

## 5. Honest gap

The app is solid for the core workflow, but the habit-row editing still feels a little plain because rename happens inline inside the grid. With one more day, I would polish that interaction with a clearer edit state and a small undo toast after delete so the app feels less abrupt when habits are removed.