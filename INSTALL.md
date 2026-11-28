# Install (instructions for Claude Code)

The user pasted the install prompt. You (Claude) set up this editor on their Mac. Keep the user informed in
plain words; they may not be technical.

1. **Check the Mac.** Confirm macOS (`uname`). This editor is Mac-only for now; stop and say so otherwise.
2. **Say what will be installed and ask for OK.** Show this list, then wait for a yes:

   | Tool | What it does |
   |---|---|
   | Homebrew | installs the tools below (only if missing) |
   | Node.js 22 | runs Remotion and the editor scripts |
   | Python 3.12 + uv | runs Whisper in its own sandbox |
   | ffmpeg | converts phone video, sets loudness |
   | yt-dlp | downloads reference videos from links |
   | Google Chrome | renders the video frames (only if missing) |
   | Remotion | the video-in-code engine (inside the folder) |
   | faster-whisper | word-timed transcripts (inside the folder, model ~460 MB on first use) |

   Also ask: "Want AI sound effects too (earshot, about 3 GB)?" Default no.
3. **Homebrew.** If `brew` is missing, you can't type their password for them. Ask them to run this in the prompt
   (the `!` runs it here) and press Enter when it asks:
   `! /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"`
   Then add it to PATH for this session and future terminals:
   `eval "$(/opt/homebrew/bin/brew shellenv)"` (Intel: `/usr/local/bin/brew`), and append that line to `~/.zprofile` if missing.
4. **Run setup** from this folder: `bash scripts/setup.sh` (add `--sound` if they said yes). It takes 10–15
   minutes, so run it in the background and give short progress updates. It is safe to re-run.
5. **If a step fails,** read the error, fix the cause (missing PATH, a brew package, network), and re-run setup.
   Don't skip steps or edit the scripts to hide an error.
6. **Done** when setup prints `Ready.` Then tell the user:
   - Quit this session and start Claude in the editor folder so it loads the editor's rules:
     `cd ~/video-editor && claude`
   - First message to try: *"New video: ~/Downloads/IMG_1234.MOV. It's a 30-second tip about ___."*
   - How to grow it into their own editor: `GUIDE.md`.
