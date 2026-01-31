// Get canvas and context for drawing
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game state variables
let score = 0;
let lives = 3;
let gameRunning = false;
let gamePaused = false;
let animationId = null;

// Ball properties
const ball = {
    x: canvas.width / 2,    // Starting X position (center)
    y: canvas.height - 50,   // Starting Y position (near paddle)
    radius: 8,               // Ball size
    dx: 4,                   // Horizontal velocity
    dy: -4,                  // Vertical velocity (negative = moving up)
    speed: 4                 // Base speed
};

// Paddle properties
const paddle = {
    width: 100,              // Paddle width
    height: 15,              // Paddle height
    x: (canvas.width - 100) / 2,  // Starting X position (centered)
    y: canvas.height - 30,   // Y position (near bottom)
    speed: 8,                // Movement speed
    dx: 0,                   // Current velocity (0 = not moving)
    baseWidth: 100           // Base width for powerup calculations
};

// Brick properties
const brick = {
    rows: 5,                 // Number of brick rows
    cols: 9,                 // Number of brick columns
    width: 75,               // Individual brick width
    height: 20,              // Individual brick height
    padding: 10,             // Space between bricks
    offsetTop: 50,           // Distance from top of canvas
    offsetLeft: 35           // Distance from left of canvas
};

// Array to store all bricks with their properties
let bricks = [];

// Powerup data structures
let powerups = [];
let activeEffects = { paddleModifier: null, ballModifier: null };

// Powerup types configuration
const POWERUP_TYPES = {
    EXPAND_PADDLE: { color: '#00ff00', modifier: 1.5, category: 'paddle' },
    SHRINK_PADDLE: { color: '#ff0000', modifier: 0.6, category: 'paddle' },
    SLOW_BALL: { color: '#00ff00', modifier: 0.6, category: 'ball' },
    SPEED_BALL: { color: '#ff0000', modifier: 1.5, category: 'ball' }
};

// Powerup effect duration in frames (600 frames = 10 seconds at 60fps)
const POWERUP_DURATION_FRAMES = 600;

// Initialize the brick grid
function initBricks() {
    bricks = [];
    for (let row = 0; row < brick.rows; row++) {
        bricks[row] = [];
        for (let col = 0; col < brick.cols; col++) {
            bricks[row][col] = {
                x: col * (brick.width + brick.padding) + brick.offsetLeft,
                y: row * (brick.height + brick.padding) + brick.offsetTop,
                status: 1,  // 1 = brick exists, 0 = brick destroyed
                // Color gradient based on row
                color: `hsl(${row * 36}, 70%, 50%)`
            };
        }
    }
}

// Draw the ball on canvas
function drawBall() {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.closePath();
}

// Draw the paddle on canvas
function drawPaddle() {
    ctx.beginPath();
    ctx.rect(paddle.x, paddle.y, paddle.width, paddle.height);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.closePath();
}

// Draw all bricks that haven't been destroyed
function drawBricks() {
    for (let row = 0; row < brick.rows; row++) {
        for (let col = 0; col < brick.cols; col++) {
            const b = bricks[row][col];
            if (b.status === 1) {
                ctx.beginPath();
                ctx.rect(b.x, b.y, brick.width, brick.height);
                ctx.fillStyle = b.color;
                ctx.fill();
                ctx.closePath();
            }
        }
    }
}

// Update ball position and handle collisions
function updateBall() {
    // Move ball by velocity
    ball.x += ball.dx;
    ball.y += ball.dy;
    
    // Wall collision detection (left and right walls)
    if (ball.x + ball.radius > canvas.width || ball.x - ball.radius < 0) {
        ball.dx = -ball.dx;  // Reverse horizontal direction
    }
    
    // Ceiling collision
    if (ball.y - ball.radius < 0) {
        ball.dy = -ball.dy;  // Reverse vertical direction
    }
    
    // Paddle collision detection
    if (ball.y + ball.radius > paddle.y &&
        ball.x > paddle.x &&
        ball.x < paddle.x + paddle.width) {
        
        // Calculate where ball hit the paddle (for angle variation)
        const hitPos = (ball.x - paddle.x) / paddle.width;  // 0 to 1
        const angle = (hitPos - 0.5) * Math.PI / 3;  // -60° to 60°
        
        // Update ball velocity based on hit position
        ball.dx = ball.speed * Math.sin(angle);
        ball.dy = -ball.speed * Math.cos(angle);
    }
    
    // Ball falls below paddle (lose a life)
    if (ball.y + ball.radius > canvas.height) {
        lives--;
        updateLives();
        
        if (lives === 0) {
            gameOver();
        } else {
            resetBall();
        }
    }
}

