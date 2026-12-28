(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,9933,e=>{"use strict";var t=e.i(43476),o=e.i(71645),n=e.i(90072),i=e.i(8560);function r({color:e="white"}){let l=(0,o.useRef)(null),a=(0,o.useRef)(null);return(0,o.useEffect)(()=>{let t,o=l.current;if(!o)return;let r=window.innerWidth<768,s=new n.Scene,c=new n.PerspectiveCamera(75,o.clientWidth/o.clientHeight,.1,1e3);c.position.z=3;let v=new i.WebGLRenderer({antialias:!0,alpha:!0});v.setSize(o.clientWidth,o.clientHeight),v.setPixelRatio(Math.min(window.devicePixelRatio,2)),o.appendChild(v.domElement);let x=new n.IcosahedronGeometry(1.2,20),d=new n.ShaderMaterial({uniforms:{time:{value:0},pointLightPos:{value:new n.Vector3(0,0,5)},color:{value:new n.Color(e)}},vertexShader:`                uniform float time;
                varying vec3 vNormal;
                varying vec3 vPosition;
                
                // Perlin Noise function
                vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
                vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
                vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
                vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
                float snoise(vec3 v) {
                    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
                    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
                    vec3 i = floor(v + dot(v, C.yyy));
                    vec3 x0 = v - i + dot(i, C.xxx);
                    vec3 g = step(x0.yzx, x0.xyz);
                    vec3 l = 1.0 - g;
                    vec3 i1 = min(g.xyz, l.zxy);
                    vec3 i2 = max(g.xyz, l.zxy);
                    vec3 x1 = x0 - i1 + C.xxx;
                    vec3 x2 = x0 - i2 + C.yyy;
                    vec3 x3 = x0 - D.yyy;
                    i = mod289(i);
                    vec4 p = permute(permute(permute(
                                i.z + vec4(0.0, i1.z, i2.z, 1.0))
                            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
                            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
                    float n_ = 0.142857142857;
                    vec3 ns = n_ * D.wyz - D.xzx;
                    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
                    vec4 x_ = floor(j * ns.z);
                    vec4 y_ = floor(j - 7.0 * x_);
                    vec4 x = x_ * ns.x + ns.yyyy;
                    vec4 y = y_ * ns.x + ns.yyyy;
                    vec4 h = 1.0 - abs(x) - abs(y);
                    vec4 b0 = vec4(x.xy, y.xy);
                    vec4 b1 = vec4(x.zw, y.zw);
                    vec4 s0 = floor(b0) * 2.0 + 1.0;
                    vec4 s1 = floor(b1) * 2.0 + 1.0;
                    vec4 sh = -step(h, vec4(0.0));
                    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
                    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
                    vec3 p0 = vec3(a0.xy, h.x);
                    vec3 p1 = vec3(a0.zw, h.y);
                    vec3 p2 = vec3(a1.xy, h.z);
                    vec3 p3 = vec3(a1.zw, h.w);
                    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
                    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
                    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
                    m = m * m;
                    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
                }

                void main() {
                    vNormal = normal;
                    vPosition = position;
                    float displacement = snoise(position * 2.0 + time * 0.5) * 0.2;
                    vec3 newPosition = position + normal * displacement;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
                }`,fragmentShader:`                uniform vec3 color;
                uniform vec3 pointLightPosition;
                varying vec3 vNormal;
                varying vec3 vPosition;
                
                void main() {
                    vec3 normal = normalize(vNormal);
                    vec3 lightDir = normalize(pointLightPosition - vPosition);
                    float diffuse = max(dot(normal, lightDir), 0.0);
                    
                    // Fresnel effect for the glow
                    float fresnel = 1.0 - dot(normal, vec3(0.0, 0.0, 1.0));
                    fresnel = pow(fresnel, 2.0);
                    
                    vec3 finalColor = color * diffuse + color * fresnel * 0.5;
                    
                    gl_FragColor = vec4(finalColor, 1.0);
                }`,wireframe:!0}),m=new n.Mesh(x,d);s.add(m);let u=new n.PointLight(0xffffff,1,100);u.position.set(0,0,5),a.current=u,s.add(u);let f=e=>{d.uniforms.time.value=3e-4*e,m.rotation.y+=5e-4,m.rotation.x+=2e-4,v.render(s,c),t=requestAnimationFrame(f)};f(0);let p=()=>{c.aspect=o.clientWidth/o.clientHeight,c.updateProjectionMatrix(),v.setSize(o.clientWidth,o.clientHeight)},h=e=>{let t=e.clientX/window.innerWidth*2-1,o=-(2*(e.clientY/window.innerHeight))+1,i=new n.Vector3(t,o,.5).unproject(c).sub(c.position).normalize(),r=-c.position.z/i.z,l=c.position.clone().add(i.multiplyScalar(r));a.current&&(a.current.position.copy(l),d.uniforms.pointLightPos.value=l)};return window.addEventListener("resize",p),r||window.addEventListener("mousemove",h),()=>{cancelAnimationFrame(t),window.removeEventListener("resize",p),r||window.removeEventListener("mousemove",h),o&&v.domElement&&o.removeChild(v.domElement)}},[]),(0,t.jsx)("div",{ref:l,className:"absolute inset-0 w-full h-full z-0 pointer-events-none"})}e.s(["AnomalousMatterHero",0,function({title:e="Observation Log: Anomaly 7",subtitle:n="Matter in a state of constant, beautiful flux.",description:i="A new form of digital existence has been observed. It responds to stimuli, changes form, and exudes an unknown energy. Further study is required."}){return(0,t.jsxs)("section",{role:"banner",className:"relative w-full h-screen bg-[hsl(var(--background))] text-[hsl(var(--foreground))] overflow-hidden",children:[(0,t.jsx)(o.Suspense,{fallback:(0,t.jsx)("div",{className:"w-full h-full bg-[hsl(var(--background))]"}),children:(0,t.jsx)(r,{})}),(0,t.jsx)("div",{className:"absolute inset-0 bg-gradient-to-t from-[hsl(var(--background))] via-[hsl(var(--background))/70] to-transparent z-10"}),(0,t.jsx)("div",{className:"relative z-20 flex flex-col items-center justify-end h-full pb-20 md:pb-32 text-center",children:(0,t.jsxs)("div",{className:"max-w-3xl px-4 animate-fade-in-long",children:[(0,t.jsx)("h1",{className:"text-sm font-mono tracking-widest text-[hsl(var(--sky-300)/80)] uppercase",children:e}),(0,t.jsx)("p",{className:"mt-4 text-3xl md:text-5xl font-bold leading-tight",children:n}),(0,t.jsx)("p",{className:"mt-6 max-w-xl mx-auto text-base leading-relaxed text-[hsl(var(--gray-300)/80)]",children:i})]})})]})},"GenerativeArtScene",0,r])},35153,e=>{e.n(e.i(9933))}]);