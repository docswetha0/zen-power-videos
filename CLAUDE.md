# Zen Power videos: how a script becomes an Instagram Reel

This repository is public. Never put passwords, phone numbers that are not already published, or customer details in it.

1. Swetha gives a script in chat. Make a vertical 1080x1920 MP4 (H.264, AAC) and show it in the chat.
2. Save it as `videos/<number>-<short-name>/video.mp4`, with `caption.txt` beside it. Push to `main`.
3. Add it to the posting queue, the Google Drive folder "Zen Power posts" (ID `1ueV-6DdE4_YO4oqXFk-hJfXBxHfuD68R`):
   - Zapier `google_drive_upload_file`, `file` = `https://raw.githubusercontent.com/docswetha0/zen-power-videos/main/videos/<folder>/video.mp4`
   - name `HOLD_<number>_<Short_name>`, extension `mp4`. Lower numbers are posted first.
   - put the text of `caption.txt` in the Drive description with `google_drive_update_file_or_folder_metadata`.
4. Only when Swetha approves that video in chat, rename it from `HOLD_` to `READY_` through Zapier.
5. The scheduled task "Zen Power Instagram post" posts one READY file at a time and renames it to `POSTED_`. Do not post by hand as well.

The Google Drive connector cannot see files that Zapier added. Use the Zapier Drive tools for this folder.

Product facts: voltage and overload cut-off are only on the Zen Guard model. Tank, sump and water flow control are on every model.