// Update paddle position
function updatePaddle() {
    paddle.x += paddle.dx;
    
    // Keep paddle within canvas bounds
    if (paddle.x < 0) {
        paddle.x = 0;
    }
    if (paddle.x + paddle.width > canvas.width) {
        paddle.x = canvas.width - paddle.width;
    }
}

// Check for collisions between ball and bricks
function detectBrickCollision() {
    for (let row = 0; row < brick.rows; row++) {
        for (let col = 0; col < brick.cols; col++) {
            const b = bricks[row][col];
            
            if (b.status === 1) {
                // Check if ball is within brick boundaries
                if (ball.x > b.x &&
                    ball.x < b.x + brick.width &&
                    ball.y > b.y &&
                    ball.y < b.y + brick.height) {
                    
                    ball.dy = -ball.dy;  // Reverse ball direction
                    b.status = 0;        // Mark brick as destroyed
                    
                    // Spawn powerup with 25% chance
                    if (Math.random() < 0.25) {
                        const types = Object.keys(POWERUP_TYPES);
                        const type = types[Math.floor(Math.random() * types.length)];
                        powerups.push({
                            x: b.x + brick.width / 2,
                            y: b.y + brick.height,
                            type: type,
                            width: 30,
                            height: 15,
                            dy: 3
                        });
                    }
                    
                    score += 10;         // Add points
                    updateScore();
                    
                    // Check if all bricks are destroyed (win condition)
                    if (score === brick.rows * brick.cols * 10) {
                        gameWin();
                    }
                }
            }
        }
    }
}

// Update powerup positions and handle collisions
function updatePowerups() {
    for (let i = powerups.length - 1; i >= 0; i--) {
        const p = powerups[i];
        
        // Move powerup down
        p.y += p.dy;
        
        // Remove powerup if it falls off screen
        if (p.y > canvas.height) {
            powerups.splice(i, 1);
            continue;
        }
        
        // Check AABB collision with paddle
        if (p.y + p.height >= paddle.y &&
            p.y <= paddle.y + paddle.height &&
            p.x + p.width >= paddle.x &&
            p.x <= paddle.x + paddle.width) {
            
            // Apply powerup effect
            applyPowerup(p.type);
            
            // Remove collected powerup
            powerups.splice(i, 1);
        }
    }
}

// Draw all powerups
function drawPowerups() {
    for (let i = 0; i < powerups.length; i++) {
        const p = powerups[i];
        const config = POWERUP_TYPES[p.type];
        
        ctx.fillStyle = config.color;
        ctx.fillRect(p.x - p.width / 2, p.y, p.width, p.height);
    }
}

// Apply powerup effect
function applyPowerup(type) {
    const config = POWERUP_TYPES[type];
    
    if (config.category === 'paddle') {
        // Apply paddle modifier
        activeEffects.paddleModifier = {
            type: type,
            framesRemaining: POWERUP_DURATION_FRAMES
        };
        
        // Modify paddle width
        paddle.width = paddle.baseWidth * config.modifier;
        
        // Clamp paddle position to canvas bounds
        if (paddle.x + paddle.width > canvas.width) {
            paddle.x = canvas.width - paddle.width;
        }
    } else if (config.category === 'ball') {
        // Apply ball modifier
        activeEffects.ballModifier = {
            type: type,
            framesRemaining: POWERUP_DURATION_FRAMES
        };
        
        // Modify ball speed (use base speed 4 as reference)
        const currentSpeed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy);
        ball.speed = 4 * config.modifier;
        const ratio = ball.speed / currentSpeed;
        ball.dx *= ratio;
        ball.dy *= ratio;
    }
}

function updateEffects() {
    if (activeEffects.paddleModifier) {
        activeEffects.paddleModifier.framesRemaining--;
        
        if (activeEffects.paddleModifier.framesRemaining <= 0) {
            paddle.width = paddle.baseWidth;
            activeEffects.paddleModifier = null;
        }
    }
    
    if (activeEffects.ballModifier) {
        activeEffects.ballModifier.framesRemaining--;
        
        if (activeEffects.ballModifier.framesRemaining <= 0) {
            const currentSpeed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy);
            ball.speed = 4;
            const ratio = ball.speed / currentSpeed;
            ball.dx *= ratio;
            ball.dy *= ratio;
            activeEffects.ballModifier = null;
        }
    }
}

