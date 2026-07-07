import React, { useRef, useEffect } from 'react';

const IntersectionCanvas = ({ ssotState }) => {
  const canvasRef = useRef(null);
  const stateRef = useRef(ssotState);
  
  // Track active vehicles dynamically
  const carsRef = useRef([]);
  // Track previous IR states to detect rising edges (new car)
  const irStatesRef = useRef({});

  // Keep ref synced with latest state
  useEffect(() => {
    stateRef.current = ssotState;
  }, [ssotState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let frame = 0;

    // Thonik Brutalist Color Palette
    const C = {
      bg: '#ffffff', road: '#f3f4f6', roadLine: '#000000', marking: '#000000',
      intersect: '#e5e7eb', building: '#ffffff', buildBdr: '#000000',
      windowLit: '#000000', window: '#e5e7eb', text: '#000000',
      green: '#22c55e', red: '#ef4444', blue: '#3b82f6', accent: '#ff3b00',
      sensorBg: '#ffffff', sensorBorder: '#000000'
    };

    // Force explicit hi-res dimensions
    canvas.width = 800;
    canvas.height = 800;

    const W = canvas.width;
    const H = canvas.height;
    const RW = 100; 
    const CX = W / 2;
    const CY = H / 2;

    const drawBackground = () => {
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = C.roadLine;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, W - 8, H - 8);
    };

    const drawRoads = () => {
      const isEmergency = stateRef.current?.intent === 'EMERGENCY';
      
      ctx.fillStyle = C.road;
      ctx.fillRect(0, CY - RW/2, W, RW);
      ctx.fillRect(CX - RW/2, 0, RW, H);

      const dominated = stateRef.current?.algorithm_metrics?.dominated || [];
      const skyline = stateRef.current?.algorithm_metrics?.skyline || [];
      const bestRoad = stateRef.current?.algorithm_metrics?.best_road;
      
      // Highlight UCB Selected Road (Green)
      ctx.fillStyle = 'rgba(34, 197, 94, 0.3)';
      if (bestRoad === 'North' && !isEmergency) ctx.fillRect(CX - RW/2, 0, RW, CY - RW/2);
      if (bestRoad === 'South' && !isEmergency) ctx.fillRect(CX - RW/2, CY + RW/2, RW, H - (CY + RW/2));
      if (bestRoad === 'East' && !isEmergency) ctx.fillRect(CX + RW/2, CY - RW/2, W - (CX + RW/2), RW);
      if (bestRoad === 'West' && !isEmergency) ctx.fillRect(0, CY - RW/2, CX - RW/2, RW);
      
      // Gray out dominated
      ctx.fillStyle = 'rgba(107, 114, 128, 0.4)'; 
      if (dominated.includes('North')) ctx.fillRect(CX - RW/2, 0, RW, CY - RW/2);
      if (dominated.includes('South')) ctx.fillRect(CX - RW/2, CY + RW/2, RW, H - (CY + RW/2));
      if (dominated.includes('East')) ctx.fillRect(CX + RW/2, CY - RW/2, W - (CX + RW/2), RW);
      if (dominated.includes('West')) ctx.fillRect(0, CY - RW/2, CX - RW/2, RW);
      
      // Highlight Skyline roads
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.6)'; 
      ctx.lineWidth = 10;
      if (skyline.includes('North')) ctx.strokeRect(CX - RW/2 + 5, 5, RW - 10, CY - RW/2 - 10);
      if (skyline.includes('South')) ctx.strokeRect(CX - RW/2 + 5, CY + RW/2 + 5, RW - 10, H - (CY + RW/2) - 10);
      if (skyline.includes('East')) ctx.strokeRect(CX + RW/2 + 5, CY - RW/2 + 5, W - (CX + RW/2) - 10, RW - 10);
      if (skyline.includes('West')) ctx.strokeRect(5, CY - RW/2 + 5, CX - RW/2 - 10, RW - 10);

      ctx.strokeStyle = C.roadLine;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, CY-RW/2); ctx.lineTo(CX-RW/2, CY-RW/2);
      ctx.moveTo(CX+RW/2, CY-RW/2); ctx.lineTo(W, CY-RW/2);
      ctx.moveTo(0, CY+RW/2); ctx.lineTo(CX-RW/2, CY+RW/2);
      ctx.moveTo(CX+RW/2, CY+RW/2); ctx.lineTo(W, CY+RW/2);
      
      ctx.moveTo(CX-RW/2, 0); ctx.lineTo(CX-RW/2, CY-RW/2);
      ctx.moveTo(CX+RW/2, 0); ctx.lineTo(CX+RW/2, CY-RW/2);
      ctx.moveTo(CX-RW/2, CY+RW/2); ctx.lineTo(CX-RW/2, H);
      ctx.moveTo(CX+RW/2, CY+RW/2); ctx.lineTo(CX+RW/2, H);
      ctx.stroke();

      const isJam = stateRef.current?.intent === 'CONGESTION';
      
      ctx.setLineDash([20, 20]);
      ctx.lineWidth = 6;
      ctx.beginPath();
      
      ctx.strokeStyle = isEmergency ? C.red : (isJam ? C.green : C.marking);
      ctx.moveTo(0, CY); ctx.lineTo(CX-RW/2-10, CY);
      ctx.moveTo(CX+RW/2+10, CY); ctx.lineTo(W, CY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw A* Emergency Path (North-South Priority Route)
      if (isEmergency) {
        ctx.beginPath();
        ctx.setLineDash([15, 15]);
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.8)'; // pulsing red
        ctx.lineWidth = 8;
        
        // Path from North down to South
        ctx.moveTo(CX + 25, 0); 
        ctx.lineTo(CX + 25, H);
        
        ctx.stroke();
        ctx.setLineDash([]);
        
        // Animated glowing dot for ambulance
        const ambulanceY = (Date.now() / 10) % H;
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(CX + 25, ambulanceY, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      ctx.beginPath();
      ctx.strokeStyle = isEmergency ? C.green : (isJam ? C.red : C.marking);
      ctx.moveTo(CX, 0); ctx.lineTo(CX, CY-RW/2-10);
      ctx.moveTo(CX, CY+RW/2+10); ctx.lineTo(CX, H);
      ctx.stroke();
      
      ctx.setLineDash([]);
      
      ctx.fillStyle = C.intersect;
      ctx.fillRect(CX-RW/2, CY-RW/2, RW, RW);
      ctx.strokeRect(CX-RW/2, CY-RW/2, RW, RW);
      
      ctx.fillStyle = '#fff';
      ctx.fillRect(CX-RW/2-10, CY+2, 10, RW/2-4); 
      ctx.fillRect(CX+RW/2, CY-RW/2+2, 10, RW/2-4); 
      ctx.fillRect(CX-RW/2+2, CY-RW/2-10, RW/2-4, 10); 
      ctx.fillRect(CX+2, CY+RW/2, RW/2-4, 10); 
    };

    const drawBuildings = () => {
      const quads = [
        { x:20,  y:20,  w:CX-RW/2-40, h:CY-RW/2-40, label: 'NORTH-WEST', isHospital: false },
        { x:CX+RW/2+20, y:20,  w:CX-RW/2-40, h:CY-RW/2-40, label: 'HOSPITAL', isHospital: true }, 
        { x:20,  y:CY+RW/2+20, w:CX-RW/2-40, h:CY-RW/2-40, label: 'SOUTH-WEST', isHospital: false },
        { x:CX+RW/2+20, y:CY+RW/2+20, w:CX-RW/2-40, h:CY-RW/2-40, label: 'SOUTH-EAST', isHospital: false },
      ];

      quads.forEach((q, qi) => {
        if (q.isHospital) {
          ctx.fillStyle = C.building;
          ctx.fillRect(q.x, q.y, q.w, q.h);
          ctx.strokeStyle = C.buildBdr;
          ctx.lineWidth = 4;
          ctx.strokeRect(q.x, q.y, q.w, q.h);

          ctx.fillStyle = C.red;
          const hcx = q.x + q.w/2;
          const hcy = q.y + q.h/2 - 20;
          ctx.fillRect(hcx - 10, hcy - 30, 20, 60);
          ctx.fillRect(hcx - 30, hcy - 10, 60, 20);
          
          ctx.font = 'bold 36px sans-serif';
          ctx.fillStyle = C.text;
          ctx.textAlign = 'center';
          ctx.fillText('HOSPITAL', hcx, hcy + 55);
        } else {
          ctx.fillStyle = '#bbf7d0'; 
          ctx.fillRect(q.x, q.y, q.w, q.h);
          ctx.strokeStyle = '#22c55e';
          ctx.lineWidth = 2;
          ctx.strokeRect(q.x, q.y, q.w, q.h);

          // We draw 6 houses instead of 4 because of the wide aspect ratio
          const houses = [
            { hx: q.x + q.w*0.2, hy: q.y + q.h*0.3 },
            { hx: q.x + q.w*0.5, hy: q.y + q.h*0.3 },
            { hx: q.x + q.w*0.8, hy: q.y + q.h*0.3 },
            { hx: q.x + q.w*0.2, hy: q.y + q.h*0.7 },
            { hx: q.x + q.w*0.5, hy: q.y + q.h*0.7 },
            { hx: q.x + q.w*0.8, hy: q.y + q.h*0.7 },
          ];

          houses.forEach((h, hi) => {
            const hw = 100; 
            const hh = 80; 
            const roofH = 50; 
            
            ctx.save();
            ctx.translate(h.hx, h.hy);
            
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(-hw/2, -hh/2, hw, hh);
            ctx.strokeStyle = '#854d0e';
            ctx.strokeRect(-hw/2, -hh/2, hw, hh);
            
            ctx.beginPath();
            ctx.moveTo(-hw/2 - 10, -hh/2);
            ctx.lineTo(0, -hh/2 - roofH);
            ctx.lineTo(hw/2 + 10, -hh/2);
            ctx.closePath();
            ctx.fillStyle = '#ef4444'; 
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#8b5cf6';
            ctx.fillRect(-15, hh/2 - 25, 30, 25);

            const lit = (frame + qi*4 + hi) % 40 > 20;
            ctx.fillStyle = lit ? '#fde047' : '#1e3a8a';
            ctx.fillRect(-30, -10, 15, 15);
            ctx.fillRect(15, -10, 15, 15);

            ctx.restore();
          });

          ctx.font = 'bold 24px sans-serif';
          ctx.fillStyle = '#000';
          ctx.textAlign = 'center';
          ctx.fillText(q.label, q.x + q.w/2, q.y + q.h - 20);
        }
      });
    };

    const drawTrafficLights = () => {
      const state = stateRef.current;
      const intent = state?.intent || 'INITIAL';
      const phase = state?.phase || 'INITIAL';
      
      const isEmergency = intent === 'EMERGENCY';
      const isInitial = intent === 'INITIAL';
      const isPhaseA = phase === 'A';
      
      const tls = [
        { x: CX-RW/2-24, y: CY-RW/2-24, isA: true, label: 'LED1 NW' },
        { x: CX+RW/2+24, y: CY-RW/2-24, isA: false, label: 'LED2 NE' },
        { x: CX-RW/2-24, y: CY+RW/2+24, isA: false, label: 'LED3 SW' },
        { x: CX+RW/2+24, y: CY+RW/2+24, isA: true, label: 'LED4 SE' },
      ];

      tls.forEach(tl => {
        ctx.fillStyle = '#000';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 4;
        ctx.fillRect(tl.x-12, tl.y-24, 24, 48);
        ctx.strokeRect(tl.x-12, tl.y-24, 24, 48);

        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(tl.label, tl.x, tl.y - 32);

        if (isInitial) {
          ctx.fillStyle = '#333';
          ctx.beginPath(); ctx.arc(tl.x, tl.y-10, 8, 0, Math.PI*2); ctx.fill();
          ctx.fillStyle = C.blue;
          ctx.beginPath(); ctx.arc(tl.x, tl.y+10, 8, 0, Math.PI*2); ctx.fill();
        } else {
          // Blinking emergency lights for Ambulance (Phase A)
          const isBlinking = isEmergency && tl.isA;
          const blinkState = frame % 20 < 10; 
          
          if (isBlinking) {
            ctx.fillStyle = blinkState ? C.red : '#333';
            ctx.beginPath(); ctx.arc(tl.x, tl.y-10, 8, 0, Math.PI*2); ctx.fill();
            
            ctx.fillStyle = !blinkState ? C.blue : '#333';
            ctx.beginPath(); ctx.arc(tl.x, tl.y+10, 8, 0, Math.PI*2); ctx.fill();
          } else {
            const isGreen = isEmergency ? tl.isA : (isPhaseA ? tl.isA : !tl.isA);
            
            ctx.fillStyle = !isGreen ? C.red : '#333';
            ctx.beginPath(); ctx.arc(tl.x, tl.y-10, 8, 0, Math.PI*2); ctx.fill();

            const isDemo = intent === 'DEMO';
            ctx.fillStyle = isDemo ? '#3b82f6' : (isGreen ? C.green : '#333');
            ctx.beginPath(); ctx.arc(tl.x, tl.y+10, 8, 0, Math.PI*2); ctx.fill();
          }
        }
      });
    };

    const drawServos = () => {
      const state = stateRef.current;
      const intent = state?.intent || 'INITIAL';
      const isClosed = intent === 'EMERGENCY';

      const drawGate = (x, y, isWest) => {
        ctx.save();
        ctx.translate(x, y);
        
        ctx.fillStyle = '#000';
        ctx.fillRect(-10, -10, 20, 20);
        
        ctx.fillStyle = '#000';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText('SERVO', 0, -15);
        
        const angle = isClosed ? -Math.PI/2 : 0;
        ctx.rotate(angle);
        
        ctx.fillStyle = C.accent;
        ctx.fillRect(0, -6, isWest ? RW/2 + 20 : -RW/2 - 20, 12);
        
        ctx.fillStyle = '#fff';
        const length = RW/2 + 20;
        for (let i = 10; i < length; i += 20) {
          ctx.fillRect(isWest ? i : -i - 10, -6, 10, 12);
        }
        
        ctx.restore();
      };

      // Move servos completely midway along the massive roads!
      drawGate(CX - W/4, CY + RW/2, true);
      drawGate(CX + W/4, CY - RW/2, false);
    };

    const drawSensors = () => {
      const state = stateRef.current;
      const edges = state?.graph?.edges || [];
      const getTelemetry = (sourceNode) => {
        const edge = edges.find(e => e.source === sourceNode && e.target === 5);
        return { 
           queue: edge?.queue_length || 0, 
           presence: edge?.has_presence || false,
           carCount: edge?.car_count || 0
        };
      };

      // SPLIT SENSOR LAYOUT: IR at very edges, US at intersection
      const sensors = [
        { x:CX-25, y:30, label:'IR1', type:'ir', t: getTelemetry(2) },
        { x:CX+25, y:CY-RW/2-40, label:'US1', type:'us', t: getTelemetry(2) },
        
        { x:35, y:CY+25, label:'IR2', type:'ir', t: getTelemetry(4) },
        { x:CX-RW/2-40, y:CY+25, label:'US2', type:'us', t: getTelemetry(4) },
        
        { x:CX-25, y:H-30, label:'IR3', type:'ir', t: getTelemetry(8) },
        { x:CX+25, y:CY+RW/2+40, label:'US3', type:'us', t: getTelemetry(8) },
        
        { x:W-35, y:CY-25, label:'IR4', type:'ir', t: getTelemetry(6) },
        { x:CX+RW/2+40, y:CY-25, label:'US4', type:'us', t: getTelemetry(6) },
      ];

      sensors.forEach(s => {
        const isAlert = s.type === 'ir' ? s.t.presence : s.t.queue > 100;
        ctx.lineWidth = 4;
        
        ctx.fillStyle = isAlert ? C.accent : C.sensorBg;
        ctx.strokeStyle = C.sensorBorder;
        ctx.fillRect(s.x-24, s.y-16, 48, 32);
        ctx.strokeRect(s.x-24, s.y-16, 48, 32);
        
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = isAlert ? C.bg : C.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        if (s.type === 'ir') {
          ctx.fillText(isAlert ? 'ON' : s.label, s.x, s.y - 8);
          ctx.font = 'bold 12px sans-serif';
          ctx.fillStyle = isAlert ? C.bg : C.text;
          ctx.fillText(`Cars: ${Math.floor(s.t.carCount)}`, s.x, s.y + 8);
        } else {
          // ALWAYS display the exact distance
          ctx.fillText(`${s.t.queue.toFixed(0)}cm`, s.x, s.y);
        }
      });
    };

    const manageAndDrawCars = () => {
      const state = stateRef.current;
      const edges = state?.graph?.edges || [];
      const intent = state?.intent || 'INITIAL';
      const phase = state?.phase || 'INITIAL';
      
      const isEmergency = intent === 'EMERGENCY';
      const isInitial = intent === 'INITIAL';
      const isPhaseA = phase === 'A';
      
      const getTelemetry = (sourceNode) => {
        const edge = edges.find(e => e.source === sourceNode && e.target === 5);
        return { 
           queue: edge?.queue_length || 400, 
           presence: edge?.has_presence || false,
           carCount: edge?.car_count || 0
        };
      };

      const stopDist = 15; // Distance from intersection edge

      const nodes = [
        { id: 2, name: 'North', rx: CX+25, ry: 80, dir: 'down', isA: true, stopLine: CY-RW/2-stopDist, edgeLine: 80 },
        { id: 4, name: 'West',  rx: 80, ry: CY-25, dir: 'right', isA: false, stopLine: CX-RW/2-stopDist, edgeLine: 80 },
        { id: 8, name: 'South', rx: CX-25, ry: H-80, dir: 'up',   isA: true, stopLine: CY+RW/2+stopDist, edgeLine: H-80 },
        { id: 6, name: 'East',  rx: W-80, ry: CY+25, dir: 'left', isA: false, stopLine: CX+RW/2+stopDist, edgeLine: W-80 }
      ];

      // 1. Spawning Logic (Spawns at edge when IR is triggered)
      nodes.forEach(n => {
        const t = getTelemetry(n.id);
        const lastPresence = irStatesRef.current[n.id] || false;
        
        if (t.presence) {
          // Allow spawning multiple cars with a small cooldown (every 45 frames ~ 0.75s)
          if (!lastPresence || frame % 45 === 0) {
            carsRef.current.push({
              id: Math.random(),
              nodeId: n.id,
              dir: n.dir,
              isAmbulance: isEmergency && n.isA,
              status: 'following_us',
              x: n.rx,
              y: n.ry,
              speed: 3 + Math.random() * 2 // Set speed for this car
            });
          }
        }
        
        irStatesRef.current[n.id] = t.presence;
      });

      // 2. Update and Draw Logic
      carsRef.current = carsRef.current.filter(car => {
        const n = nodes.find(nx => nx.id === car.nodeId);
        const t = getTelemetry(car.nodeId);
        
        const isGreen = isEmergency ? n.isA : (isPhaseA ? n.isA : !n.isA);

        if (car.status === 'following_us') {
          // Map ultrasonic distance 35 to 4 across the entire physical gap
          const q = Math.max(4, Math.min(35, t.queue));
          const progress = 1 - ((q - 4) / 31); // 0 = at edge (35cm), 1 = at stop line (4cm)
          
          let targetX = car.x;
          let targetY = car.y;
          
          // Find index of this car in its lane to calculate queue offset
          const sameLaneCars = carsRef.current.filter(c => c.nodeId === car.nodeId && c.status !== 'driving_through');
          const queueIndex = sameLaneCars.indexOf(car);
          const offset = queueIndex * 50; // 50px physical spacing between cars

          if (car.dir === 'down')  { let ty = n.edgeLine + (n.stopLine - n.edgeLine) * progress; targetY = ty - offset; if (targetY < n.edgeLine) targetY = n.edgeLine; }
          if (car.dir === 'up')    { let ty = n.edgeLine - (n.edgeLine - n.stopLine) * progress; targetY = ty + offset; if (targetY > n.edgeLine) targetY = n.edgeLine; }
          if (car.dir === 'right') { let tx = n.edgeLine + (n.stopLine - n.edgeLine) * progress; targetX = tx - offset; if (targetX < n.edgeLine) targetX = n.edgeLine; }
          if (car.dir === 'left')  { let tx = n.edgeLine - (n.edgeLine - n.stopLine) * progress; targetX = tx + offset; if (targetX > n.edgeLine) targetX = n.edgeLine; }

          // Mirror hand perfectly without sliding
          car.x = targetX;
          car.y = targetY;

          // Handoff to traffic light logic! Only the FIRST car in the queue can handoff.
          if (q <= 5 && queueIndex === 0) {
            car.status = 'waiting_at_light';
          }
        } 
        
        if (car.status === 'waiting_at_light') {
          if (car.dir === 'down') car.y = n.stopLine;
          if (car.dir === 'up') car.y = n.stopLine;
          if (car.dir === 'right') car.x = n.stopLine;
          if (car.dir === 'left') car.x = n.stopLine;

          if (isGreen) {
            car.status = 'driving_through';
          }
        } 
        
        if (car.status === 'driving_through') {
          const speed = 15;
          if (car.dir === 'down')  car.y += speed;
          if (car.dir === 'up')    car.y -= speed;
          if (car.dir === 'right') car.x += speed;
          if (car.dir === 'left')  car.x -= speed;
        }

        if (car.x < -100 || car.x > W + 100 || car.y < -100 || car.y > H + 100) {
          return false;
        }

        ctx.save();
        ctx.translate(car.x, car.y);
        
        if (car.dir === 'right') ctx.rotate(Math.PI/2);
        if (car.dir === 'left')  ctx.rotate(-Math.PI/2);
        if (car.dir === 'down')  ctx.rotate(Math.PI);

        if (car.isAmbulance) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-15, -25, 30, 50);
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 2;
          ctx.strokeRect(-15, -25, 30, 50);
          ctx.fillStyle = C.red;
          ctx.fillRect(-3, -10, 6, 20);
          ctx.fillRect(-10, -3, 20, 6);
          const flash = frame % 10 < 5;
          ctx.fillStyle = flash ? C.blue : C.red;
          ctx.fillRect(-12, -25, 8, 4);
          ctx.fillStyle = flash ? C.red : C.blue;
          ctx.fillRect(4, -25, 8, 4);
        } else {
          ctx.fillStyle = '#1e3a8a'; 
          ctx.fillRect(-15, -20, 30, 40);
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 2;
          ctx.strokeRect(-15, -20, 30, 40);
          ctx.fillStyle = '#93c5fd';
          ctx.fillRect(-12, -10, 24, 10);
        }
        
        ctx.restore();
        
        return true;
      });
    };

    const render = () => {
      ctx.clearRect(0, 0, W, H);
      drawBackground();
      drawRoads();
      drawBuildings();
      manageAndDrawCars(); 
      drawTrafficLights();
      drawServos();
      drawSensors();

      frame++;
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div className="w-full h-full p-4 flex items-center justify-center bg-gray-100 overflow-hidden relative">
      <canvas 
        ref={canvasRef} 
        width={1600} 
        height={900} 
        style={{ width: '100%', height: 'auto', objectFit: 'contain' }}
        className="aspect-video border-8 border-thonik-black bg-white shadow-[12px_12px_0px_0px_rgba(0,0,0,1)]"
      />
    </div>
  );
};

export default IntersectionCanvas;
