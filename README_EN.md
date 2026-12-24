# ExplainerKit

**Turn a JSON storyboard into a 2D explainer video.** Change one input and the props, charts, captions and result update together. Run the renderer locally or use the bundled Codex skill to plan the story.

[中文](README.md) · [Storyboard fields in Chinese](FORMAT.md) · [Skill](SKILL.md) · [Credits](THIRD_PARTY.md)

![Four actual frames from the library example, showing the host, a fork in the flow, a turning point and the final comparison](docs/preview.jpg)

In the [20-second library example](examples/library.json), six books arrive every minute and four return to the shelves. The backlog grows from four to ten. A change in staffing reverses the trend and clears 60% of the peak backlog. Both sample stories use invented numbers.

## First preview

Use **Node.js 20+ with npm** and a Chinese font such as Noto Sans CJK SC or Noto Serif SC. The samples, built-in labels and most diagnostics are in Chinese. The renderer runs locally after dependency installation. It requires no video service, API key or GPU.

From the extracted project root, run the following commands. On Windows you can use npm.cmd if PowerShell blocks the npm wrapper.

```sh
npm ci --ignore-scripts
npm run preview
```

Open the printed directory under `output/runs/` to inspect the JPEG frames, SRT and timeline. Preview and check work without FFmpeg when no external audio tracks are selected.

For video, put FFmpeg with libx264 and AAC encoders and ffprobe on PATH. Then run the checks and render the sample.

```sh
npm run doctor
npm run demo
```

The first run produces `output/LibraryRush_v001.mp4` and its matching SRT. The video is 1920×1080 at 24 fps for 480 frames. It includes burned-in captions and five sound effects. The SRT is for editing. Further exports increment the version number.

## Edit a story

```sh
node kit.cjs new episode01
node kit.cjs check episodes/episode01.json
node kit.cjs preview episodes/episode01.json
node kit.cjs draft episodes/episode01.json
node kit.cjs render episodes/episode01.json --out "output/final"
```

The first command copies the library story into a new file. It stops if that name is taken. Try changing `data.start` from 4 to 6. The peak becomes 12, the closing count becomes 6 and the reduction becomes 50%. Check the numbers and captions before rendering. Use draft for a 540p motion review. Command-line paths resolve against the working directory.

| Shot | Use | Fields beyond type, seconds, title and caption |
|---|---|---|
| host | Introduce a question | icon, kicker |
| flow | Split 1–16 objects into two destinations | icon, from, to, unit, labels with three entries |
| count | Add or remove up to 20 objects | icon, from, to, unit |
| chain | Walk through a sequence | steps with 2–4 entries |
| trend | Reveal a turning point | values, labels, unit, optional focus and badge |
| compare | Contrast two values | from, to, unit |

Use `book`, `box`, `person`, `bowl` or `drop` as the icon. Fill in the top-level id, title, sources and shots. Optional data keys accept numbers, references or nested arithmetic such as `["-", "before", "shipped"]`. Reference them in text with `{before}`. The [warehouse example](examples/warehouse.json) shows why shipping 3 out of 12 boxes reduces the original inventory by 25%. Check the [full schema](FORMAT.md) for limits.

## Optional Codex installation

```sh
npm run install-skill
```

This installs a separate copy under `$CODEX_HOME/skills/code-explainer-video`, defaulting to the .codex directory in your home folder. It copies only listed files, installs the locked dependencies via npm and refuses to overwrite an existing skill. To test elsewhere, use `npm run install-skill -- --dest "sandbox/skills"`. Keep personal stories in a working directory outside the installed skill.

In a new Codex session, try this request.

> Use $code-explainer-video to explain why opening a second service window can shorten a queue. Use invented arrival and service rates. Show the editable storyboard and keyframes first. Leave out music.

## Timing and sound

- There is no default music. Pass `--no-sfx` and omit other tracks for silence.
- Supply a local narration file with `--voice "voice.wav"`. Set shot lengths to fit the recording. Overlong narration is rejected.
- Use `--bgm "track.wav" --offset 8.5 --gain -15` for an authorized local soundtrack starting 8.5 seconds into the file. Short audio leaves the remaining time unscored. The beat and climax estimates can be wrong. Review analysis.json, timeline.json and a draft before exporting.
- Set one shot to `"sync": "climax"`, use `"sync": "lock"` for narration-sensitive shots and use `"at": "hit"` on an effect that should move with the action. A manual `--hit 13.5` sets the library turning point to 13.5 seconds into the video. Only in-shot action changes. Shot lengths and captions stay fixed. Repeat the same options for preview and export.

## Troubleshooting and checks

- Rerun `npm ci --ignore-scripts` after switching platforms. Keep optional dependencies enabled so npm installs the appropriate native canvas binary.
- Set EXPLAINER_FONT to the full path of a local Chinese font file if automatic selection fails. Font metrics vary by system.
- Set FFMPEG_PATH and FFPROBE_PATH to the respective executable files if they are outside PATH. Check the printed run directory and qa.json for export results.
- Run `npm test` to check formulas, cues, captions, fonts, assets and CLI behavior. Set EXPLAINER_SMOKE to 1 for a real two-export test. The local release check ran on Windows. A [Linux workflow](.github/workflows/check.yml) is included.

Original code, docs and examples use the [MIT license](LICENSE). The five bundled effects use [CC0](THIRD_PARTY.md). Fonts, music, FFmpeg and private media are outside the distribution. Check reports for local paths before sharing.
