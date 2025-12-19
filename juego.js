/* =========================
   juego.js 
========================= */
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

/* ===== PANTALLA COMPLETA ===== */
function ajustarPantalla() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
ajustarPantalla();
window.addEventListener("resize", ajustarPantalla);

/* ===== CONSTANTES ===== */
const GRAVITY = 2750;
const MOVE_ACC = 2000;
const MAX_HOR_SPEED = 20000;
const GROUND_FRICTION = 0.86;
const AIR_FRICTION = 0.94;
const OBJECT_DEFAULT_THROW = 4500;

/* ===== SISTEMA DE SUPERVIVENCIA ===== */
let tiempoVivo = 0;
let puntos = 0;
let dificultad = 1;

/* ===== PARTÍCULAS ===== */
let particulas = [];

function crearParticulas(x, y, cantidad = 12) {
  for (let i = 0; i < cantidad; i++) {
    particulas.push({
      x, y,
      velX: (Math.random() - 0.5) * 6,
      velY: (Math.random() - 0.5) * 6,
      vida: 30 + Math.random() * 20
    });
  }
}

function updateParticulas() {
  particulas.forEach(p => {
    p.x += p.velX;
    p.y += p.velY;
    p.velY += 0.15;
    p.vida--;
  });
  particulas = particulas.filter(p => p.vida > 0);
}

function drawParticulas() {
  ctx.fillStyle = "rgba(255,255,255,0.6)";
  particulas.forEach(p => ctx.fillRect(p.x, p.y, 3, 3));
}

/* ===== DOM ===== */
const menu = document.getElementById("menu");
const fondoMenu = document.getElementById("fondoMenu");
const startButton = document.getElementById("startButton");
const gameContainer = document.getElementById("gameContainer");

/* ===== SPRITE JUGADOR ===== */
const spriteJugador = new Image();
spriteJugador.src = "miSprite.png";

/* ===== SPRITES DE OBJETOS ===== */
const SPRITES_OBJETOS = {};

function cargarSpriteObjeto(nombreArchivo) {
  const img = new Image();
  img.src = `objetos/${nombreArchivo}`;
  SPRITES_OBJETOS[nombreArchivo] = img;
}

cargarSpriteObjeto("roca1.png");
cargarSpriteObjeto("roca2.png");
cargarSpriteObjeto("lanza.png");

/* ===== SONIDOS ===== */
const SONIDOS_IMPACTO = [
  new Audio("sonidos/rock1A.wav"),
  new Audio("sonidos/rock1B.wav"),
  new Audio("sonidos/rock1C.wav"),
  new Audio("sonidos/rock1D.wav"),
  new Audio("sonidos/rock1E.wav")
];

function playImpactSound() {
  const s = SONIDOS_IMPACTO[Math.floor(Math.random() * SONIDOS_IMPACTO.length)];
  s.currentTime = 0;
  s.play();
}

let GAME_RUNNING = false;

/* ===== JUGADOR ===== */
let player = {
  x: 120,
  y: 200,
  width: 40,
  height: 46,
  velX: 0,
  velY: 0,
  facing: 1,
  onGround: false,

  chargingJump: false,
  jumpCharge: 0,
  vida: 1,
  agarrado: false,
  tiempoAgarrado: 0,
};


/* ===== OBJETOS ===== */
let objetos = [];

/* ===== COMIDAS ===== */
let comidas = [];

/* ===== ENEMIGOS ===== */
let enemigos = [];

const SPRITES_LAGARTOS = {};
const LAGARTOS_DISPONIBLES = [
  "lagarto1.png",
  "lagarto2.png"
  // luego solo agregas más aquí:
  // "lagarto3.png",
  // "lagarto4.png"
];

function cargarLagartos() {
  for (let nombre of LAGARTOS_DISPONIBLES) {
    const img = new Image();
    img.src = `lizards/${nombre}`;
    SPRITES_LAGARTOS[nombre] = img;
  }
}

cargarLagartos();

/* ===== CREAR OBJETO ===== */
function crearObjeto({
  nombre = "objeto",
  sprite = "roca1.png",
  x = 200,
  y = 100,
  w = 48,
  h = 48,
  gravedad = 80,
  tipo = "roca" // 👈 ahora EXISTE el tipo
}) {
  objetos.push({
    nombre,
    sprite: SPRITES_OBJETOS[sprite],
    x, y, w, h,
    velX: 0,
    velY: 0,
    grabbed: false,
    gravity: gravedad,
    sonidoDisponible: true,
    resaltado: false,
    tipo
  });
}

