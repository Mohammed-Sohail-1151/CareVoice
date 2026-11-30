# CareVoice (केयरवॉइस)

A voice-first daily register for Anganwadi workers. She speaks names, the app builds the attendance, meal and take-home-ration tables, reads them back, and saves when she confirms. Hindi, English and Hinglish.

## Run

    docker compose up --build

Open http://localhost:8080 in **Chrome** and allow the microphone. No .env file or API keys are needed.
Live demo: https://mohammed-sohail-1151.github.io/CareVoice/ (open in **Chrome**, allow the microphone)

## How to use it
1. **Attendance**: press Absent, say the absent children's names (pauses are fine), then say "done" or "बस" or press Done. Say "haan" or press Yes. The app then offers to mark everyone else Present.
2. **Meal**: press Everyone, or say the names of children who ate. Children marked absent today are not counted.
3. **Ration**: press Say names and say who received a packet.
4. A name that is not on the list shows as an amber chip: add it as a new person, pick an existing name, or discard it.
5. **Undo** steps back one save at a time, as many times as needed (kept per date and per screen, and survives a refresh).
6. **Today's Data** shows attendance, lunch and ration for the selected date in one place. **Download backup** saves everything as a JSON file.
7. **Calendar**: pick any past date (dots mark dates that have records), then *Enter records* to fill it in or *View full data* to look at it. Use *Back to today* to return.
8. **Add a name**: type or speak a new child or mother (with an optional Hindi/other spelling). Names are also still added on the spot from an amber chip.
9. Everything is saved by date in the browser (localStorage) and reloads after a refresh.

Voice commands: "haan / yes / ok" confirm, "nahi / no / नहीं" decline, "done / bas / बस / ho gaya / hogaya / हो गया / stop" end listening, "sabko / everyone" means all.

## Troubleshooting
- Add `?debug=1` to the address (http://localhost:8080/?debug=1) to see a live microphone log under the chips.
- http://localhost:8080/dev.html is a standalone voice test page.
- Browsers without speech recognition show a text box so the flow still works by typing.

## Tests
    node tests/matcher.test.js
    node tests/yesno.test.js
    node tests/store.test.js

## Dependencies and limits
- Speech recognition and speech output use Chrome's built-in services: Chrome and an internet connection are required. On-device speech is future work.
- Hindi/Hinglish and English only. Kannada and other languages are future work.
- Demo roster of 12 children and 3 mothers is synthetic. New names can be added by voice.
- Data is stored only in the browser. There is no server, no account and no API key.

## Voice quality (Hindi)
The app speaks with the best voice the browser has installed and prefers natural/neural ones. For the most natural Hindi, use **Microsoft Edge** (free "Microsoft Swara/Madhur Online (Natural) – Hindi" voices) or Chrome with Google's Hindi voice. Nothing needs to be installed in the project. Add `?debug=1` and run `Speech.voiceName("hi-IN")` in the browser console to see which voice is chosen.

## Where data lives
Records are stored per browser and per address (http://localhost:8080). Keep using the same address, and use *Download backup* regularly.
