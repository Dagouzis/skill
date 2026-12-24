# Third-party assets and runtime

## Sound effects · 音效

[Kenney](https://kenney.nl/) created **Impact Sounds 1.0**. Five short Ogg files are included under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). See the [original notice](assets/audio_ir/sfx/kenney_impact/LICENSE.txt) and [asset map](assets/manifest.json).

| File ID | Sample cue |
|---|---|
| impactWood_light_000 | Book enters the fork |
| impactWood_light_002 | Book reaches a shelf |
| impactWood_medium_001 | Cart count lands |
| impactWood_heavy_001 | Chart changes direction |
| impactBell_heavy_000 | Result revealed |

随包五个音效沿用 Kenney 的 CC0 声明。项目 MIT 许可适用于原创代码、文档和示例。示例使用虚构数字，角色和道具由代码绘制。

## External tools · 运行环境

- npm installs [@napi-rs/canvas](https://github.com/Brooooooklyn/canvas) and its platform binary from the lockfile. See the installed packages for their license notices.
- Supply your own [FFmpeg and ffprobe](https://ffmpeg.org/), fonts and any optional recordings or music. These files are outside this distribution. Use material you have permission to use.

渲染器、字体、配音和音乐不随源码包分发。安装后可从依赖目录查看第三方软件的许可说明。
