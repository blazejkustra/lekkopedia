import { SITE_URL } from "@/lib/site";

export const PLAYER_BASE_URL = SITE_URL;

export type PlayerMessage =
  | { type: "ready" }
  | { type: "time"; seconds: number }
  | { type: "error"; code: number };

export function seekScript(seconds: number) {
  return `if (window.seekAndPlay) { window.seekAndPlay(${Math.floor(seconds)}); } true;`;
}

export function playerHtml(videoId: string, startSeconds: number) {
  return `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
    <style>
      html, body { margin: 0; height: 100%; background: #000; overflow: hidden; }
      #player { position: absolute; top: 0; left: 0; width: 100%; height: 100%; }
    </style>
  </head>
  <body>
    <div id="player"></div>
    <script>
      var player = null;
      var ready = false;
      var pendingSeek = null;
      var lastSent = -1;

      function send(message) {
        window.ReactNativeWebView.postMessage(JSON.stringify(message));
      }

      var STARTED_STATES = [1, 2, 3];

      function reportTime() {
        if (!ready || STARTED_STATES.indexOf(player.getPlayerState()) === -1) return;
        var seconds = Math.floor(player.getCurrentTime());
        if (seconds !== lastSent) {
          lastSent = seconds;
          send({ type: "time", seconds: seconds });
        }
      }

      window.seekAndPlay = function (seconds) {
        if (!ready) {
          pendingSeek = seconds;
          return;
        }
        player.seekTo(seconds, true);
        player.playVideo();
      };

      function onReady() {
        ready = true;
        send({ type: "ready" });
        if (pendingSeek !== null) {
          window.seekAndPlay(pendingSeek);
          pendingSeek = null;
        }
        setInterval(reportTime, 500);
      }

      function onError(event) {
        send({ type: "error", code: event.data });
      }

      function onYouTubeIframeAPIReady() {
        player = new YT.Player("player", {
          host: "https://www.youtube-nocookie.com",
          videoId: ${JSON.stringify(videoId)},
          playerVars: { start: ${Math.floor(startSeconds)}, playsinline: 1, rel: 0, origin: ${JSON.stringify(PLAYER_BASE_URL)} },
          events: { onReady: onReady, onError: onError },
        });
      }
    </script>
    <script src="https://www.youtube.com/iframe_api"></script>
  </body>
</html>`;
}
