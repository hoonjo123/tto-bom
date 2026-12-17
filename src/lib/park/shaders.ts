import { TOWER } from "./layout";

const HEADER = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
`;

const WIND = `
uniform float uTime;
vec3 blow(vec3 p, float sway) {
  float gust = sin(p.x * .11 + p.z * .07 + uTime * .55) * .5 + .5;
  float wave = sin(uTime * 1.5 + p.x * .5 + p.z * .37) + sin(uTime * 2.3 + p.z * .8) * .5;
  return p + vec3(wave * .16 + gust * .12, wave * .035, wave * .09) * sway * (.45 + gust);
}
`;

const LIGHTING = `
uniform vec3 uEye;
uniform vec3 uSun;
uniform vec3 uLight;
uniform vec3 uAmbientSky;
uniform vec3 uAmbientGround;
uniform vec3 uFog;
uniform vec3 uHorizon;
uniform float uNight;
uniform float uClipY;
uniform vec4 uHero;
uniform mat4 uShadowView;
uniform sampler2DShadow uShadow;
uniform sampler2D uLamp;

const vec2 MAP = vec2(161.28, 90.72);

vec2 mapUv(vec2 p) {
  return p / MAP + .5;
}

float sunlit(vec3 p, vec3 n) {
  vec3 q = (uShadowView * vec4(p + n * .09, 1.)).xyz * .5 + .5;
  vec2 edge = abs(q.xy - .5);
  float fade = smoothstep(.5, .42, max(edge.x, edge.y));
  if (fade <= 0.) return 1.;
  float size = 1. / float(textureSize(uShadow, 0).x);
  float sum = 0.;
  sum += texture(uShadow, vec3(q.xy + vec2(-.7, -.4) * size * 1.6, q.z - .0012));
  sum += texture(uShadow, vec3(q.xy + vec2(.4, -.7) * size * 1.6, q.z - .0012));
  sum += texture(uShadow, vec3(q.xy + vec2(.7, .4) * size * 1.6, q.z - .0012));
  sum += texture(uShadow, vec3(q.xy + vec2(-.4, .7) * size * 1.6, q.z - .0012));
  return mix(1., sum * .25, fade);
}

uniform float uHaze;
vec3 mist(vec3 color, vec3 p) {
  float far = length(p - uEye);
  float amount = 1. - exp(-max(far - 16., 0.) * uHaze);
  return mix(color, uFog, min(amount, .86));
}

vec3 illuminate(vec3 color, vec3 n, vec3 p, float wrap, float shadow) {
  float facing = smoothstep(-wrap, 1., dot(n, uSun));
  vec3 ambient = mix(uAmbientGround, uAmbientSky, n.y * .5 + .5);
  float hero = length((p - uHero.xyz) * vec3(1., 1.4, 1.));
  ambient *= 1. - .34 * smoothstep(uHero.w, uHero.w * .25, hero) * step(.4, n.y);
  vec3 lit = color * (ambient + uLight * facing * shadow);
  vec2 lamp = texture(uLamp, mapUv(p.xz)).rg;
  lit += color * vec3(1., .68, .36) * (pow(lamp.r, .75) * .92 + .1) * uNight * smoothstep(7.5, 1.5, p.y);
  return lit;
}
`;

const FADE = `
uniform vec4 uSightline;
void fadeNear(vec3 p, float from, float to) {
  float near = length(p - uEye);
  vec3 gap = uSightline.xyz - uEye;
  float reach = length(gap);
  float along = dot(p - uEye, gap / reach);
  float aside = length(p - uEye - gap / reach * along);
  if (to > 0. && p.y > uSightline.y - .55 && along > 0. && along < reach - 1. && aside < uSightline.w) {
    near = min(near, mix(from, to, .12 + .88 * smoothstep(uSightline.w * .55, uSightline.w, aside)));
  }
  if (near < to) {
    vec2 cell = mod(floor(gl_FragCoord.xy), 4.);
    float order = fract((cell.x * 4. + cell.y * 9. + cell.x * cell.y * 3.) / 16.);
    if (order >= (near - from) / (to - from)) discard;
  }
}
`;

const NOISE = `
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float petals(vec2 p, float density) {
  vec2 i = floor(p);
  vec2 f = fract(p) - .5;
  float h = hash(i);
  if (h > density) return 0.;
  f -= (vec2(hash(i + 7.), hash(i + 13.)) - .5) * .5;
  float a = h * 60.;
  f = mat2(cos(a), -sin(a), sin(a), cos(a)) * f;
  return smoothstep(.24, .19, length(f * vec2(1., 1.6)));
}
`;

export const SOLID = {
  vertex: `${HEADER}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aColor;
