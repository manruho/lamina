import { useEffect, useRef, useState } from "react";
import { Mic, Music, Video, Square } from "lucide-react";
import { item, type Item } from "./model";
import { Dialog } from "./DeckTools";

export function Media({
  e,
  live,
  startDelay = 0,
}: {
  e: Item;
  live?: boolean;
  startDelay?: number;
}) {
  const player = useRef<HTMLMediaElement | null>(null);
  useEffect(() => {
    const el = player.current;
    if (!live || !e.autoplay || !el) return;
    const timer = setTimeout(() => {
      // Only a completed exit sets inline visibility on the item. An
      // entrance can still be hidden by keyframes at the scheduled start.
      if (el.parentElement?.style.visibility === "hidden") return;
      if (el.paused && !el.currentTime && !el.ended)
        void el.play().catch(() => {});
    }, startDelay * 1000);
    return () => clearTimeout(timer);
  }, [live, e.autoplay, startDelay]);
  const audio = e.kind === "audio";
  const Player = audio ? "audio" : "video";
  if (live)
    return (
      <Player
        style={{
          width: "100%",
          height: "100%",
          background: audio ? "transparent" : "black",
        }}
        controls
        playsInline
        ref={(el) => {
          player.current = el;
        }}
        loop={e.repeat}
        src={e.value}
        onClick={(ev) => ev.stopPropagation()}
      />
    );
  return (
    <div className="mediaLabel">
      {audio ? <Music /> : <Video />}
      <span>{e.mediaName || (audio ? "音声" : "動画")}</span>
    </div>
  );
}

const limit = 32 * 1024 * 1024;
const accepted =
  "video/mp4,video/webm,video/ogg,audio/mpeg,audio/mp4,audio/wav,audio/x-wav,audio/ogg,audio/webm";
export function MediaDialog({
  width,
  close,
  insert,
}: {
  width: number;
  close: () => void;
  insert: (e: Item) => void;
}) {
  const [draft, preview] = useState<Item>();
  const [error, report] = useState("");
  const [busy, wait] = useState(false);
  const [recording, record] = useState(false);
  const [ready, setReady] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const alive = useRef(true);
  useEffect(
    () => () => {
      alive.current = false;
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  function read(file: Blob, name: string) {
    report("");
    preview(undefined);
    setReady(false);
    const mime = file.type.split(";")[0];
    if (!accepted.split(",").includes(mime))
      return report("MP4、WebM、MP3、WAV、M4A、Ogg を選んでください");
    if (file.size > limit)
      return report("32 MiB 以下のファイルを選んでください");
    const reader = new FileReader();
    wait(true);
    reader.onload = () => {
      const audio = mime.startsWith("audio/");
      const w = audio ? 360 : 640,
        h = audio ? 64 : 360;
      preview({
        ...item(
          audio ? "audio" : "video",
          (width - w) / 2,
          (720 - h) / 2,
          w,
          h,
          String(reader.result),
        ),
        mediaName: name,
      });
      wait(false);
    };
    reader.onerror = () => {
      wait(false);
      report("読み込めませんでした");
    };
    reader.readAsDataURL(file.slice(0, file.size, mime));
  }
  async function narrate() {
    wait(true);
    report("");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = new MediaRecorder(stream);
      recorder.current = r;
      const chunks: Blob[] = [];
      let size = 0;
      r.ondataavailable = (ev) => {
        chunks.push(ev.data);
        size += ev.data.size;
        if (size >= limit && r.state === "recording") r.stop();
      };
      r.onstop = () => {
        r.stream.getTracks().forEach((t) => t.stop());
        if (!alive.current) return;
        record(false);
        read(
          new Blob(chunks, { type: chunks[0]?.type || r.mimeType }),
          "ナレーション",
        );
      };
      r.start(1000);
      record(true);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      report("録音できません。マイクの許可を確認してください");
    } finally {
      wait(false);
    }
  }
  const Player = draft?.kind === "video" ? "video" : "audio";
  return (
    <Dialog title="動画・音声と録音" close={close}>
      <input
        type="file"
        aria-label="動画・音声"
        disabled={recording || busy}
        accept={accepted}
        onChange={(ev) => {
          const file = ev.target.files?.[0];
          if (file) read(file, file.name);
          ev.target.value = "";
        }}
      />
      <p>1 ファイル 32 MiB まで。音声や動画は資料に埋め込みます。</p>
      <div className="row">
        {recording ? (
          <button
            className="primary"
            onClick={() => {
              if (recorder.current?.state === "recording")
                recorder.current.stop();
            }}
          >
            <Square />
            録音を停止
          </button>
        ) : (
          <button disabled={busy} onClick={narrate}>
            <Mic />
            マイクで録音
          </button>
        )}
      </div>
      {draft && !recording && (
        <>
          <Player
            style={{ width: "100%", maxHeight: "33vh" }}
            src={draft.value}
            controls
            onLoadedMetadata={() => setReady(true)}
            onError={() => {
              setReady(false);
              report("このブラウザで再生できない形式です");
            }}
          />
          <Playback e={draft} change={(a) => preview({ ...draft, ...a })} />
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="dialogActions">
        <b />
        <button
          className="primary"
          disabled={!ready || busy || recording}
          onClick={() => draft && insert(draft)}
        >
          挿入
        </button>
      </div>
    </Dialog>
  );
}
export function Playback({
  e,
  change,
}: {
  e: Item;
  change: (a: Partial<Item>) => void;
}) {
  return (
    <div className="row">
      <label>
        <input
          type="checkbox"
          checked={!!e.autoplay}
          onChange={() => change({ autoplay: !e.autoplay })}
        />
        自動再生
      </label>
      <label>
        <input
          type="checkbox"
          checked={!!e.repeat}
          onChange={() => change({ repeat: !e.repeat })}
        />
        繰り返す
      </label>
    </div>
  );
}
