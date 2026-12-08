// ======================================================
// VARIABLES GENERALES DEL JUEGO
// ======================================================
let rivales = [];
let jugador;

let puntos = 0;
let nivel = 1;
let vida = 100;

let arriba = false;
let abajo = false;
let izquierda = false;
let derecha = false;
let perdido = false;

let golpeando = false;
let ultimoGolpe = 0;
let finGolpe = 0;
let siguienteRival = 0;

// Texturas 2D para los letreros en el mundo 3D
let texBoxing;
let texRingFight;
let coloresCamisetas = [];

// ======================================================
// SISTEMA DE SONIDO WEB (HTML5 Audio)
// ======================================================
const audioGolpe = new Audio("data/golpe.wav");
audioGolpe.volume = 0.8;

const audioRecibido = new Audio("data/recibir_golpe.wav");
audioRecibido.volume = 0.8;

const audioPublico = new Audio("data/publico.wav");
audioPublico.volume = 0.25;
audioPublico.loop = true;

let sonidoActivo = true;
let audioDesbloqueado = false;

function desbloquearAudio() {
  if (!sonidoActivo || audioDesbloqueado) return;
  audioPublico
    .play()
    .then(() => {
      audioDesbloqueado = true;
    })
    .catch(() => {});
}

function reproducirEfecto(audioBase) {
  if (!sonidoActivo) return;
  try {
    const instancia = audioBase.cloneNode();
    instancia.volume = audioBase.volume;
    instancia.play().catch(() => {});
  } catch (e) {}
}

function toggleSonido() {
  sonidoActivo = !sonidoActivo;
  const btn = document.getElementById("btn-sound");
  if (btn) btn.textContent = sonidoActivo ? "🔊" : "🔇";

  if (sonidoActivo) {
    audioPublico.play().catch(() => {});
  } else {
    audioPublico.pause();
  }
}

// ======================================================
// CONFIGURACIÓN INICIAL
// ======================================================
function setup() {
  const cnv = createCanvas(900, 650, WEBGL);
  cnv.parent("game-wrapper");
  pixelDensity(1);
  frameRate(60);

  // Colores del público precalculados para mejor rendimiento
  coloresCamisetas = [
    color(220, 45, 55),
    color(40, 110, 220),
    color(245, 175, 40),
    color(40, 175, 115),
    color(150, 75, 210),
    color(240, 240, 240),
    color(235, 100, 155),
    color(35, 175, 190)
  ];

  // Textura del texto central del ring ("BOXING")
  texBoxing = createGraphics(256, 80);
  texBoxing.clear();
  texBoxing.fill(255, 210, 90);
  texBoxing.textAlign(CENTER, CENTER);
  texBoxing.textSize(42);
  texBoxing.textStyle(BOLD);
  texBoxing.text("BOXING", 128, 40);

  // Textura de la pantalla del estadio ("RING FIGHT")
  texRingFight = createGraphics(400, 100);
  texRingFight.background(10, 15, 30);
  texRingFight.fill(255, 210, 90);
  texRingFight.textAlign(CENTER, CENTER);
  texRingFight.textSize(44);
  texRingFight.textStyle(BOLD);
  texRingFight.text("RING FIGHT", 200, 52);

  configurarControlesUI();
  iniciar();
}

// ======================================================
// INICIAR O REINICIAR EL JUEGO
// ======================================================
function iniciar() {
  rivales = [];
  jugador = createVector(450, 350);

  puntos = 0;
  nivel = 1;
  vida = 100;
  perdido = false;

  arriba = false;
  abajo = false;
  izquierda = false;
  derecha = false;
  golpeando = false;

  siguienteRival = millis() + 1500;
  rivales.push(new Rival(620, 350));

  actualizarHUD();
  const overlay = document.getElementById("gameover-overlay");
  if (overlay) overlay.classList.remove("visible");
}

