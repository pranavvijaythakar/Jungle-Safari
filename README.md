# Jungle Safari

Drive an 870-metre forest trail and record six wildlife sightings: spotted deer, Indian elephant, gaur, peafowl, Bengal tiger and Asiatic lion. The terrain is drawn live as the jeep moves. Animals walk across the track; stop and watch for them to turn towards the jeep. The graphics are stylised, not photographic.

## Play locally

Open `dist/index.html` in a browser, or run `python3 -m http.server 8000 --directory dist` from the project folder and open http://localhost:8000.

| Action | Keyboard |
| --- | --- |
| Accelerate | W or Up |
| Brake | S, Down or Space |
| Steer / look when stopped | A / D or Left / Right |
| Record a sighting | E |
| Pause | Escape |

Hold the on-screen buttons on touch devices. Slow to 7 km/h or below to record an animal while it is visible. Open the field journal to review sightings. Finish the trail to replay.

The static build has no external dependencies. This release candidate implements the behaviour from the separate project discussions in the repository's game UI rather than importing the separate HTML files.
