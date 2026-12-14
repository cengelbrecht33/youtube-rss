# YouTube RSS

Chromium extension. On a YouTube channel, playlist, or video, click the toolbar button to copy the RSS feed URL YouTube publishes in the page source.

A channel page such as `https://www.youtube.com/@DavesAutoCenterCenterville` copies `https://www.youtube.com/feeds/videos.xml?channel_id=UCRMiFgN0EEIPrhJP58kRMyw`. A playlist page copies the playlist feed. A video copies that video's channel feed.

The button shows a green OK when the URL is on the clipboard.

On Wayland, Chrome's own clipboard write does not reach the desktop, and the toolbar click leaves the page unfocused. The button then asks the native host `com.carl.youtube_rss` (`host/copy-host`) to run `wl-copy`. Chrome loads that host from `~/.config/google-chrome/NativeMessagingHosts/com.carl.youtube_rss.json`, which allows the packed extension id. Without the host, the button copies from the page itself.

## Install

```bash
git clone https://github.com/cengelbrecht33/youtube-rss.git
```

Open `chrome://extensions`, turn on Developer mode, choose Load unpacked, and select the cloned folder. Pin **YouTube RSS** from the puzzle-piece menu.