uniform mat4 uView;
uniform mat4 uModel;
out vec3 vPosition;
out vec3 vNormal;
out vec4 vColor;
void main() {
  vec4 p = uModel * vec4(aPosition, 1.);
  vPosition = p.xyz;
  vNormal = mat3(uModel) * aNormal;
  vColor = aColor;
  gl_Position = uView * p;
}`,
  fragment: `${HEADER}${LIGHTING}${FADE}
in vec3 vPosition;
in vec3 vNormal;
in vec4 vColor;
uniform float uFur;
uniform float uFade;
uniform float uShine;
out vec4 outColor;
void main() {
  if (vPosition.y < uClipY) discard;
  fadeNear(vPosition, uFade * .5, uFade);
  vec3 n = normalize(vNormal);
  vec3 eye = normalize(uEye - vPosition);
  float shadow = uFur > 0. ? mix(1., sunlit(vPosition, n), .55) : sunlit(vPosition, n);
  vec3 color = illuminate(vColor.rgb, n, vPosition, mix(.25, .9, uFur), shadow);
  color *= 1. + uShine * (1. - uNight * .7) * step(.25, vColor.a);
  float rim = pow(1. - max(dot(n, eye), 0.), 2.4);
  color += rim * uFur * (uAmbientSky * .22 + uLight * .12) * vColor.rgb;
  vec3 glow = mix(vColor.rgb, vec3(1., .84, .52), .55) * 1.18;
  color = mix(color, glow, vColor.a * uNight * .95);
  outColor = vec4(mist(color, vPosition), 1.);
}`,
};

export const SKIN = {
  vertex: `${HEADER}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aColor;
layout(location = 3) in float aBone;
uniform mat4 uView;
uniform mat4 uBones[8];
out vec3 vPosition;
out vec3 vNormal;
out vec4 vColor;
void main() {
  mat4 model = uBones[int(aBone + .5)];
  vec4 p = model * vec4(aPosition, 1.);
  vPosition = p.xyz;
  vNormal = mat3(model) * aNormal;
  vColor = aColor;
  gl_Position = uView * p;
}`,
  fragment: SOLID.fragment,
};

export const FOLIAGE = {
  vertex: `${HEADER}${WIND}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;
layout(location = 3) in vec4 aTint;
uniform mat4 uView;
out vec3 vPosition;
out vec3 vNormal;
out vec2 vUv;
out vec3 vTint;
void main() {
  vec3 p = blow(aPosition, aTint.a);
  vPosition = p;
  vNormal = aNormal;
  vUv = aUv;
  vTint = aTint.rgb * 1.275;
  gl_Position = uView * vec4(p, 1.);
}`,
  fragment: `${HEADER}${LIGHTING}${FADE}
