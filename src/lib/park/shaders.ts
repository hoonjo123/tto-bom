import { TOWER } from "./layout";

const HEADER = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
`;

const COLOR = `
uniform float uExposure;
uniform float uClipY;
vec3 toLinear(vec3 c) {
  return c * (c * (c * .305306011 + .682171111) + .012522878);
}
vec4 present(vec3 c) {
  if (uClipY > -500.) return vec4(sqrt(clamp(c, 0., 4.) * .25), 1.);
  c *= uExposure;
  vec3 film = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
  float peak = max(max(film.r, film.g), film.b);
  film = mix(film, vec3(peak), smoothstep(.82, 1.25, peak) * .3);
  return vec4(pow(clamp(film, 0., 1.), vec3(1. / 2.2)), 1.);
}
`;

const WIND = `
uniform float uTime;
vec3 blow(vec3 p, float sway) {
  float gust = sin(p.x * .11 + p.z * .07 + uTime * .55) * .5 + .5;
  float wave = sin(uTime * 1.5 + p.x * .5 + p.z * .37) + sin(uTime * 2.3 + p.z * .8) * .5;
  return p + vec3(wave * .16 + gust * .12, wave * .035, wave * .09) * sway * (.45 + gust);
}
`;

const LIGHTING = `${COLOR}
uniform vec3 uEye;
uniform vec3 uSun;
uniform vec3 uLight;
uniform vec3 uAmbientSky;
uniform vec3 uAmbientGround;
uniform vec3 uFog;
uniform vec3 uHorizon;
uniform float uNight;
uniform vec4 uHero;
uniform mat4 uShadowView;
uniform sampler2DShadow uShadow;
uniform sampler2D uLamp;

const vec2 MAP = vec2(161.28, 90.72);

vec2 mapUv(vec2 p) {
  return p / MAP + .5;
}

float glance(vec3 p, vec3 n) {
  vec3 q = (uShadowView * vec4(p + n * .09, 1.)).xyz * .5 + .5;
  vec2 edge = abs(q.xy - .5);
  float fade = smoothstep(.5, .42, max(edge.x, edge.y));
  return mix(1., texture(uShadow, vec3(q.xy, q.z - .0012)), fade);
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
  float amount = 1. - exp(-max(far - 22., 0.) * uHaze * .8);
  return mix(color, uFog, min(amount, .74));
}

vec3 illuminate(vec3 color, vec3 n, vec3 p, float wrap, float shadow) {
  float facing = clamp((dot(n, uSun) + wrap) / (1. + wrap), 0., 1.);
  facing *= mix(1., facing, wrap * .6);
  vec3 ambient = mix(uAmbientGround, uAmbientSky, n.y * .5 + .5);
  float hero = length((p - uHero.xyz) * vec3(1., 1.4, 1.));
  ambient *= 1. - .5 * smoothstep(uHero.w, uHero.w * .2, hero) * step(.4, n.y);
  vec2 lamp = texture(uLamp, mapUv(p.xz)).rg;
  ambient *= 1. - .42 * lamp.g * smoothstep(5.5, .5, p.y);
  vec3 lit = color * (ambient + uLight * facing * shadow);
  lit += color * vec3(1., .52, .2) * (pow(lamp.r, 1.1) * 1.25 + .03) * uNight * smoothstep(7.5, 1.5, p.y);
  return lit;
}

