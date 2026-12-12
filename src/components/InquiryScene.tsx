import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getScene, sceneSvg } from "@/data/inquiryScenes";
import "./InquiryScene.css";

/**
 * 探究式"观察现象"环节的写实时序动画播放器。
 *
 * 每个场景按真实实验顺序分 5 步（准备→操作→现象→结论），
 * 自动播放或点击阶段标签切换；沉淀堆积、滴管挤压、火焰分层、气泡摇摆等
 * 写实细节在 InquiryScene.css 中按 data-phase 驱动。
 *
 * 对外接口保持兼容：visual（场景 key）必填，可选 onPhaseChange。
 */
export interface InquirySceneProps {
  visual: string;
  /** 当前阶段变化回调（0-4），父层可据此联动说明文字 */
  onPhaseChange?: (phase: number) => void;
}

const PLAY_INTERVAL = 1700;
const LABELS = ["待机", "反应中", "反应中", "反应中", "已完成"];

export default function InquiryScene({ visual, onPhaseChange }: InquirySceneProps) {
  const scene = useMemo(() => getScene(visual), [visual]);
  const svg = useMemo(() => sceneSvg(scene), [scene]);
  const [phase, setPhase] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPlaying(false);
  }, []);

  const goto = useCallback(
    (n: number) => {
      const next = Math.max(0, Math.min(scene.phases.length - 1, n));
      setPhase(next);
      onPhaseChange?.(next);
    },
    [scene.phases.length, onPhaseChange]
  );

  // 自动推进：从当前阶段往后走，末步停止
  const play = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setPlaying(true);
    timerRef.current = setInterval(() => {
      setPhase((prev) => {
        if (prev >= scene.phases.length - 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          timerRef.current = null;
          setPlaying(false);
          return prev;
        }
        const next = prev + 1;
        onPhaseChange?.(next);
        return next;
      });
    }, PLAY_INTERVAL);
  }, [scene.phases.length, onPhaseChange]);

  const handlePlay = () => {
    if (timerRef.current) {
      stop();
    } else {
      // 播放完（停在末步）后再点，从头重播
      if (phase >= scene.phases.length - 1) {
        setPhase(0);
        onPhaseChange?.(0);
      }
      play();
    }
  };

  const handleReplay = () => {
    stop();
    setPhase(0);
    onPhaseChange?.(0);
  };

  // 切换场景 / 卸载时清理定时器并重置
  useEffect(() => {
    stop();
    setPhase(0);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [visual, stop]);

  const current = scene.phases[phase] ?? scene.phases[0];
  const liveLabel = playing ? "反应中" : phase === scene.phases.length - 1 ? "已完成" : LABELS[phase];

  return (
    <div className="w-full overflow-hidden rounded-lg border border-slate-700/60 bg-[#0a0e17]">
      <div className="iq-scene" data-phase={phase}>
        <span className="iq-cap">{scene.cap}</span>
        <span className="iq-live"><i />{liveLabel}</span>
        <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
      <div className="iq-ctrl">
        <div className="iq-phases">
          {scene.phases.map((p, i) => (
            <button
              key={i}
              type="button"
              className={`iq-ph ${i === phase ? "iq-on" : ""} ${i < phase ? "iq-done" : ""}`}
              onClick={() => { stop(); goto(i); }}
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
            {playing ? "■ 停止" : phase >= scene.phases.length - 1 ? "▶ 重新播放" : "▶ 播放实验"}
          </button>
          <button type="button" className="iq-btn iq-replay" onClick={handleReplay}>↺ 重播</button>
        </div>
      </div>
    </div>
  );
}