function crearComida() {
  const size = 20;

  comidas = [{
    x: Math.random() * (canvas.width - size),
    y: -40,
    w: size,
    h: size,
    velY: 0,
    gravity: 2750
  }];
}

/* ===== CREAR ENEMIGO ===== */
function crearLagarto() {
  const nombres = Object.keys(SPRITES_LAGARTOS);
  const elegido = nombres[Math.floor(Math.random() * nombres.length)];

  enemigos.push({
    sprite: SPRITES_LAGARTOS[elegido],

    x: Math.random() < 0.5 ? -60 : canvas.width + 60,
    y: canvas.height - 60,

    w: 80,
    h: 55,

    velX: 0,
    speed: 90 + dificultad * 35,

    facing: 1,
    targetFacing: 1,

    delayCambio: 0,

    // ===== NUEVO SISTEMA DE COMBATE =====
    estado: "normal",   // normal | agarrando | aturdido | muerto
    tiempoAturdido: 0

  });
}

/* ===== OBJETOS DE PRUEBA ===== */
crearObjeto({ nombre: "Roca 1", sprite: "roca1.png", x: 400, w: 20, h: 20 });
crearObjeto({ nombre: "Roca 2", sprite: "roca2.png", x: 460, w: 20, h: 20 });
crearObjeto({
  nombre: "Lanza",
  sprite: "lanza.png",
  x: 520,
  y: 200,
  w: 50,
  h: 12,
  gravedad: 90,
  tipo: "lanza"
});

/* ===== CONTROLES ===== */
const keys = {};
const keysDownOnce = {};

window.addEventListener("keydown", e => {
  keys[e.key] = true;
  keysDownOnce[e.key] = true;
});

window.addEventListener("keyup", e => {
  keys[e.key] = false;
  keysDownOnce[e.key] = false;
});

/* ===== MENÚ ===== */
function pickRandomMenuBackground() {
  const fondos = [
    "fondos/fondo1.png",
    "fondos/fondo2.png",
    "fondos/fondo3.png",
    "fondos/fondo4.png",
    "fondos/fondo5.png"
  ];
  const idx = Math.floor(Math.random() * fondos.length);
  fondoMenu.style.backgroundImage = `url(${fondos[idx]})`;
  fondoMenu.style.backgroundSize = "cover";
  fondoMenu.style.backgroundPosition = "center";
}
pickRandomMenuBackground();

startButton.onclick = () => {
  menu.style.display = "none";
  gameContainer.style.display = "flex";
  GAME_RUNNING = true;
  
  crearComida();

  lastTS = performance.now();
  requestAnimationFrame(loop);
};

/* ===== UTILS ===== */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function updateEnemigos(dt) {
  for (let e of enemigos) {

    if (e.estado === "aturdido") {
      continue;
    }

    if (e.estado === "muerto") {
      continue;
    }

    if (e.estado === "agarrando") {
      continue;
    }

    // resto de lógica del enemigo
  }
}

    // ===== SI ESTÁ AGARRANDO =====
    if (e.estado === "agarrando") {
      player.x = e.x + (e.facing * 20);
      player.y = e.y;    

      player.agarrado = true;
      player.tiempoAgarrado += dt;

      if (player.tiempoAgarrado >= 1600) {
        player.vida = 0;
        gameOver();
        return;
      }

      continue;
    }

    // ===== DETECTAR DIRECCIÓN SIN GIRAR INSTANTÁNEO =====
    e.targetFacing = player.x > e.x ? 1 : -1;

    if (e.facing !== e.targetFacing) {
      e.delayCambio += dt;
      if (e.delayCambio > 280) {
        e.facing = e.targetFacing;
        e.delayCambio = 0;
      }
    }

    // ===== MOVIMIENTO =====
    e.velX = e.facing * e.speed;
    e.x += e.velX * (dt / 1000);

    // ===== DETECCIÓN DE MORDIDA (SOLO POR EL FRENTE) =====
    if (
      e.estado === "normal" &&
      player.x < e.x + e.w &&
      player.x + player.width > e.x &&
      player.y < e.y + e.h &&
      player.y + player.height > e.y
    ) {

      const jugadorDelante =
        (e.facing === 1 && player.x > e.x) ||
        (e.facing === -1 && player.x < e.x);

      if (jugadorDelante) {
        e.estado = "agarrando";

        player.agarrado = true;
        player.tiempoAgarrado = 0;
      }
    }
  

