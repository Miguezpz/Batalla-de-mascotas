import { PET_SIZE, WORLD, type Vec } from './world';

export interface Sprite {
  img: HTMLImageElement;
  pos: Vec;
  label?: string;
  /** Color del anillo bajo la mascota. */
  ring: string;
}

/**
 * Dibuja el mundo lógico (600×445) escalado al tamaño real del canvas,
 * respetando devicePixelRatio para que se vea nítido en celulares.
 */
export class MapRenderer {
  private ctx: CanvasRenderingContext2D;
  private scale = 1;
  private observer: ResizeObserver;

  constructor(private canvas: HTMLCanvasElement, private background: HTMLImageElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D no disponible');
    this.ctx = ctx;
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
  }

  private resize(): void {
    const dpr = window.devicePixelRatio || 1;
    const cssWidth = this.canvas.clientWidth || WORLD.width;
    this.canvas.width = Math.round(cssWidth * dpr);
    this.canvas.height = Math.round((cssWidth * WORLD.height / WORLD.width) * dpr);
    this.scale = this.canvas.width / WORLD.width;
  }

  draw(sprites: readonly Sprite[]): void {
    const { ctx } = this;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.clearRect(0, 0, WORLD.width, WORLD.height);
    if (this.background.complete) ctx.drawImage(this.background, 0, 0, WORLD.width, WORLD.height);

    for (const s of sprites) {
      const { x, y } = s.pos;
      const r = PET_SIZE / 2;

      // Sombra
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(x + r, y + PET_SIZE - 2, r * 0.8, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cabeza recortada en círculo con anillo de color
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + r, y + r, r, 0, Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.clip();
      if (s.img.complete) ctx.drawImage(s.img, x, y, PET_SIZE, PET_SIZE);
      ctx.restore();
      ctx.lineWidth = 4;
      ctx.strokeStyle = s.ring;
      ctx.beginPath();
      ctx.arc(x + r, y + r, r - 2, 0, Math.PI * 2);
      ctx.stroke();

      if (s.label) {
        ctx.font = '800 14px Nunito, sans-serif';
        ctx.textAlign = 'center';
        const w = ctx.measureText(s.label).width + 12;
        const ly = Math.max(y - 22, 2);
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.roundRect(x + r - w / 2, ly, w, 18, 9);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillText(s.label, x + r, ly + 14);
      }
    }
  }

  dispose(): void {
    this.observer.disconnect();
  }
}