float shine(vec3 n, vec3 eye, float power) {
  return pow(max(dot(n, normalize(uSun + eye)), 0.), power);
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
float hash3(vec3 p) {
  p = fract(p * vec3(.1031, .1103, .0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3. - 2. * f);
  vec4 low = vec4(hash3(i), hash3(i + vec3(1, 0, 0)), hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)));
  vec4 high = vec4(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), hash3(i + vec3(0, 1, 1)), hash3(i + 1.));
  vec4 a = mix(low, high, f.z);
  vec2 b = mix(a.xz, a.yw, f.x);
  return mix(b.x, b.y, f.y);
}
float petals(vec2 p, float density) {
  vec2 i = floor(p);
  vec2 f = fract(p) - .5;
  float h = hash(i);
  if (h > density) return 0.;
  f -= (vec2(hash(i + 7.), hash(i + 13.)) - .5) * .5;
  float a = h * 60.;
  f = mat2(cos(a), -sin(a), sin(a), cos(a)) * f;
  f.x = abs(f.x) + f.y * .12;
  return smoothstep(.23, .17, length(f * vec2(1.25, 1.)));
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
  fragment: `${HEADER}${LIGHTING}${FADE}${NOISE}
in vec3 vPosition;
in vec3 vNormal;
in vec4 vColor;
uniform float uFade;
uniform float uShine;
uniform float uBark;
uniform float uDetail;
uniform float uFeather;
out vec4 outColor;
void main() {
  if (vPosition.y < uClipY) discard;
  fadeNear(vPosition, uFade * .5, uFade);
  vec3 n = normalize(vNormal);
  vec3 eye = normalize(uEye - vPosition);
  if (uFeather > 0.) {
    n *= sign(dot(n, eye) + 1e-4);
    vec3 white = toLinear(vColor.rgb) * .78;
    float light = mix(.25, 1., sunlit(vPosition, n));
    vec3 soft = illuminate(white, n, vPosition, .6, light);
    soft += white * (uLight * pow(max(dot(-eye, uSun), 0.), 2.) * .4);
    soft += vec3(1., .86, .6) * uNight * .16;
    outColor = present(mist(soft, vPosition));
    return;
  }
  vec3 color = toLinear(vColor.rgb);
  color = mix(color, vec3(dot(color, vec3(.38, .42, .2))), mix(.2, .38, uBark)) * mix(vec3(.82, .76, .76), vec3(1.), uBark);
  float gloss = .22;
  if (uDetail > 0. && length(vPosition - uEye) < 40.) {
    if (uBark > 0.) {
      vec3 q = vPosition * vec3(15., .9, 15.) + vec3(noise3(vPosition * vec3(3., 2.2, 3.)) * 3.);
      float ridge = noise3(q) * .65 + noise3(q * vec3(2.1, 3.4, 2.1)) * .35;
      float fine = noise3(vPosition * vec3(46., 9., 46.));
      float crack = smoothstep(.28, .62, ridge) * .7 + fine * .3;
      vec3 bump = vec3(dFdx(crack), dFdy(crack), 0.);
      vec3 across = normalize(dFdx(vPosition) + 1e-6);
      vec3 upward = normalize(dFdy(vPosition) + 1e-6);
      n = normalize(n - (across * bump.x + upward * bump.y) * 1.1);
      color *= .5 + crack * .95;
      color = mix(color, vec3(.12, .15, .06), smoothstep(.62, .8, noise3(vPosition * 3.1)) * smoothstep(1.6, .1, vPosition.y) * .45);
      gloss = .05;
    } else {
      float grain = noise3(vPosition * 6.) * .6 + noise3(vPosition * 31.) * .4;
      color *= .84 + grain * .32;
    }
  }
  float shadow = sunlit(vPosition, n);
  vec3 lit = illuminate(color, n, vPosition, .06, shadow);
  lit += uLight * shine(n, eye, 26.) * gloss * .32 * shadow;
  lit += uAmbientSky * pow(1. - max(dot(n, eye), 0.), 4.) * gloss * .3;
  lit *= 1. + uShine * (1. - uNight * .7) * step(.25, vColor.a);
  vec3 glow = mix(toLinear(vColor.rgb), vec3(1., .6, .22), .55) * .62;
  lit = mix(lit, glow, vColor.a * uNight * .95);
  outColor = present(mist(lit, vPosition));
}`,
};

