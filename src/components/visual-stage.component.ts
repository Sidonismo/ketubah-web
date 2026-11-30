import {
  Component,
  DestroyRef,
  ElementRef,
  Input,
  NgZone,
  afterNextRender,
  inject,
  viewChild,
} from '@angular/core';

@Component({
  selector: 'app-visual-stage',
  standalone: true,
  template: `
    <section #stageEl class="visual-stage">
      <div class="aura-layer"></div>
      <div class="content-layer">
        <h1>{{ title }}</h1>
        <ng-content />
      </div>
    </section>
  `,
  styles: `
    .visual-stage {
      --mx: 0.5;
      --my: 0.5;
      --scroll: 0;

      position: relative;
      overflow: hidden;
      min-height: 320px;
      border-radius: 16px;
      background: #141218;
      color: #f7f4eb;
      padding: 2rem;
      contain: layout style paint;
    }

    .aura-layer {
      position: absolute;
      inset: -20%;
      pointer-events: none;
      background: radial-gradient(
        circle at calc(var(--mx) * 100%) calc(var(--my) * 100%),
        rgba(218, 178, 92, 0.42),
        rgba(120, 62, 95, 0.18) 45%,
        transparent 70%
      );
      transform: translate3d(
        calc((var(--mx) - 0.5) * -36px),
        calc((var(--my) - 0.5) * -36px + var(--scroll) * -40px),
        0
      ) scale(calc(1 + var(--scroll) * 0.08));
      will-change: transform;
    }

    .content-layer {
      position: relative;
      z-index: 1;
      transform: translate3d(0, calc(var(--scroll) * -14px), 0);
    }

    @media (prefers-reduced-motion: reduce) {
      .aura-layer,
      .content-layer {
        transform: none !important;
        will-change: auto;
      }
    }
  `,
})
export class VisualStageComponent {
  @Input() title = 'Ketubah.cz';

  private readonly stageRef = viewChild<ElementRef<HTMLElement>>('stageEl');
  private readonly ngZone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const el = this.stageRef()?.nativeElement;
      if (!el) return;

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        return;
      }

      const cleanup = this.ngZone.runOutsideAngular(() => this.attachMotionLoop(el));
      this.destroyRef.onDestroy(cleanup);
    });
  }

  private attachMotionLoop(stageEl: HTMLElement): () => void {
    let targetX = 0.5;
    let targetY = 0.5;
    let targetScroll = 0;

    let currentX = 0.5;
    let currentY = 0.5;
    let currentScroll = 0;

    let isInView = false;
    let rafId: number | null = null;

    const updateScrollTarget = () => {
      const rect = stageEl.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const progress = (vh - rect.top) / (vh + rect.height);
      targetScroll = Math.max(0, Math.min(1, progress));
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = stageEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      targetX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      targetY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      scheduleTick();
    };

    const onPointerLeave = () => {
      targetX = 0.5;
      targetY = 0.5;
      scheduleTick();
    };

    const tick = () => {
      rafId = null;
      if (!isInView || document.hidden) return;

      const ease = 0.12;
      currentX += (targetX - currentX) * ease;
      currentY += (targetY - currentY) * ease;
      currentScroll += (targetScroll - currentScroll) * ease;

      stageEl.style.setProperty('--mx', currentX.toFixed(4));
      stageEl.style.setProperty('--my', currentY.toFixed(4));
      stageEl.style.setProperty('--scroll', currentScroll.toFixed(4));

      const settled =
        Math.abs(targetX - currentX) < 0.0005 &&
        Math.abs(targetY - currentY) < 0.0005 &&
        Math.abs(targetScroll - currentScroll) < 0.0005;

      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const scheduleTick = () => {
      if (rafId === null && isInView && !document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      if (!isInView) return;
      updateScrollTarget();
      scheduleTick();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (isInView) {
        updateScrollTarget();
        scheduleTick();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isInView = Boolean(entry && entry.isIntersecting);

        if (isInView) {
          updateScrollTarget();
          scheduleTick();
        } else if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      },
      { threshold: 0.01 }
    );

    observer.observe(stageEl);
    stageEl.addEventListener('pointermove', onPointerMove, { passive: true });
    stageEl.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      observer.disconnect();
      stageEl.removeEventListener('pointermove', onPointerMove);
      stageEl.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }
}
