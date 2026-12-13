# Jungle Safari

## Development checks

Follow [AGENTS.md](AGENTS.md) before every commit. Run the checks relevant to the final changes, fix failures, and record the results. Gameplay changes also require browser testing of controls, wildlife crossings and reactions, and safe stopping and restarting after crossings. If a required check cannot run, report the blocker and leave the changes uncommitted.

Drive a safari jeep through a rain-soaked rainforest and record wildlife in your field journal. The 870-metre route has six animal encounters, including Indian elephants, a Bengal tiger and an Asiatic lion. Animals walk across the trail, pause to face the jeep, and continue into the forest. The vehicle slows and stops ahead of crossings.

Wildlife uses articulated 3D models. On WebGL-capable devices, the renderer applies photographic coat detail and smooth lighting to the moving animals. Each species has its own stride length and foot lift, and steps follow the distance the animal walks. The Sound button controls generated birdsong and a soft forest ambience. Audio starts after you select Start safari and can be switched off.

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

On phones, hold Drive and use the steering or brake buttons. Select **Exit Game** from the toolbar, pause menu or journal. Cancel returns to the current run or menu. Confirming stops the sound, clears this run’s sightings and returns to the start screen. **Start safari** always starts at zero metres.

## Creek crossing preview

Select **Deer crossing** to start parked about eight metres before the crossing. Wait for the herd to look towards the jeep and cross in sequence at normal game speed. Look left or right to follow them, especially in portrait orientation. Record the sighting, then hold Drive once the herd clears. The same encounter is on the full route at 145 metres.

The deer prototype uses a procedural WebGL mesh with a turning head, weight shifts, articulated legs and contact shadows. Browsers without WebGL use the existing fallback model. The creek has denser undergrowth, ground detail and shade. The other five species retain their existing models.

The scene still layers projected vegetation and a photographic cockpit over a canvas trail. A higher-fidelity version would need a shared 3D scene with depth testing, detailed rigged wildlife, terrain and foliage meshes, physically based materials and dynamic lighting. Mobile performance would need testing on devices with different GPU budgets.
