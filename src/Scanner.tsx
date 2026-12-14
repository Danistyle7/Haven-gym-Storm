import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, ImagePlus } from "lucide-react";

function decode(source: CanvasImageSource, w: number, h: number) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1400 / Math.max(w, h));
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return jsQR(
    ctx.getImageData(0, 0, canvas.width, canvas.height).data,
    canvas.width,
    canvas.height,
  )?.data;
}

export default function Scanner({
  onRead,
}: {
  onRead: (value: string, continuous?: boolean) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const [camera, start] = useState(false);
  const handler = useRef(onRead);
  useEffect(() => {
    handler.current = onRead;
  }, [onRead]);
  useEffect(() => {
    if (!camera) return;
    let stream: MediaStream | undefined,
      timer: number | undefined,
      closed = false;
    const stop = () => stream?.getTracks().forEach((t) => t.stop());
    async function run() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
        });
        if (closed) {
          stop();
          return;
        }
        const player = video.current!;
        player.srcObject = stream;
        await player.play();
        if (closed) return;
        let last = "",
          seen = 0;
        timer = window.setInterval(() => {
          if (!player.videoWidth || player.readyState < 2) return;
          const result = decode(player, player.videoWidth, player.videoHeight);
          if (result) {
            const send = last !== result || Date.now() - seen > 1800;
            last = result;
            seen = Date.now();
            if (send) handler.current(result, true);
          }
        }, 250);
      } catch {
        stop();
        if (!closed) {
          start(false);
          setError(
            "Sin acceso a la cámara. Revisá los permisos, cargá una imagen o buscá por CI.",
          );
        }
      }
    }
    run();
    return () => {
      closed = true;
      clearInterval(timer);
      stop();
    };
  }, [camera]);
  return (
    <div className="reader">
      <p>
        Mostrá el QR de la tarjeta frente a la cámara de recepción. Al
        reconocerlo se marcará el ingreso de hoy.
      </p>
      {camera ? (
        <>
          <video ref={video} muted playsInline />
          <button onClick={() => start(false)}>Detener cámara</button>
          <p>
            Lectura continua. Retirá la tarjeta y presentá la del siguiente
            cliente.
          </p>
        </>
      ) : (
        <button
          className="primary"
          onClick={() => {
            setError("");
            start(true);
          }}
        >
          <Camera />
          Activar cámara
        </button>
      )}
      <label className="upload">
        <ImagePlus />
        Leer imagen del QR
        <input
          type="file"
          accept="image/*"
          aria-label="Leer imagen del QR"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            start(false);
            e.target.value = "";
            try {
              const bitmap = await createImageBitmap(file);
              const result = decode(bitmap, bitmap.width, bitmap.height);
              bitmap.close();
              if (result) onRead(result);
              else
                setError(
                  "No se encontró un QR. Probá con la tarjeta completa y bien iluminada.",
                );
            } catch {
              setError("No se pudo leer la imagen. Probá con una tarjeta PNG.");
            }
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
