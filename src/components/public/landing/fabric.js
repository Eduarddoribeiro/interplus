/*
 * Tecido da camisa (WebGL): ondula, enruga onde o dedo encosta e
 * troca a estampa com uma dobra que atravessa a tela. Sem WebGL,
 * desenha a estampa num fundo vermelho liso.
 */
const PRINT_SIZE = 1024;
const FONT = '"Sofia Sans Extra Condensed", "Arial Narrow", sans-serif';

const VERTEX = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

const FRAGMENT = `precision highp float;
uniform vec2 R, M; uniform vec3 P, Q; uniform float t, A, k, d, px; uniform sampler2D X, Y;

// Altura do pano: dobras grandes, rugas do toque (A) e a dobra da troca (k)
float h(vec2 p) {
  vec2 q = p + .16 * vec2(sin(p.y * 2.3 + t * .5), sin(p.x * 1.9 - t * .4));
  float f = .46 * sin(q.x * 2.9 + q.y * 1.5 + t * .35 + 1.7 * sin(q.y * 1.7 - t * .22));
  f += .24 * sin(q.x * 6.3 - q.y * 2.6 + 2. * sin(q.y * 2.4 + t * .28));
  f += .07 * sin(q.x * 15. + 3.2 * sin(q.y * 3. + t * .2) + q.y * 4.);
  vec2 v = p - M; float l = length(v);
  f -= A * 1.15 * exp(-l * l * 9.);
  f += A * .3 * exp(-l * 2.4) * smoothstep(.04, .35, l) * sin(atan(v.y, v.x) * 8. + l * 3.);
  float w = (p.x + p.y * .25) * d - mix(-1.5, 1.5, k);
  return f + 1.1 * sin(k * 3.1416) * exp(-w * w * 13.);
}

float estampa(sampler2D s, vec2 u) {
  vec2 dentro = step(vec2(0.), u) * step(u, vec2(1.));
  return texture2D(s, u).a * dentro.x * dentro.y;
}

void main() {
  float s = min(R.x, R.y); vec2 p = (gl_FragCoord.xy * 2. - R) / s;
  float e = .012, c = h(p);
  vec2 g = vec2(h(p + vec2(e, 0.)) - c, h(p + vec2(0., e)) - c) / e;
  vec3 n = normalize(vec3(-g * .34, 1.));
  float L = dot(n, normalize(vec3(-.45, .6, .72)));
  float S = pow(max(dot(n, normalize(vec3(-.25, .42, .95))), 0.), 26.);
  vec2 m = gl_FragCoord.xy / px;
  float trama = sin(m.x * 1.9) * sin(m.y * 1.9 + 3.1416 * step(0., sin(m.x * .95)));
  float malha = 1. - .13 * smoothstep(.15, .9, trama);
  vec3 col = mix(vec3(.27, 0., .05), vec3(.86, .055, .17), smoothstep(.18, .95, L)) * malha + vec3(1., .42, .45) * S * .13;
  float W = (p.x + p.y * .25) * d - mix(-1.5, 1.5, k);
  float a = mix(
    estampa(Y, (p - Q.xy) / Q.z * .5 + .5 + n.xy * .014),
    estampa(X, (p - P.xy) / P.z * .5 + .5 + n.xy * .014),
    smoothstep(.05, -.05, W));
  col = mix(col, vec3(1., .985, .97) * (.7 + .34 * smoothstep(.1, .9, L)) * mix(1., malha, .35), a);
  gl_FragColor = vec4(col, 1.);
}`;

function createProgram(gl) {
  const program = gl.createProgram();

  [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(([type, source]) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  });

  gl.linkProgram(program);
  gl.useProgram(program);

  return program;
}