// Clear all active powerup effects
function clearEffects() {
  // Reset paddle
  if (activeEffects.paddleModifier) {
    paddle.width = paddle.baseWidth;
    activeEffects.paddleModifier = null;
  }
  // Reset ball
  if (activeEffects.ballModifier) {
    ball.speed = 4;
    activeEffects.ballModifier = null;
  }
  // Clear falling powerups
  powerups.length = 0;
}

// Main game loop - called repeatedly to update and draw game
function gameLoop() {
    if (!gameRunning) return;
    
    // Clear canvas for new frame
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw all game elements
    drawBall();
    drawPaddle();
    drawBricks();
    drawPowerups();
    
     // Only update game state if not paused
    if (!gamePaused) {
        updateBall();
        updatePaddle();
        detectBrickCollision();
        updatePowerups();
        updateEffects();
    }
    
    // Draw pause overlay if paused
    if (gamePaused) {
        drawPauseOverlay();
    }
    
    // Request next frame
    animationId = requestAnimationFrame(gameLoop);
}

// Reset ball to starting position
function resetBall() {
    ball.x = canvas.width / 2;
    ball.y = canvas.height - 50;
    ball.dx = 4;
    ball.dy = -4;
}

// Update score display
function updateScore() {
    document.getElementById('score').textContent = score;
}

// Update lives display
function updateLives() {
    document.getElementById('lives').textContent = lives;
}

// Draw pause overlay on canvas
function drawPauseOverlay() {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 48px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2);
    
    ctx.font = '20px Arial';
    ctx.fillText('Press ESC to resume', canvas.width / 2, canvas.height / 2 + 40);
}

// Toggle pause state
function togglePause() {
    if (!gameRunning) return;
    
    gamePaused = !gamePaused;
}

// Start the game
function startGame() {
    gameRunning = true;
    gamePaused = false;
    document.getElementById('startBtn').style.display = 'none';
    document.getElementById('restartBtn').style.display = 'inline-block';
    document.getElementById('gameOver').style.display = 'none';
    document.getElementById('gameWin').style.display = 'none';
    gameLoop();
}

// Restart the game
function restartGame() {
    clearEffects();
    // Reset all game variables
    score = 0;
    lives = 3;
    gamePaused = false;
    updateScore();
    updateLives();
    resetBall();
    initBricks();
    
    // Cancel any existing animation
    if (animationId) {
        cancelAnimationFrame(animationId);
    }
    
    startGame();
}

// Game over handler
function gameOver() {
    clearEffects();
    gameRunning = false;
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOver').style.display = 'block';
    cancelAnimationFrame(animationId);
}

// Win game handler
function gameWin() {
    clearEffects();
    gameRunning = false;
    document.getElementById('winScore').textContent = score;
    document.getElementById('gameWin').style.display = 'block';
    cancelAnimationFrame(animationId);
}

// Keyboard controls
function keyDownHandler(e) {
    if (e.key === 'Escape') {
        togglePause();
        return;
    }
    
    if (gamePaused) return;
    
    if (e.key === 'Right' || e.key === 'ArrowRight') {
        paddle.dx = paddle.speed;  // Move right
    } else if (e.key === 'Left' || e.key === 'ArrowLeft') {
        paddle.dx = -paddle.speed; // Move left
    }
}

function keyUpHandler(e) {
    if (gamePaused) return;
    
    if (e.key === 'Right' || e.key === 'ArrowRight' ||
        e.key === 'Left' || e.key === 'ArrowLeft') {
        paddle.dx = 0;  // Stop moving
    }
}

// Mouse/Touch controls for paddle
function mouseMoveHandler(e) {
    const relativeX = e.clientX - canvas.offsetLeft;
    if (relativeX > 0 && relativeX < canvas.width) {
        paddle.x = relativeX - paddle.width / 2;
    }
}

// Event listeners
document.addEventListener('keydown', keyDownHandler);
document.addEventListener('keyup', keyUpHandler);
document.addEventListener('mousemove', mouseMoveHandler);
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', restartGame);

// Initialize game
initBricks();
updateScore();
updateLives();

// Draw initial state
drawBall();
drawPaddle();
drawBricks();