// ======================================================
// CICLO PRINCIPAL DEL JUEGO
// ======================================================
function draw() {
  background(18, 22, 35);
  noStroke();

  // Cámara y perspectiva 3D
  camera(450, -650, 1050, 450, 0, 350, 0, 1, 0);
  perspective(PI / 3, width / height, 10, 3000);

  // Escenario
  dibujarPublico();
  dibujarRing();

  if (!perdido) {
    nivel = 1 + Math.floor(puntos / 3);
    moverJugador();

    // Crear nuevos rivales
    if (millis() > siguienteRival && rivales.length < 6) {
      rivales.push(new Rival(random(160, 740), random(200, 520)));
      siguienteRival = millis() + max(1200, 3500 - nivel * 150);
    }

    // Actualizar y dibujar rivales
    for (let i = 0; i < rivales.length; i++) {
      const r = rivales[i];
      r.mover();
      r.atacar();
      r.dibujar();
    }

    // Terminar animación del golpe
    if (millis() > finGolpe) {
      golpeando = false;
    }

    dibujarJugador();

    if (vida <= 0) {
      vida = 0;
      perdido = true;
      mostrarDerrota();
    }

    actualizarHUD();
  } else {
    for (let i = 0; i < rivales.length; i++) {
      rivales[i].dibujar();
    }
    dibujarJugador();
  }
}

// ======================================================
// DIBUJAR EL RING EN 3D
// ======================================================
function dibujarRing() {
  // Plataforma principal
  push();
  translate(450, 20, 350);
  fill(35, 40, 55);
  box(760, 30, 480);
  pop();

  // Lona del ring
  push();
  translate(450, 0, 350);
  fill(45, 110, 175);
  box(720, 5, 440);
  pop();

  // Círculo central
  push();
  translate(450, -4, 350);
  noFill();
  stroke(180, 210, 240);
  strokeWeight(3);
  rotateX(HALF_PI);
  ellipse(0, 0, 230, 230, 36);
  pop();

  // Texto central "BOXING"
  push();
  translate(450, -4.5, 350);
  rotateX(HALF_PI);
  noStroke();
  texture(texBoxing);
  plane(170, 52);
  pop();

  // Cuerdas del ring
  for (let i = 0; i < 3; i++) {
    const altura = -35 - i * 40;

    // Cuerda trasera
    push();
    translate(450, altura, 130);
    if (i === 1) fill(255);
    else fill(220, 35, 45);
    box(730, 7, 7);
    pop();

    // Cuerda delantera
    push();
    translate(450, altura, 570);
    if (i === 1) fill(255);
    else fill(220, 35, 45);
    box(730, 7, 7);
    pop();

    // Cuerda izquierda
    push();
    translate(90, altura, 350);
    fill(220, 35, 45);
    box(7, 7, 440);
    pop();

    // Cuerda derecha
    push();
    translate(810, altura, 350);
    fill(220, 35, 45);
    box(7, 7, 440);
    pop();
  }

  // Postes de las cuatro esquinas
  for (let x = 0; x < 2; x++) {
    for (let z = 0; z < 2; z++) {
      push();
      translate(90 + x * 720, -65, 130 + z * 440);
      fill(230, 35, 45);
      box(25, 160, 25);
      pop();
    }
  }

  // Fondo del escenario
  push();
  translate(450, -100, 650);
  fill(25, 28, 40);
  box(1000, 200, 20);
  pop();
}

// ======================================================
// MOVIMIENTO Y DIBUJO DEL JUGADOR
// ======================================================
function moverJugador() {
  const velocidad = 5;

  if (arriba) jugador.y -= velocidad;
  if (abajo) jugador.y += velocidad;
  if (izquierda) jugador.x -= velocidad;
  if (derecha) jugador.x += velocidad;

  jugador.x = constrain(jugador.x, 140, 760);
  jugador.y = constrain(jugador.y, 180, 520);
}

function dibujarJugador() {
  dibujarBoxeador(jugador.x, 0, jugador.y, true, golpeando);
}

