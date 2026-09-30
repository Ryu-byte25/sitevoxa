import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, Mic, Paperclip, Square, X } from "lucide-react";
import { uploadMessageAttachment } from "@/services/messageService";
import { sendMessageSocket } from "@/services/messageSocket";

const ACCEPT = "image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip";

export default function MessageComposerTools({ conversationId, disabled = false, onSent, onError }) {
  const fileRef = useRef(null);
  const cameraRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [recording, setRecording] = useState(false);

  useEffect(() => () => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    streamRef.current?.getTracks?.().forEach((track) => track.stop());
  }, []);

  async function sendFile(file) {
    if (!file || !conversationId || uploading) return;
    if (file.size > 25 * 1024 * 1024) {
      onError?.(new Error("Attachments must be 25 MB or smaller."));
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      const media = await uploadMessageAttachment(conversationId, file, (event) => {
        if (event.total) setProgress(Math.round((event.loaded * 100) / event.total));
      });

      const sent = await sendMessageSocket({
        conversationId,
        attachmentUrl: media.key,
        attachmentName: media.name || file.name,
        attachmentType: media.type || file.type || "application/octet-stream",
      });

      onSent?.(sent);
    } catch (error) {
      onError?.(error);
    } finally {
      setUploading(false);
      setProgress(0);
    }
  }

  function openCamera() {
    if (disabled || uploading) return;
    // On mobile browsers, capture="environment" asks for the rear camera.
    // Browsers that do not support capture gracefully fall back to an image picker.
    cameraRef.current?.click();
  }

  async function startRecording() {
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
        throw new Error("Voice recording is not supported by this browser.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const preferred = MediaRecorder.isTypeSupported?.("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "";
      const recorder = new MediaRecorder(stream, preferred ? { mimeType: preferred } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data?.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        const mime = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: mime });
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (blob.size) {
          const extension = mime.includes("ogg") ? "ogg" : mime.includes("mp4") ? "m4a" : "webm";
          await sendFile(new File([blob], `voice-note-${Date.now()}.${extension}`, { type: mime }));
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch (error) {
      onError?.(error);
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    setRecording(false);
  }

  const buttonClass = "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100";

  return (
    <div className="flex shrink-0 items-center gap-1">
      <input
        ref={fileRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          sendFile(file);
        }}
      />

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        aria-label="Take a photo"
        onChange={(event) => {
          const photo = event.target.files?.[0];
          event.target.value = "";
          if (photo && !String(photo.type || "").startsWith("image/")) {
            onError?.(new Error("Please take or select an image."));
            return;
          }
          sendFile(photo);
        }}
      />

      {uploading ? (
        <div className="flex h-10 min-w-10 items-center justify-center gap-1 rounded-xl px-2 text-[10px] text-slate-500">
          <Loader2 size={17} className="animate-spin" />
          {progress ? `${progress}%` : ""}
        </div>
      ) : (
        <>
          <button type="button" disabled={disabled} onClick={() => fileRef.current?.click()} className={buttonClass} title="Attach file" aria-label="Attach file">
            <Paperclip size={19} />
          </button>
          <button type="button" disabled={disabled} onClick={openCamera} className={buttonClass} title="Take photo" aria-label="Take photo">
            <Camera size={19} />
          </button>
          <button type="button" disabled={disabled} onClick={recording ? stopRecording : startRecording} className={buttonClass} title={recording ? "Stop and send voice note" : "Record voice note"} aria-label={recording ? "Stop and send voice note" : "Record voice note"}>
            {recording ? <Square size={17} className="fill-current" /> : <Mic size={19} />}
          </button>
          {recording && (
            <button
              type="button"
              className={buttonClass}
              title="Cancel recording"
              aria-label="Cancel recording"
              onClick={() => {
                const recorder = recorderRef.current;
                if (recorder?.state === "recording") {
                  recorder.onstop = () => {
                    streamRef.current?.getTracks?.().forEach((track) => track.stop());
                    streamRef.current = null;
                  };
                  recorder.stop();
                }
                setRecording(false);
              }}
            >
              <X size={18} />
            </button>
          )}
        </>
      )}
    </div>
  );
}