in vec3 vPosition;
in vec3 vNormal;
in vec2 vUv;
in vec3 vTint;
uniform sampler2D uAtlas;
out vec4 outColor;
void main() {
  if (vPosition.y < uClipY) discard;
  vec4 texel = texture(uAtlas, vUv);
  if (texel.a < .42) discard;
  fadeNear(vPosition, 1.6, 4.4);
  vec3 eye = normalize(uEye - vPosition);
  vec3 side = normalize(cross(dFdx(vPosition), dFdy(vPosition)));
  if (abs(dot(side, eye)) < .2 + texel.a * .06) discard;
  vec3 n = normalize(vNormal);
  float shadow = mix(1., sunlit(vPosition, n * 4.), .42);
  vec3 color = illuminate(texel.rgb * vTint, n, vPosition, .85, shadow);
  color += texel.rgb * texel.rgb * (uAmbientGround + uLight) * .07;
  float through = pow(max(dot(-eye, uSun), 0.), 3.);
  color += texel.rgb * uLight * through * .55 * shadow;
  outColor = vec4(mist(color, vPosition), 1.);
}`,
};

export const SHADOW_SOLID = {
  vertex: `${HEADER}
layout(location = 0) in vec3 aPosition;
uniform mat4 uView;
void main() {
  gl_Position = uView * vec4(aPosition, 1.);
}`,
  fragment: `${HEADER}
void main() {}`,
};

export const SHADOW_FOLIAGE = {
  vertex: `${HEADER}
layout(location = 0) in vec3 aPosition;
layout(location = 2) in vec2 aUv;
uniform mat4 uView;
out vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = uView * vec4(aPosition, 1.);
}`,
  fragment: `${HEADER}
in vec2 vUv;
uniform sampler2D uAtlas;
void main() {
  if (texture(uAtlas, vUv).a < .5) discard;
}`,
};

export const GROUND = {
  vertex: `${HEADER}
layout(location = 0) in vec2 aPosition;
uniform mat4 uView;
out vec3 vPosition;
void main() {
  vPosition = vec3(aPosition.x, 0., aPosition.y);
  gl_Position = uView * vec4(vPosition, 1.);
}`,
  fragment: `${HEADER}${LIGHTING}${NOISE}
in vec3 vPosition;
uniform sampler2D uShape;
uniform sampler2D uGrass;
uniform sampler2D uStone;
uniform sampler2D uPlank;
out vec4 outColor;
float band(float value, float from, float to, float soft) {
  return smoothstep(from - soft, from + soft, value) * smoothstep(to + soft, to - soft, value);
}
void main() {
  vec2 p = vPosition.xz;
  vec3 shape = (texture(uShape, mapUv(p)).rgb * 255. - 128.) * .03;
  float path = shape.r;
  float lake = shape.g;
  float deck = shape.b;
  if (lake < 0. && deck > -.1) discard;
  if (lake < -.06) discard;
  float soft = clamp(fwidth(path) * .8, .012, .25);
  float tone = noise(p * .16) * .6 + noise(p * .5) * .4;
  vec3 grass = texture(uGrass, p * .28).rgb * mix(vec3(.93, .97, .9), vec3(1.1, 1.06, .96), tone);
  grass *= 1. - .22 * smoothstep(.75, .1, min(path, lake));
  vec3 stone = texture(uStone, p * .24).rgb * mix(.95, 1.05, noise(p * .3));
  float plaza = length(p - vec2(0., 28.08));
  float ring = smoothstep(.08, .0, abs(fract(plaza / 2.4) - .5) * 2.4 - .16) * step(plaza, 14.2) * step(4.4, plaza);
  stone = mix(stone, vec3(.72, .57, .5), ring * .6);
  stone *= 1. - .12 * smoothstep(-.7, -.1, path);
  float isPath = smoothstep(soft, -soft, path);
  vec3 color = mix(grass, stone, isPath);
  float curb = band(path, .02, .3, soft);
  vec2 along = normalize(vec2(dFdx(path), dFdy(path)) + 1e-5);
  float joint = smoothstep(.04, .0, abs(fract((p.x + p.y) * .62) - .5));
  vec3 curbColor = vec3(.86, .8, .74) * (1. - joint * .25);
  color = mix(color, curbColor, curb);
  color *= 1. - .3 * band(path, .3, .36, soft);
  float coping = band(lake, -.1, .75, soft);
  float copingJoint = smoothstep(.03, .0, abs(fract((p.x - p.y) * .5) - .5));
  color = mix(color, vec3(.84, .77, .7) * (.96 + .08 * noise(p * 3.)) * (1. - copingJoint * .22), coping * smoothstep(-.3, .1, path));
  color *= 1. - .28 * band(lake, .75, .82, soft);
  float isDeck = smoothstep(soft, -soft, deck);
  vec3 plank = texture(uPlank, p.yx * vec2(.32, .36)).rgb * 1.04;
  color = mix(color, plank, isDeck);
  color *= 1. - .35 * band(deck, -.1, .03, soft);
  float bloom = texture(uLamp, mapUv(p)).g;
  float far = length(vPosition - uEye);
  float detail = smoothstep(46., 10., far);
  float density = bloom * .5 + .02;
  float fallen = max(petals(p * 5.2, density * .62), petals(p * 4.1 + 31., density * .5));
  vec3 petalColor = mix(vec3(.98, .77, .83), vec3(1., .88, .92), hash(floor(p * 5.2)));
  color = mix(color, petalColor, fallen * .92 * detail);
  color = mix(color, petalColor, bloom * .13 * (1. - detail * .55));
  float shadow = sunlit(vPosition, vec3(0., 1., 0.));
  color = illuminate(color, vec3(0., 1., 0.), vPosition, .1, shadow);
  outColor = vec4(mist(color, vPosition), 1.);
}`,
};

export const WATER = {
  vertex: `${HEADER}
