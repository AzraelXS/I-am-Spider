// YS engine · gfx: raw WebGL1 renderer. One flat-shaded lit shader with fog, emissive,
// floor materials, paint finishes (metal, mirror via a generated cube map, iridescent, glitter), planar stencil shadows,
// and shadow maps (things shading each other and themselves, on any surface). Low-poly meshes are generated from code.
(function (YS) {
  const { add, sub, mul, dot, cross, norm, lerp, nmat } = YS.math;

  const DOORS = 4; // the most doorways out of a lamp's room the shader looks at
  // vO: the vertex in the part's own frame, scaled to world size, so glitter flakes stick to the part as it moves
  // vS0, vS1: where the vertex lands in the two shadow maps (0: the fine one, 1: the wide one), nudged out along its
  // normal by a texel or two (uSI.y) so a lit face doesn't shade itself. (The lamps' maps are looked up in the other shader)
  // uMany: many of one mesh at once (g.drawAll): where each is comes as attributes (aR0..2: the rows of its matrix), and its colour as aC
  const VS = `attribute vec3 aP,aN,aC;attribute vec4 aR0,aR1,aR2;uniform float uMany;uniform mat4 uM,uVP,uSV0,uSV1;uniform mat3 uNM;uniform float uShadow;uniform vec3 uL;uniform vec4 uSI0,uSI1;
varying vec3 vN,vW,vO,vS0,vS1,vC;void main(){vC=aC;bool I=uMany>.5;vec4 p1=vec4(aP,1.),w=I?vec4(dot(aR0,p1),dot(aR1,p1),dot(aR2,p1),1.):uM*p1;
vec3 X=I?vec3(aR0.x,aR1.x,aR2.x):uM[0].xyz,Y=I?vec3(aR0.y,aR1.y,aR2.y):uM[1].xyz,Z=I?vec3(aR0.z,aR1.z,aR2.z):uM[2].xyz;if(uShadow>.5){w.xyz-=uL*((w.y-.015)/uL.y);}
vO=aP*vec3(length(X),length(Y),length(Z));
vW=w.xyz;vN=I?X*(aN.x/max(dot(X,X),1e-12))+Y*(aN.y/max(dot(Y,Y),1e-12))+Z*(aN.z/max(dot(Z,Z),1e-12)):uNM*aN;vec3 wn=normalize(vN);
vS0=(uSV0*vec4(w.xyz+wn*uSI0.y,1.)).xyz*.5+.5;vS1=(uSV1*vec4(w.xyz+wn*uSI1.y,1.)).xyz*.5+.5;
gl_Position=uVP*w;}`;
  // uChk: 0 plain · 1 lab grid checker · 2 mowed turf stripes with a lighter green disc (uGreen = x,z,radius), dark below y=0
  // · tiles in centimetre units, on any face: 3 floor tiles (30 cm) · 4 wall tiles (10 cm) · 5 ceiling panels (60 cm) · 6 wallpaper stripes (10 cm)
  // uFin (paint finish): 0 glossy · 1 metal (colour-tinted, soft reflections) · 2 mirror (sharp chrome reflections)
  // · 3 iridescent (thin-film hue shift with viewing angle, pearly). uGlit 1 = glitter flakes that twinkle.
  // shadow maps: uSI = (1 / map size, normal nudge, depth bias, on). pcf: how lit a point is, 0..1, from a 3x3-texel
  // tent of depth tests (bilinear at its edges) so shadow edges come out soft rather than stair-stepped.
  // In a mirror (uMir) from 2x2: 9 looks, not 16. (Don't stop early when some of them agree: up close it speckles)
  // uFill: how much of the main light still reaches what its shadow maps say is shaded (light bounced in from the sky).
  // The lamp (g.lamp): a spotlight pointing down from uLP.xyz, colour uLC (black: off), fading out with distance past
  // uLK.x and toward the edge of its cone (uLK.y, uLK.z: the cosines, from straight down, where it ends and is full);
  // its shadow map stores distance from the lamp over its reach (uLP.w = 1 / that). A point is looked up in it nudged out along
  // its normal, so a lit face doesn't shade itself: more the further off (a texel is wider there) and the more aslant the
  // light, and not at all face on. (A nudge as high as a pencil is thick, and the pencil has no shadow: it floats)
  // A second one like it (g.lamp2): uLP2, uLC2, uLK2, and its map uSM4
  // uSun: 0 in a room the sun never gets to (g.roomLight)
  // uCell, uDoors (and 2, the second lamp's): the room a lamp is in (x from, to, z from, to) and the doorways out of it
  // (g.rooms): where the wall is, the hole from and to along it, its top (below 0: a wall across z). A point out of
  // the room is lit only if the way to the lamp goes through one of them, without looking in the shadow map
  // Occlusion (g.occluders): up to 24 balls (xyz, radius) that shut out the sky's soft light near them, so a spider
  // sits on what it stands on even out of the sun: how much of the sky a ball hides from a surface, falling off with
  // the square of distance and with the angle off the surface's normal. uAOK: how dark that gets (0..1). uAOB: a ball round
  // all of them, past which they come to less than a shade of grey and aren't looked at
  // uSheer: 1 for what is barely there (g.sheer, clear acrylic): lit, but without looking up what shades it, which wouldn't show
  const FS = `precision highp float;varying vec3 vN,vW,vO,vS0,vS1,vC;uniform vec3 uC,uCam,uFog,uL,uGreen,uLC,uLC2;uniform float uSun,uE,uChk,uShadow,uSpec,uFogK,uAlpha,uFin,uGlit,uT,uFill;
uniform samplerCube uEnv;uniform highp sampler2D uSM0,uSM1,uSM2,uSM4;uniform vec4 uSI0,uSI1,uSI2,uSI3,uLP,uLK,uLP2,uLK2;uniform vec4 uAO[24],uAOB;uniform float uAON,uAOK,uSheer,uMir;uniform mat4 uSV2,uSV3;uniform sampler2D uSM3;uniform vec4 uSA,uSB,uCell,uCell2,uDoors[${DOORS}],uDoors2[${DOORS}];
bool walled(vec4 c,vec4 D[${DOORS}],vec3 p){if(vW.x>=c.x&&vW.x<=c.y&&vW.z>=c.z&&vW.z<=c.w)return false;
for(int i=0;i<${DOORS};i++){vec4 d=D[i];bool z=d.w<0.;float w=z?vW.z:vW.x,q=(d.x-w)/((z?p.z:p.x)-w);if(q>0.&&q<1.){vec3 e=mix(vW,p,q);float a=z?e.x:e.z;if(a>d.y&&a<d.z&&e.y<abs(d.w))return false;}}return true;}
float occl(vec3 n){float a=1.;if(length(uAOB.xyz-vW)>uAOB.w)return a;for(int i=0;i<24;i++){if(float(i)>=uAON)break;vec3 r=uAO[i].xyz-vW;float l=length(r),R=uAO[i].w;
a*=1.-uAOK*clamp(max(dot(n,r/l),0.)*R*R/(l*l),0.,1.);}return a;}
float pcf(highp sampler2D m,vec3 s,vec4 I){if(uMir>.5){vec2 t=s.xy/I.x,f=fract(t),b=(floor(t)+.5)*I.x;float z=s.z-I.z,a=0.;
for(int i=0;i<3;i++){float wx=i==0?1.-f.x:i==2?f.x:1.;for(int j=0;j<3;j++){float wy=j==0?1.-f.y:j==2?f.y:1.;
a+=wx*wy*step(z,dot(texture2D(m,b+vec2(float(i)-1.,float(j)-1.)*I.x),vec4(255./4294967296.,255./16777216.,255./65536.,255./256.)));}}return a/4.;}
vec2 t=s.xy/I.x-.5,f=fract(t),b=(floor(t)+.5)*I.x;float z=s.z-I.z,a=0.;
for(int i=0;i<4;i++){float wx=i==0?1.-f.x:i==3?f.x:1.;for(int j=0;j<4;j++){float wy=j==0?1.-f.y:j==3?f.y:1.;
a+=wx*wy*step(z,dot(texture2D(m,b+vec2(float(i)-1.,float(j)-1.)*I.x),vec4(255./4294967296.,255./16777216.,255./65536.,255./256.)));}}return a/9.;}
float sun(){if(uSun<.5)return 0.;float k=1.,w=0.;
if(uSI0.w>.5){vec2 e=min(vS0.xy,1.-vS0.xy);w=clamp(min(e.x,e.y)*14.,0.,1.)*step(vS0.z,1.);if(w>0.)k=pcf(uSM0,vS0,uSI0);}
if(w<1.&&uSI1.w>.5){vec2 e=min(vS1.xy,1.-vS1.xy);float c=1.;if(min(e.x,e.y)>0.&&vS1.z<1.)c=pcf(uSM1,vS1,uSI1);k=mix(c,k,w);}
return k;}
vec3 lamp(vec3 n,vec3 v,highp sampler2D m,mat4 V,vec4 I,vec4 P,vec4 K,vec3 C,bool W,out float ls){ls=0.;if(C.r+C.g+C.b<=0.)return vec3(0.);
vec3 lv=P.xyz-vW;float ld=length(lv);lv/=ld;float ln=max(dot(n,lv),0.),cone=smoothstep(K.y,K.z,lv.y);if(ln*cone<=0.)return vec3(0.);
if(W)return vec3(0.);
float k=1.;vec4 s=V*vec4(vW+n*I.y*ld*sqrt(1.-ln*ln),1.);if(uSheer<.5&&I.w>.5&&s.w>0.){vec2 uv=s.xy/s.w*.5+.5;if(min(min(uv.x,uv.y),1.-max(uv.x,uv.y))>0.)k=pcf(m,vec3(uv,ld*P.w),vec4(I.x,0.,ld*I.z,1.));}
float a=cone*k/(1.+ld*ld/(K.x*K.x));ls=a*pow(max(dot(n,normalize(v+lv)),0.),36.);return C*ln*a;}
vec3 h3(vec3 p){return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453);}
void main(){if(uShadow>.5){gl_FragColor=vec4(.02,.03,.05,.3);return;}
vec3 n=normalize(vN);vec3 b0=uC*vC,b=b0;
if(uChk>.5&&uChk<1.5&&n.y>.5){float c=mod(floor(vW.x*.5)+floor(vW.z*.5),2.);b*=mix(.88,1.,c);vec2 g=abs(fract(vW.xz*.5)-.5);b=mix(b,b*.72,step(.485,max(g.x,g.y)));}
if(uChk>2.5){float S=uChk<3.5?30.:uChk<4.5?10.:uChk<5.5?60.:10.;vec2 q=abs(n.y)>.5?vW.xz:abs(n.x)>.5?vW.zy:vW.xy;
if(uChk>5.5){b*=mix(.93,1.,mod(floor(q.x/S),2.));}else{float c=mod(floor(q.x/S)+floor(q.y/S),2.);b*=mix(uChk<3.5?.88:.97,1.,c);vec2 g=abs(fract(q/S)-.5);b=mix(b,b*(uChk<3.5?.72:.82),step(.5-.25/S,max(g.x,g.y)));}}
if(uChk>1.5&&uChk<2.5){if(vW.y<-.05){b*=.32;}else if(n.y>.5){float g=length(vW.xz-uGreen.xy);if(g<uGreen.z){b*=1.18;}else{b*=mix(.9,1.,mod(floor(vW.z*.25),2.));}}}
float ao=uSheer>.5?1.:min(uAON>0.?occl(n):1.,uSA.w>0.?1.-uSA.w*(1.-texture2D(uSM3,gl_FragCoord.xy*uSB.xy).r):1.);
float d=max(dot(n,-uL),0.);float sh=d>0.?sun():1.;d*=uFill*ao+(1.-uFill)*sh;float hemi=.5+.5*n.y;
vec3 v=normalize(uCam-vW);float ls,l2;vec3 lmp=lamp(n,v,uSM2,uSV2,uSI2,uLP,uLK,uLC,walled(uCell,uDoors,uLP.xyz),ls)+lamp(n,v,uSM4,uSV3,uSI3,uLP2,uLK2,uLC2,walled(uCell2,uDoors2,uLP2.xyz),l2);ls+=l2;
vec3 lit=(vec3(.16,.2,.28)+hemi*vec3(.22,.24,.27))*ao+d*vec3(1.,.93,.82)*.8+lmp;
vec3 h=normalize(v-uL);float nv=max(dot(n,v),0.);float fr=pow(1.-nv,3.);
float sp=pow(max(dot(n,h),0.),36.)*sh+ls*.6;vec3 r=reflect(-v,n);
vec3 col;
if(uFin<.5){col=b*lit+uSpec*sp*vec3(.9,.9,.85)*.55+uSpec*.12*fr*vec3(.5,.7,1.);}
else if(uFin<1.5){vec3 env=textureCube(uEnv,r,2.5).rgb;
col=b*lit*.3+b*env*1.5+b*pow(max(dot(n,h),0.),18.)*1.4*sh+mix(b,vec3(1.),.5)*fr*.25;}
else if(uFin<2.5){vec3 env=textureCube(uEnv,r).rgb;
vec3 tn=b/max(max(b.r,max(b.g,b.b)),.05);col=env*mix(vec3(1.),tn,.75)*1.1+b*lit*.08+sp*vec3(1.2);}
else{float a=1.-nv;vec3 ir=.5+.5*cos(6.2832*(a*1.5+dot(vO,vec3(.9,.6,.3))+vec3(0.,.33,.67)));
ir=mix(ir,vec3(1.),.3);vec3 pb=mix(mix(b,ir,.35+.3*a),vec3(1.),.1);vec3 env=textureCube(uEnv,r,1.5).rgb;
col=pb*(lit*.85+.3)+env*ir*(.1+.45*fr)+sp*vec3(.9)*.8;}
if(uGlit>.5){vec3 q=vO*42.;vec3 c=floor(q);vec3 k=h3(c);
float dd=length(fract(q)-(.25+.5*k));vec3 gn=normalize(n+(h3(c+17.)-.5)*1.8);
float tw=.45+pow(max(dot(reflect(-v,gn),-uL),0.),10.)+pow(max(dot(gn,v),0.),30.)*.8+pow(.5+.5*sin(uT*4.+k.x*60.),24.);
col+=smoothstep(.36,.14,dd)*step(.3,k.y)*tw*mix(vec3(1.),b+.3,.35)*1.5;}
col=mix(col,b0*1.25,uE);
float f=1.-exp(-pow(length(vW-uCam)*uFogK,1.7));col=mix(col,uFog,clamp(f,0.,1.)*(1.-uE*.6));
gl_FragColor=vec4(col,uAlpha);}`;

  // a shadow map's picture: how far the light reaches at each texel, 0..1 in base 256 across the four 8-bit channels
  // (w the top digit), each a whole number of 255ths so the GPU's rounding to 8 bits keeps it exact
  // (a lamp's map: distance from the lamp, times uLP.w = 1 / its reach)
  const DVS = `attribute vec3 aP;attribute vec4 aR0,aR1,aR2;uniform float uMany;uniform mat4 uM,uLVP;uniform vec4 uLP;varying vec4 vD;void main(){vec4 p1=vec4(aP,1.),w=uMany>.5?vec4(dot(aR0,p1),dot(aR1,p1),dot(aR2,p1),1.):uM*p1,p=uLVP*w;
vD=vec4(w.xyz-uLP.xyz,p.z*.5+.5);gl_Position=p;}`;
  // (a distance is worked out at each pixel: blended from a face's corners, it comes out much too far in the middle of a big
  // one near by, a table top under the camera: no nook where the mug stands on it)
  const DFS = `precision highp float;varying vec4 vD;uniform vec4 uLP;void main(){float v=clamp(uLP.w>0.?length(vD.xyz)*uLP.w:vD.w,0.,.99999);
vec4 r=vec4(fract(v*vec3(16777216.,65536.,256.)),v);r.yzw-=r.xyz/256.;gl_FragColor=r*(256./255.);}`;

  // a made-up photo studio for shiny paint to reflect: bright sky, a hot sun where the scene light comes from,
  // an orange and a cyan softbox in the arcade colours, a horizon glow and a dark floor in the scene's fog colour.
  function envColour(D, light, fog) {
    const y = D[1], s = Math.max(0, -dot(D, light));
    let c = y > 0 ? lerp([0.5, 0.62, 0.8], [0.2, 0.32, 0.62], Math.pow(y, 0.6)) : lerp([0.34, 0.36, 0.42], lerp(fog, [0.1, 0.1, 0.12], 0.5), Math.min(1, -y * 3));
    c = add(c, mul([1, 0.95, 0.85], Math.pow(s, 60) * 3 + Math.pow(s, 6) * 0.35));
    const box = (dir, col, w) => { const k = dot(D, norm(dir)); return k > w ? mul(col, Math.min(1, (k - w) / 0.03) * 1.4) : [0, 0, 0]; };
    c = add(c, box([1, 0.25, -0.6], [1, 0.55, 0.2], 0.93));
    c = add(c, box([-0.9, 0.3, 0.7], [0.3, 1, 0.92], 0.94));
    c = add(c, mul([1, 0.9, 0.95], Math.exp(-y * y * 140) * 0.45));
    return c;
  }
  function envCube(gl, light, fog, S = 128) {
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_CUBE_MAP, tex);
    // face direction from pixel (u, v in -1..1, v down), in the cube map's own conventions
    const faces = [u => [1, -u[1], -u[0]], u => [-1, -u[1], u[0]], u => [u[0], 1, u[1]], u => [u[0], -1, -u[1]], u => [u[0], -u[1], 1], u => [-u[0], -u[1], -1]];
    faces.forEach((fd, i) => {
      const px = new Uint8Array(S * S * 4);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const c = envColour(norm(fd([(x + 0.5) / S * 2 - 1, (y + 0.5) / S * 2 - 1])), light, fog), o = (y * S + x) * 4;
        for (let j = 0; j < 3; j++) px[o + j] = Math.max(0, Math.min(255, Math.round(c[j] / (1 + c[j] * 0.25) * 255)));
        px[o + 3] = 255;
      }
      gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, gl.RGBA, S, S, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    });
    gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  }

  // ---- mesh generators (all convex & centred, so face normals point away from the origin) ----
  function boxTris() { const v = i => [(i & 1) - .5, ((i >> 1) & 1) - .5, ((i >> 2) & 1) - .5]; return [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]].flatMap(([a, b, c, d]) => [[v(a), v(b), v(c)], [v(a), v(c), v(d)]]); }
  function prismTris(n) { const t = [], r = i => [Math.cos(i / n * Math.PI * 2), Math.sin(i / n * Math.PI * 2)]; for (let i = 0; i < n; i++) { const [x0, z0] = r(i), [x1, z1] = r(i + 1), a = [x0, -.5, z0], b = [x1, -.5, z1], c = [x1, .5, z1], d = [x0, .5, z0]; t.push([a, b, c], [a, c, d], [[0, .5, 0], d, c], [[0, -.5, 0], a, b]); } return t; }
  // a cup: a 16-sided prism (as prismTris) hollowed from the top. k: the inside's radius over the outside's, f: how
  // high the inside's floor is (0..1, of the height). Its triangles carry their normals (the inside faces in)
  function cupTris(k, f, n = 16) {
    const t = [], r = i => [Math.cos(i / n * Math.PI * 2), Math.sin(i / n * Math.PI * 2)], yf = f - .5;
    for (let i = 0; i < n; i++) {
      const [x0, z0] = r(i), [x1, z1] = r(i + 1), [xm, zm] = r(i + .5), o = [xm, 0, zm], ins = [-xm, 0, -zm], up = [0, 1, 0], dn = [0, -1, 0];
      const A = (x, z, y, s = 1) => [x * s, y, z * s];
      t.push([A(x0, z0, -.5), A(x1, z1, -.5), A(x1, z1, .5), o], [A(x0, z0, -.5), A(x1, z1, .5), A(x0, z0, .5), o]); // outside
      t.push([A(x0, z0, yf, k), A(x1, z1, .5, k), A(x1, z1, yf, k), ins], [A(x0, z0, yf, k), A(x0, z0, .5, k), A(x1, z1, .5, k), ins]); // inside
      t.push([A(x0, z0, .5, k), A(x0, z0, .5), A(x1, z1, .5), up], [A(x0, z0, .5, k), A(x1, z1, .5), A(x1, z1, .5, k), up]); // the rim
      t.push([[0, yf, 0], A(x1, z1, yf, k), A(x0, z0, yf, k), up], [[0, -.5, 0], A(x0, z0, -.5), A(x1, z1, -.5), dn]); // inside floor, bottom
    }
    return t;
  }
  function coneTris(n) { const t = [], r = i => [Math.cos(i / n * Math.PI * 2), Math.sin(i / n * Math.PI * 2)]; for (let i = 0; i < n; i++) { const [x0, z0] = r(i), [x1, z1] = r(i + 1); t.push([[0, .5, 0], [x0, -.5, z0], [x1, -.5, z1]], [[0, -.5, 0], [x1, -.5, z1], [x0, -.5, z0]]); } return t; }
  function icoTris(subd) {
    const p = (1 + Math.sqrt(5)) / 2, V = [[-1, p, 0], [1, p, 0], [-1, -p, 0], [1, -p, 0], [0, -1, p], [0, 1, p], [0, -1, -p], [0, 1, -p], [p, 0, -1], [p, 0, 1], [-p, 0, -1], [-p, 0, 1]].map(norm);
    let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map(f => f.map(i => V[i]));
    for (let s = 0; s < subd; s++) F = F.flatMap(([a, b, c]) => { const ab = norm(lerp(a, b, .5)), bc = norm(lerp(b, c, .5)), ca = norm(lerp(c, a, .5)); return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]; });
    return F;
  }
  YS.meshData = { boxTris, prismTris, cupTris, coneTris, icoTris };

  // shared palette: games may add their own colours
  YS.palette = {
    fog: [0.075, 0.105, 0.16], metal: [0.23, 0.25, 0.29], orange: [1.0, 0.46, 0.1], joint: [0.62, 0.66, 0.7], dark: [0.12, 0.13, 0.15],
    eye: [0.35, 1.0, 0.92], eyeAngry: [1.0, 0.22, 0.18], eyeHappy: [1.0, 0.85, 0.3], white: [1, 1, 1], rock: [0.17, 0.2, 0.27],
    concrete: [0.74, 0.76, 0.79], turf: [0.36, 0.6, 0.34], crate: [0.36, 0.44, 0.55], under: [0.2, 0.23, 0.3], pole: [0.85, 0.87, 0.9],
  };

  YS.Gfx = function (canvas, opt = {}) {
    const gl = canvas.getContext('webgl', { antialias: !/[?&]aa=0\b/.test(location.search), stencil: true });
    if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; };
    // both programs read a vertex's position from attribute 0, so a mesh draws in either
    const link = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'aP'); gl.bindAttribLocation(p, 1, 'aN'); gl.bindAttribLocation(p, 2, 'aC'); for (const k of [0, 1, 2]) gl.bindAttribLocation(p, 3 + k, 'aR' + k); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw gl.getProgramInfoLog(p); return p; };
    const prog = link(VS, FS); gl.useProgram(prog);
    const U = {}; ['uM', 'uMany', 'uVP', 'uNM', 'uShadow', 'uL', 'uC', 'uCam', 'uFog', 'uE', 'uChk', 'uSpec', 'uGreen', 'uFogK', 'uAlpha', 'uFin', 'uGlit', 'uT', 'uEnv', 'uSV0', 'uSV1', 'uSV2', 'uSI0', 'uSI1', 'uSI2', 'uSM0', 'uSM1', 'uSM2', 'uLP', 'uLC', 'uLK', 'uFill', 'uSun', 'uAO', 'uAOB', 'uAON', 'uAOK', 'uSheer', 'uMir', 'uSM3', 'uSA', 'uSB', 'uSV3', 'uSI3', 'uSM4', 'uCell', 'uCell2', 'uDoors', 'uDoors2', 'uLP2', 'uLC2', 'uLK2'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
    const aP = 0, aN = 1, aC = 2; // (aC: a colour in the mesh, times uC: g.batch; white for every other mesh)
    gl.vertexAttrib3f(aC, 1, 1, 1);
    gl.enableVertexAttribArray(aP); gl.enableVertexAttribArray(aN);
    gl.uniform1i(U.uSM0, 1); gl.uniform1i(U.uSM1, 2); gl.uniform1i(U.uSM2, 3); gl.uniform1i(U.uSM3, 4); gl.uniform1i(U.uSM4, 5); // texture units: 0 the env cube, 1-3 the shadow maps, 4 the screen's occlusion, 5 the second lamp's map

    const g = { gl, canvas, W: 1, H: 1, light: norm(opt.light || [-0.45, -1, -0.3]), fog: opt.fog || YS.palette.fog, fogK: opt.fogK ?? 0.021, green: [0, 0, 0] };
    let made = 0; // (every mesh its own number)
    g.mesh = tris => {
      const d = [];
      // a triangle may bring its own normal, [a, b, c, n] (a shape that isn't convex: a cup's inside faces in)
      for (const [a, b, c, n0] of tris) { let n = n0 || norm(cross(sub(b, a), sub(c, a))); if (!n0 && dot(n, add(add(a, b), c)) < 0) n = mul(n, -1); for (const v of [a, b, c]) d.push(...v, ...n); }
      return g.upload(new Float32Array(d));
    };
    // a mesh from raw numbers, six a vertex: its place and its normal (kept as .v, for g.merge). Every mesh must be made
    // here or by g.mesh: culling needs the box round it
    g.upload = (d, each = 6) => { // (each: 9 with a colour too, g.batch)
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      const lo = [0, 1, 2].map(k => { let v = Infinity; for (let i = k; i < d.length; i += each) v = Math.min(v, d[i]); return v; });
      const hi = [0, 1, 2].map(k => { let v = -Infinity; for (let i = k; i < d.length; i += each) v = Math.max(v, d[i]); return v; });
      return { buf, id: ++made, v: each === 6 ? d : null, each, n: d.length / each, c: lerp(lo, hi, 0.5), h: mul(sub(hi, lo), 0.5) }; // c, h: the middle and half size of the box round it
    };
    // ---- frustum culling: a draw that lands wholly outside the view (the camera's, or a light's while its shadow map
    // is drawn) is skipped. The GPU would throw it all away anyway, so the picture is the same, but each draw costs the
    // processor time to send. g.cull = false turns it off (to compare); g.drawn, g.skipped count since the page began
    g.cull = true; g.drawn = 0; g.skipped = 0;
    // a view's six sides, as planes [a, b, c, d]: a point is inside where ax + by + cz + d >= 0
    const sides = V => [0, 1, 2].flatMap(k => [1, -1].map(s => [0, 4, 8, 12].map(i => V[i + 3] + s * V[i + k])));
    // is a mesh's box, moved by matrix m, wholly past one of them?
    const outside = (F, mesh, m, again) => { // (again: counted already)
      const c = mesh.c, h = mesh.h;
      if (g.cull) for (const p of F) {
        let far = p[0] * m[12] + p[1] * m[13] + p[2] * m[14] + p[3];
        for (let k = 0; k < 3; k++) { const a = p[0] * m[4 * k] + p[1] * m[4 * k + 1] + p[2] * m[4 * k + 2]; far += a * c[k] + Math.abs(a) * h[k]; }
        if (far < 0) { g.skipped++; return true; }
      }
      if (!again) g.drawn++; return false;
    };
    // ---- rooms: g.rooms = {cells: [{min, max}, ...], doors: [{rooms: [i, j], axis, at: [from, to], across: [from, to], y: [from,
    // to]}, ...]} (null: none). cells: the box of each room, out to the middle of the walls it shares and past its outer ones,
    // so all that belongs to a room is in its cell (or partly: a doorway's frame is in two). doors: the only holes from one
    // to another, each through a wall across x (axis 0) or z (axis 2), at: where along that the wall is, across: from where
    // to where along the other the hole goes. From the room the camera is in, it looks through each doorway in sight, and
    // through those of the rooms beyond; what is in none of the rooms it can see, or not in sight through the doorways on
    // the way there, isn't drawn. A camera in no cell sees everything. (Nothing else may join rooms: a hatch is a door too)
    g.rooms = null;
    let seen = null; // for this camera: for each room, the ways it is seen: each a list of planes, from the eye through the doorways' sides
    const holeOf = (d, v) => { const o = 2 - d.axis, p = (a, y) => { const q = [0, y, 0]; q[d.axis] = v; q[o] = a; return q; }; return [p(d.across[0], d.y[0]), p(d.across[1], d.y[0]), p(d.across[1], d.y[1]), p(d.across[0], d.y[1])]; };
    const inCell = (c, p) => [0, 1, 2].every(k => p[k] >= c.min[k] && p[k] <= c.max[k]);
    const looks = (eye, F, from = -1) => { // (F: the camera's own sides; from: the room it looks from, when it isn't in it: a mirror's)
      const R = g.rooms; if (!R) return null;
      const out = R.cells.map(() => []); let any = false;
      const into = (r, planes, been) => {
        out[r].push(planes);
        for (const d of R.doors) {
          const a = d.rooms.indexOf(r); if (a < 0) continue;
          const to = d.rooms[1 - a]; if (been.includes(to)) continue;
          const mid = c => (c.min[d.axis] + c.max[d.axis]) / 2, up = mid(R.cells[to]) > mid(R.cells[r]), e = eye[d.axis]; // up: the next room is further along the axis
          if (up ? e > d.at[1] + 0.01 : e < d.at[0] - 0.01) continue; // (it would be looking back)
          if (e >= d.at[0] - 0.01 && e <= d.at[1] + 0.01) { into(to, planes, [...been, to]); continue; } // in the doorway itself
          const near = holeOf(d, up ? d.at[0] : d.at[1]), end = holeOf(d, up ? d.at[1] : d.at[0]), all = [...near, ...end];
          if ([...F, ...planes].some(p => all.every(q => p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] < 0))) continue; // out of sight
          const c = lerp(near[0], near[2], 0.5);
          into(to, [...planes, ...near.map((q, i) => { let n = cross(sub(q, eye), sub(near[(i + 1) % 4], eye)); if (dot(n, sub(c, eye)) < 0) n = mul(n, -1); return [...n, -dot(n, eye)]; })], [...been, to]);
        }
      };
      R.cells.forEach((c, i) => { if (from < 0 ? inCell(c, eye) : i === from) { any = true; into(i, [], [i]); } });
      return any ? out : null;
    };
    const hidden = (mesh, m) => {
      if (!seen || !g.cull) return false;
      const C = g.rooms.cells, c = mesh.c, h = mesh.h; let homeless = true;
      const at = k => m[k] * c[0] + m[4 + k] * c[1] + m[8 + k] * c[2] + m[12 + k], half = k => Math.abs(m[k]) * h[0] + Math.abs(m[4 + k]) * h[1] + Math.abs(m[8 + k]) * h[2];
      const x = at(0), z = at(2), ex = half(0) - 1e-3, ez = half(2) - 1e-3; // (a thousandth in: one that only touches a cell isn't in it)
      for (let i = 0; i < C.length; i++) {
        if (x + ex < C[i].min[0] || x - ex > C[i].max[0] || z + ez < C[i].min[2] || z - ez > C[i].max[2]) continue;
        homeless = false;
        for (const planes of seen[i]) if (!planes.length || !outside(planes, mesh, m, true)) return false;
      }
      if (homeless) return false;
      g.drawn--; g.skipped++; return true; // (outside() had counted it in)
    };
    // the room a draw item is in, by its middle (-1: none)
    const roomOf = (mesh, m) => { const c = mesh.c; return g.rooms ? g.rooms.cells.findIndex(r => inCell(r, [0, 1, 2].map(k => m[k] * c[0] + m[4 + k] * c[1] + m[8 + k] * c[2] + m[12 + k]))) : -1; };
    // which way a lamp's light can leave its room, for the shader: its cell's sides, and the doorways out of it (2 cm to
    // spare, for the soft edges of its shadow). More than DOORS of them, or a lamp in no cell: it isn't held back
    const NONE = [1e9, 1, 0, 1];
    const waysOut = l => {
      const R = g.rooms, i = R && g.sun.tried ? R.cells.findIndex(c => inCell(c, l.p)) : -1, D = i < 0 ? [] : R.doors.filter(d => d.rooms.includes(i)); // (without shadow maps light goes through walls)
      if (i < 0 || D.length > DOORS) return { cell: [-1e9, 1e9, -1e9, 1e9], doors: Array(DOORS).fill(NONE).flat() };
      const c = R.cells[i];
      return { cell: [c.min[0], c.max[0], c.min[2], c.max[2]], doors: Array.from({ length: DOORS }, (_, k) => { const d = D[k]; return d ? [(d.at[0] + d.at[1]) / 2, d.across[0] - 2, d.across[1] + 2, (d.y[1] + 2) * (d.axis ? -1 : 1)] : NONE; }).flat() };
    };
    // ---- merging: draw items that never move, glued into a few big ones for the depth passes (shadow maps, g.viewDepth),
    // which need only their shape: each draw costs the processor far more than its triangles cost the GPU. Not for the
    // picture itself: the colours, finishes and normals are gone. Neighbours go together, by which cell (cell: its
    // width) of the room their middle is in, so frustum culling still has something to skip; anything wider than a
    // cell goes in a lump of its own. Items that cast no shadow are left out
    g.merge = (items, cell) => {
      const lumps = new Map();
      for (const [mesh, m, , o] of items) {
        if (!casts(o)) continue;
        const at = p => [0, 1, 2].map(k => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k]);
        const mid = at(mesh.c), wide = [0, 1, 2].some(k => 2 * (Math.abs(m[k]) * mesh.h[0] + Math.abs(m[4 + k]) * mesh.h[1] + Math.abs(m[8 + k]) * mesh.h[2]) > cell);
        const key = wide ? 'wide' : mid.map(v => Math.floor(v / cell)).join(' ');
        if (!lumps.has(key)) lumps.set(key, []);
        const out = lumps.get(key), v = mesh.v;
        for (let i = 0; i < v.length; i += 6) out.push(...at([v[i], v[i + 1], v[i + 2]]), 0, 0, 0);
      }
      return [...lumps.values()].map(d => [g.upload(new Float32Array(d)), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], [1, 1, 1]]);
    };
    // ...and for the picture itself: glued by what they're made of (their options) and where they are (cell: as above), each
    // corner with its item's colour. In the order given, within a lump. Not for paint finishes or glitter (they go by the
    // item's own frame). See-through things stay apart from the rest, and things in different rooms (g.rooms) from each other
    g.batch = (items, cell) => {
      const lumps = new Map(), out = [];
      for (const it of items) {
        const [mesh, m, c, o = {}] = it, at = p => [0, 1, 2].map(k => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k]);
        if ((o.fin ?? c.fin) || (o.glit ?? c.glit)) { out.push(it); continue; }
        const key = [o.e || 0, o.chk || 0, o.spec || 0, o.alpha ?? 1, roomOf(mesh, m), ...at(mesh.c).map((v, k) => k === 1 ? 0 : Math.floor(v / cell))].join(' '), N = nmat(m), v = mesh.v;
        if (!lumps.has(key)) lumps.set(key, { d: [], o: { e: o.e, chk: o.chk, spec: o.spec, alpha: o.alpha } });
        const d = lumps.get(key).d;
        for (let i = 0; i < v.length; i += 6) d.push(...at([v[i], v[i + 1], v[i + 2]]), ...norm([0, 1, 2].map(k => N[k] * v[i + 3] + N[3 + k] * v[i + 4] + N[6 + k] * v[i + 5])), c[0], c[1], c[2]);
      }
      for (const { d, o } of lumps.values()) out.push([g.upload(new Float32Array(d), 9), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], [1, 1, 1], o]);
      return out;
    };
    // does a draw item with these options go in the depth passes? (not a glow, nor anything mostly see-through)
    const casts = (o = {}) => !((o.e || 0) >= 0.5 || o.noCast || (o.alpha ?? 1) < 0.5);
    let view = null; // the camera's sides, from g.begin (null: draw everything)
    gl.activeTexture(gl.TEXTURE0); envCube(gl, g.light, g.fog); gl.uniform1i(U.uEnv, 0);
    g.M = { box: g.mesh(boxTris()), hex: g.mesh(prismTris(6)), oct: g.mesh(prismTris(8)), ring: g.mesh(prismTris(16)), cone: g.mesh(coneTris(8)), ico0: g.mesh(icoTris(0)), ico1: g.mesh(icoTris(1)) };

    g.resize = () => {
      const d = Math.min(2, window.devicePixelRatio || 1) * YS.picture.res; // (the player's pick: picture.js)
      g.W = Math.max(1, Math.round(canvas.clientWidth * d)); g.H = Math.max(1, Math.round(canvas.clientHeight * d));
      if (canvas.width !== g.W || canvas.height !== g.H) { canvas.width = g.W; canvas.height = g.H; }
      return g.W / g.H;
    };
    // a draw item: [mesh, modelMatrix, colour, {e: emissive 0..1, spec, chk, alpha, fin, glit}]
    // fin/glit (paint finish, glitter) default to the colour's own: YS.look tags painted colours with them
    g.draw = (mesh, m, c, o = {}) => {
      if (view && (outside(view, mesh, m) || hidden(mesh, m))) return;
      if (g.roomLight) lightFor(roomOf(mesh, m));
      const each = 4 * mesh.each, dyed = each === 36;
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
      gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, each, 0); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, each, 12);
      if (dyed) { gl.enableVertexAttribArray(aC); gl.vertexAttribPointer(aC, 3, gl.FLOAT, false, each, 24); }
      gl.uniformMatrix4fv(U.uM, false, m); gl.uniformMatrix3fv(U.uNM, false, nmat(m));
      gl.uniform3fv(U.uC, c); gl.uniform1f(U.uE, o.e || 0); gl.uniform1f(U.uChk, o.chk || 0); gl.uniform1f(U.uSpec, o.spec || 0); gl.uniform1f(U.uAlpha, o.alpha ?? 1);
      gl.uniform1f(U.uFin, o.fin ?? c.fin ?? 0); gl.uniform1f(U.uGlit, o.glit ?? c.glit ?? 0);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
      if (dyed) { gl.disableVertexAttribArray(aC); gl.vertexAttrib3f(aC, 1, 1, 1); }
    };
    // the nearest first: what they hide is then thrown out before its light is worked out (the costly part). For still
    // things, by the box round each
    g.nearFirst = (items, eye) => items.map(it => { const { c, h } = it[0], m = it[1]; return [Math.hypot(...[0, 1, 2].map(k => Math.max(0, Math.abs(m[k] * c[0] + m[4 + k] * c[1] + m[8 + k] * c[2] + m[12 + k] - eye[k]) - Math.abs(m[k]) * h[0] - Math.abs(m[4 + k]) * h[1] - Math.abs(m[8 + k]) * h[2]))), it]; }).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    // many draw items. Each draw costs the processor time to send, on an iPad far more than what it draws (a dressed spider is
    // over 200 little pieces, drawn again in a mirror and for each shadow). So those of the same mesh, made of the same (their
    // options) and in the same room go in one draw, their places and colours in a buffer. Solid things: their order isn't kept
    const inst = gl.getExtension('ANGLE_instanced_arrays'), rowsBuf = gl.createBuffer();
    let rows = new Float32Array(15 * 256), call = 0;
    // sorts items into groups: same(a, b): can go together (their meshes are the same already)
    const grouped = (items, of) => {
      const list = []; call++;
      for (const it of items) {
        const mesh = it[0], o = of(it);
        if (mesh.call !== call) { mesh.call = call; mesh.groups = []; }
        let G = mesh.groups.find(q => q.e === o.e && q.chk === o.chk && q.spec === o.spec && q.alpha === o.alpha && q.fin === o.fin && q.glit === o.glit && q.room === o.room);
        if (!G) { G = o; G.items = []; G.mesh = mesh; mesh.groups.push(G); list.push(G); }
        G.items.push(it);
      }
      return list;
    };
    // the groups of two or more, each by one draw. set(G): its uniforms. tint: with colours
    const sendMany = (list, uMany, set, tint) => {
      let n = 0; for (const G of list) n += G.items.length;
      if (rows.length < n * 15) rows = new Float32Array(n * 30);
      let k = 0;
      for (const G of list) for (const [, m, c] of G.items) {
        rows[k] = m[0]; rows[k + 1] = m[4]; rows[k + 2] = m[8]; rows[k + 3] = m[12]; rows[k + 4] = m[1]; rows[k + 5] = m[5]; rows[k + 6] = m[9]; rows[k + 7] = m[13];
        rows[k + 8] = m[2]; rows[k + 9] = m[6]; rows[k + 10] = m[10]; rows[k + 11] = m[14]; rows[k + 12] = c[0]; rows[k + 13] = c[1]; rows[k + 14] = c[2]; k += 15;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, rowsBuf); gl.bufferData(gl.ARRAY_BUFFER, rows.subarray(0, k), gl.STREAM_DRAW);
      const own = tint ? [3, 4, 5, aC] : [3, 4, 5];
      for (const a of own) { gl.enableVertexAttribArray(a); inst.vertexAttribDivisorANGLE(a, 1); }
      gl.uniform1f(uMany, 1);
      let at = 0;
      for (const G of list) {
        gl.bindBuffer(gl.ARRAY_BUFFER, rowsBuf);
        for (let i = 0; i < 3; i++) gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 60, at * 60 + 16 * i);
        if (tint) gl.vertexAttribPointer(aC, 3, gl.FLOAT, false, 60, at * 60 + 48);
        gl.bindBuffer(gl.ARRAY_BUFFER, G.mesh.buf); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 24, 12);
        if (set) set(G);
        inst.drawArraysInstancedANGLE(gl.TRIANGLES, 0, G.mesh.n, G.items.length); at += G.items.length;
      }
      gl.uniform1f(uMany, 0);
      for (const a of own) { inst.vertexAttribDivisorANGLE(a, 0); gl.disableVertexAttribArray(a); }
      gl.vertexAttrib3f(aC, 1, 1, 1);
    };
    const NONE_ = {}, looksOf = ([mesh, m, c, o = NONE_]) => ({ e: o.e || 0, chk: o.chk || 0, spec: o.spec || 0, alpha: o.alpha ?? 1, fin: o.fin ?? c.fin ?? 0, glit: o.glit ?? c.glit ?? 0, room: g.roomLight ? roomOf(mesh, m) : -1 });
    const setLooks = G => {
      if (g.roomLight) lightFor(G.room);
      gl.uniform1f(U.uE, G.e); gl.uniform1f(U.uChk, G.chk); gl.uniform1f(U.uSpec, G.spec); gl.uniform1f(U.uAlpha, G.alpha); gl.uniform1f(U.uFin, G.fin); gl.uniform1f(U.uGlit, G.glit);
    };
    g.many = true; // (false: one by one, to compare)
    g.drawAll = items => {
      if (!inst || !g.many || items.length < 4) { for (const it of items) g.draw(it[0], it[1], it[2], it[3]); return; }
      const some = [];
      for (const it of items) if (it[0].each !== 6) g.draw(it[0], it[1], it[2], it[3]); else if (!view || !outside(view, it[0], it[1]) && !hidden(it[0], it[1])) some.push(it);
      const kept = view, list = []; view = null; // (looked at already)
      for (const G of grouped(some, looksOf)) if (G.items.length > 1) list.push(G); else { const it = G.items[0]; g.draw(it[0], it[1], it[2], it[3]); }
      view = kept;
      if (list.length) { gl.uniform3f(U.uC, 1, 1, 1); sendMany(list, U.uMany, setLooks, true); }
    };
    // start a frame with a camera (from YS.Camera)
    // the lamps: the shader works out two for each pixel. g.lamp2 is the same all over; which one the first is may go by the
    // room a thing is in: g.roomLight = [{lamp, sun}, ...], one for each of g.rooms (null: g.lamp and the sun everywhere).
    // sun: false where none ever gets in (then its shadow maps needn't be looked at, nor take that room in)
    g.roomLight = null;
    const spot = l => l && l.map && l.map.VP && l.map.spot ? l.map : null;
    const mapOf = (m, i) => {
      gl.uniform4fv(U['uSI' + i], m && m.VP ? [1 / m.size, m.nudge, m.bias, 1] : [1, 0, 0, 0]);
      if (m && m.VP) { gl.uniformMatrix4fv(U['uSV' + i], false, m.VP); gl.activeTexture(i < 3 ? gl.TEXTURE1 + i : gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.activeTexture(gl.TEXTURE0); } // (4 is the nooks')
    };
    const lampIn = (l, x) => { // (x: '' the first, '2' the second)
      mapOf(spot(l), x ? 3 : 2);
      gl.uniform3fv(U['uLC' + x], l ? l.c : [0, 0, 0]); if (!l) return;
      const w = waysOut(l); gl.uniform4fv(U['uCell' + x], w.cell); gl.uniform4fv(U['uDoors' + x], w.doors);
      gl.uniform4fv(U['uLP' + x], [...l.p, spot(l) ? 1 / l.map.far : 0]); gl.uniform4fv(U['uLK' + x], [l.reach, Math.cos(l.cone[1]), Math.cos(l.cone[0]), 0]);
    };
    let panes = 0; // how many mirrors have been drawn this frame: each marks its pixels with its own number
    let litAs = null; // the room light the shader has now
    const lightFor = i => {
      const r = g.roomLight[i]; if (!r || r === litAs) return; // (in no room: as the last one was)
      if (!litAs || litAs.lamp !== r.lamp) lampIn(r.lamp, '');
      if (!litAs || litAs.sun !== r.sun) gl.uniform1f(U.uSun, r.sun ? 1 : 0);
      litAs = r;
    };
    g.begin = cam => {
      gl.viewport(0, 0, g.W, g.H);
      gl.clearColor(g.fog[0], g.fog[1], g.fog[2], 1); gl.clearStencil(0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      view = sides(cam.VP); seen = looks(cam.eye, view); panes = 0;
      gl.uniformMatrix4fv(U.uVP, false, cam.VP); gl.uniform3fv(U.uCam, cam.eye); gl.uniform3fv(U.uFog, g.fog); gl.uniform3fv(U.uL, g.light);
      gl.uniform3fv(U.uGreen, g.green); gl.uniform1f(U.uFogK, g.fogK); gl.uniform1f(U.uShadow, 0); gl.uniform1f(U.uT, performance.now() / 1000 % 1000);
      mapOf(g.sun.fine, 0); mapOf(g.sun.wide, 1); lampIn(g.lamp, ''); lampIn(g.lamp2, '2'); gl.uniform1f(U.uSun, 1); litAs = null;
      gl.uniform1f(U.uFill, g.fill);
      const A = g.ssao, ao = A.k > 0 && A.ready === cam.VP; // worked out this frame, for this camera
      gl.uniform4fv(U.uSA, [0, 0, 0, ao ? A.k : 0]);
      if (ao) { gl.uniform4fv(U.uSB, [1 / g.W, 1 / g.H, 0, 0]); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, A.a.tex); gl.activeTexture(gl.TEXTURE0); }
      const oc = g.occluders.slice(0, 24); gl.uniform1f(U.uAON, oc.length); gl.uniform1f(U.uAOK, g.aoK);
      if (oc.length) {
        gl.uniform4fv(U.uAO, oc.flat());
        const mid = [0, 1, 2].map(k => oc.reduce((s, o) => s + o[k], 0) / oc.length), all = oc.reduce((s, o) => s + o[3] * o[3], 0);
        gl.uniform4fv(U.uAOB, [...mid, Math.max(...oc.map(o => Math.hypot(o[0] - mid[0], o[1] - mid[1], o[2] - mid[2]))) + Math.sqrt(g.aoK * all * 135)]); // (there: under 1/135 of the sky's light, some 0.4 of white)
      }
    };
    // ---- a real mirror: after everything solid is drawn, g.mirror({c, n, x, y}, cam, draw): a flat one, its middle at c, facing
    // n, x and y from there to its sides. Where it shows, the room is drawn again as seen from behind it: draw(eye) should
    // draw all that is solid in it. The lighting is the room's own, so shadows come out right; only the mirror's
    // own pixels are shaded, and only what is in sight through it is sent. False: it isn't in view
    // g.glaze(it, cam): puts its pane in the way before anything is drawn, so what is behind it isn't lit for nothing. Only when
    // g.mirror follows in the same frame: until then there is a hole there
    const paneOf = ({ c, n, x, y }, cam) => {
      const M = g.M.pane || (g.M.pane = g.mesh([[[-1, -1, 0], [1, -1, 0], [1, 1, 0], [0, 0, 1]], [[-1, -1, 0], [1, 1, 0], [-1, 1, 0], [0, 0, 1]]])), at = YS.math.model(x, y, n, c), far = dot(sub(cam.eye, c), n);
      return far < 0.01 || outside(view, M, at) || hidden(M, at) ? null : { M, at, far };
    };
    // through its frame, from behind it (eye): the planes; and the room it looks into
    const through = ({ c, x, y }, eye) => {
      const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => add(c, add(mul(x, i), mul(y, j))));
      return q.map((p, i) => { let m = cross(sub(p, eye), sub(q[(i + 1) % 4], eye)); if (dot(m, sub(c, eye)) < 0) m = mul(m, -1); m = norm(m); return [...m, -dot(m, eye)]; });
    };
    const before = ({ c, n }) => g.rooms ? g.rooms.cells.findIndex(r => inCell(r, add(c, n))) : -1;
    // which rooms are in sight, there or in these mirrors: [true, false, ...], one for each of g.rooms; null: can't tell, any may be
    g.roomsSeen = (cam, mirrors = []) => {
      const kept = [view, seen], F = sides(cam.VP), A = looks(cam.eye, F); if (!A) return null;
      const out = A.map(w => w.length > 0); [view, seen] = [F, A];
      for (const it of mirrors) {
        const p = paneOf(it, cam); if (!p) continue;
        const eye = sub(cam.eye, mul(it.n, 2 * p.far)), B = looks(eye, through(it, eye), before(it));
        out.forEach((_, i) => { if (!B || B[i].length) out[i] = true; });
      }
      [view, seen] = kept; return out;
    };
    g.glaze = (it, cam) => { const p = paneOf(it, cam); if (!p) return; gl.colorMask(false, false, false, false); g.draw(p.M, p.at, [1, 1, 1]); gl.colorMask(true, true, true, true); };
    g.mirror = ({ c, n, x, y }, cam, draw) => {
      const e = cam.eye, pn = paneOf({ c, n, x, y }, cam); if (!pn) return false;
      const { M, at, far } = pn;
      const kept = [view, seen], eye = sub(e, mul(n, 2 * far)), k = 2 * dot(n, c), R = [0, 1, 2].flatMap(j => [0, 1, 2].map(i => (i === j ? 1 : 0) - 2 * n[i] * n[j]).concat(0)).concat(mul(n, k), 1), VP = YS.math.mm(cam.VP, R);
      // what is behind the mirror is left out: its plane is the near side of the view. a: so that nothing lands past the far one
      const B = cam.basis, ty = Math.tan(cam.fov / 2), rays = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => add(add(mul(B.z, -1), mul(B.x, a * ty * cam.aspect)), mul(B.y, b * ty)));
      const a = 2 / Math.max(1e-3, ...rays.map(r => -dot(r, n))), P = [...n, -dot(n, c)]; // (each ray goes 1 along the view)
      for (let i = 0; i < 4; i++) VP[4 * i + 2] = a * P[i] - VP[4 * i + 3];
      const pane = () => { gl.uniformMatrix4fv(U.uVP, false, cam.VP); view = null; g.draw(M, at, [1, 1, 1]); };
      gl.enable(gl.STENCIL_TEST); gl.colorMask(false, false, false, false);
      gl.stencilFunc(gl.ALWAYS, ++panes, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.depthFunc(gl.LEQUAL); pane(); // where it shows (glazed, it is at its own depth already)
      gl.stencilFunc(gl.EQUAL, panes, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.depthFunc(gl.ALWAYS); gl.depthRange(1, 1); pane(); // a clean slate there
      gl.depthRange(0, 1); gl.depthFunc(gl.LESS); gl.colorMask(true, true, true, true);
      view = [...sides(VP), ...through({ c, x, y }, eye)]; seen = looks(eye, view, before({ c, n }));
      const nooks = g.ssao.k > 0 && g.ssao.ready === cam.VP; if (nooks) gl.uniform4fv(U.uSA, [0, 0, 0, 0]); // (the nooks were worked out for the picture itself)
      gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniform3fv(U.uCam, eye);
      gl.uniform1f(U.uMir, 1); draw(eye); gl.uniform1f(U.uMir, 0);
      [view, seen] = [null, null]; gl.uniform3fv(U.uCam, e); if (nooks) gl.uniform4fv(U.uSA, [0, 0, 0, g.ssao.k]);
      gl.colorMask(false, false, false, false); gl.depthFunc(gl.ALWAYS); pane(); gl.depthFunc(gl.LESS); gl.colorMask(true, true, true, true); // and its own depth back
      gl.disable(gl.STENCIL_TEST); [view, seen] = kept;
      return true;
    };
    // ---- shadow maps: the scene as the light sees it, so things shade each other and themselves on any surface ----
    // g.sun = {fine, wide}: two maps that g.begin hands the shader (either may be null). fine: a small sharp box round
    // the action; wide: a big soft one over the whole scene, used outside the fine one. Each is a g.shadowMap(size):
    //   m.render(items, box)   draw the casters' depths as the light sees them, before g.begin; box: g.lightBox(...)
    // A caster with o.e >= 0.5 (a glow) or o.noCast casts none; anything with alpha under 0.5 neither.
    // g.fill: how much of the main light reaches what its shadow maps shade (0: none; light bounced in from the sky).
    // g.lamp = {p, c, reach, cone: [full, edge] (radians from straight down), map}: a spotlight hanging at p pointing
    // down, colour c (black: off), fading with distance past reach; map (optional): its m.renderSpot(...) shadows
    // g.lamp2: another, the same (null: none). Each costs a map to draw and a look at it for every pixel in its cone
    // g.occluders: [[x, y, z, radius], ...] (up to 24) that darken the soft light near them; g.aoK: how much (0..1)
    // g.noMaps(): the player picked simple shadows (picture.js): gives the maps' memory back; g.sun.tried says whether
    // they've been made, so they come back when it's false again
    g.noMaps = () => {
      if (YS.picture.shadows !== 'simple') return false;
      const s = g.sun; for (const k of ['fine', 'wide', 'lamp', 'lamp2']) if (s[k]) s[k].free();
      for (const m of s.own || []) if (m) m.free();
      s.fine = s.wide = s.lamp = s.lamp2 = s.own = null; s.tried = false; g.ssao.ready = null;
      return true;
    };
    g.sun = { fine: null, wide: null, lamp: null, lamp2: null, own: null, tried: false }; g.fill = 0; g.lamp = g.lamp2 = null; g.occluders = []; g.aoK = 0.8;
    const dprog = link(DVS, DFS), DU = { uM: gl.getUniformLocation(dprog, 'uM'), uMany: gl.getUniformLocation(dprog, 'uMany'), uLVP: gl.getUniformLocation(dprog, 'uLVP'), uLP: gl.getUniformLocation(dprog, 'uLP') };
    const big = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
    // the light's own axes: x, y across its view, z back toward it
    const sunAxes = () => { const z = mul(g.light, -1), x = norm(cross(Math.abs(z[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], z)); return { x, y: cross(z, x), z }; };
    // the light's view box round an axis-aligned box (min, max): {c, r: half its width, d: half its depth}
    g.lightBox = (min, max, pad = 0) => {
      const A = sunAxes(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < 8; i++) { const p = [i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]]; [A.x, A.y, A.z].forEach((a, k) => { const v = dot(a, p); lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); }); }
      const m = lerp(lo, hi, 0.5), c = add(add(mul(A.x, m[0]), mul(A.y, m[1])), mul(A.z, m[2]));
      return { c, r: Math.max(hi[0] - lo[0], hi[1] - lo[1]) / 2 + pad, d: (hi[2] - lo[2]) / 2 + pad };
    };
    g.shadowMap = (size = 2048, high = size) => {
      size = Math.min(size, big); high = Math.min(high, big);
      const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, high, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
      // depth+stencil: the only WebGL1 renderbuffer with more than 16 bits of depth (a camera's view needs them)
      const depth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_STENCIL, size, high);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, depth);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok) { gl.deleteTexture(tex); gl.deleteRenderbuffer(depth); gl.deleteFramebuffer(fb); return null; }
      const m = { size, high, tex, fb, VP: null, nudge: 0, bias: 0 };
      m.free = () => { gl.deleteTexture(tex); gl.deleteRenderbuffer(depth); gl.deleteFramebuffer(fb); };
      const draw = (items, lp, seen) => { // seen(mesh, m): leave it out
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, size, high);
        gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(dprog); gl.uniformMatrix4fv(DU.uLVP, false, m.VP); gl.uniform4fv(DU.uLP, lp);
        const F = sides(m.VP);
        sendAll(items.filter(it => casts(it[3]) && !outside(F, it[0], it[1]) && !(seen && seen(it[0], it[1]))));
        gl.useProgram(prog); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return m;
      };
      const send = it => {
          gl.bindBuffer(gl.ARRAY_BUFFER, it[0].buf);
          gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 24, 12);
          gl.uniformMatrix4fv(DU.uM, false, it[1]); gl.drawArrays(gl.TRIANGLES, 0, it[0].n);
      };
      // (those of the same mesh in one draw: see g.drawAll)
      const sendAll = list => {
        if (!inst || !g.many || list.length < 4) { list.forEach(send); return; }
        const some = [];
        for (const G of grouped(list, () => ({}))) if (G.items.length > 1) some.push(G); else send(G.items[0]);
        if (some.length) sendMany(some, DU.uMany, null, false);
      };
      // ---- keeping a map: most of what throws shadows never moves. Given the still things on their own (render's and
      // renderSpot's `still`: the same list each frame), the map is drawn whole only when its light moves; after that just the
      // patches where something moved, everything in them afresh, so it comes out the same as drawing it all. And what
      // moves where the still things already shade it (a fly in a room the sun doesn't get to) can't change the map: no
      // patch. K: {still, VP, lumps: the still things as place() puts
      // them, grid, was: the last frame's clumps}
      let K = null;
      const GRID = 64, SMALL = 512;
      // where in the map a draw item lands (its box, rounded out: texels from and to, 2 to spare) and how near the light it
      // gets: null when it isn't in the map. (Run for all that moves, for each map, each frame: so written out plainly)
      const place = (mesh, M, lp) => {
        const V = m.VP, c = mesh.c, h = mesh.h, mx = M[0] * c[0] + M[4] * c[1] + M[8] * c[2] + M[12], my = M[1] * c[0] + M[5] * c[1] + M[9] * c[2] + M[13], mz = M[2] * c[0] + M[6] * c[1] + M[10] * c[2] + M[14];
        const mid = r => V[r] * mx + V[4 + r] * my + V[8 + r] * mz + V[12 + r];
        const half = r => Math.abs(V[r] * M[0] + V[4 + r] * M[1] + V[8 + r] * M[2]) * h[0] + Math.abs(V[r] * M[4] + V[4 + r] * M[5] + V[8 + r] * M[6]) * h[1] + Math.abs(V[r] * M[8] + V[4 + r] * M[9] + V[8 + r] * M[10]) * h[2];
        const x = mid(0), y = mid(1), ex = half(0), ey = half(1); let x0 = x - ex, x1 = x + ex, y0 = y - ey, y1 = y + ey, near;
        if (lp[3]) { // a lamp's: each side at whichever of its depths takes it furthest out
          const w = mid(3), ew = half(3), hi = w + ew, lo = Math.max(0.4, w - ew); if (hi < 0.4) return null;
          x0 /= x0 > 0 ? hi : lo; x1 /= x1 > 0 ? lo : hi; y0 /= y0 > 0 ? hi : lo; y1 /= y1 > 0 ? lo : hi;
          near = (Math.hypot(mx - lp[0], my - lp[1], mz - lp[2]) - h[0] * Math.hypot(M[0], M[1], M[2]) - h[1] * Math.hypot(M[4], M[5], M[6]) - h[2] * Math.hypot(M[8], M[9], M[10])) * lp[3];
        } else { const z = mid(2), ez = half(2); if (z - ez > 1 || z + ez < -1) return null; near = (z - ez) * 0.5 + 0.5; }
        if (x0 > 1 || x1 < -1 || y0 > 1 || y1 < -1 || near >= 1) return null;
        return { x0: Math.max(0, Math.floor((x0 * 0.5 + 0.5) * size) - 2), y0: Math.max(0, Math.floor((y0 * 0.5 + 0.5) * high) - 2), x1: Math.min(size, Math.ceil((x1 * 0.5 + 0.5) * size) + 2), y1: Math.min(high, Math.ceil((y1 * 0.5 + 0.5) * high) + 2), near, h: 0, it: null };
      };
      // how far the light gets, at most, in each square of a GRID x GRID chart of the map, still things only: from a
      // small one read back, once
      const chart = (still, lp) => {
        const s = g.shadowMap(SMALL); if (!s) return null;
        s.VP = m.VP; s.draw(still, lp);
        const px = new Uint8Array(SMALL * SMALL * 4), n = SMALL / GRID, raw = new Float32Array(GRID * GRID), out = new Float32Array(GRID * GRID);
        gl.bindFramebuffer(gl.FRAMEBUFFER, s.fb); gl.readPixels(0, 0, SMALL, SMALL, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); s.free();
        for (let y = 0; y < SMALL; y++) for (let x = 0; x < SMALL; x++) { const i = 4 * (y * SMALL + x), j = Math.floor(y / n) * GRID + Math.floor(x / n); raw[j] = Math.max(raw[j], px[i + 3] / 256 + px[i + 2] / 65536 + 1e-4); }
        for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (raw[(y + b) * GRID + x + a] > out[y * GRID + x] && x + a >= 0 && x + a < GRID) out[y * GRID + x] = raw[(y + b) * GRID + x + a]; // (and its neighbours', to be safe)
        return out;
      };
      const shaded = o => {
        const G = K && K.grid; if (!G) return false;
        const X = GRID / size, Y = GRID / high, x0 = Math.min(GRID - 1, Math.floor(o.x0 * X)), x1 = Math.min(GRID - 1, Math.floor(o.x1 * X)), y1 = Math.min(GRID - 1, Math.floor(o.y1 * Y));
        for (let y = Math.min(GRID - 1, Math.floor(o.y0 * Y)); y <= y1; y++) for (let x = x0; x <= x1; x++) if (G[y * GRID + x] >= o.near) return false;
        return true;
      };
      const meet = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
      // those that touch put together (h: what they are and where, as one number)
      const clumps = list => {
        const out = [];
        for (const o of list) {
          const c = { x0: o.x0, y0: o.y0, x1: o.x1, y1: o.y1, h: o.h };
          for (let i = 0; i < out.length; i++) {
            const b = out[i]; if (!meet(b, c)) continue;
            c.x0 = Math.min(c.x0, b.x0); c.y0 = Math.min(c.y0, b.y0); c.x1 = Math.max(c.x1, b.x1); c.y1 = Math.max(c.y1, b.y1); c.h = c.h + b.h | 0;
            out[i] = out[out.length - 1]; out.pop(); i = -1;
          }
          out.push(c);
        }
        return out;
      };
      const mark = (mesh, M) => { let h = mesh.id; for (let i = 0; i < 15; i++) if (i % 4 < 3) h = Math.imul(h, 16777619) ^ Math.round(M[i] * 8192); return h; };
      const keep = (still, movers, lp, chartIt) => {
        const whole = !K || K.still !== still || K.VP.some((v, i) => v !== m.VP[i]);
        if (whole) K = { still, VP: m.VP.slice(), lumps: null, grid: chartIt ? chart(still, lp) : null, was: [] };
        const put = (list, all) => { const out = []; for (const it of list) { if (!casts(it[3])) continue; const o = place(it[0], it[1], lp); if (o && (all || !shaded(o))) { o.it = it; if (!all) o.h = mark(it[0], it[1]); out.push(o); } } return out; };
        const on = put(movers), now = clumps(on), was = K.was; K.was = now;
        if (whole) return draw(still.concat(on.map(o => o.it)), lp);
        const same = (a, l) => l.some(b => a.h === b.h && a.x0 === b.x0 && a.y0 === b.y0 && a.x1 === b.x1 && a.y1 === b.y1);
        const patches = clumps([...now.filter(a => !same(a, was)), ...was.filter(a => !same(a, now))]);
        if (!patches.length) return m;
        if (!K.lumps) K.lumps = put(still, true);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, size, high); gl.enable(gl.SCISSOR_TEST); gl.clearColor(1, 1, 1, 1);
        gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(dprog); gl.uniformMatrix4fv(DU.uLVP, false, m.VP); gl.uniform4fv(DU.uLP, lp);
        for (const r of patches) {
          gl.scissor(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          for (const o of K.lumps) if (meet(o, r)) send(o.it);
          sendAll(on.filter(o => meet(o, r)).map(o => o.it));
        }
        gl.disable(gl.SCISSOR_TEST); gl.useProgram(prog); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        return m;
      };
      // is a ball at p wholly in the shade of the still things? (a map kept with a chart; false when it can't tell)
      m.shades = (p, r) => { const o = K && K.grid && place({ c: [0, 0, 0], h: [r, r, r] }, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...p, 1], [0, 0, 0, 0]); return !!o && shaded(o); };
      // a lamp's shadows: a perspective map looking straight down from p, half: its half-angle, far: how far it reaches
      // (still: see keeping a map; items are then just what moves)
      m.renderSpot = (items, { p, half, far }, still) => {
        const tx = 2 * Math.tan(half) / size; // a texel's width, per cm from the lamp
        m.VP = YS.math.mm(YS.math.persp(2 * half, 1, 0.5, far), YS.math.look(p, add(p, [0, -1, 0]), [0, 0, 1]).m);
        m.spot = true; m.far = far; m.nudge = 2 * tx; m.bias = 0.5 * tx / far;
        return still ? keep(still, items, [...p, 1 / far], true) : draw(items, [...p, 1 / far]);
      };
      m.draw = draw;
      // chartIt: for a map that stays put, a chart of where its light gets to
      m.render = (items, { c, r, d }, still, chartIt) => {
        const A = sunAxes(), t = 2 * r / size;
        // slide the box by whole texels only, so shadow edges don't crawl as it follows something around
        const sx = dot(A.x, c), sy = dot(A.y, c);
        c = add(c, add(mul(A.x, Math.round(sx / t) * t - sx), mul(A.y, Math.round(sy / t) * t - sy)));
        const e = add(c, mul(A.z, d)), V = YS.math.look(e, c, A.y).m;
        const O = [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -1 / d, 0, 0, 0, -1, 1]; // orthographic: depth 0..2d from the eye
        m.VP = YS.math.mm(O, V); m.spot = false; m.nudge = 1.5 * t; m.bias = t / (2 * d); // the soft filter reads 2 texels out: clear that much slope
        return still ? keep(still, items, [0, 0, 0, 0], chartIt) : draw(items, [0, 0, 0, 0]);
      };
      return m;
    };
    // ---- screen-space occlusion: everything shading the soft light in its nooks (corners, under the mug, where a
    // leg meets the floor), moving things too. g.viewDepth(items, cam), after cam.update and before g.begin: draws the
    // camera's view as distances at half size (a third on dense screens); then for each of its pixels, the surface there (and its slope, from its
    // neighbours) tries a dozen points in the half ball over it and counts those something on screen is in front of;
    // then a blur that keeps to one surface (it skips pixels much nearer or further) smooths that out. The main shader
    // takes it off the sky's soft light. g.ssao: {k: how dark (0: off), c: contrast (how few blocked points make it dark), r: [radius per unit from the camera, least,
    // most]}. Keep r[0] at 0, a radius fixed in the world: one that grows with distance gives far things big dark
    // halos that shrink away as you walk up to them
    g.ssao = { k: 0, c: 2, r: [0, 0.6, 0.6], d: null, a: null, b: null, ready: null };
    const QVS = `attribute vec2 aP;varying vec2 vU;void main(){vU=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`;
    const DEP = `precision highp float;varying vec2 vU;uniform highp sampler2D uD;uniform vec2 uPx;uniform float uFar;
float dep(vec2 u){return dot(texture2D(uD,u),vec4(255./4294967296.,255./16777216.,255./65536.,255./256.))*uFar;}`;
    const AOFS = DEP + `uniform vec3 uEye,uX,uY,uZ;uniform vec2 uTan;uniform vec4 uR;uniform mat4 uVP;
vec3 ray(vec2 u){vec2 q=u*2.-1.;return normalize(-uZ+uX*(q.x*uTan.x)+uY*(q.y*uTan.y));}
vec3 pos(vec2 u){return uEye+ray(u)*dep(u);}
void main(){float D=dep(vU);if(D>=uFar*.999){gl_FragColor=vec4(1.);return;}
vec3 p=uEye+ray(vU)*D,l=pos(vU-vec2(uPx.x,0.)),r=pos(vU+vec2(uPx.x,0.)),b=pos(vU-vec2(0.,uPx.y)),t=pos(vU+vec2(0.,uPx.y));
vec3 dx=length(r-p)<length(p-l)?r-p:p-l,dy=length(t-p)<length(p-b)?t-p:p-b,n=normalize(cross(dx,dy));if(dot(n,uEye-p)<0.)n=-n;
float R=clamp(D*uR.x,uR.y,uR.z),o=0.;vec3 tg=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),bt=cross(n,tg);
vec2 g=mod(floor(gl_FragCoord.xy),4.);float a0=6.2832*(g.x*4.+g.y+.5)/16.*2.3;
for(int i=0;i<12;i++){float fi=float(i),a=a0+fi*2.3999632,rr=sqrt((fi+.5)/12.),k=(fi+1.)/12.;
vec3 s=p+n*(R*.04)+(tg*(cos(a)*rr)+bt*(sin(a)*rr)+n*sqrt(1.-rr*rr))*(R*(.15+.85*k*k));
vec4 c=uVP*vec4(s,1.);if(c.w<=0.)continue;vec2 uv=c.xy/c.w*.5+.5;if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)continue;
float dz=length(s-uEye)-dep(uv);o+=smoothstep(R*.02+D*.003,R*.08+D*.006,dz)*(1.-smoothstep(R,R*2.5,dz));}
gl_FragColor=vec4(vec3(clamp(1.-o/12.*uR.w,0.,1.)),1.);}`;
    const BLFS = DEP + `uniform sampler2D uA;uniform vec2 uDir;
void main(){float dc=dep(vU),s=0.,w=0.;for(int i=-4;i<=4;i++){vec2 u=vU+uDir*uPx*float(i);float di=dep(u);
float wi=(1.-abs(float(i))/5.)*exp(-abs(di-dc)/(dc*.015+.02));s+=texture2D(uA,u).r*wi;w+=wi;}gl_FragColor=vec4(vec3(s/w),1.);}`;
    const qprog = (fs, names) => { const p = link(QVS, fs), u = {}; for (const n of ['uD', 'uPx', 'uFar', ...names]) u[n] = gl.getUniformLocation(p, n); return { p, u }; };
    const AOP = qprog(AOFS, ['uEye', 'uX', 'uY', 'uZ', 'uTan', 'uR', 'uVP']), BLP = qprog(BLFS, ['uA', 'uDir']);
    const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    // one full-screen pass of program P into target m, reading the camera's distances (unit 5) and maybe texture tex (unit 6)
    const pass = (P, m, set, tex) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, m.fb); gl.viewport(0, 0, m.size, m.high); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.useProgram(P.p); gl.disableVertexAttribArray(aN); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 8, 0);
      const A = g.ssao;
      gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, A.d.tex); gl.uniform1i(P.u.uD, 5);
      if (tex) { gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(P.u.uA, 6); }
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform2f(P.u.uPx, 1 / m.size, 1 / m.high); gl.uniform1f(P.u.uFar, A.d.far); set(P.u);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enableVertexAttribArray(aN); gl.enable(gl.DEPTH_TEST); gl.useProgram(prog); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };
    // half size, or a third where the picture is drawn dense (an iPad's or a phone's, 1.5 pixels or more to each of the
    // page's, unless the sharpness is turned right down): the shading is soft, so there it keeps as many pixels to the page's as an ordinary screen gets
    const nookScale = () => (window.devicePixelRatio || 1) >= 1.49 && g.W / Math.max(1, canvas.clientWidth) > 1.1 ? 1 / 3 : 0.5;
    g.viewDepth = (items, cam, scale = nookScale()) => {
      const w = Math.max(1, Math.round(g.W * scale)), h = Math.max(1, Math.round(g.H * scale)), A = g.ssao;
      A.ready = null;
      if (A.k <= 0 || YS.picture.shadows !== 'best') return;
      if (!A.d || A.d.size !== w || A.d.high !== h) {
        for (const k of ['d', 'a', 'b']) { if (A[k]) A[k].free(); A[k] = g.shadowMap(w, h); }
        for (const k of ['a', 'b']) if (A[k]) { gl.bindTexture(gl.TEXTURE_2D, A[k].tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); }
        gl.bindTexture(gl.TEXTURE_2D, null);
      }
      if (!A.d || !A.a || !A.b) return;
      A.d.VP = cam.VP; A.d.far = cam.far; seen = looks(cam.eye, sides(cam.VP)); A.d.draw(items, [...cam.eye, 1 / cam.far], hidden);
      const B = cam.basis, ty = Math.tan(cam.fov / 2);
      pass(AOP, A.a, u => {
        gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uX, B.x); gl.uniform3fv(u.uY, B.y); gl.uniform3fv(u.uZ, B.z);
        gl.uniform2f(u.uTan, ty * cam.aspect, ty); gl.uniform4f(u.uR, A.r[0], A.r[1], A.r[2], A.c); gl.uniformMatrix4fv(u.uVP, false, cam.VP);
      });
      pass(BLP, A.b, u => gl.uniform2f(u.uDir, 1, 0), A.a.tex);
      pass(BLP, A.a, u => gl.uniform2f(u.uDir, 0, 1), A.b.tex);
      A.ready = cam.VP;
    };
    // planar shadows on y=0 for a list of draw items (emissive items cast none); stencil stops double-darkening
    g.shadows = items => {
      const seen = view; view = null; // a thing out of view can still throw its shadow into it
      gl.uniform1f(U.uShadow, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 0xff); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false);
      for (const it of items) if (!(it[3] && it[3].e)) g.draw(it[0], it[1], it[2], it[3]);
      gl.depthMask(true); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.uniform1f(U.uShadow, 0);
      view = seen;
    };
    // translucent pass helper
    g.blended = fn => { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); fn(); gl.depthMask(true); gl.disable(gl.BLEND); };
    // the same for what is barely there: cheaper light (uSheer). Many panes on top of each other would each cost as much as a wall
    g.sheer = fn => { gl.uniform1f(U.uSheer, 1); g.blended(fn); gl.uniform1f(U.uSheer, 0); };
    return g;
  };

  // ---- a game's light in a few lines: sun shadows (a sharp map round the focus, a soft one over the whole scene),
  // light from the sky in the shade, and screen-space occlusion in every nook. Make once, then each frame after
  // cam.update and before g.begin:
  //   const light = YS.Lighting(g, {fine: 4});
  //   if (!light.frame(cam, spiderCentre, casters, drawn)) g.shadows(parts); // false: no shadow maps (the GPU can't, or the player picked simple), old shadows
  // casters: draw items that throw shadows (an item with o.far, like YS.decorRocks', never does); drawn: what the
  // camera sees (default casters), for the occlusion. Options:
  //   fine: half-width of the sharp map round the focus (world units)
  //   wide: half-width of the soft one, following the focus too (a scene with no edge); without it, it's fitted round
  //     the casters the first frame (plus `up` above them, for things that fly)
  //   fill (0.5): how much sunlight still gets into the shade; ao (0.7): how dark nooks get; aoR: g.ssao.r; size: texels
  YS.Lighting = function (g, o = {}) {
    const { add, sub, mul, dot } = YS.math, L = { box: null };
    g.fill = o.fill ?? 0.5; g.ssao.k = o.ao ?? 0.7; g.ssao.r = o.aoR || [0, 0.6, 0.6];
    const bounds = items => { // a box round draw items (their meshes all fit in a unit ball)
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (const [, m] of items) for (let k = 0; k < 3; k++) {
        const e = Math.abs(m[k]) + Math.abs(m[4 + k]) + Math.abs(m[8 + k]); lo[k] = Math.min(lo[k], m[12 + k] - e); hi[k] = Math.max(hi[k], m[12 + k] + e);
      }
      return [lo, hi];
    };
    // where a box of the light's, as deep as `box`, sits round point p
    const at = (p, box) => sub(p, mul(g.light, dot(g.light, sub(p, box.c))));
    L.frame = (cam, focus, casters, drawn = casters) => {
      if (g.noMaps()) return false;
      const sun = g.sun;
      if (!sun.tried) { sun.tried = true; sun.wide = g.shadowMap(o.size || 2048); sun.fine = g.shadowMap(o.size || 2048); }
      if (!sun.wide || !sun.fine) { sun.fine = sun.wide = null; return false; }
      const cast = casters.filter(it => !(it[3] && it[3].far));
      if (o.wide) L.box = { c: focus, r: o.wide, d: o.depth || o.wide };
      else if (!L.box) { const [lo, hi] = bounds(cast); hi[1] += o.up ?? 20; L.box = g.lightBox(lo, hi, 1); }
      sun.wide.render(cast, L.box);
      sun.fine.render(cast, { c: at(focus, L.box), r: o.fine || 4, d: L.box.d });
      g.viewDepth(drawn, cam);
      return true;
    };
    return L;
  };

  // distant floating rocks for depth: returns draw items (o.far: too far off to shade anything)
  YS.decorRocks = (g, { count = 14, rMin = 32, rMax = 54, size = [1.5, 5.5], cx = 0, cz = 0, y = [-6, 6], seed = 7 } = {}) => {
    const R = YS.math.rng(seed), out = [];
    for (let i = 0; i < count; i++) {
      const a = i / count * Math.PI * 2 + R(), d = rMin + R() * (rMax - rMin), sc = size[0] + R() * (size[1] - size[0]);
      out.push([g.M.ico0, YS.math.model([sc * (1 + R()), 0, 0], [0, sc * (0.6 + R()), 0], [0, 0, sc * (1 + R())], [cx + Math.cos(a) * d, y[0] + R() * (y[1] - y[0]), cz + Math.sin(a) * d]), YS.palette.rock, { spec: 0.3, far: true }]);
    }
    return out;
  };
})(globalThis.YS = globalThis.YS || {});
