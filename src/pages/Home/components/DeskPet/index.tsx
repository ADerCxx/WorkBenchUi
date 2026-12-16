import {
  useEffect,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
} from 'react';
import styles from './index.less';

const SHEET = `${import.meta.env.BASE_URL}desk-pet/xiaozhi-sheet.png`;

/**
 * 首页右下角桌宠「小栀」。
 * 画面来自「桌宠小栀.html」的 6 帧透明精灵（576×96，每帧 96×96），按整数倍放大。
 * 待机硬切眨眼、抖耳、甩尾和开心；点击时弹跳并冒火花。
 */
function DeskPet() {
  const petRef = useRef<HTMLButtonElement>(null);
  const frameRef = useRef(0);
  const [poking, setPoking] = useState(false);
  const [burst, setBurst] = useState(0);
  const [sparksOn, setSparksOn] = useState(false);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  useEffect(() => {
    if (burst === 0) {
      return undefined;
    }
    const timer = window.setTimeout(() => setSparksOn(false), 600);
    return () => window.clearTimeout(timer);
  }, [burst]);

  /**
   * 点一下重播弹跳，并在头顶撒三颗火花。减少动效时保持静止帧。
   */
  function poke() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    setBurst((current) => current + 1);
    setSparksOn(true);
    setPoking(false);
    cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => setPoking(true));
  }

  /**
   * 弹跳只播一次。结束后摘掉 poke，下一次点击才能重新开始。
   */
  function onPokeEnd(event: AnimationEvent<HTMLButtonElement>) {
    if (!event.animationName.includes('poke')) {
      return;
    }
    setPoking(false);
  }

  return (
    <div className={styles.anchor}>
      <button
        ref={petRef}
        type="button"
        className={poking ? `${styles.pet} ${styles.poke}` : styles.pet}
        style={{ backgroundImage: `url(${SHEET})` }}
        aria-label="桌宠小栀"
        onClick={poke}
        onAnimationEnd={onPokeEnd}
      />
      {sparksOn
        ? [0, 1, 2].map((index) => (
            <span
              key={`${burst}-${index}`}
              className={styles.spark}
              style={sparkStyle(index)}
            />
          ))
        : null}
    </div>
  );
}

/**
 * 火花从脑袋附近散开。位移按源像素的整数倍，和精灵缩放一致。
 */
function sparkStyle(index: number): CSSProperties {
  const offset = index - 1;
  return {
    left: `calc(50% + ${offset * 9} * var(--pixel))`,
    top: '22%',
    ['--dx' as string]: `calc(${offset * 4} * var(--pixel))`,
  };
}

export default DeskPet;