layout(location = 0) in vec2 aPosition;
uniform mat4 uView;
uniform float uLevel;
out vec3 vPosition;
void main() {
  vPosition = vec3(aPosition.x, uLevel, aPosition.y);
  gl_Position = uView * vec4(vPosition, 1.);
}`,
  fragment: `${HEADER}${LIGHTING}${NOISE}
in vec3 vPosition;
uniform float uTime;
uniform vec2 uSize;
uniform vec3 uWater;
uniform vec3 uDeep;
uniform vec4 uBoats[3];
uniform sampler2D uShape;
uniform sampler2D uMirror;
out vec4 outColor;
void main() {
  vec2 p = vPosition.xz;
  float lake = (texture(uShape, mapUv(p)).g * 255. - 128.) * .03;
  if (lake > .5) discard;
  float far = length(vPosition - uEye);
  vec2 flow = vec2(uTime * .22, uTime * .13);
  float a = noise(p * .9 + flow);
  float b = noise(p * 2.1 - flow.yx * 1.4);
  float c = noise(vec2(p.x * .35, p.y * 1.3) + flow * .5);
  vec2 ripple = vec2(a - .5 + (b - .5) * .6, c - .5 + (b - .5) * .5);
  vec2 uv = gl_FragCoord.xy / uSize;
  float strength = .03 / (1. + far * .025);
  vec3 mirror = texture(uMirror, uv + ripple * vec2(strength, strength * 1.5)).rgb;
  vec3 eye = normalize(uEye - vPosition);
  float fresnel = pow(1. - max(eye.y, 0.), 2.6);
  float shore = smoothstep(-3.2, -.1, lake);
  vec3 base = mix(uDeep, uWater, clamp(.35 + shore * .5 + (a - .5) * .25, 0., 1.));
  float shadow = sunlit(vPosition, vec3(0., 1., 0.));
  base *= mix(.82, 1., shadow);
  vec3 color = mix(base, mirror, clamp(.2 + fresnel * .68, 0., .86));
  float streak = smoothstep(.66, .78, noise(vec2(p.x * .5, p.y * 2.4) + flow)) * smoothstep(60., 8., far);
  color += streak * .075 * (uLight + .3);
  vec3 n = normalize(vec3(ripple.x * .5, 1., ripple.y * .5));
  float spark = pow(max(dot(reflect(-eye, n), uSun), 0.), 180.);
  color += spark * uLight * 1.6;
  float foam = smoothstep(.07, .0, abs(lake + .12 + (a - .5) * .12));
  color = mix(color, vec3(1.) * (uAmbientSky + uLight * .5), foam * .35);
  for (int index = 0; index < 3; index += 1) {
    vec4 boat = uBoats[index];
    vec2 gap = p - boat.xy;
    float s = sin(boat.z);
    float k = cos(boat.z);
    float front = gap.x * s + gap.y * k;
    float side = abs(gap.x * k - gap.y * s);
    float hull = length(vec2(side / 1.42, front / 2.5));
    float around = smoothstep(.16, .0, abs(hull - 1.05 - (a - .5) * .16));
    float behind = -front - .6;
    float arm = smoothstep(.34, .0, abs(side - .75 - behind * .3)) * step(0., behind) * smoothstep(11., 1., behind);
    float stir = smoothstep(.9, .0, side) * step(1.6, behind) * smoothstep(8., 2., behind) * smoothstep(.4, .7, b);
    float wake = around * .4 + (arm * .55 + stir * .4) * min(boat.w * .7, 1.) * (.5 + b * .7);
    color = mix(color, uAmbientSky + uLight * .55, clamp(wake, 0., .8));
  }
  float gather = smoothstep(.45, .8, noise(p * .22 + 4.)) * .34 + smoothstep(-2.2, -.2, lake) * .16;
  vec2 drift = p + vec2(uTime * .05, sin(uTime * .2) * .1);
  float floating = petals(drift * 3.6, gather) * smoothstep(50., 8., far);
  color = mix(color, vec3(1., .84, .89) * (uAmbientSky + uLight * .6), floating * .92);
  outColor = vec4(mist(color, vPosition), 1.);
}`,
};

export const SKY = {
  vertex: `${HEADER}
