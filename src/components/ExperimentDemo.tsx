import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DemoDef } from "@/data/experimentDemos";
import "./ExperimentDemo.css";

/**
 * 初中方程式实验演示播放器。
 *
 * 5 个操作步骤，自动播放 3 秒 / 步；点右侧步骤可跳到该步（暂停自动播放）。
 * 舞台动画由 ExperimentDemo.css 按状态类驱动，SVG 由 experimentScenes 生成。
 */
const STEP_MS = 3000;
const NUM = ["①", "②", "③", "④", "⑤", "⑥"];

interface ExperimentDemoProps {
  demo: DemoDef;
  /** 步骤变化（0 = 待机） */
  onStepChange?: (step: number) => void;
}

export default function ExperimentDemo({ demo, onStepChange }: ExperimentDemoProps) {
  const svg = useMemo(() => demo.svg(), [demo]);
  const total = demo.stages.length;

  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clear = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    clear();
    setPlaying(false);
  }, [clear]);

  const start = useCallback(() => {
    clear();
    setPlaying(true);
    timerRef.current = setInterval(() => {
      setStep((prev) => (prev >= total ? prev : prev + 1));
    }, STEP_MS);
  }, [clear, total]);

  // 到末步自动停
  useEffect(() => {
    if (step >= total && playing) {
      clear();
      setPlaying(false);
    }
  }, [step, total, playing, clear]);

  useEffect(() => {
    onStepChange?.(step);
  }, [step, onStepChange]);

  // 切换实验：重置
  useEffect(() => {
    clear();
    setStep(0);
    setPlaying(false);
    return clear;
  }, [demo.key, clear]);

  const handlePlay = () => {
    if (playing) {
      stop();
      return;
    }
    if (step >= total) {
      setStep(1);
    } else if (step === 0) {
      setStep(1);
    }
    start();
  };

  const handleReset = () => {
    stop();
    setStep(0);
  };

  const goto = (i: number) => {
    stop();
    setStep(i);
  };

  const states = step > 0 ? demo.stages[step - 1].states : [];
  const hint = step > 0 ? demo.stages[step - 1] : null;

  return (
    <div className="ed-root">
      <div className="ed-board">
        <section className="ed-stage">
          <div className="ed-stage-top">
            <span className="ed-chip">实验装置示意（操作过程）</span>
            <span className="ed-chip warm">{step === 0 ? "待机" : `第 ${step} / ${total} 步`}</span>
          </div>

          <div
            className={`ed-viewer ${states.join(" ")}`}
            data-scene={demo.key}
            dangerouslySetInnerHTML={{ __html: svg }}
          />

          <div className="flex flex-wrap gap-x-3 gap-y-1 px-1 pt-2 text-[10.5px] text-darkroom-500">
            {demo.legend.map((l) => (
              <span key={l.t} className="inline-flex items-center gap-1.5">
                <i className="inline-block h-2 w-2 rounded-full" style={{ background: l.c }} />
                {l.t}
              </span>
            ))}
          </div>

          <div className="ed-hint" aria-live="polite">
            <b>{step === 0 ? "◎" : NUM[step - 1] ?? step}</b>
            <span>
              {hint ? (
                <>
                  <span className="font-semibold text-darkroom-100">{hint.label}：</span>
                  {hint.hint}
                </>
              ) : (
                "装置已就位。点「开始演示」按步骤播放，或直接点右侧任一步查看。"
              )}
            </span>
          </div>

          <div className="ed-ctrl">
            <button type="button" className="ed-primary" onClick={handlePlay}>
              {playing ? "■ 暂停" : step >= total ? "▶ 再看一遍" : step === 0 ? "▶ 开始演示" : "▶ 继续演示"}
            </button>
            <button type="button" onClick={handleReset}>
              ↺ 重置
            </button>
            <span className="ed-progress">{step === 0 ? "待机" : `${step} / ${total}`}</span>
          </div>
        </section>

        <aside className="ed-steps">
          <h4 className="ed-steps-title">分步操作</h4>
          <ol>
            {demo.stages.map((s, i) => {
              const n = i + 1;
              return (
                <li
                  key={s.label}
                  className={n === step ? "active" : n < step ? "done" : ""}
                  onClick={() => goto(n)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      goto(n);
                    }
                  }}
                >
                  <span className="n">{n < step ? "✓" : n}</span>
                  <span className="t">{s.label}</span>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </div>
  );
}
