class ArkanoidGame {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext("2d");

    // Размеры
    this.width = this.canvas.width;
    this.height = this.canvas.height;

    // Платформа
    this.basePaddleWidth = 100;
    this.paddleWidth = this.basePaddleWidth;
    this.paddleHeight = 16;
    this.paddleSpeed = 7;

    // Мяч
    this.ballRadius = 8;

    // Кирпичи
    this.brickRowCount = 5;
    this.brickColumnCount = 10;
    this.brickWidth = 64;
    this.brickHeight = 20;
    this.brickPadding = 8;
    this.brickOffsetTop = 60;
    this.brickOffsetLeft =
      (this.width -
        (this.brickColumnCount * (this.brickWidth + this.brickPadding) -
          this.brickPadding)) /
      2;

    // Плюшки
    this.powerUps = [];
    this.powerUpSpeed = 2.5;
    this.powerUpSize = 24;
    this.powerUpTypes = ["expandPaddle", "multiBall"]; // какие бывают бонусы
    this.powerUpDropChance = 0.25; // 25% шанс выпадения с уничтоженного кирпича

    // Состояние
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.maxLevel = 3;
    this.gameState = "start"; // start | running | lifeLost | gameOver | win

    // Управление
    this.rightPressed = false;
    this.leftPressed = false;
    this.mouseControl = true;

    this.initObjects();
    this.initBricks();
    this.bindHandlers();