out vec2 vPoint;
void main() {
  vPoint = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(vPoint, 1., 1.);
}`,
  fragment: `${HEADER}${NOISE}
in vec2 vPoint;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uForward;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uGlow;
uniform vec3 uCloud;
uniform vec3 uSun;
uniform float uNight;
uniform float uTime;
out vec4 outColor;
void main() {
  vec3 d = normalize(uForward + uRight * vPoint.x + uUp * vPoint.y);
  float h = max(d.y, 0.);
  vec3 color = mix(uHorizon, uZenith, 1. - exp(-h * 3.2));
  float sun = max(dot(d, uSun), 0.);
  color += uGlow * (pow(sun, 10.) * .22 + smoothstep(.9965, .9985, sun) * .75);
  if (d.y > .02) {
    vec2 p = d.xz / (d.y + .22) * 1.5 + uTime * .008;
    float cloud = noise(p) * .55 + noise(p * 2.2 + 3.) * .3 + noise(p * 4.7) * .15;
    color = mix(color, uCloud, smoothstep(.5, .78, cloud) * .72 * smoothstep(.02, .2, d.y));
    vec2 s = d.xz / (d.y + .35) * 46.;
    float star = step(.985, hash(floor(s))) * smoothstep(.32, .05, length(fract(s) - .5));
    color += star * smoothstep(.7, 1., uNight) * .8 * (.6 + .4 * sin(uTime * 2. + hash(floor(s)) * 30.));
  }
  outColor = vec4(color, 1.);
}`,
};

export const TOWN = {
  vertex: `${HEADER}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aColor;
uniform mat4 uView;
out vec3 vPosition;
out vec3 vNormal;
out vec4 vColor;
void main() {
  vPosition = aPosition;
  vNormal = aNormal;
  vColor = aColor;
  gl_Position = uView * vec4(aPosition, 1.);
}`,
  fragment: `${HEADER}${LIGHTING}${NOISE}
