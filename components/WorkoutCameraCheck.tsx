"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";

type Props = {
  onVerified: () => void;
  onSelfReported: () => void;
};

type Movement = "squats" | "pushups" | "jumping-jacks";

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";
const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.1.1/wasm";
const TARGET_REPS = 5;
const MOVEMENTS: { id: Movement; label: string; instruction: string }[] = [
  { id: "squats", label: "Squats", instruction: "Stand sideways with your full body in view. Squat down, then stand up." },
  { id: "pushups", label: "Push-ups", instruction: "Place the camera low and to your side. Keep your whole body straight and near the floor; lower your chest, then push back up." },
  { id: "jumping-jacks", label: "Jumping jacks", instruction: "Face the camera with your full body in view. Open arms and legs, then close them." },
];

function visible(landmark: { visibility?: number }) {
  return (landmark.visibility ?? 0) >= 0.45;
}

function angleAt(
  a: { x: number; y: number },
  vertex: { x: number; y: number },
  c: { x: number; y: number },
) {
  const ab = { x: a.x - vertex.x, y: a.y - vertex.y };
  const cb = { x: c.x - vertex.x, y: c.y - vertex.y };
  const cosine = (ab.x * cb.x + ab.y * cb.y) /
    (Math.hypot(ab.x, ab.y) * Math.hypot(cb.x, cb.y));
  return Math.acos(Math.max(-1, Math.min(1, cosine))) * (180 / Math.PI);
}

function isFloorPushupPose(
  shoulder: { x: number; y: number },
  hip: { x: number; y: number },
  ankle: { x: number; y: number },
  wrist: { x: number; y: number },
) {
  const horizontalReach = Math.abs(shoulder.x - ankle.x);
  const verticalReach = Math.abs(shoulder.y - ankle.y);
  const hipLineY = (shoulder.y + ankle.y) / 2;
  const bodyIsNearHorizontal = horizontalReach > 0.18 && horizontalReach > verticalReach * 1.5;
  const bodyIsStraight = Math.abs(hip.y - hipLineY) < 0.12;
  const handsAreUnderBody = wrist.y >= shoulder.y - 0.08;
  return bodyIsNearHorizontal && bodyIsStraight && handsAreUnderBody;
}

