// A small real-3D WebGL renderer: perspective camera, lit triangle meshes, fog.
// Every model in KAWAH — arena, stones, players, volcano — is built from these meshes.
const VERT = `
attribute vec3 aPos; attribute vec3 aNorm; attribute vec4 aCol;
uniform mat4 uMvp; uniform vec3 uCam;
varying vec4 vCol; varying vec3 vNorm; varying float vFog;
void main(){ vec4 w = vec4(aPos,1.0); gl_Position = uMvp * w; vCol = aCol; vNorm = aNorm;
  vFog = clamp((distance(uCam, aPos) - 34.0) / 46.0, 0.0, 0.72); }`;
const FRAG = `
precision mediump float; varying vec4 vCol; varying vec3 vNorm; varying float vFog;
void main(){ vec3 n = normalize(vNorm); vec3 sun = normalize(vec3(-0.45, 0.85, 0.35));
  float diff = max(dot(n, sun), 0.0); float rim = pow(1.0 - abs(n.y), 2.0) * 0.10;
  vec3 col = vCol.rgb * (0.60 + 0.58 * diff) + rim;
  col = mix(col, vec3(0.13,0.16,0.24), vFog);
  gl_FragColor = vec4(col, vCol.a); }`;

function perspective(fov, aspect, near, far) {
  const f = 1 / Math.tan(fov / 2), m = new Float32Array(16);
  m[0] = f / aspect; m[5] = f; m[10] = (far + near) / (near - far); m[11] = -1;
  m[14] = 2 * far * near / (near - far); return m;
}
function lookAt(eye, at, up) {
  const z = norm3(sub3(eye, at)), x = norm3(cross3(up, z)), y = cross3(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
    -dot3(x, eye), -dot3(y, eye), -dot3(z, eye), 1]);
}
function mul4(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm3 = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
export const shade = (c, f) => [c[0] * f, c[1] * f, c[2] * f];

export class Renderer3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl', { antialias: true, preserveDrawingBuffer: true });
    if (!this.gl) throw new Error('WebGL unavailable');
    const gl = this.gl;
    const compile = (type, src) => {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog); gl.useProgram(prog);
    this.prog = prog;
    this.buffer = gl.createBuffer();
    this.loc = {
      pos: gl.getAttribLocation(prog, 'aPos'), norm: gl.getAttribLocation(prog, 'aNorm'),
      col: gl.getAttribLocation(prog, 'aCol'), mvp: gl.getUniformLocation(prog, 'uMvp'),
      cam: gl.getUniformLocation(prog, 'uCam'),
    };
    this.verts = []; this.alphaVerts = [];
    this.camera = { eye: [0, 25, 21.5], at: [0, 0, 0.4], fov: 0.72 };
  }
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(this.canvas.clientWidth * dpr), h = Math.floor(this.canvas.clientHeight * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }
  begin(camera) {
    this.resize();
    if (camera) this.camera = camera;
    this.verts.length = 0; this.alphaVerts.length = 0;
  }
  tri(a, b, c, color, alpha = 1) {
    const n = norm3(cross3(sub3(b, a), sub3(c, a)));
    const sink = alpha < 1 ? this.alphaVerts : this.verts;
    for (const p of [a, b, c]) sink.push(p[0], p[1], p[2], n[0], n[1], n[2], color[0], color[1], color[2], alpha);
  }
  quad(a, b, c, d, color, alpha = 1) { this.tri(a, b, c, color, alpha); this.tri(a, c, d, color, alpha); }
  // Axis-aligned box centred at (x,y,z) with full sizes; optional yaw around Y.
  box(x, y, z, sx, sy, sz, color, yaw = 0, alpha = 1) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2, cs = Math.cos(yaw), sn = Math.sin(yaw);
    const P = (dx, dy, dz) => [x + dx * cs - dz * sn, y + dy, z + dx * sn + dz * cs];
    const c = [P(-hx,-hy,-hz),P(hx,-hy,-hz),P(hx,hy,-hz),P(-hx,hy,-hz),P(-hx,-hy,hz),P(hx,-hy,hz),P(hx,hy,hz),P(-hx,hy,hz)];
    this.quad(c[3], c[2], c[6], c[7], shade(color, 1.08), alpha); // top
    this.quad(c[1], c[0], c[3], c[2], shade(color, 0.72), alpha);
    this.quad(c[4], c[5], c[6], c[7], shade(color, 0.92), alpha);
    this.quad(c[0], c[4], c[7], c[3], shade(color, 0.82), alpha);
    this.quad(c[5], c[1], c[2], c[6], shade(color, 0.86), alpha);
    this.quad(c[0], c[1], c[5], c[4], shade(color, 0.6), alpha);
  }
  cylinder(x, y, z, r, h, color, seg = 20, alpha = 1) {
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const p = (a, yy) => [x + Math.cos(a) * r, yy, z + Math.sin(a) * r];
      this.quad(p(a0, y), p(a1, y), p(a1, y + h), p(a0, y + h), shade(color, 0.82 + 0.18 * Math.cos(a0 - 0.7)), alpha);
      this.tri([x, y + h, z], p(a1, y + h), p(a0, y + h), shade(color, 1.1), alpha);
    }
  }
  disc(x, y, z, r, color, seg = 40, alpha = 1) {
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      this.tri([x, y, z], [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r], [x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], color, alpha);
    }
  }
  ring(x, y, z, rIn, rOut, color, seg = 48, alpha = 1) {
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const p = (a, r) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
      this.quad(p(a0, rIn), p(a1, rIn), p(a1, rOut), p(a0, rOut), color, alpha);
    }
  }
  sphere(x, y, z, r, color, seg = 12, alpha = 1) {
    for (let i = 0; i < seg; i++) {
      const t0 = i / seg * Math.PI, t1 = (i + 1) / seg * Math.PI;
      for (let j = 0; j < seg; j++) {
        const p0 = j / seg * Math.PI * 2, p1 = (j + 1) / seg * Math.PI * 2;
        const P = (t, p) => [x + r * Math.sin(t) * Math.cos(p), y + r * Math.cos(t), z + r * Math.sin(t) * Math.sin(p)];
        this.quad(P(t0, p0), P(t0, p1), P(t1, p1), P(t1, p0), shade(color, 0.85 + 0.3 * Math.sin(t0)), alpha);
      }
    }
  }
  cone(x, y, z, r, h, color, seg = 18, alpha = 1) {
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      this.tri([x, y + h, z], [x + Math.cos(a0) * r, y, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, y, z + Math.sin(a1) * r],
        shade(color, 0.75 + 0.35 * Math.max(0, Math.cos(a0 - 0.8))), alpha);
    }
  }
  // A beam between two 3D points (broom shafts, aim line, lantern arms).
  beam(a, b, thickness, color, alpha = 1) {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const yaw = Math.atan2(b[2] - a[2], b[0] - a[0]);
    if (Math.abs(b[1] - a[1]) < 0.02) { this.box(mid[0], mid[1], mid[2], len, thickness, thickness, color, -yaw, alpha); return; }
    const steps = 7;
    for (let i = 0; i < steps; i++) {
      const t = (i + 0.5) / steps;
      this.box(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, thickness, thickness, thickness, color, 0, alpha);
    }
  }
  flush() {
    const gl = this.gl;
    gl.clearColor(0.16, 0.20, 0.34, 1); // dawn over the crater
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    const mvp = mul4(perspective(this.camera.fov, aspect, 0.1, 160), lookAt(this.camera.eye, this.camera.at, [0, 1, 0]));
    gl.uniformMatrix4fv(this.loc.mvp, false, mvp);
    gl.uniform3fv(this.loc.cam, this.camera.eye);
    const draw = (verts) => {
      if (!verts.length) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.DYNAMIC_DRAW);
      const stride = 10 * 4;
      gl.enableVertexAttribArray(this.loc.pos); gl.vertexAttribPointer(this.loc.pos, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(this.loc.norm); gl.vertexAttribPointer(this.loc.norm, 3, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(this.loc.col); gl.vertexAttribPointer(this.loc.col, 4, gl.FLOAT, false, stride, 24);
      gl.drawArrays(gl.TRIANGLES, 0, verts.length / 10);
    };
    draw(this.verts);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    draw(this.alphaVerts);
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
}
