# Jungle Safari

## Development checks

Follow [AGENTS.md](AGENTS.md) before every commit. Run the checks relevant to the final changes, fix failures, and record the results. Gameplay changes also require browser testing of controls, wildlife crossings and reactions, and safe stopping and restarting after crossings. If a required check cannot run, report the blocker and leave the changes uncommitted.

Drive a safari jeep through a rain-soaked rainforest and record wildlife in your field journal. The 870-metre route has six animal encounters, including Indian elephants, a Bengal tiger and an Asiatic lion. Animals walk across the trail, pause to face the jeep, and continue into the forest. The vehicle slows and stops ahead of crossings.

The moving animals use photographic cut-outs at game scale. The Sound button controls generated birdsong and a soft forest ambience. Audio starts after you select Start safari and can be switched off.

## Play locally

Open `dist/index.html` in a browser or start a static server from the project folder.

```sh
python3 -m http.server 8000 --directory dist
```

Then open `http://localhost:8000`.

| Action | Keyboard |
| --- | --- |
| Accelerate | W or Up |
| Brake | S, Down or Space |
| Steer | A and D or Left and Right |
| Look left and right while stopped | A and D or Left and Right |
| Record a sighting | E |
| Pause or resume | Escape |

Use the keyboard or hold the on-screen driving controls. When the jeep is stopped, left and right turn your head from the driver’s seat. The bonnet stays aligned with the track and moves out of your field of view as you turn. The forest uses detailed foliage, a textured clay track and a photographic cockpit. Slow to 7 km/h or below and face an animal to record it. At a crossing, the jeep stops before the animals and can continue once they clear the track. You can finish the route with any number of sightings and replay at the end.