in vec3 vPosition;
in vec3 vNormal;
in vec4 vColor;
uniform float uTime;
uniform vec3 uWater;
uniform vec3 uDeep;
uniform vec3 uZenith;
out vec4 outColor;
const vec2 TOWER = vec2(${TOWER.x.toFixed(2)}, ${TOWER.z.toFixed(2)});
const vec2 BLOCK = vec2(40., 42.6667);
float dash(float across, float along, float soft) {
  return smoothstep(.16 + soft, .1, abs(across)) * step(fract(along / 7.), .5);
}
void main() {
  vec3 p = vPosition;
  vec3 n = normalize(vNormal);
  vec3 eye = normalize(uEye - p);
  float kind = vColor.a;
  vec3 color = vColor.rgb;
  float facing = smoothstep(-.35, 1., dot(n, uSun));
  vec3 light = mix(uAmbientGround, uAmbientSky, n.y * .5 + .5) + uLight * facing;
  vec3 glow = vec3(0.);
  if (kind > .9) {
    float a = noise(p.xz * .09 + uTime * .12);
    float b = noise(vec2(p.x * .05, p.z * .4) + uTime * .1);
    float fresnel = pow(1. - max(eye.y, 0.), 2.2);
    color = mix(mix(uDeep, uWater, .35 + a * .4), uHorizon, fresnel * .75);
    color += smoothstep(.62, .85, b) * .1 * (uLight + .25);
    vec3 m = normalize(vec3((a - .5) * .5, 1., (b - .5) * .5));
    color += pow(max(dot(reflect(-eye, m), uSun), 0.), 40.) * uLight * .9;
    outColor = vec4(mist(color, p), 1.);
    return;
  }
  if (kind > .75) {
    vec2 around = p.xz - TOWER;
    vec2 cell = vec2(atan(around.x, around.y) * 24., p.y / 2.7);
    vec2 f = fract(cell);
    float blur = clamp(max(fwidth(cell.y) * 1.5 - .3, 0.), 0., 1.);
    float floorLine = mix(smoothstep(.16, .08, f.y), .12, blur);
    float fin = mix(smoothstep(.12, .05, abs(f.x - .5)), .1, blur);
    float high = smoothstep(20., 165., p.y);
    vec3 sky = mix(uHorizon, uZenith, .25 + high * .4);
    float edge = pow(1. - max(dot(n, eye), 0.), 2.);
    color = mix(color * light, sky * 1.04, .36 + edge * .4);
    color *= 1. - floorLine * .2;
    color = mix(color, color * 1.18 + .03, fin);
    color += pow(max(dot(reflect(-eye, n), uSun), 0.), 14.) * uLight * .7;
    float who = hash(floor(cell * vec2(.5, 1.)) + 3.);
    float lit = mix(step(.26, who) * (1. - floorLine) * (1. - fin * .7), .58, blur) * smoothstep(.97, .5, high);
    vec3 warm = mix(vec3(1., .7, .34), vec3(1., .88, .62), who);
    float dusk = smoothstep(.3, 1., uNight);
    color = mix(color, warm * (.75 + who * .3), lit * dusk * .8);
    color += vec3(.95, .72, .92) * dusk * smoothstep(.83, .97, p.y / 168.) * .85;
    outColor = vec4(mix(color, mist(color, p), .5), 1.);
    return;
  }
  if (kind > .65) {
    vec3 shine = mix(vec3(1., .9, .72), vec3(1., .84, .95), smoothstep(120., 160., p.y));
    color = mix(color * light, shine * 1.1, smoothstep(.2, .9, uNight));
    outColor = vec4(mix(color, mist(color, p), .45), 1.);
    return;
  }
  if (kind > .3) {
    if (abs(n.y) < .5) {
      bool isGlass = kind > .5;
      vec2 size = isGlass ? vec2(2.6, 3.4) : vec2(3.3, 3.4);
      vec2 cell = vec2(abs(n.x) > .5 ? p.z : p.x, p.y) / size;
      vec2 f = fract(cell);
      float blur = clamp(max(fwidth(cell.x), fwidth(cell.y)) * 1.6 - .35, 0., 1.);
      vec2 low = isGlass ? vec2(.06, .1) : vec2(.24, .28);
      float pane = step(low.x, f.x) * step(f.x, 1. - low.x) * step(low.y, f.y) * step(f.y, 1. - low.y * .6);
      pane = mix(pane, isGlass ? .72 : .3, blur);
      vec3 sky = mix(uHorizon, vec3(.55, .75, .9) * (uAmbientSky + .1), .5);
      vec3 glass = isGlass ? mix(color * .82, sky, .35 + .25 * smoothstep(0., 60., p.y)) : mix(color * .62, sky * .8, .4);
      color = mix(color * (isGlass ? 1.05 : 1.), glass, pane);
      float who = hash(floor(cell) + floor(p.xz / 9.) * 3.1 + abs(n.x) * 17.);
      float lit = mix(step(.56, who), .42, blur) * pane;
      glow = mix(vec3(1., .8, .48), vec3(1., .93, .78), hash(floor(cell) + 5.)) * lit * smoothstep(.25, 1., uNight) * .95;
      color *= mix(.8, 1., smoothstep(0., 9., p.y));
    }
  } else if (kind > .1) {
    vec2 line = mod(p.xz - vec2(100., 64.) + BLOCK * .5, BLOCK) - BLOCK * .5;
    float far = length(p - uEye);
    float soft = far * .0016;
    float marks = dash(line.x, p.z, soft) * step(6., abs(line.y)) + dash(line.y, p.x, soft) * step(6., abs(line.x));
    color = mix(color, vec3(.97, .95, .9), clamp(marks, 0., 1.) * .8);
    float street = exp(-abs(line.x) * .35) + exp(-abs(line.y) * .35);
    vec2 pole = fract(p.xz / 14.) - .5;
    glow = vec3(1., .68, .36) * uNight * min(street, 1.) * (.12 + .2 * smoothstep(.5, .0, length(pole)));
  }
  color = color * light;
  outColor = vec4(mist(color * (1. - min(dot(glow, vec3(.5)), .6)) + glow, p), 1.);
}`,
};

export const CITY = {
  vertex: `${HEADER}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec2 aUv;