// ======================================================
// CONSTRUCCIÓN DE LOS BOXEADORES
// ======================================================
function dibujarBoxeador(x, y, z, esJugador, golpe) {
  push();
  translate(x, y, z);

  // Sombra sobre la lona
  push();
  translate(0, -3.5, 0);
  rotateX(HALF_PI);
  fill(0, 0, 0, 90);
  noStroke();
  ellipse(0, 0, 45, 25, 14);
  pop();

  // Pierna izquierda
  push();
  translate(-10, -15, 0);
  fill(30);
  box(12, 35, 15);
  pop();

  // Pierna derecha
  push();
  translate(10, -15, 0);
  fill(30);
  box(12, 35, 15);
  pop();

  // Bota izquierda
  push();
  translate(-10, -2, 5);
  fill(15);
  box(18, 10, 25);
  pop();

  // Bota derecha
  push();
  translate(10, -2, 5);
  fill(15);
  box(18, 10, 25);
  pop();

  // Shorts
  push();
  translate(0, -38, 0);
  if (esJugador) fill(190, 25, 45);
  else fill(20, 75, 180);
  box(35, 25, 25);
  pop();

  // Cuerpo
  push();
  translate(0, -70, 0);
  if (esJugador) fill(205, 65, 55);
  else fill(35, 105, 190);
  box(38, 42, 25);
  pop();

  // Cabeza
  push();
  translate(0, -105, 0);
  fill(235, 185, 145);
  sphere(15, 12, 10);
  pop();

  // Cabello
  push();
  translate(0, -115, 0);
  fill(35);
  sphere(14, 12, 10);
  pop();

  // Brazo izquierdo
  push();
  translate(-27, -75, 0);
  fill(220, 165, 125);
  box(12, 35, 12);
  translate(0, -22, 0);
  fill(230, 25, 40);
  sphere(12, 10, 8);
  pop();

  // Brazo derecho y animación de golpe
  push();
  if (golpe) {
    translate(30, -90, 0);
  } else {
    translate(27, -75, 0);
  }
  fill(220, 165, 125);
  if (golpe) box(35, 12, 12);
  else box(12, 35, 12);

  if (golpe) translate(20, 0, 0);
  else translate(0, -22, 0);

  fill(230, 25, 40);
  sphere(13, 10, 8);
  pop();

  pop();
}

// ======================================================
// CLASE DE LOS RIVALES
// ======================================================
class Rival {
  constructor(x, z) {
    this.x = x;
    this.z = z;
    this.velocidad = random(1.5, 2.2) + nivel * 0.12;
    this.vidaMaxima = 2 + Math.floor(nivel / 2);
    this.vidaRival = this.vidaMaxima;
    this.ultimoAtaque = 0;
  }

  mover() {
    const dx = jugador.x - this.x;
    const dz = jugador.y - this.z;
    const distancia = dist(this.x, this.z, jugador.x, jugador.y);

    if (distancia > 45) {
      this.x += (dx / distancia) * this.velocidad;
      this.z += (dz / distancia) * this.velocidad;
    }

    this.x = constrain(this.x, 140, 760);
    this.z = constrain(this.z, 180, 520);
  }

  atacar() {
    const distancia = dist(this.x, this.z, jugador.x, jugador.y);
    const espera = max(800, 1400 - nivel * 40);

    if (distancia < 50 && millis() - this.ultimoAtaque > espera) {
      vida -= 5 + nivel;
      reproducirEfecto(audioRecibido);
      this.ultimoAtaque = millis();
    }
  }

  dibujar() {
    dibujarBoxeador(this.x, 0, this.z, false, false);

    // Fondo de la barra de vida
    push();
    translate(this.x, -155, this.z);
    fill(40);
    box(48, 7, 5);
    pop();

    // Vida actual del rival
    const anchoVida = map(this.vidaRival, 0, this.vidaMaxima, 0, 48);
    if (anchoVida > 0.5) {
      push();
      translate(this.x - 24 + anchoVida / 2, -155, this.z - 4);
      fill(50, 230, 90);
      box(anchoVida, 7, 5);
      pop();
    }
  }
}

// ======================================================
// SISTEMA DE GOLPES
// ======================================================
function golpear() {
  if (perdido) return;
  if (millis() - ultimoGolpe < 450) return;

  ultimoGolpe = millis();
  golpeando = true;
  finGolpe = millis() + 180;

  desbloquearAudio();
  reproducirEfecto(audioGolpe);

  for (let i = rivales.length - 1; i >= 0; i--) {
    const r = rivales[i];
    const distancia = dist(jugador.x, jugador.y, r.x, r.z);

    if (distancia < 85) {
      r.vidaRival--;

      if (r.vidaRival <= 0) {
        rivales.splice(i, 1);
        puntos++;
        vida = min(vida + 20, 100);
      }
    }
  }
}

