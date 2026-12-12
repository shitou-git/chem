import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Lottie, type LottieHandle } from "lottie-react";
import { getLottie, LOTTIE_FRAMES, PHASE_FRAMES } from "@/data/lottieScenes";
import { getScene } from "@/data/inquiryScenes";
import "./InquiryScene.css";

/**
 * 探究式"观察现象"环节的 Lottie 时序动画播放器。
 *
 * Lottie 动画由代码确定性生成（lottieScenes.ts），5 个阶段严格对应
 * 0/30/60/90/120 帧。阶段标签、播放/暂停/重播与 Lottie 时间轴双向联动：
 *  - 点击阶段：pause + seek 到该阶段起始帧
 *  - 播放：从当前位置连续播放，complete 后停在末帧
 *  - 重播：seek(0) 并播放
 *
 * 与旧 InquiryScene 接口保持一致（visual + onPhaseChange），便于替换。
 */
export interface LottieSceneProps {
  visual: string;
  onPhaseChange?: (phase: number) => void;
}

const LABELS = ["待机", "反应中", "反应中", "反应中", "已完成"];

export default function LottieScene({ visual, onPhaseChange }: LottieSceneProps) {
  const animationData = useMemo(() => getLottie(visual), [visual]);
  const scene = useMemo(() => getScene(visual), [visual]);
  const lottieRef = useRef<LottieHandle | null>(null);
  const frameRef = useRef(0);
  const [phase, setPhase] = useState(0);
  const [playing, setPlaying] = useState(false);
  const phaseRef = useRef(0);
  const playingRef = useRef(false);

  const applyPhase = useCallback(
    (n: number) => {
      const next = Math.max(0, Math.min(scene.phases.length - 1, n));
      phaseRef.current = next;
      setPhase(next);
      onPhaseChange?.(next);
    },
    [scene.phases.length, onPhaseChange]
  );

  // 切换场景：重置到第 0 帧并停住
  useEffect(() => {
    setPlaying(false);
    playingRef.current = false;
    phaseRef.current = 0;
    frameRef.current = 0;
    setPhase(0);
    lottieRef.current?.pause();
    lottieRef.current?.seek(0);
    onPhaseChange?.(0);
  }, [visual, onPhaseChange]);

  const handleGoto = (i: number) => {
    lottieRef.current?.pause();
    setPlaying(false);
    playingRef.current = false;
    const frame = Math.min(i * PHASE_FRAMES, LOTTIE_FRAMES - 2);
    frameRef.current = frame;
    lottieRef.current?.seek(frame);
    applyPhase(i);
  };

  const handlePlay = () => {
    if (playingRef.current) {
      lottieRef.current?.pause();
      setPlaying(false);
      playingRef.current = false;
      return;
    }
    // 末帧后再点 -> 从头播放
    if (frameRef.current >= LOTTIE_FRAMES - 3) {
      frameRef.current = 0;
      lottieRef.current?.seek(0);
      applyPhase(0);
    }
    lottieRef.current?.play();
    setPlaying(true);
    playingRef.current = true;
  };

  const handleReplay = () => {
    frameRef.current = 0;
    lottieRef.current?.seek(0);
    lottieRef.current?.play();
    setPlaying(true);
    playingRef.current = true;
    applyPhase(0);
  };

  // 每帧回调：由当前帧推导阶段，保证文字与画面同步（仅在跨阶段时更新 state）
  const handleFrame = useCallback(
    ({ currentFrame }: { currentFrame: number }) => {
      frameRef.current = currentFrame;
      const next = Math.min(
        scene.phases.length - 1,
        Math.floor(currentFrame / PHASE_FRAMES)
      );
      if (next !== phaseRef.current) applyPhase(next);
    },
    [scene.phases.length, applyPhase]
  );

  const handleComplete = useCallback(() => {
    setPlaying(false);
    playingRef.current = false;
    applyPhase(scene.phases.length - 1);
  }, [applyPhase, scene.phases.length]);

  const subscriptions = useMemo(
    () => ({ frame: handleFrame, complete: handleComplete }),
    [handleFrame, handleComplete]
  );

  const current = scene.phases[phase] ?? scene.phases[0];
  const liveLabel = playing
    ? "反应中"
    : phase === scene.phases.length - 1
    ? "已完成"
    : LABELS[phase];

  return (
    <div className="w-full overflow-hidden rounded-lg border border-slate-700/60 bg-[#0a0e17]">
      <div className="iq-scene" data-phase={phase}>
        <span className="iq-cap">{scene.cap}</span>
        <span className="iq-live"><i />{liveLabel}</span>
        <Lottie
          lottieRef={lottieRef}
          src={animationData}
          autoplay={false}
          loop={false}
          subscriptions={subscriptions}
          style={{ width: "100%", height: "100%" }}
        />
      </div>
      <div className="iq-ctrl">
        <div className="iq-phases">
          {scene.phases.map((p, i) => (
            <button
              key={i}
              type="button"
              className={`iq-ph ${i === phase ? "iq-on" : ""} ${i < phase ? "iq-done" : ""}`}
              onClick={() => handleGoto(i)}
              aria-label={`查看阶段 ${i + 1}：${p.label}`}
              aria-current={i === phase ? "step" : undefined}
            >
              <span className="iq-bar" />
              <span className="iq-lb">{p.label}</span>
            </button>
          ))}
        </div>
        <div className="iq-desc" aria-live="polite">
          <i key={phase} dangerouslySetInnerHTML={{ __html: current.desc }} />
        </div>
        <div className="iq-row">
          <button type="button" className="iq-btn iq-play" onClick={handlePlay}>
            {playing
              ? "■ 停止"
              : phase >= scene.phases.length - 1
              ? "▶ 重新播放"
              : "▶ 播放实验"}
          </button>
          <button type="button" className="iq-btn iq-replay" onClick={handleReplay}>
            ↺ 重播
          </button>
        </div>
      </div>
    </div>
  );
}
