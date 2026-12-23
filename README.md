# FlareCraft - lens flare designer for EffectCraft

A panel for building and animating lens flares. The way of working is inspired by Optical Flares (presets, a stack of lens elements, triggers at the frame edge); the code, presets and pictures are original. It does not read Optical Flares presets.

38 presets, 12 element types. A flare is one shape layer in Add mode, so it needs no plug-in to render.

## Installation
Made and tested with EffectCraft 0.27 on Windows.
1. Download [`FlareCraft.jsx`](FlareCraft.jsx).
2. In EffectCraft: **File → Scripts → Install ScriptUI Panel…** and choose it.
3. Restart EffectCraft if it was running, then open **Window → FlareCraft.jsx**.

## Using it
1. **Presets**: double-click one. Move the layer (or keyframe its Position) to move the light; the reflections follow through the center of the frame.
2. With a null or a light selected, the new flare follows it, also in 3D through the camera. With several selected, each gets a flare.
3. **Change selected** puts another preset on the selected flare and keeps its position, keys and effect controls.
4. The panel edits the selected flare, or the only flare in the comp.

### Elements
Dot = show or hide, **S** = solo, red mark = has a trigger.

| Element | What it is |
|---|---|
| Glow, Streak, Ring, Hoop | the light itself, an anamorphic line, a halo, an arc (Rainbow colors them) |
| Iris, Multi-Iris, Caustic | reflections in the lens along the axis |
| Glint, Spike Ball, Shimmer, Sparkle | rays and sparks; Shimmer makes them move by themselves |
| Lens Orbs | dust on the lens that lights up near the light |

- **Place → Distance**: 0 = on the light, 100 = center of the frame, 200 = mirrored.
- **Trigger**: changes brightness and scale of an element as the light gets near the frame edge or the center, without keys.

### Flare
Size, Hue shift and Saturation redraw the flare and cannot be keyframed. The rest are effect controls on the layer and can be: Brightness, Tint, Shimmer Speed, Flicker Amount and Speed, Edge Fade, Center, Source Layer (**Follow**), Occlusion Layer (**Hide behind**), Occlude by Brightness.

If a control already has keys, its slider in the panel sets a key at the playhead.

## Good to know
- The flare is stored in the layer comment after `⟦FlareCraft⟧`. Do not delete that part. Changes made by hand to the shapes are lost at the next change in the panel.
- Large soft glows can show bands in an 8 bpc project. Switch to 16 or 32 bpc.
- Keep the names of the effect controls; the expressions find them by name.
- Not included, compared with Optical Flares: flares from bright spots of a video, image textures, and flares that get smaller with distance.

## Building
Edit `src/`, then `node build.js` (`--thumbs` renders the preset pictures again, `--no-install` only builds).