// ======================================================
// MARCADOR Y DERROTA (HTML/CSS)
// ======================================================
function actualizarHUD() {
  const elPuntos = document.getElementById("hud-puntos");
  const elNivel = document.getElementById("hud-nivel");
  const elVida = document.getElementById("hud-vida");
  const elBarra = document.getElementById("vida-barra");

  if (elPuntos) elPuntos.textContent = puntos;
  if (elNivel) elNivel.textContent = nivel;
  if (elVida) elVida.textContent = vida;

  if (elBarra) {
    elBarra.style.width = constrain(vida, 0, 100) + "%";
    if (vida > 50) elBarra.style.backgroundColor = "#28dc5a";
    else if (vida > 25) elBarra.style.backgroundColor = "#ffaa1e";
    else elBarra.style.backgroundColor = "#f0282d";
  }
}

function mostrarDerrota() {
  actualizarHUD();
  const koPuntos = document.getElementById("ko-puntos");
  const koNivel = document.getElementById("ko-nivel");
  const overlay = document.getElementById("gameover-overlay");

  if (koPuntos) koPuntos.textContent = puntos;
  if (koNivel) koNivel.textContent = nivel;
  if (overlay) overlay.classList.add("visible");
}

// ======================================================
// CONTROLES DE TECLADO
// ======================================================
function keyPressed() {
  desbloquearAudio();

  if (keyCode === UP_ARROW || key === "w" || key === "W") arriba = true;
  if (keyCode === DOWN_ARROW || key === "s" || key === "S") abajo = true;
  if (keyCode === LEFT_ARROW || key === "a" || key === "A") izquierda = true;
  if (keyCode === RIGHT_ARROW || key === "d" || key === "D") derecha = true;

  if (key === " " && !perdido) {
    golpear();
  }

  if ((key === "r" || key === "R") && perdido) {
    iniciar();
  }

  if (
    keyCode === UP_ARROW ||
    keyCode === DOWN_ARROW ||
    keyCode === LEFT_ARROW ||
    keyCode === RIGHT_ARROW ||
    key === " "
  ) {
    return false;
  }
}

function keyReleased() {
  if (keyCode === UP_ARROW || key === "w" || key === "W") arriba = false;
  if (keyCode === DOWN_ARROW || key === "s" || key === "S") abajo = false;
  if (keyCode === LEFT_ARROW || key === "a" || key === "A") izquierda = false;
  if (keyCode === RIGHT_ARROW || key === "d" || key === "D") derecha = false;
}

// ======================================================
// CONTROLES TÁCTILES Y BOTONES DE INTERFAZ
// ======================================================
function configurarControlesUI() {
  const enlazarDireccion = (id, setter) => {
    const btn = document.getElementById(id);
    if (!btn) return;

    const activar = (e) => {
      e.preventDefault();
      desbloquearAudio();
      setter(true);
      btn.classList.add("active");
    };

    const desactivar = (e) => {
      e.preventDefault();
      setter(false);
      btn.classList.remove("active");
    };

    btn.addEventListener("pointerdown", activar);
    btn.addEventListener("pointerup", desactivar);
    btn.addEventListener("pointercancel", desactivar);
    btn.addEventListener("pointerleave", desactivar);
  };

  enlazarDireccion("btn-up", (v) => (arriba = v));
  enlazarDireccion("btn-down", (v) => (abajo = v));
  enlazarDireccion("btn-left", (v) => (izquierda = v));
  enlazarDireccion("btn-right", (v) => (derecha = v));

  const btnPunch = document.getElementById("btn-punch");
  if (btnPunch) {
    btnPunch.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      desbloquearAudio();
      btnPunch.classList.add("active");
      golpear();
    });
    const soltarGolpe = () => btnPunch.classList.remove("active");
    btnPunch.addEventListener("pointerup", soltarGolpe);
    btnPunch.addEventListener("pointercancel", soltarGolpe);
    btnPunch.addEventListener("pointerleave", soltarGolpe);
  }

  const btnRestart = document.getElementById("btn-restart");
  if (btnRestart) {
    btnRestart.addEventListener("click", () => {
      desbloquearAudio();
      iniciar();
    });
  }

  const btnSound = document.getElementById("btn-sound");
  if (btnSound) {
    btnSound.addEventListener("click", toggleSonido);
  }
}

