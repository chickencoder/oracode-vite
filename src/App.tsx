import { useEffect, useRef } from "react";
import "./App.css";

interface Vector2D {
  x: number;
  y: number;
}

interface Paddle {
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
}

interface Ball {
  pos: Vector2D;
  vel: Vector2D;
  radius: number;
}

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = 800;
    canvas.height = 600;

    // Game state
    const keys: { [key: string]: boolean } = {};
    let playerScore = 0;
    let aiScore = 0;
    let gameStarted = false;
    let gameOver = false;
    const winningScore = 7;

    // Paddles
    const paddleWidth = 15;
    const paddleHeight = 100;
    const paddleSpeed = 6;

    const player: Paddle = {
      x: 30,
      y: canvas.height / 2 - paddleHeight / 2,
      width: paddleWidth,
      height: paddleHeight,
      speed: paddleSpeed,
    };

    const ai: Paddle = {
      x: canvas.width - 30 - paddleWidth,
      y: canvas.height / 2 - paddleHeight / 2,
      width: paddleWidth,
      height: paddleHeight,
      speed: 4,
    };

    // Ball
    const ball: Ball = {
      pos: { x: canvas.width / 2, y: canvas.height / 2 },
      vel: { x: 0, y: 0 },
      radius: 8,
    };

    const resetBall = (toRight: boolean = true) => {
      ball.pos.x = canvas.width / 2;
      ball.pos.y = canvas.height / 2;
      const angle = (Math.random() - 0.5) * Math.PI / 3; // Random angle within ±30 degrees
      const speed = 7;
      ball.vel.x = Math.cos(angle) * speed * (toRight ? 1 : -1);
      ball.vel.y = Math.sin(angle) * speed;
    };

    // Input handlers
    const handleKeyDown = (e: KeyboardEvent) => {
      keys[e.key] = true;

      if (!gameStarted && e.key === " ") {
        e.preventDefault();
        gameStarted = true;
        resetBall(Math.random() > 0.5);
      }

      if (gameOver && e.key === "Enter") {
        location.reload();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys[e.key] = false;
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    // Collision detection
    const checkPaddleCollision = (paddle: Paddle): boolean => {
      return (
        ball.pos.x - ball.radius < paddle.x + paddle.width &&
        ball.pos.x + ball.radius > paddle.x &&
        ball.pos.y - ball.radius < paddle.y + paddle.height &&
        ball.pos.y + ball.radius > paddle.y
      );
    };

    // Game loop
    const gameLoop = () => {
      if (!ctx || !canvas) return;

      // Clear canvas
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw center line
      ctx.strokeStyle = "#333";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2, 0);
      ctx.lineTo(canvas.width / 2, canvas.height);
      ctx.stroke();
      ctx.setLineDash([]);

      if (!gameStarted) {
        ctx.fillStyle = "#fff";
        ctx.font = "32px monospace";
        ctx.textAlign = "center";
        ctx.fillText("PONG", canvas.width / 2, canvas.height / 2 - 60);
        ctx.font = "20px monospace";
        ctx.fillText("Press SPACE to start", canvas.width / 2, canvas.height / 2);
        ctx.font = "16px monospace";
        ctx.fillText("Use W/S or Arrow keys to move", canvas.width / 2, canvas.height / 2 + 40);
        ctx.fillText(`First to ${winningScore} wins!`, canvas.width / 2, canvas.height / 2 + 70);
      } else if (gameOver) {
        ctx.fillStyle = "#fff";
        ctx.font = "48px monospace";
        ctx.textAlign = "center";
        const winner = playerScore >= winningScore ? "PLAYER WINS!" : "AI WINS!";
        ctx.fillText(winner, canvas.width / 2, canvas.height / 2 - 40);
        ctx.font = "24px monospace";
        ctx.fillText(
          `Final Score: ${playerScore} - ${aiScore}`,
          canvas.width / 2,
          canvas.height / 2 + 20
        );
        ctx.fillText(
          "Press ENTER to restart",
          canvas.width / 2,
          canvas.height / 2 + 60
        );
      } else {
        // Update player paddle
        if (keys["ArrowUp"] || keys["w"] || keys["W"]) {
          player.y = Math.max(0, player.y - player.speed);
        }
        if (keys["ArrowDown"] || keys["s"] || keys["S"]) {
          player.y = Math.min(canvas.height - player.height, player.y + player.speed);
        }

        // Update AI paddle (simple AI follows ball)
        const aiCenter = ai.y + ai.height / 2;
        const ballCenter = ball.pos.y;
        const aiReactionDelay = 20; // Makes AI less perfect

        if (Math.abs(ballCenter - aiCenter) > aiReactionDelay) {
          if (ballCenter > aiCenter) {
            ai.y = Math.min(canvas.height - ai.height, ai.y + ai.speed);
          } else {
            ai.y = Math.max(0, ai.y - ai.speed);
          }
        }

        // Update ball
        ball.pos.x += ball.vel.x;
        ball.pos.y += ball.vel.y;

        // Ball collision with top/bottom
        if (ball.pos.y - ball.radius < 0 || ball.pos.y + ball.radius > canvas.height) {
          ball.vel.y *= -1;
          ball.pos.y = ball.pos.y - ball.radius < 0 ? ball.radius : canvas.height - ball.radius;
        }

        // Ball collision with paddles
        if (checkPaddleCollision(player)) {
          ball.vel.x = Math.abs(ball.vel.x);
          ball.pos.x = player.x + player.width + ball.radius;
          // Add some variation based on where the ball hits the paddle
          const hitPos = (ball.pos.y - (player.y + player.height / 2)) / (player.height / 2);
          ball.vel.y += hitPos * 3;
          // Slightly increase speed
          ball.vel.x *= 1.05;
          ball.vel.y *= 1.05;
        }

        if (checkPaddleCollision(ai)) {
          ball.vel.x = -Math.abs(ball.vel.x);
          ball.pos.x = ai.x - ball.radius;
          // Add some variation based on where the ball hits the paddle
          const hitPos = (ball.pos.y - (ai.y + ai.height / 2)) / (ai.height / 2);
          ball.vel.y += hitPos * 3;
          // Slightly increase speed
          ball.vel.x *= 1.05;
          ball.vel.y *= 1.05;
        }

        // Score points
        if (ball.pos.x - ball.radius < 0) {
          aiScore++;
          if (aiScore >= winningScore) {
            gameOver = true;
          } else {
            setTimeout(() => resetBall(true), 500);
            ball.vel.x = 0;
            ball.vel.y = 0;
          }
        } else if (ball.pos.x + ball.radius > canvas.width) {
          playerScore++;
          if (playerScore >= winningScore) {
            gameOver = true;
          } else {
            setTimeout(() => resetBall(false), 500);
            ball.vel.x = 0;
            ball.vel.y = 0;
          }
        }
      }

      // Draw paddles
      ctx.fillStyle = "#fff";
      ctx.fillRect(player.x, player.y, player.width, player.height);
      ctx.fillRect(ai.x, ai.y, ai.width, ai.height);

      // Draw ball
      if (gameStarted && !gameOver) {
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(ball.pos.x, ball.pos.y, ball.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw scores
      ctx.fillStyle = "#fff";
      ctx.font = "48px monospace";
      ctx.textAlign = "center";
      ctx.fillText(playerScore.toString(), canvas.width / 4, 70);
      ctx.fillText(aiScore.toString(), (canvas.width * 3) / 4, 70);

      requestAnimationFrame(gameLoop);
    };

    gameLoop();

    // Cleanup
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#000",
        height: "100dvh",
        overflow: "hidden",
      }}
    >
      <canvas ref={canvasRef} style={{ border: "1px solid #333" }} />
    </div>
  );
}

export default App;
