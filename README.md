# CapCut for Claude Code

Lets Claude Code build CapCut projects for you. You describe the video in plain words, Claude adds the clips, titles,
captions and music, and the project appears in CapCut desktop ready to finish and export.

This is an unofficial community tool. It is not made or endorsed by CapCut or ByteDance. It writes CapCut project
files on your computer; it does not export video. You finish and export in CapCut.

## What this version fixes

This is a fork of [capcut-mcp-server-extended](https://github.com/MigueDuque/capcut-mcp-server-extended), which is a
fork of [capcut-mcp-server](https://github.com/atx-guy/capcut-mcp-server). Both are MIT licensed and all their tools
are kept. This version changes five things:

- **It works with the current VectCutAPI.** The helper program now returns its results under a different name, which
  made every standard tool fail with "Failed to create draft". Both names are accepted now.
- **Clips can follow one another.** `capcut_add_video` and `capcut_add_audio` take `target_start`, the position on the
  timeline, and `track_name`. Before, every clip landed at zero and a second clip was rejected as overlapping.
- **Saving works on a Mac.** `capcut_save_draft` writes the project straight into CapCut's projects folder on macOS.
  Before, a Mac user had to find the project folder and copy it by hand.
- **Files on your computer work.** The media tools accept a full file path such as `/Users/me/Desktop/clip.mp4`, or
  `~/Desktop/clip.mp4`. Before, they only accepted web addresses and rejected a local file with "Must be a valid URL".
- **No Windows-only file paths** are written on macOS.

## What you need

- CapCut desktop, opened at least once
- [Claude Code](https://claude.com/claude-code)
- Node.js 18 or newer
- Python 3 and git
- ffmpeg, recommended. The helper uses it to read each clip's size and length. Without it the project is still
  built, but every clip is assumed to be 1920 by 1080.

## Install

There are two parts: a helper program that knows CapCut's project format, and this server that connects it to Claude Code.

**1. The helper program (VectCutAPI).** Leave it running in its own terminal window while you use the plugin.

```bash
git clone https://github.com/sun-guannan/VectCutAPI.git
cd VectCutAPI
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp config.json.example config.json
python capcut_server.py
```

It says `Running on http://127.0.0.1:9001` when it is ready.

**2. This server.** In a second terminal window:

```bash
git clone https://github.com/bootitup-1/capcut-claude-code.git
cd capcut-claude-code
npm install
npm run build
claude mcp add --scope user capcut -- node "$PWD/dist/index.js"
```

On Windows PowerShell, replace the last line with:

```powershell
claude mcp add --scope user capcut -- node "$((Get-Location).Path)\dist\index.js"
```

`--scope user` makes the connector available in every folder. Without it, Claude Code only shows it in the folder where you ran the command. If you installed before this was added, run `claude mcp remove capcut` in this folder, then the `claude mcp add` line again.

**3. Check it.** Start `claude`, type `/mcp`, and confirm `capcut` is connected.

## Use it

Ask Claude Code in plain words. Give full paths to your files.

> Make a 1920 by 1080 CapCut project. Add /Users/me/Desktop/intro.mp4 from 0 to 6 seconds, then
> /Users/me/Desktop/demo.mp4 from 0 to 5 seconds right after it. Put the title "My first cut" over the first clip, then save it.

When Claude says it has saved, open CapCut. The project is on the home screen, at the end of the list, named with an id
that starts with `dfd_`. If CapCut was already open, quit and reopen it.

## Where projects are saved

| System | Folder |
|---|---|
| macOS | `~/Movies/CapCut/User Data/Projects/com.lveditor.draft` |
| Windows | `%LOCALAPPDATA%\CapCut\User Data\Projects\com.lveditor.draft` |

To save somewhere else, set `CAPCUT_DRAFT_FOLDER` or pass `draft_folder` to `capcut_save_draft`.

## What has been tested

On macOS the install was followed from this README: the helper and this server built, and Claude Code's `/mcp` listed
`capcut` as connected with 13 tools. A project with two local clips in sequence and a title was built through this
server, and one built the same way opened in CapCut 9.5.0. On Windows, the install and a
project build pass in the automated test below; opening the project in CapCut on Windows has not been tested. The word-by-word caption tool (`capcut_edit_draft_words`) and the Python
helpers in `utils_py/` have not been tested here.

The install and a project build are run automatically on Windows, macOS and Linux by the test in
`.github/workflows/test.yml` (see the Actions tab), and pass on all three. That test cannot open CapCut.

CapCut's project format is private and can change with any CapCut update. If a project stops opening after an update,
that is the likely cause.

## Tools

`capcut_create_draft`, `capcut_add_video`, `capcut_add_audio`, `capcut_add_text`, `capcut_add_image`,
`capcut_add_subtitle`, `capcut_add_keyframe`, `capcut_add_effect`, `capcut_add_sticker`, `capcut_add_animated_text`,
`capcut_edit_draft_words`, `capcut_get_duration`, `capcut_save_draft`.

The original project's full documentation is kept in [docs/ORIGINAL_README.md](docs/ORIGINAL_README.md).

## Licence

MIT. See [LICENSE](LICENSE). Original work by [@atx-guy](https://github.com/atx-guy) and
[@MigueDuque](https://github.com/MigueDuque). VectCutAPI is by [@sun-guannan](https://github.com/sun-guannan).