    this.lastTime = 0;
    requestAnimationFrame((t) => this.gameLoop(t));
  }

  initObjects() {
    // Позиция платформы
    this.paddleWidth = this.basePaddleWidth;
    this.paddleX = (this.width - this.paddleWidth) / 2;
    this.paddleY = this.height - this.paddleHeight - 30;

    // Мячи
    this.balls = [];
    const baseSpeed = 4 + this.level * 0.8;

    this.addBall(
      this.width / 2,
      this.paddleY - this.ballRadius - 2,
      baseSpeed * (Math.random() > 0.5 ? 1 : -1),
      -baseSpeed
    );
  }

  addBall(x, y, dx, dy) {
    this.balls.push({ x, y, dx, dy });
  }

  initBricks() {
    this.bricks = [];
    for (let c = 0; c < this.brickColumnCount; c++) {
      this.bricks[c] = [];
      for (let r = 0; r < this.brickRowCount; r++) {
        this.bricks[c][r] = { x: 0, y: 0, status: 1 };
      }
    }
  }

  bindHandlers() {
    document.addEventListener("keydown", (e) => this.keyDownHandler(e));
    document.addEventListener("keyup", (e) => this.keyUpHandler(e));
    this.canvas.addEventListener("mousemove", (e) => this.mouseMoveHandler(e));
  }

  keyDownHandler(e) {
    if (e.code === "ArrowRight" || e.key === "Right" || e.key === "ArrowRight") {
      this.rightPressed = true;
    } else if (e.code === "ArrowLeft" || e.key === "Left" || e.key === "ArrowLeft") {
      this.leftPressed = true;
    } else if (e.code === "Space") {
      if (this.gameState === "start" || this.gameState === "lifeLost") {
        this.gameState = "running";
      } else if (this.gameState === "gameOver" || this.gameState === "win") {
        this.resetGame();
      }
    }
  }

  keyUpHandler(e) {
    if (e.code === "ArrowRight" || e.key === "Right" || e.key === "ArrowRight") {
      this.rightPressed = false;
    } else if (e.code === "ArrowLeft" || e.key === "Left" || e.key === "ArrowLeft") {
      this.leftPressed = false;
    }
  }

  mouseMoveHandler(e) {
    if (!this.mouseControl) return;
    const rect = this.canvas.getBoundingClientRect();
    const relativeX = e.clientX - rect.left;
    if (relativeX > 0 && relativeX < this.width) {
      this.paddleX = relativeX - this.paddleWidth / 2;
      if (this.paddleX < 0) this.paddleX = 0;
      if (this.paddleX + this.paddleWidth > this.width) {
        this.paddleX = this.width - this.paddleWidth;
      }
      // Если игра еще не началась двигаем "главный" мяч вместе с платформой
      if (
        (this.gameState === "start" || this.gameState === "lifeLost") &&
        this.balls.length > 0
      ) {
        this.balls[0].x = this.paddleX + this.paddleWidth / 2;
        this.balls[0].y = this.paddleY - this.ballRadius - 2;
      }
    }
  }

  resetGame() {
    this.score = 0;
    this.lives = 3;
    this.level = 1;
    this.powerUps = [];
    this.initBricks();
    this.initObjects();
    this.gameState = "start";
    this.updateHUD();
  }

  nextLevel() {
    if (this.level >= this.maxLevel) {
      this.gameState = "win";
      return;
    }
    this.level++;
    this.powerUps = [];
    this.initBricks();
    this.initObjects();
    this.gameState = "start";
    this.updateHUD();
  }

  updateHUD() {
    document.getElementById("score").textContent = this.score;
    document.getElementById("lives").textContent = this.lives;
    document.getElementById("level").textContent = this.level;
  }

  spawnPowerUp(x, y) {
    const type =
      this.powerUpTypes[Math.floor(Math.random() * this.powerUpTypes.length)];
    this.powerUps.push({
      x: x - this.powerUpSize / 2,
      y: y - this.powerUpSize / 2,
      type,
    });
  }

  applyPowerUp(type) {
    if (type === "expandPaddle") {
      this.paddleWidth *= 1.4;
      if (this.paddleWidth > 180) this.paddleWidth = 180;
    } else if (type === "multiBall") {
      // Из каждого текущего мяча порождаем ещё один
      const newBalls = [];
      const maxBalls = 6;
      for (const ball of this.balls) {
        const speed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy);
        const angleOffset = Math.PI / 10; // +-18°
        const angle = Math.atan2(ball.dy, ball.dx);

        const angle1 = angle + angleOffset;
        const angle2 = angle - angleOffset;

        newBalls.push({
          x: ball.x,
          y: ball.y,
          dx: speed * Math.cos(angle1),
          dy: speed * Math.sin(angle1),
        });

        newBalls.push({
          x: ball.x,
          y: ball.y,
          dx: speed * Math.cos(angle2),
          dy: speed * Math.sin(angle2),
        });
      }
      this.balls = this.balls.concat(newBalls);
      if (this.balls.length > maxBalls) {
        this.balls = this.balls.slice(0, maxBalls);
      }
    }
  }

  updatePowerUps() {
    if (this.powerUps.length === 0) return;

    const toRemove = [];

    for (let i = 0; i < this.powerUps.length; i++) {
      const p = this.powerUps[i];
      p.y += this.powerUpSpeed;

      // Если поймали платформой
      const intersectsPaddle =
        p.y + this.powerUpSize >= this.paddleY &&
        p.y <= this.paddleY + this.paddleHeight &&
        p.x + this.powerUpSize >= this.paddleX &&
        p.x <= this.paddleX + this.paddleWidth;

      if (intersectsPaddle) {
        this.applyPowerUp(p.type);
        toRemove.push(i);
        continue;
      }

      // Если упал ниже экрана
      if (p.y > this.height) {
        toRemove.push(i);
      }
    }

    // Удаляем снизу вверх, чтобы индексы не сдвигались
    for (let i = toRemove.length - 1; i >= 0; i--) {
      this.powerUps.splice(toRemove[i], 1);
    }
  }

  collisionDetection() {
    for (let c = 0; c < this.brickColumnCount; c++) {
      for (let r = 0; r < this.brickRowCount; r++) {
        const b = this.bricks[c][r];
        if (b.status !== 1) continue;

        // Проверяем столкновение brick с любым мячом
        for (let k = 0; k < this.balls.length; k++) {
          const ball = this.balls[k];
          if (
            ball.x > b.x &&
            ball.x < b.x + this.brickWidth &&
            ball.y > b.y &&
            ball.y < b.y + this.brickHeight
          ) {
            // Отскок
            ball.dy = -ball.dy;

            b.status = 0;
            this.score += 10;
            this.updateHUD();

            // Шанс на выпадение бонуса
            if (Math.random() < this.powerUpDropChance) {
              this.spawnPowerUp(
                b.x + this.brickWidth / 2,
                b.y + this.brickHeight / 2
              );
            }

            // Проверка на очистку уровня
            if (this.allBricksCleared()) {
              this.nextLevel();
            }

            // Переходим к следующему кирпичу
            break;
          }
        }
      }
    }
  }

  allBricksCleared() {
    for (let c = 0; c < this.brickColumnCount; c++) {
      for (let r = 0; r < this.brickRowCount; r++) {
        if (this.bricks[c][r].status === 1) return false;
      }
    }
    return true;
  }

  update(dt) {
    if (this.gameState !== "running") return;

    // Движение платформы
    if (this.rightPressed) {
      this.paddleX += this.paddleSpeed;
    } else if (this.leftPressed) {
      this.paddleX -= this.paddleSpeed;
    }

    if (this.paddleX < 0) this.paddleX = 0;
    if (this.paddleX + this.paddleWidth > this.width) {
      this.paddleX = this.width - this.paddleWidth;
    }

    // Движение каждого мяча
    const ballsToRemove = [];

    for (let i = 0; i < this.balls.length; i++) {
      const ball = this.balls[i];

      ball.x += ball.dx;
      ball.y += ball.dy;

      // Стены
      if (ball.x + this.ballRadius > this.width || ball.x - this.ballRadius < 0) {
        ball.dx = -ball.dx;
      }
      if (ball.y - this.ballRadius < 0) {
        ball.dy = -ball.dy;
      }

      // Платформа
      if (
        ball.y + this.ballRadius >= this.paddleY &&
        ball.y + this.ballRadius <= this.paddleY + this.paddleHeight &&
        ball.x >= this.paddleX &&
        ball.x <= this.paddleX + this.paddleWidth &&
        ball.dy > 0
      ) {
        const hitPoint = ball.x - (this.paddleX + this.paddleWidth / 2);
        const normalized = hitPoint / (this.paddleWidth / 2);
        const speed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy);
        const maxBounceAngle = Math.PI / 3; // 60°
        const angle = normalized * maxBounceAngle;

        ball.dx = speed * Math.sin(angle);
        ball.dy = -Math.abs(speed * Math.cos(angle));
        ball.y = this.paddleY - this.ballRadius - 1;
      }

      // Низ — мяч улетел
      if (ball.y - this.ballRadius > this.height) {
        ballsToRemove.push(i);
      }
    }

    // Удаляем вылетевшие мячи
    for (let i = ballsToRemove.length - 1; i >= 0; i--) {
      this.balls.splice(ballsToRemove[i], 1);
    }

    // Если мячей не осталось — теряем жизнь
    if (this.balls.length === 0) {
      this.lives--;
      this.updateHUD();
      if (this.lives <= 0) {
        this.gameState = "gameOver";
      } else {
        this.initObjects();
        this.gameState = "lifeLost";
      }
      return;
    }

    // Столкновения с кирпичами
    this.collisionDetection();

    // Обновляем бонусы
    this.updatePowerUps();
  }

  drawPaddle() {
    this.ctx.save();
    this.ctx.fillStyle = "#ecf0f1";
    this.ctx.beginPath();
    if (this.ctx.roundRect) {
      this.ctx.roundRect(
        this.paddleX,
        this.paddleY,
        this.paddleWidth,
        this.paddleHeight,
        8
      );
    } else {
      this.ctx.rect(this.paddleX, this.paddleY, this.paddleWidth, this.paddleHeight);
    }
    this.ctx.fill();
    this.ctx.restore();
  }

  drawBalls() {
    for (const ball of this.balls) {
      this.ctx.save();
      const gradient = this.ctx.createRadialGradient(
        ball.x - 3,
        ball.y - 3,
        2,
        ball.x,
        ball.y,
        this.ballRadius
      );
      gradient.addColorStop(0, "#ffffff");
      gradient.addColorStop(1, "#e67e22");

      this.ctx.fillStyle = gradient;
      this.ctx.beginPath();
      this.ctx.arc(ball.x, ball.y, this.ballRadius, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.restore();
    }
  }

  drawBricks() {
    for (let c = 0; c < this.brickColumnCount; c++) {
      for (let r = 0; r < this.brickRowCount; r++) {
        const b = this.bricks[c][r];
        if (b.status === 1) {
          const brickX =
            this.brickOffsetLeft +
            c * (this.brickWidth + this.brickPadding);
          const brickY =
            this.brickOffsetTop +
            r * (this.brickHeight + this.brickPadding);
          b.x = brickX;
          b.y = brickY;

          this.ctx.save();
          const hue = 30 + r * 25 + this.level * 15;
          this.ctx.fillStyle = `hsl(${hue}, 75%, 55%)`;
          this.ctx.beginPath();
          if (this.ctx.roundRect) {
            this.ctx.roundRect(
              brickX,
              brickY,
              this.brickWidth,
              this.brickHeight,
              6
            );
          } else {
            this.ctx.rect(brickX, brickY, this.brickWidth, this.brickHeight);
          }
          this.ctx.fill();

          this.ctx.globalAlpha = 0.35;
          this.ctx.fillStyle = "#ffffff";
          this.ctx.fillRect(
            brickX,
            brickY,
            this.brickWidth,
            this.brickHeight / 3
          );
          this.ctx.restore();
        }
      }
    }
  }

  drawPowerUps() {
    for (const p of this.powerUps) {
      this.ctx.save();
      this.ctx.beginPath();
      if (this.ctx.roundRect) {
        this.ctx.roundRect(
          p.x,
          p.y,
          this.powerUpSize,
          this.powerUpSize,
          6
        );
      } else {
        this.ctx.rect(p.x, p.y, this.powerUpSize, this.powerUpSize);
      }

      if (p.type === "expandPaddle") {
        this.ctx.fillStyle = "#27ae60"; // зелёный
      } else if (p.type === "multiBall") {
        this.ctx.fillStyle = "#2980b9"; // синий
      } else {
        this.ctx.fillStyle = "#7f8c8d";
      }
      this.ctx.fill();

      // Буква внутри бонуса
      this.ctx.fillStyle = "#ecf0f1";
      this.ctx.font = "14px system-ui";
      this.ctx.textAlign = "center";
      this.ctx.textBaseline = "middle";
      const label = p.type === "expandPaddle" ? "P" : "M";
      this.ctx.fillText(
        label,
        p.x + this.powerUpSize / 2,
        p.y + this.powerUpSize / 2
      );

      this.ctx.restore();
    }
  }

  drawBackground() {
    const grd = this.ctx.createLinearGradient(0, 0, this.width, this.height);
    grd.addColorStop(0, "#000000");
    grd.addColorStop(1, "#1b2631");
    this.ctx.fillStyle = grd;
    this.ctx.fillRect(0, 0, this.width, this.height);

    this.ctx.save();
    this.ctx.globalAlpha = 0.15;
    for (let i = 0; i < 6; i++) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, (i * this.height) / 6);
      this.ctx.lineTo(this.width, (i * this.height) / 6 + 40);
      this.ctx.lineWidth = 1;
      this.ctx.strokeStyle = "#16a085";
      this.ctx.stroke();
    }
    this.ctx.restore();
  }

  drawOverlay(text, subtext) {
    this.ctx.save();
    this.ctx.fillStyle = "rgba(0,0,0,0.65)";
    this.ctx.fillRect(0, 0, this.width, this.height);

    this.ctx.fillStyle = "#ecf0f1";
    this.ctx.textAlign = "center";

    this.ctx.font = "28px system-ui";
    this.ctx.fillText(text, this.width / 2, this.height / 2 - 10);

    this.ctx.font = "16px system-ui";
    this.ctx.fillText(subtext, this.width / 2, this.height / 2 + 24);

    this.ctx.restore();
  }

  draw(tutorial = false) {
    this.drawBackground();
    this.drawBricks();
    this.drawPaddle();
    this.drawBalls();
    this.drawPowerUps();

    if (this.gameState === "start") {
      this.drawOverlay(
        "Arkanoid Trainer",
        "Нажмите ПРОБЕЛ, чтобы начать. Управление: стрелки или мышь."
      );
      if (tutorial) {
        this.ctx.save();
        this.ctx.fillStyle = "rgba(0,0,0,0.7)";
        this.ctx.fillRect(40, this.height - 90, this.width - 80, 60);
        this.ctx.fillStyle = "#ecf0f1";
        this.ctx.font = "14px system-ui";
        this.ctx.textAlign = "center";
        this.ctx.fillText(
          "Совет: отбивайте мяч разными частями платформы и ловите бонусы — шире платформа, больше шариков!",
          this.width / 2,
          this.height - 55
        );
        this.ctx.restore();
      }
    } else if (this.gameState === "lifeLost") {
      this.drawOverlay(
        "Жизнь потеряна",
        "Нажмите ПРОБЕЛ, чтобы продолжить."
      );
    } else if (this.gameState === "gameOver") {
      this.drawOverlay(
        "Игра окончена",
        "Нажмите ПРОБЕЛ, чтобы начать заново."
      );
    } else if (this.gameState === "win") {
      this.drawOverlay(
        "Вы прошли игру!",
        "Нажмите ПРОБЕЛ, чтобы сыграть ещё раз."
      );
    }
  }

  gameLoop(timestamp) {
    const dt = (timestamp - this.lastTime) / 1000;
    this.lastTime = timestamp;

    this.update(dt);
    const showTutorial = this.level === 1;
    this.draw(showTutorial);

    requestAnimationFrame((t) => this.gameLoop(t));
  }
}

// Запуск игры после загрузки страницы
window.addEventListener("load", () => {
  new ArkanoidGame("gameCanvas");
});