uniform mat4 uView;
uniform vec3 uEye;
out vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = uView * vec4(aPosition + vec3(uEye.x, 0., uEye.z) * .85, 1.);
}`,
  fragment: `${HEADER}
in vec2 vUv;
uniform sampler2D uCity;
uniform sampler2D uCityMask;
uniform vec3 uFog;
uniform vec3 uAmbientSky;
uniform vec3 uLight;
uniform float uNight;
out vec4 outColor;
void main() {
  vec2 mask = texture(uCityMask, vUv).rg;
  if (mask.r < .5) discard;
  vec3 color = texture(uCity, vUv).rgb * (uAmbientSky + uLight * .55);
  color = mix(color, uFog, .42);
  color = mix(color, vec3(1., .86, .58), mask.g * smoothstep(.4, 1., uNight) * .85);
  outColor = vec4(color, 1.);
}`,
};

export const PETAL = {
  vertex: `${HEADER}
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aSeed;
uniform mat4 uView;
uniform vec3 uEye;
uniform vec3 uRight;
uniform vec3 uUp;
uniform float uTime;
uniform float uMode;
out vec2 vUv;
out float vFade;
void main() {
  vec3 p;
  vec3 side = uRight;
  vec3 up = uUp;
  float size = .075;
  vFade = 1.;
  if (uMode > 2.5) {
    p = aSeed.xyz;
    size = aSeed.w;
    if (uMode < 3.5) {
      side = vec3(1., 0., 0.);
      up = vec3(0., 0., 1.);
    }
  } else if (uMode > 1.5) {
    p = aSeed.xyz + normalize(uEye - aSeed.xyz) * .4;
    size = 1.5;
  } else if (uMode < .5) {
    vec3 box = vec3(34., 11., 34.);
    vec3 drift = vec3(uTime * (.5 + aSeed.w * .5), -uTime * (.34 + aSeed.w * .3), uTime * .22);
    drift.xz += vec2(sin(uTime * .9 + aSeed.x * 40.), cos(uTime * .7 + aSeed.z * 40.)) * .6;
    vec3 origin = vec3(uEye.x, 5.5, uEye.z) - box * .5;
    p = origin + mod(aSeed.xyz * box + drift - origin, box);
    float spin = uTime * (1.2 + aSeed.w * 2.) + aSeed.x * 50.;
    side = vec3(cos(spin), sin(spin * 1.3) * .5, sin(spin));
    up = vec3(-sin(spin) * .4, cos(spin * .8), cos(spin) * .6);
    size = (.07 + aSeed.w * .035) * smoothstep(1.4, 2.6, length(p - uEye));
  } else {
    float t = fract(uTime * .62 + aSeed.w);
    float a = aSeed.x * 6.2832;
    float high = step(.42, aSeed.y);
    vec2 d = vec2(sin(a), cos(a));
    float reach = mix(1.35 + aSeed.z * .5, .5 + aSeed.z * .5, high);
    float start = mix(1.55, .06, high);
    float from = mix(2.1, 2.9, high);
    float lift = mix(.6, 3.4, high);
    p = vec3(0., from + lift * t - 4.6 * t * t, 28.08);
    p.xz += d * (start + reach * t);
    size = .075 + aSeed.z * .05;
    vFade = smoothstep(0., .1, t) * smoothstep(1., .75, t) * step(.6, p.y);
  }
  vUv = aCorner * .5 + .5;
  gl_Position = uView * vec4(p + (side * aCorner.x + up * aCorner.y) * size, 1.);
}`,
  fragment: `${HEADER}