export default function WorkoutCameraCheck({ onVerified, onSelfReported }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const animationRef = useRef<number | null>(null);
  const attemptRef = useRef(0);
  const repsRef = useRef(0);
  const isDownRef = useRef(false);
  const lastFrameRef = useRef(0);
  const finishedRef = useRef(false);
  const [reps, setReps] = useState(0);
  const [movement, setMovement] = useState<Movement>("squats");
  const [starting, setStarting] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string>();

  const stopCamera = useCallback(() => {
    attemptRef.current += 1;
    if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    animationRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    landmarkerRef.current?.close();
    landmarkerRef.current = null;
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const useSelfReport = () => {
    stopCamera();
    onSelfReported();
  };

  const startCheck = async () => {
    const attempt = ++attemptRef.current;
    setStarting(true);
    setError(undefined);
    repsRef.current = 0;
    isDownRef.current = false;
    lastFrameRef.current = 0;
    finishedRef.current = false;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      });
      if (attempt !== attemptRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error("Camera preview is unavailable.");
      video.srcObject = stream;
      await video.play();

      const vision = await FilesetResolver.forVisionTasks(WASM_URL);
      if (attempt !== attemptRef.current) return;
      let landmarker: PoseLandmarker;
      try {
        landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
          runningMode: "VIDEO",
          numPoses: 1,
        });
      } catch {
        landmarker = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" },
          runningMode: "VIDEO",
          numPoses: 1,
        });
      }
      if (attempt !== attemptRef.current) {
        landmarker.close();
        return;
      }
      landmarkerRef.current = landmarker;
      setStarting(false);
      setRunning(true);

      const detect = () => {
        const activeVideo = videoRef.current;
        const activeLandmarker = landmarkerRef.current;
        if (!activeVideo || !activeLandmarker || finishedRef.current || attempt !== attemptRef.current) return;

        const now = performance.now();
        if (activeVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && now - lastFrameRef.current >= 120) {
          lastFrameRef.current = now;
          let landmarks;
          try {
            landmarks = activeLandmarker.detectForVideo(activeVideo, now).landmarks[0];
          } catch (e) {
            stopCamera();
            setRunning(false);
            setError(e instanceof Error ? e.message : "Pose detection stopped unexpectedly.");
            return;
          }
          if (landmarks) {
            let activePhase: boolean | null = null;
            if (movement === "squats") {
              const legs = [
                { hip: landmarks[23], knee: landmarks[25] },
                { hip: landmarks[24], knee: landmarks[26] },
              ].filter(({ hip, knee }) => visible(hip) && visible(knee));
              if (legs.length) {
                const hipToKnee = legs.reduce((sum, leg) => sum + leg.hip.y - leg.knee.y, 0) / legs.length;
                if (hipToKnee > -0.06) activePhase = true;
                else if (hipToKnee < -0.18) activePhase = false;
              }
            } else if (movement === "pushups") {
              const arms = [
                { shoulder: landmarks[11], elbow: landmarks[13], wrist: landmarks[15], hip: landmarks[23], ankle: landmarks[27] },
                { shoulder: landmarks[12], elbow: landmarks[14], wrist: landmarks[16], hip: landmarks[24], ankle: landmarks[28] },
              ].filter(({ shoulder, elbow, wrist, hip, ankle }) =>
                visible(shoulder) && visible(elbow) && visible(wrist) && visible(hip) && visible(ankle));
              if (arms.length) {
                const floorPushupArms = arms.filter(({ shoulder, hip, ankle, wrist }) =>
                  isFloorPushupPose(shoulder, hip, ankle, wrist));
                if (floorPushupArms.length) {
                  const elbowAngle = floorPushupArms.reduce(
                    (sum, arm) => sum + angleAt(arm.shoulder, arm.elbow, arm.wrist), 0,
                  ) / floorPushupArms.length;
                  if (elbowAngle < 105) activePhase = true;
                  else if (elbowAngle > 150) activePhase = false;
                }
              }
            } else {
              const [leftShoulder, rightShoulder, leftWrist, rightWrist, leftAnkle, rightAnkle] =
                [landmarks[11], landmarks[12], landmarks[15], landmarks[16], landmarks[27], landmarks[28]];
              if ([leftShoulder, rightShoulder, leftWrist, rightWrist, leftAnkle, rightAnkle].every(visible)) {
                const shoulderWidth = Math.abs(leftShoulder.x - rightShoulder.x);
                const ankleWidth = Math.abs(leftAnkle.x - rightAnkle.x);
                const armsUp = leftWrist.y < leftShoulder.y && rightWrist.y < rightShoulder.y;
                const armsDown = leftWrist.y > leftShoulder.y && rightWrist.y > rightShoulder.y;
                if (armsUp && ankleWidth > shoulderWidth * 1.5) activePhase = true;
                else if (armsDown && ankleWidth < shoulderWidth * 1.3) activePhase = false;
              }
            }

            if (activePhase === true) isDownRef.current = true;
            if (activePhase === false && isDownRef.current) {
              isDownRef.current = false;
              repsRef.current += 1;
              setReps(repsRef.current);
              if (repsRef.current >= TARGET_REPS) {
                finishedRef.current = true;
                stopCamera();
                onVerified();
                return;
              }
            }
          }
        }
        animationRef.current = requestAnimationFrame(detect);
      };
      animationRef.current = requestAnimationFrame(detect);
    } catch (e) {
      if (attempt !== attemptRef.current) return;
      stopCamera();
      setStarting(false);
      setRunning(false);
      setError(e instanceof Error ? e.message : "Could not start camera verification.");
    }
  };

  return (
    <section className="card card-hi">
      <h2>Quick camera check</h2>
      <p className="mute small" style={{ margin: "6px 0 12px" }}>
        Choose a movement and complete 5 reps. Pose checks happen on this device; video is not
        recorded, uploaded, or saved. Camera access is optional.
      </p>
      <div className="row wrap" role="group" aria-label="Choose a movement">
        {MOVEMENTS.map((option) => (
          <button
            key={option.id}
            type="button"
            className="chip"
            aria-pressed={movement === option.id}
            disabled={starting || running}
            onClick={() => {
              setMovement(option.id);
              repsRef.current = 0;
              isDownRef.current = false;
              setReps(0);
              setError(undefined);
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
      <video
        ref={videoRef}
        muted
        playsInline
        aria-label="Live camera preview for workout verification"
        style={{ display: streamRef.current ? "block" : "none", width: "100%", maxHeight: 320, objectFit: "cover", borderRadius: 8 }}
      />
      {starting && <p role="status">Starting the private, on-device check…</p>}
      {running && <p role="status">{MOVEMENTS.find((option) => option.id === movement)?.instruction}</p>}
      {error && <p role="alert" className="error-bar">{error}</p>}
      {!starting && (
        <p role="status" aria-live="polite">
          {reps > 0 ? `${reps} of ${TARGET_REPS} ${movement.replace("-", " ")} detected` : MOVEMENTS.find((option) => option.id === movement)?.instruction}
        </p>
      )}
      <div className="row wrap">
        {!starting && !running && reps < TARGET_REPS && <button className="btn btn-mint" onClick={startCheck}>Use camera</button>}
        <button className="btn btn-soft" onClick={useSelfReport}>Continue without camera</button>
      </div>
    </section>
  );
}
