// src/components/KoaTree.tsx
import { useEffect, useRef } from 'react';

interface KoaTreeProps {
  growth: number;
}

export default function KoaTree({ growth }: KoaTreeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const drawTree = () => {
      const width = canvas.width = canvas.offsetWidth;
      const height = canvas.height = canvas.offsetHeight;

      ctx.clearRect(0, 0, width, height);

      // Trunk
      ctx.beginPath();
      ctx.moveTo(width / 2, height);
      ctx.lineTo(width / 2, height * 0.4);
      ctx.strokeStyle = '#8B4513';
      ctx.lineWidth = 20;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Branches
      for (let i = 0; i < 5; i++) {
        const angle = (i - 2) * 0.3;
        const length = 80 + growth * 2;
        ctx.beginPath();
        ctx.moveTo(width / 2, height * 0.4);
        ctx.lineTo(
          width / 2 + Math.sin(angle) * length,
          height * 0.4 - Math.cos(angle) * length
        );
        ctx.strokeStyle = '#654321';
        ctx.lineWidth = 15;
        ctx.stroke();
      }

      // Leaves (Animated)
      ctx.fillStyle = '#2D6A4F';
      const leafCount = 20 + growth;
      for (let i = 0; i < leafCount; i++) {
        const x = width / 2 + (Math.random() - 0.5) * 200;
        const y = height * 0.3 + (Math.random() - 0.5) * 150;
        const size = 10 + Math.random() * 20 + growth;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    drawTree();
    animationFrameId = requestAnimationFrame(drawTree);

    return () => cancelAnimationFrame(animationFrameId);
  }, [growth]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-[400px] bg-white/50 rounded-2xl overflow-hidden"
    />
  );
}