// ======================================================
// PÚBLICO 2D Y GRADAS EN LOS TRES LADOS DEL RING
// ======================================================
function dibujarPublico() {
  push();
  noStroke();

  // Iluminación del estadio
  ambientLight(150, 150, 165);
  directionalLight(180, 180, 200, -0.3, 0.7, -0.5);

  // Gradas del fondo
  for (let fila = 0; fila < 3; fila++) {
    push();
    const altura = -45 - fila * 35;
    const profundidad = 690 + fila * 65;
    translate(450, altura, profundidad);
    fill(25, 30, 48);
    box(850, 25, 65);
    pop();

    for (let i = 0; i < 27; i++) {
      const x = 55 + i * 30;
      const y = -65 - fila * 35;
      const z = 680 + fila * 65;
      push();
      translate(x, y, z);
      dibujarPersona2D(i + fila * 27);
      pop();
    }
  }

  // Gradas del lado izquierdo
  for (let fila = 0; fila < 2; fila++) {
    push();
    translate(35, -45 - fila * 38, 350);
    rotateY(HALF_PI);
    fill(25, 30, 48);
    box(470, 25, 65);
    pop();

    for (let i = 0; i < 15; i++) {
      const zPos = 155 + i * 30;
      push();
      translate(35, -65 - fila * 38, zPos);
      rotateY(HALF_PI);
      dibujarPersona2D(i + fila * 15 + 100);
      pop();
    }
  }

  // Gradas del lado derecho
  for (let fila = 0; fila < 2; fila++) {
    push();
    translate(865, -45 - fila * 38, 350);
    rotateY(-HALF_PI);
    fill(25, 30, 48);
    box(470, 25, 65);
    pop();

    for (let i = 0; i < 15; i++) {
      const zPos = 155 + i * 30;
      push();
      translate(865, -65 - fila * 38, zPos);
      rotateY(-HALF_PI);
      dibujarPersona2D(i + fila * 15 + 200);
      pop();
    }
  }

  // Pantalla principal del estadio
  push();
  translate(450, -245, 900);
  fill(10, 15, 30);
  box(400, 100, 15);
  pop();

  // Marco amarillo
  push();
  translate(450, -245, 890);
  noFill();
  stroke(255, 190, 55);
  strokeWeight(4);
  box(410, 110, 4);
  noStroke();
  pop();

  // Texto de la pantalla
  push();
  translate(450, -245, 909);
  texture(texRingFight);
  plane(390, 92);
  pop();

  // Luces del estadio
  for (let i = 0; i < 4; i++) {
    push();
    const x = 100 + i * 235;
    translate(x, -230, 700);
    fill(45, 50, 70);
    box(15, 75, 15);
    fill(255, 225, 145);
    sphere(13, 10, 8);
    pop();
  }

  pop();
}

// ======================================================
// PERSONAS 2D DEL PÚBLICO (OPTIMIZADO PARA MÓVIL)
// ======================================================
function dibujarPersona2D(id) {
  const movimiento = sin(frameCount * 0.09 + id) * 0.6;
  const camiseta = coloresCamisetas[id % coloresCamisetas.length];

  rectMode(CENTER);

  // Cuerpo y camiseta
  fill(camiseta);
  rect(0, -14, 17, 23);

  // Cabeza
  fill(235, 190, 155);
  ellipse(0, -36, 16, 18, 8);

  // Cabello
  fill(35, 25, 25);
  rect(0, -43, 16, 6);

  // Brazo izquierdo animado
  push();
  translate(-10, -19, 0.5);
  rotate(movimiento - 0.5);
  fill(225, 175, 140);
  rect(0, -9, 5, 18);
  pop();

  // Brazo derecho animado
  push();
  translate(10, -19, 0.5);
  rotate(-movimiento + 0.5);
  fill(225, 175, 140);
  rect(0, -9, 5, 18);
  pop();
}