/** lines: ["8"] sai como número de camisa; ["Seguro", "atleta"], como frase. */
function paintPrint(canvas, lines) {
  const ctx = canvas.getContext("2d");
  const setFont = (size) => { ctx.font = `900 ${size}px ${FONT}`; };
  const middle = PRINT_SIZE / 2;

  ctx.clearRect(0, 0, PRINT_SIZE, PRINT_SIZE);
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  if (lines.length === 1 && lines[0].length < 3) {
    setFont(1152);
    ctx.fillText(lines[0], middle, 915);
    return;
  }

  setFont(100);
  const size = Math.min(430, ...lines.map((line) => (1000 / ctx.measureText(line).width) * 100));
  const lineHeight = size * 0.93;
  setFont(size);
  lines.forEach((line, index) => {
    ctx.fillText(line, middle, middle + (index - (lines.length - 1) / 2) * lineHeight + size * 0.3);
  });
}

/**
 * place: { x, y, size } da estampa, em unidades do menor lado da
 * tela (0,0 no centro, y para cima).
 */
export function createFabric(canvas, { still = false } = {}) {
  const print = document.createElement("canvas");
  print.width = print.height = PRINT_SIZE;

  const touch = { x: 0, y: 0, amount: 0, target: 0 };
  const change = { progress: 1, direction: 1 };
  let current = { lines: [""], place: { x: 0, y: 0, size: 0.9 } };
  let previous = current;

  let gl = null;
  let uniforms = {};
  let textures = [];

  const upload = (index, lines) => {
    paintPrint(print, lines);
    gl.activeTexture(gl.TEXTURE0 + index);
    gl.bindTexture(gl.TEXTURE_2D, textures[index]);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, print);
  };

  try {
    gl = canvas.getContext("webgl", { antialias: false, alpha: false });
    const program = createProgram(gl);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    uniforms = Object.fromEntries(
      ["R", "M", "P", "Q", "t", "A", "k", "d", "px", "X", "Y"].map((name) => [name, gl.getUniformLocation(program, name)]),
    );

    textures = [0, 1].map((index) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return texture;
    });
    gl.uniform1i(uniforms.X, 0);
    gl.uniform1i(uniforms.Y, 1);
  } catch {
    gl = null;
  }

  return {
    touch,

    /** Troca a estampa; direction 1 ou -1 é o lado de onde vem a dobra (0 = sem dobra). */
    setPrint(lines, place, direction = 0) {
      previous = direction ? current : { lines, place };
      current = { lines, place };
      change.direction = direction || 1;
      change.progress = direction && !still ? 0 : 1;
      if (gl) {
        upload(1, previous.lines);
        upload(0, lines);
      }
    },

    // A tela mudou de tamanho: a estampa só muda de lugar
    movePrint(place) {
      current.place = place;
      if (change.progress === 1) previous = current;
    },

    repaint() {
      if (gl) {
        upload(0, current.lines);
        upload(1, previous.lines);
      }
    },

    resize() {
      const density = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = canvas.clientWidth * density;
      canvas.height = canvas.clientHeight * density;
    },

    draw(now) {
      const { width, height } = canvas;
      touch.amount += (touch.target - touch.amount) * 0.12;
      change.progress = Math.min(1, change.progress + 0.026);

      if (!gl) {
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const size = Math.min(width, height * 0.44);
        ctx.fillStyle = "#b90f2b";
        ctx.fillRect(0, 0, width, height);
        paintPrint(print, current.lines);
        ctx.drawImage(print, (width - size) / 2, height * 0.14, size, size);
        return;
      }

      const toVector = ({ place }) => [place.x, place.y, place.size];
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uniforms.R, width, height);
      gl.uniform2f(uniforms.M, touch.x, touch.y);
      gl.uniform3fv(uniforms.P, toVector(current));
      gl.uniform3fv(uniforms.Q, toVector(previous));
      gl.uniform1f(uniforms.t, still ? 3 : now / 1000);
      gl.uniform1f(uniforms.A, touch.amount);
      gl.uniform1f(uniforms.k, change.progress);
      gl.uniform1f(uniforms.d, change.direction);
      gl.uniform1f(uniforms.px, width / canvas.clientWidth);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },

    destroy() {
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