export const SKIN = {
  vertex: `${HEADER}
layout(location = 0) in vec3 aPosition;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aColor;
layout(location = 3) in float aBone;
layout(location = 4) in float aFur;
uniform mat4 uView;
uniform mat4 uBones[8];
uniform float uLayer;
uniform float uTime;
uniform float uFlatten;
uniform float uGround;
uniform vec3 uSun;
out vec3 vPosition;
out vec3 vNormal;
out vec4 vColor;
out vec3 vRoot;
out float vFur;
void main() {
  int bone = int(aBone + .5);
  mat4 model = uBones[bone];
  vec4 p = model * vec4(aPosition, 1.);
  vNormal = mat3(model) * aNormal;
  vec3 n = normalize(vNormal);
  float reach = aFur * uLayer;
  vec3 breeze = vec3(sin(uTime * 1.7 + p.y * 5.), 0., cos(uTime * 1.3 + p.x * 4.)) * .14;
  p.xyz += (n + (breeze - vec3(0., .55, 0.)) * reach) * reach * .046;
  if (uFlatten > 0.) {
    p.xz -= uSun.xz / max(uSun.y, .25) * max(p.y - uGround, 0.);
    p.y = uGround + .022;
  }
  vPosition = p.xyz;
  vColor = aColor;
  vRoot = aPosition + float(bone) * 3.7;
  vFur = aFur;
  gl_Position = uView * p;
}`,
  fragment: `${HEADER}${LIGHTING}${FADE}${NOISE}
in vec3 vPosition;
in vec3 vNormal;
in vec4 vColor;
in vec3 vRoot;
in float vFur;
uniform float uFade;
uniform float uLayer;
uniform float uFlatten;
uniform float uIsFurry;
out vec4 outColor;
void main() {
  if (vPosition.y < uClipY) discard;
  fadeNear(vPosition, uFade * .5, uFade);
  if (uFlatten > 0.) {
    float sun = dot(uLight, vec3(.33));
    float sky = dot(uAmbientSky, vec3(.33));
    float dark = sun / (sun + sky * 1.6);
    outColor = vec4(.015, .012, .03, dark * .82 * sunlit(vPosition, vec3(0., 1., 0.)));
    return;
  }
  vec3 n = normalize(vNormal);
  vec3 eye = normalize(uEye - vPosition);
  vec3 color = toLinear(vColor.rgb);
  float alpha = 1.;
  float furry = step(.03, vFur);
  if (uLayer > 0.) {
    if (furry < .5) discard;
    vec3 q = vRoot * 112. + vec3(noise3(vRoot * 17.), noise3(vRoot * 19. + 7.), noise3(vRoot * 15. + 13.)) * 9.;
    float blur = clamp(length(fwidth(q)) * .55 - .25, 0., 1.);
    vec3 cell = floor(q);
    vec3 spot = fract(q) - .5;
    float who = hash3(cell);
    float tall = .45 + .55 * who;
    float thin = clamp(uLayer / tall, 0., 1.);
    float strand = smoothstep(.62, .3, length(spot) + thin * .34) * step(uLayer, tall);
    alpha = mix(strand, (1. - uLayer) * (1. - uLayer) * .62, blur) * .92;
    if (alpha < .02) discard;
    float clump = noise3(vRoot * 21.);
    color *= mix(.62, 1.1, uLayer) * (.86 + clump * .24) * (.95 + who * .1);
  } else if (furry > .5) {
    color *= mix(.96, .72, uIsFurry);
  } else {
    float weave = sin(vRoot.x * 420.) * sin(vRoot.y * 420.) * smoothstep(5., 2., length(vPosition - uEye));
    color *= .93 + noise3(vRoot * 40.) * .1 + weave * .06;
  }
  float shadow = sunlit(vPosition, n);
  vec3 lit = illuminate(color, n, vPosition, mix(.12, .42, furry), mix(.12, 1., shadow));
  float rim = pow(1. - max(dot(n, eye), 0.), 3.);
  float back = pow(max(dot(-eye, uSun), 0.), 2.);
  lit += color * rim * furry * (uAmbientSky * .35 + uLight * (.08 + back * .7) * shadow);
  float dark = 1. - smoothstep(.02, .12, dot(toLinear(vColor.rgb), vec3(.33)));
  lit += (uLight * shine(n, eye, 90.) * 1.6 * shadow + uAmbientSky * pow(1. - max(dot(n, eye), 0.), 4.) * .5) * dark;
  lit = mix(lit, vec3(1.) * (uAmbientSky + uLight) * .8, vColor.a);
  outColor = vec4(present(mist(lit, vPosition)).rgb, alpha);
}`,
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
uniform float uReach;
out vec4 outColor;
void main() {
  if (vPosition.y < uClipY) discard;
  float gone = smoothstep(uReach * .72, uReach, length(vPosition - uEye));
  vec4 texel = texture(uAtlas, vUv);
  if (texel.a < .4 + gone * .7) discard;
  fadeNear(vPosition, 1.6, 4.4);
  vec3 eye = normalize(uEye - vPosition);
  vec3 side = normalize(cross(dFdx(vPosition), dFdy(vPosition)));
  if (abs(dot(side, eye)) < .16 + texel.a * .05) discard;
  vec3 n = normalize(vNormal);
  vec3 color = toLinear(texel.rgb) * vTint * vTint;
  color *= mix(vec3(1.9), vec3(1.42, 1.22, 1.26), smoothstep(-.05, .1, texel.r - texel.g));
  float depth = dot(texel.rgb, vec3(.33));
  float shadow = glance(vPosition, n * 4.);
  vec3 lit = illuminate(color, normalize(n + side * sign(dot(side, eye)) * .45), vPosition, .35, mix(.16, 1., shadow));
  float through = pow(max(dot(-eye, uSun), 0.), 2.5);
  lit += color * uLight * (.16 + through * 1.1) * shadow * smoothstep(.2, .8, depth);
  outColor = present(mist(lit, vPosition));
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
uniform sampler2D uRelief;
uniform float uDetail;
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
  float isPath = smoothstep(soft, -soft, path);
  float isDeck = smoothstep(soft, -soft, deck);
  vec3 grass = toLinear(texture(uGrass, p * .28).rgb) * mix(vec3(1.05, 1.15, .85), vec3(1.75, 1.6, 1.3), tone);
  grass *= 1. - .4 * smoothstep(.7, .1, min(path, lake));
  vec3 stone = toLinear(texture(uStone, p * .3).rgb) * mix(.8, 1.22, noise(p * .3 + 9.));
  float plaza = length(p - vec2(0., 28.08));
  float ring = smoothstep(.08, .0, abs(fract(plaza / 2.4) - .5) * 2.4 - .16) * step(plaza, 14.2) * step(4.4, plaza);
  stone *= 1. - ring * vec3(.42, .5, .55);
  stone *= 1. - .3 * smoothstep(-.7, -.1, path);
  vec3 n = vec3(0., 1., 0.);
  float gloss = 0.;
  if (uDetail > 0. && isPath > .01) {
    vec3 relief = texture(uRelief, p * .3).rgb;
    vec2 slope = (relief.rg * 2. - 1.) * smoothstep(34., 6., length(vPosition - uEye));
    n = normalize(vec3(slope.x * 1.1 * isPath, 1., slope.y * 1.1 * isPath));
    stone *= mix(1., relief.b, .6);
    gloss = isPath * relief.b * .2;
  }
  vec3 color = mix(grass, stone, isPath);
  float curb = band(path, .02, .3, soft);
  float joint = smoothstep(.04, .0, abs(fract((p.x + p.y) * .62) - .5));
  float rough = .82 + .3 * noise(p * 9.) + .12 * noise(p * 41.);
  vec3 curbColor = vec3(.42, .4, .37) * rough * (1. - joint * .45);
  color = mix(color, curbColor, curb);
  color *= 1. - .5 * band(path, .3, .38, soft);
  float coping = band(lake, -.1, .75, soft);
  float copingJoint = smoothstep(.03, .0, abs(fract((p.x - p.y) * .5) - .5));
  color = mix(color, vec3(.4, .36, .31) * rough * (1. - copingJoint * .4), coping * smoothstep(-.3, .1, path));
  color *= 1. - .45 * band(lake, .75, .84, soft);
  vec3 plank = toLinear(texture(uPlank, p.yx * vec2(.32, .36)).rgb) * 1.15;
  color = mix(color, plank, isDeck);
  n = normalize(mix(n, vec3(0., 1., 0.), isDeck));
  color *= 1. - .5 * band(deck, -.1, .03, soft);
  float bloom = texture(uLamp, mapUv(p)).g;
  float far = length(vPosition - uEye);
  float detail = smoothstep(46., 10., far);
  float density = bloom * .62 + .02;
  density *= mix(.32, 1., isPath) * (.5 + noise(p * .7 + 3.));
  float fallen = max(petals(p * 10.6, density * .62), petals(mat2(.8, .6, -.6, .8) * p * 9.1 + 31., density * .55));
  vec3 petalColor = mix(vec3(.86, .46, .55), vec3(.95, .74, .79), hash(floor(p * 10.6)));
  color = mix(color, petalColor, fallen * .94 * detail);
  color = mix(color, petalColor * .8, bloom * .16 * (1. - detail * .6));
  float shadow = sunlit(vPosition, vec3(0., 1., 0.));
  vec3 lit = illuminate(color, n, vPosition, 0., shadow);
  vec3 eye = normalize(uEye - vPosition);
  lit += (uLight * shine(n, eye, 34.) * 1.4 * shadow + uAmbientSky * pow(1. - max(dot(n, eye), 0.), 5.) * .9) * gloss;
  outColor = present(mist(lit, vPosition));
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
  float b = noise(p * 2.6 - flow.yx * 1.7);
  float c = noise(vec2(p.x * .45, p.y * 1.5) + flow * .7);
  float d = noise(p * 6.2 + flow * 2.2);
  float calm = 1. / (1. + far * .035);
  vec2 ripple = vec2(a - .5 + (b - .5) * .7 + (d - .5) * .4, c - .5 + (b - .5) * .7 - (d - .5) * .4);
  vec2 uv = gl_FragCoord.xy / uSize;
  vec3 mirror = texture(uMirror, uv + ripple * vec2(.03, .055) * calm).rgb;
  mirror = mirror * mirror * 4.;
  vec3 eye = normalize(uEye - vPosition);
  vec3 n = normalize(vec3(ripple.x * .16 * calm, 1., ripple.y * .16 * calm));
  float fresnel = .03 + .97 * pow(1. - max(dot(eye, n), 0.), 4.);
  float shore = smoothstep(-3.6, -.1, lake);
  vec3 base = mix(uDeep, uWater, clamp(.12 + shore * .75 + (a - .5) * .2, 0., 1.));
  float shadow = sunlit(vPosition, vec3(0., 1., 0.));
  base *= (uAmbientSky + uLight * mix(.12, .5, shadow)) * .9;
  vec3 color = mix(base, mirror * vec3(.93, .97, 1.), clamp(.12 + fresnel, 0., .94));
  vec3 bent = normalize(vec3(ripple.x * .5, 1., ripple.y * .5));
  float spark = pow(max(dot(reflect(-eye, bent), uSun), 0.), 700.) * smoothstep(3., 14., far);
  color += spark * uLight * 4. * shadow;
  float foam = smoothstep(.06, .0, abs(lake + .1 + (a - .5) * .14)) * (.4 + d * .6);
  color = mix(color, (uAmbientSky + uLight * .5) * .8, foam * .3);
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
    color = mix(color, (uAmbientSky + uLight * .5) * .8, clamp(wake, 0., .7));
  }
  float gather = smoothstep(.45, .8, noise(p * .22 + 4.)) * .34 + smoothstep(-2.2, -.2, lake) * .16;
  vec2 drift = p + vec2(uTime * .05, sin(uTime * .2) * .1);
  float floating = petals(drift * 6.4, gather * 1.2) * smoothstep(50., 8., far);
  color = mix(color, vec3(.92, .62, .7) * (uAmbientSky + uLight * mix(.1, .7, shadow)), floating * .92);
  outColor = present(mist(color, vPosition));
}`,
};

export const SKY = {
  vertex: `${HEADER}