/* ===== OBJETOS ===== */
function updateObjects(dt) {
  for (let o of objetos) {
    if (o.grabbed) {
      const side = player.facing;
      o.x = player.x + (side === 1 ? player.width + 6 : -o.w - 6);
      o.y = player.y + player.height / 2 - o.h / 2;
      o.velX = 0;
      o.velY = 0;
      continue;
    }
  
    o.velY += o.gravity * (dt / 1000);
    o.x += o.velX * (dt / 1000);
    o.y += o.velY * (dt / 1000);

    if (o.y + o.h >= canvas.height - 25) {
      o.y = canvas.height - 25 - o.h;
      o.velY = -o.velY * 0.25;
      o.velX *= 0.75;
    }

    if (o.x < 0 || o.x + o.w > canvas.width) {
      o.velX *= -0.3;
      if (o.sonidoDisponible) {
        playImpactSound();
        o.sonidoDisponible = false;
      }
    }
    
        for (let e of enemigos) {

  // ===== IMPACTO ROCA → STUN =====
  if (
    o.tipo === "roca" &&
    e.estado === "normal" &&
    Math.abs(o.velX) > 200 &&
    o.x < e.x + e.w &&
    o.x + o.w > e.x &&
    o.y < e.y + e.h &&
    o.y + o.h > e.y
  ) {
    e.estado = "aturdido";
    e.tiempoAturdido = 0;
    e.velX = 0;
    e.facing *= -1;

    crearParticulas(e.x + e.w / 2, e.y + e.h / 2, 18);
    playImpactSound();

    o.velX *= 0.3;
    o.velY = -300;
  }

  // ===== IMPACTO LANZA → MUERTE CONDICIONAL =====
  if (
    o.tipo === "lanza" &&
    e.estado !== "muerto" &&
    Math.abs(o.velX) > 300 &&
    o.x < e.x + e.w &&
    o.x + o.w > e.x &&
    o.y < e.y + e.h &&
    o.y + o.h > e.y
  ) {

    const impactoPorDetras =
      (o.velX > 0 && o.x < e.x) ||
      (o.velX < 0 && o.x > e.x);

    if (e.estado === "aturdido" || impactoPorDetras) {
  e.estado = "muerto";
  e.velX = 0;

  player.agarrado = false;
  player.tiempoAgarrado = 0;

  puntos += 50;

   crearParticulas(e.x + e.w / 2, e.y + e.h / 2, 30);
 } else {
       // rebote sin matar
       o.velX *= -0.4;
      o.velY = -250;
     }
   }

 }

  let objetoCercano = null;
  let minDist = 999999;

  for (let o of objetos) {
    o.resaltado = false;
    if (!o.grabbed) {
      const d = dist(player, o);
      if (d < 140 && d < minDist) {
        minDist = d;
        objetoCercano = o;
      }
    }
  }

  if (objetoCercano) objetoCercano.resaltado = true;

  if (keys["Shift"]) {
    for (let o of objetos) {
      if (o.resaltado) {
        o.grabbed = true;
        break;
      }
    }
  }

  if (keysDownOnce["x"]) {
    for (let o of objetos) {
      if (o.grabbed) {
        o.grabbed = false;
        o.velX = player.facing * OBJECT_DEFAULT_THROW;
        o.velY = -420;
        o.sonidoDisponible = true;
        crearParticulas(o.x + o.w / 2, o.y + o.h / 2, 14);
        keysDownOnce["x"] = false;
        break;
      }
    }
  }

} 

/* ===== LOOP ===== */
let lastTS = 0;

function loop(ts) {
  if (!GAME_RUNNING) return;

  const dt = ts - lastTS;
  lastTS = ts;

  tiempoVivo += dt / 1000;
  dificultad = 1 + Math.floor(tiempoVivo / 20);

  let move = 0;
  if (keys["ArrowLeft"]) { move -= 1; player.facing = -1; }
  if (keys["ArrowRight"]) { move += 1; player.facing = 1; }

// ===== SALTO SENSIBLE TIPO RAIN WORLD =====

// CARGAR SALTO
if (keys["z"] && player.onGround && !player.chargingJump) {
  player.chargingJump = true;
  player.jumpCharge = 0;
}

if (player.chargingJump && player.onGround && keys["z"]) {
  player.jumpCharge += dt;
  if (player.jumpCharge > 320) player.jumpCharge = 320;
}

// SOLTAR SALTO
if (!keys["z"] && player.chargingJump) {

  let fuerza = -450 - (player.jumpCharge * 2.2);

  player.velY = fuerza;
  player.onGround = false;

  player.jumpCharge = 0;
  player.chargingJump = false;
}

  if (player.agarrado) {
  player.velX = 0;
  player.velY = 0;
} else {
  player.velX += move * MOVE_ACC * (dt / 1000);
  player.velX *= player.onGround ? GROUND_FRICTION : AIR_FRICTION;
  player.velX = clamp(player.velX, -MAX_HOR_SPEED, MAX_HOR_SPEED);
}

  player.velY += GRAVITY * (dt / 1000);
  player.x += player.velX * (dt / 1000);
  player.y += player.velY * (dt / 1000);

  if (player.y + player.height >= canvas.height - 25 && player.velY >= 0) {
    player.y = canvas.height - 25 - player.height;
    player.velY = 0;
    player.onGround = true;
  } else player.onGround = false;

  if (Math.random() < 0.005 * dificultad) crearLagarto();

  updateEnemigos(dt);
  updateObjects(dt);
  
    // ===== COMIDA CON FÍSICAS + COLISIÓN =====
for (let c of comidas) {
  c.velY += c.gravity * (dt / 1000);
  c.y += c.velY * (dt / 1000);

  // suelo
  if (c.y + c.h >= canvas.height - 25) {
    c.y = canvas.height - 25 - c.h;
    c.velY = 0;
  }

  // colisión con jugador
  if (
    player.x < c.x + c.w &&
    player.x + player.width > c.x &&
    player.y < c.y + c.h &&
    player.y + player.height > c.y
  ) {
    puntos += 10;
    crearComida();
    break;
  }
}

  updateParticulas();
  draw();
  requestAnimationFrame(loop);
}

/* ===== DIBUJO ===== */
function draw() {
  ctx.fillStyle = "#2C3440";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#222";
  ctx.fillRect(0, canvas.height - 25, canvas.width, 25);

    // ===== DIBUJO COMIDA =====
  ctx.fillStyle = "yellow";
  for (let c of comidas) {
    ctx.fillRect(c.x, c.y, c.w, c.h);
  }

  drawParticulas();

  for (let e of enemigos) {
  ctx.save();
  ctx.translate(e.x + e.w / 2, e.y);
  ctx.scale(e.facing, 1);

  if (e.sprite && e.sprite.complete && e.sprite.naturalWidth !== 0) {
  ctx.drawImage(e.sprite, -e.w / 2, 0, e.w, e.h);
} else {
  // Fallback: cuadrado verde si el PNG falla
  ctx.fillStyle = "lime";
  ctx.fillRect(-e.w / 2, 0, e.w, e.h);
}

  ctx.restore();
}

  for (let o of objetos) {
    if (o.resaltado) ctx.filter = "brightness(200%) grayscale(100%)";
    ctx.drawImage(o.sprite, o.x, o.y, o.w, o.h);
    ctx.filter = "none";
  }

  ctx.save();
  ctx.translate(player.x + player.width / 2, player.y);
  ctx.scale(player.facing, 1);
  ctx.drawImage(spriteJugador, -player.width / 2, 0, player.width, player.height);
  ctx.restore();

  ctx.fillStyle = "white";
  ctx.font = "20px Arial";
  ctx.fillText("TIEMPO: " + tiempoVivo.toFixed(1), 20, 30);
  ctx.fillText("PUNTOS: " + puntos, 20, 55);
  ctx.fillText("DIFICULTAD: " + dificultad, 20, 80);

}

/* ===== GAME OVER ===== */
function gameOver() {
  GAME_RUNNING = false;
  alert(
    "GAME OVER\n\n" +
    "TIEMPO: " + tiempoVivo.toFixed(1) + "\n" +
    "PUNTOS: " + puntos
  );
  location.reload()
} 