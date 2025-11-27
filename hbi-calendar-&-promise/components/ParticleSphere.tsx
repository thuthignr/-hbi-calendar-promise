
import React, { useEffect, useRef } from 'react';

const ParticleSphere: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set actual render resolution (higher for sharpness)
    const size = 120; 
    canvas.width = size;
    canvas.height = size;
    
    // Sphere config
    const radius = 40;
    const particleCount = 40;
    const rotationSpeed = 0.02;
    const connectionDistance = 25;

    // Initialize particles on a sphere surface
    const particles: {x: number, y: number, z: number}[] = [];
    for(let i = 0; i < particleCount; i++) {
        // Golden angle for even distribution
        const y = 1 - (i / (particleCount - 1)) * 2;
        const radiusAtY = Math.sqrt(1 - y * y);
        const theta = 2.39996 * i; // Golden angle increment

        particles.push({
            x: Math.cos(theta) * radiusAtY * radius,
            y: y * radius,
            z: Math.sin(theta) * radiusAtY * radius
        });
    }

    let angleX = 0;
    let angleY = 0;

    const animate = () => {
        if (!ctx) return;

        // Clear with Maroon background
        ctx.fillStyle = '#800000'; 
        ctx.fillRect(0, 0, size, size);
        
        angleX += rotationSpeed;
        angleY += rotationSpeed * 0.5;

        // Project 3D points to 2D
        const projected = particles.map(p => {
            // Rotate around Y
            let x1 = p.x * Math.cos(angleY) - p.z * Math.sin(angleY);
            let z1 = p.x * Math.sin(angleY) + p.z * Math.cos(angleY);
            let y1 = p.y;

            // Rotate around X
            let y2 = y1 * Math.cos(angleX) - z1 * Math.sin(angleX);
            let z2 = y1 * Math.sin(angleX) + z1 * Math.cos(angleX);
            let x2 = x1;

            // Perspective projection
            const fov = 150;
            const scale = fov / (fov + z2);
            
            return {
                x: x2 * scale + size / 2,
                y: y2 * scale + size / 2,
                z: z2,
                scale: scale
            };
        });

        // Draw connections (Wireframe lines)
        ctx.strokeStyle = 'rgba(59, 130, 246, 0.4)'; // Blue-500 with opacity
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        for(let i = 0; i < projected.length; i++) {
            for(let j = i + 1; j < projected.length; j++) {
                const dx = projected[i].x - projected[j].x;
                const dy = projected[i].y - projected[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if(dist < connectionDistance) {
                    ctx.moveTo(projected[i].x, projected[i].y);
                    ctx.lineTo(projected[j].x, projected[j].y);
                }
            }
        }
        ctx.stroke();

        // Draw particles
        projected.forEach(p => {
            // Adjust opacity based on depth (z)
            const alpha = (p.scale - 0.5) * 1.5; 
            ctx.fillStyle = `rgba(147, 197, 253, ${Math.max(0.2, Math.min(1, alpha))})`; // Blue-300
            
            ctx.beginPath();
            ctx.arc(p.x, p.y, 1.5 * p.scale, 0, Math.PI * 2);
            ctx.fill();
        });

        requestAnimationFrame(animate);
    };

    const animId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div className="rounded-full overflow-hidden border-2 border-darkbrown shadow-inner w-12 h-12 flex-shrink-0 bg-maroon">
        <canvas 
            ref={canvasRef} 
            className="w-full h-full block"
        />
    </div>
  );
};

export default ParticleSphere;