out vec2 vPoint;
void main() {
  vPoint = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.);
  gl_Position = vec4(vPoint, 1., 1.);
}`,
  fragment: `${HEADER}${COLOR}${NOISE}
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
const mat2 TURN = mat2(.8, .6, -.6, .8);
float billow(vec2 p) {
  float sum = 0.;
  float size = .5;
  for (int octave = 0; octave < 4; octave += 1) {
    sum += noise(p) * size;
    p = TURN * p * 2.07 + 11.3;
    size *= .5;
  }
  return sum;
}
void main() {
  vec3 d = normalize(uForward + uRight * vPoint.x + uUp * vPoint.y);
  float h = max(d.y, 0.);
  float sun = max(dot(d, uSun), 0.);
  vec3 color = mix(uHorizon, uZenith, 1. - exp(-h * 3.6));
  color += uGlow * (pow(sun, 6.) * .05 + pow(sun, 60.) * .22 + smoothstep(.9988, .9996, sun) * 3.);
  if (d.y > .015) {
    vec2 p = d.xz / (d.y + .12) * .85 + vec2(uTime * .006, uTime * .002);
    float cloud = billow(p);
    vec2 q = p + normalize(uSun.xz + 1e-4) * .16;
    float toSun = cloud + noise(q) * .5 + noise(TURN * q * 2.07 + 11.3) * .25 - noise(p) * .5 - noise(TURN * p * 2.07 + 11.3) * .25;
    float cover = smoothstep(.47, .74, cloud) * smoothstep(.015, .16, d.y);
    float thick = smoothstep(.5, .9, cloud);
    float edge = clamp(.62 + (cloud - toSun) * 3.4, .25, 1.25);
    vec3 cream = mix(uCloud * edge, uCloud * vec3(.6, .64, .72), thick * .5) + uGlow * pow(sun, 9.) * .16 * (1. - thick);
    color = mix(color, cream, cover * .88);
    vec2 s = d.xz / (d.y + .35) * 46.;
    float star = step(.985, hash(floor(s))) * smoothstep(.2, .02, length(fract(s) - .5));
    color += star * smoothstep(.7, 1., uNight) * .5 * (1. - cover) * (.6 + .4 * sin(uTime * 2. + hash(floor(s)) * 30.));
  }
  outColor = present(color);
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
  vec3 color = toLinear(vColor.rgb);
  float facing = clamp(dot(n, uSun), 0., 1.);
  vec3 light = mix(uAmbientGround, uAmbientSky, n.y * .5 + .5) + uLight * facing;
  vec3 glow = vec3(0.);
  if (kind > .9) {
    float a = noise(p.xz * .09 + uTime * .12);
    float b = noise(vec2(p.x * .05, p.z * .4) + uTime * .1);
    float fresnel = pow(1. - max(eye.y, 0.), 2.2);
    color = mix(mix(uDeep, uWater, .35 + a * .4) * (uAmbientSky + uLight * .4), uHorizon, clamp(.06 + fresnel * .8, 0., 1.));
    color += smoothstep(.62, .85, b) * .03 * uLight;
    vec3 m = normalize(vec3((a - .5) * .5, 1., (b - .5) * .5));
    color += pow(max(dot(reflect(-eye, m), uSun), 0.), 40.) * uLight * .9;
    outColor = present(mist(color, p));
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
    color = mix(color * light * .55, sky * 1.05, .42 + edge * .45);
    color *= 1. - floorLine * .34;
    color = mix(color, color * 1.35 + .02 * uLight, fin);
    color += pow(max(dot(reflect(-eye, n), uSun), 0.), 40.) * uLight * 1.6;
    float who = hash(floor(cell * vec2(.5, 1.)) + 3.);
    float lit = mix(step(.26, who) * (1. - floorLine) * (1. - fin * .7), .58, blur) * smoothstep(.97, .5, high);
    vec3 warm = mix(vec3(1., .45, .1), vec3(1., .74, .34), who) * .42;
    float dusk = smoothstep(.3, 1., uNight);
    color = mix(color, warm * (.75 + who * .3), lit * dusk * .8);
    color += vec3(.85, .46, .8) * dusk * smoothstep(.83, .97, p.y / 168.) * .4;
    outColor = present(mix(color, mist(color, p), .5));
    return;
  }
  if (kind > .65) {
    vec3 shineColor = mix(vec3(1., .8, .5), vec3(1., .84, .95), smoothstep(120., 160., p.y));
    color = mix(color * light, shineColor * .5, smoothstep(.2, .9, uNight));
    outColor = present(mix(color, mist(color, p), .45));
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
      vec3 sky = mix(uHorizon, uZenith, .35 + .2 * noise(p.xy * .06 + p.z * .05));
      float slant = pow(1. - max(dot(n, eye), 0.), 3.);
      vec3 pale = sky / max(light, vec3(.05));
      vec3 glass = isGlass ? mix(color * .28, pale, .42 + slant * .5) : mix(vec3(.05, .06, .07), pale, .3 + slant * .5);
      float stain = noise(vec2(p.x + p.z, p.y * .35) * .8);
      color = mix(color * (.8 + stain * .3), glass, pane);
      float who = hash(floor(cell) + floor(p.xz / 9.) * 3.1 + abs(n.x) * 17.);
      float lit = mix(step(.56, who), .42, blur) * pane;
      glow = mix(vec3(1., .5, .16), vec3(1., .8, .5), hash(floor(cell) + 5.)) * lit * smoothstep(.25, 1., uNight) * .42;
      color *= mix(.8, 1., smoothstep(0., 9., p.y));
    }
  } else if (kind > .1) {
    vec2 line = mod(p.xz - vec2(100., 64.) + BLOCK * .5, BLOCK) - BLOCK * .5;
    float far = length(p - uEye);
    float soft = far * .0016;
    float marks = dash(line.x, p.z, soft) * step(6., abs(line.y)) + dash(line.y, p.x, soft) * step(6., abs(line.x));
    color = mix(color, vec3(.7, .68, .62), clamp(marks, 0., 1.) * .8);
    float street = exp(-abs(line.x) * .35) + exp(-abs(line.y) * .35);
    vec2 pole = fract(p.xz / 14.) - .5;
    glow = vec3(1., .42, .12) * uNight * min(street, 1.) * (.12 + .2 * smoothstep(.5, .0, length(pole)));
  }
  color = color * light;
  outColor = present(mist(color * (1. - min(dot(glow, vec3(.5)), .6)) + glow, p));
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
  fragment: `${HEADER}${COLOR}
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
  vec3 color = toLinear(texture(uCity, vUv).rgb) * (uAmbientSky + uLight * .4);
  color = mix(color, uFog, .5);
  color = mix(color, vec3(.42, .27, .1), mask.g * smoothstep(.4, 1., uNight) * .85);
  outColor = present(color);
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
  fragment: `${HEADER}${COLOR}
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
    outColor = present(toLinear(texel.rgb) * (uAmbientSky + uLight * .6));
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
    outColor = vec4(.03, .02, .06, .42 * smoothstep(.5, .1, d));
    return;
  }
  if (uMode > 1.5) {
    float halo = smoothstep(.5, 0., d);
    outColor = vec4(1., .72, .36, halo * halo * .55 * uNight);
    return;
  }
  if (d > .5 || vFade < .05) discard;
  outColor = vec4(present(vec3(.7, .85, 1.) * (uAmbientSky + uLight * .4)).rgb, vFade * smoothstep(.5, .1, d) * .8);
}`,
};

export const BLADES = {
  vertex: `${HEADER}${LIGHTING}
