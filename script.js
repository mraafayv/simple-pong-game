// Simple Pong implementation using canvas.
// Controls: Move mouse over the canvas to control left paddle, or use ArrowUp / ArrowDown keys.

(() => {
    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d');
  
    // Scoreboard elements
    const leftScoreEl = document.getElementById('left-score');
    const rightScoreEl = document.getElementById('right-score');
  
    // Game dimensions (use canvas internal resolution for accurate collisions)
    const W = canvas.width;
    const H = canvas.height;
  
    // Paddles
    const PADDLE_WIDTH = 12;
    const PADDLE_HEIGHT = 100;
    const PADDLE_MARGIN = 12;
    const PADDLE_SPEED = 6;
  
    // Ball
    const BALL_RADIUS = 8;
    let ballSpeedBase = 5;
    const BALL_SPEED_INCREMENT = 0.25;
    const MAX_BOUNCE_ANGLE = (5 * Math.PI) / 12; // ~75 degrees
  
    // Game state
    const left = {
      x: PADDLE_MARGIN,
      y: (H - PADDLE_HEIGHT) / 2,
      width: PADDLE_WIDTH,
      height: PADDLE_HEIGHT,
      score: 0
    };
  
    const right = {
      x: W - PADDLE_MARGIN - PADDLE_WIDTH,
      y: (H - PADDLE_HEIGHT) / 2,
      width: PADDLE_WIDTH,
      height: PADDLE_HEIGHT,
      score: 0
    };
  
    const ball = {
      x: W / 2,
      y: H / 2,
      vx: 0,
      vy: 0,
      radius: BALL_RADIUS,
      speed: ballSpeedBase
    };
  
    let lastTimestamp = 0;
    let paused = false;
    let serveTimeout = null;
  
    // Inputs
    const keys = { ArrowUp: false, ArrowDown: false };
    let mouseY = null;
    let mouseControlEnabled = true;
  
    // Utility
    function clamp(v, a, b) {
      return Math.max(a, Math.min(b, v));
    }
  
    // Reset ball to center and serve toward the player who conceded the point (toward scorer's opponent)
    function resetBall(servingTo = 'left') {
      ball.x = W / 2;
      ball.y = H / 2;
      ball.speed = ballSpeedBase;
      // Random angle within range
      const angle = (Math.random() * (Math.PI / 3)) - (Math.PI / 6); // -30 to +30 deg
      const direction = servingTo === 'left' ? -1 : 1;
      ball.vx = Math.cos(angle) * ball.speed * direction;
      ball.vy = Math.sin(angle) * ball.speed;
      paused = true;
      // small delay before serve
      if (serveTimeout) clearTimeout(serveTimeout);
      serveTimeout = setTimeout(() => { paused = false; }, 800);
    }
  
    // Start with random direction
    resetBall(Math.random() < 0.5 ? 'left' : 'right');
  
    // Draw helpers
    function drawRect(x, y, w, h, color = '#ffffff') {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }
  
    function drawCircle(x, y, r, color = '#ffffff') {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  
    function drawNet() {
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 12]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 10);
      ctx.lineTo(W / 2, H - 10);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  
    function draw() {
      // Clear
      ctx.clearRect(0, 0, W, H);
  
      // background subtle
      ctx.fillStyle = 'rgba(255,255,255,0.02)';
      ctx.fillRect(0, 0, W, H);
  
      // net
      drawNet();
  
      // paddles
      drawRect(left.x, left.y, left.width, left.height, '#11aabb');
      drawRect(right.x, right.y, right.width, right.height, '#e06a6a');
  
      // ball
      drawCircle(ball.x, ball.y, ball.radius, '#e6eef6');
    }
  
    function update(dt) {
      if (paused) return;
  
      // Left paddle: keyboard control
      if (keys.ArrowUp) left.y -= PADDLE_SPEED;
      if (keys.ArrowDown) left.y += PADDLE_SPEED;
  
      // Mouse control overrides keyboard (if available): set center of paddle to mouseY
      if (mouseControlEnabled && mouseY !== null) {
        const targetY = mouseY - left.height / 2;
        // Smooth follow a little: directly set for responsiveness
        left.y = targetY;
      }
  
      // Clamp paddles inside the canvas
      left.y = clamp(left.y, 0, H - left.height);
  
      // Right paddle (simple AI): follow ball with speed cap
      const aiCenter = right.y + right.height / 2;
      const diff = ball.y - aiCenter;
      const aiSpeed = 4.0 + Math.min(2.5, ball.speed / 4); // increases slightly with ball speed
      if (Math.abs(diff) > 8) {
        right.y += diff > 0 ? aiSpeed : -aiSpeed;
        right.y = clamp(right.y, 0, H - right.height);
      }
  
      // Move ball
      ball.x += ball.vx;
      ball.y += ball.vy;
  
      // Top/bottom collision
      if (ball.y - ball.radius <= 0) {
        ball.y = ball.radius;
        ball.vy = -ball.vy;
      } else if (ball.y + ball.radius >= H) {
        ball.y = H - ball.radius;
        ball.vy = -ball.vy;
      }
  
      // Left paddle collision
      if (ball.vx < 0) {
        if (ball.x - ball.radius <= left.x + left.width) {
          if (ball.y >= left.y && ball.y <= left.y + left.height) {
            // Collision: compute bounce angle
            const relativeY = (ball.y - (left.y + left.height / 2)) / (left.height / 2); // -1 .. 1
            const bounceAngle = relativeY * MAX_BOUNCE_ANGLE;
            const speed = Math.hypot(ball.vx, ball.vy) + BALL_SPEED_INCREMENT;
            ball.speed = speed;
            ball.vx = Math.cos(bounceAngle) * speed;
            ball.vy = Math.sin(bounceAngle) * speed;
            // Ensure ball moves to right after hit
            if (ball.vx < 0) ball.vx = -ball.vx;
          } 
        }
      }
  
      // Right paddle collision
      if (ball.vx > 0) {
        if (ball.x + ball.radius >= right.x) {
          if (ball.y >= right.y && ball.y <= right.y + right.height) {
            const relativeY = (ball.y - (right.y + right.height / 2)) / (right.height / 2);
            const bounceAngle = relativeY * MAX_BOUNCE_ANGLE;
            const speed = Math.hypot(ball.vx, ball.vy) + BALL_SPEED_INCREMENT;
            ball.speed = speed;
            ball.vx = -Math.cos(bounceAngle) * speed;
            ball.vy = Math.sin(bounceAngle) * speed;
            if (ball.vx > 0) ball.vx = -ball.vx;
          }
        }
      }
  
      // Score: left misses (ball left of canvas) => right scores
      if (ball.x + ball.radius < 0) {
        right.score += 1;
        rightScoreEl.textContent = right.score;
        resetBall('left'); // serve toward left (winning side's opponent gets serve)
      }
  
      // Score: right misses (ball right of canvas) => left scores
      if (ball.x - ball.radius > W) {
        left.score += 1;
        leftScoreEl.textContent = left.score;
        resetBall('right');
      }
    }
  
    // Main loop
    function loop(timestamp) {
      const dt = lastTimestamp ? (timestamp - lastTimestamp) / 1000 : 0;
      lastTimestamp = timestamp;
  
      // update & draw
      update(dt);
      draw();
  
      requestAnimationFrame(loop);
    }
  
    requestAnimationFrame(loop);
  
    // Input events
    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      // Convert clientY to canvas internal coordinate
      const scaleY = canvas.height / rect.height;
      mouseY = (e.clientY - rect.top) * scaleY;
    });
  
    canvas.addEventListener('mouseleave', () => {
      mouseY = null;
    });
  
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        keys[e.key] = true;
        // If keyboard used, disable absolute mouse override for a short time to let keys take effect
        mouseControlEnabled = false;
        // re-enable mouse control after a short time
        setTimeout(() => { mouseControlEnabled = true; }, 350);
        e.preventDefault();
      }
      // Space to pause/unpause
      if (e.code === 'Space') {
        paused = !paused;
        e.preventDefault();
      }
    });
  
    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        keys[e.key] = false;
      }
    });
  
    // Resize handling: keep canvas consistent by styling only, we keep internal resolution fixed for simplicity
    // Prevent selection & dragging on the canvas
    canvas.addEventListener('mousedown', (e) => { e.preventDefault(); });
  
    // Small accessibility: reset game on double click
    canvas.addEventListener('dblclick', () => {
      left.score = 0;
      right.score = 0;
      leftScoreEl.textContent = '0';
      rightScoreEl.textContent = '0';
      resetBall(Math.random() < 0.5 ? 'left' : 'right');
    });
  
  })();