in vec2 vUv;
in float vFade;
uniform sampler2D uAtlas;
uniform vec3 uAmbientSky;
uniform vec3 uLight;
uniform float uMode;
uniform float uNight;
out vec4 outColor;
void main() {
  if (uMode < .5) {
    vec4 texel = texture(uAtlas, vec2(.75 + vUv.x * .25, .5 + (1. - vUv.y) * .5));
    if (texel.a < .5) discard;
    outColor = vec4(texel.rgb * (uAmbientSky + uLight * .9) * 1.04, 1.);
    return;
  }
  float d = length(vUv - .5);
  vec2 q = (vUv - .5) * 2.;
  float dim = mix(1., .72, uNight);
  if (uMode > 6.5) {
    float star = max(0., 1. - length(q)) * .55 + .05 / (abs(q.x) * 6. + abs(q.y) * .7 + .06) + .05 / (abs(q.y) * 6. + abs(q.x) * .7 + .06);
    outColor = vec4(1., .86, .45, clamp((star - .12) * smoothstep(1., .6, length(q)), 0., 1.));
    return;
  }
  if (uMode > 5.5) {
    outColor = vec4(vec3(1.) * dim, .3 * smoothstep(.5, .05, d));
    return;
  }
  if (uMode > 4.5) {
    if (d > .5) discard;
    float edge = smoothstep(.3, .49, d);
    float shine = smoothstep(.16, .06, length(q - vec2(-.38, .4)));
    vec3 hue = .5 + .5 * cos(vec3(0., 2.1, 4.2) + q.x * 2.4 + q.y * 3.1);
    outColor = vec4(mix(vec3(1.), hue, .45) * dim, .1 + edge * .6 + shine * .8);
    return;
  }
  if (uMode > 3.5) {
    vec2 h = vec2(q.x, q.y + .18) * 1.28;
    float c = h.x * h.x + h.y * h.y - .62;
    float heart = c * c * c - h.x * h.x * h.y * h.y * h.y * .95;
    if (heart > 0.) discard;
    outColor = vec4(vec3(.98, .5, .6) * dim + .06 * q.y, .95);
    return;
  }
  if (uMode > 2.5) {
    outColor = vec4(.05, .04, .1, .36 * smoothstep(.5, .12, d));
    return;
  }
  if (uMode > 1.5) {
    float halo = smoothstep(.5, 0., d);
    outColor = vec4(1., .78, .45, halo * halo * .5 * uNight);
    return;
  }
  if (d > .5 || vFade < .05) discard;
  outColor = vec4(vec3(.82, .95, 1.) * (uAmbientSky + uLight), vFade * smoothstep(.5, .1, d) * .8);
}`,
};