layout(location = 0) in vec3 aBlade;
layout(location = 1) in vec4 aSeed;
uniform mat4 uView;
uniform float uTime;
uniform float uReach;
uniform vec3 uMiddle;
uniform vec3 uBare;
uniform sampler2D uShape;
uniform sampler2D uGrass;
out vec3 vColor;
void main() {
  vec2 box = vec2(uReach * 2.);
  vec2 at = uMiddle.xz + mod(aSeed.xy * box - uMiddle.xz, box) - uReach;
  vec3 shape = (textureLod(uShape, mapUv(at), 0.).rgb * 255. - 128.) * .03;
  float room = smoothstep(.36, .7, shape.r) * smoothstep(.86, 1.1, shape.g) * smoothstep(.1, .3, shape.b);
  room *= smoothstep(uBare.z, uBare.z + .4, length(at - uBare.xy));
  room *= smoothstep(uReach, uReach * .6, length(at - uMiddle.xz));
  float turn = aSeed.z * 40. + aBlade.x * 2.1;
  vec2 side = vec2(cos(turn), sin(turn));
  vec2 lean = vec2(-side.y, side.x);
  float t = aBlade.z;
  float tall = (.075 + aSeed.w * .1) * room;
  float gust = sin(at.x * .5 + at.y * .3 + uTime * 1.6) * .5 + sin(uTime * 3.1 + aSeed.z * 30.) * .2;
  vec3 p = vec3(at.x, 0., at.y);
  p.xz += side * (aBlade.x * .045 + aBlade.y * .0062 * step(.01, room));
  p.xz += lean * t * t * (.045 + aSeed.z * .05 + gust * .035);
  p.y = tall * t * (1. - .16 * t);
  vec3 base = toLinear(textureLod(uGrass, at * .28, 3.5).rgb);
  float tone = fract(aSeed.w * 17.);
  vec3 color = base * mix(vec3(.75, .85, .65), mix(vec3(2.4, 2.4, 1.6), vec3(3.2, 2.8, 1.9), tone), t);
  float shadow = glance(p, vec3(0., 1., 0.));
  vec3 lit = illuminate(color, normalize(vec3(lean.x * .3, 1., lean.y * .3)), p, .1, shadow);
  vec3 eye = normalize(uEye - p);
  lit += color * uLight * pow(max(dot(-eye, uSun), 0.), 3.) * shadow * t * .8;
  vColor = present(mist(lit, p)).rgb;
  gl_Position = uView * vec4(p, 1.);
}`,
  fragment: `${HEADER}
in vec3 vColor;
out vec4 outColor;
void main() {
  outColor = vec4(vColor, 1.);
}`,
};
