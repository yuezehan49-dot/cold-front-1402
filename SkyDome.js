import * as T from 'three'

// Look direction is relative to the viewer, even at the top of the mast.
export function skyDome(scene, night = false) {
  const uniforms = { time: { value: 0 }, dawn: { value: 0 }, night: { value: night ? 1 : 0 } }
  const sky = new T.Mesh(
    new T.SphereGeometry(1, 24, 14),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 ray;
    void main(){ray=position; gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
      fragmentShader: `varying vec3 ray; uniform float time,dawn,night;
   float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
   float noise(vec2 p){vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
   void main(){
    vec3 n=normalize(ray);float h=clamp(n.y,0.,1.);
    vec2 p=n.xz*2./(h+.12);
    float cloud=noise(p+time*.02)*.62+noise(p*3.+time*.04)*.25+noise(p*8.-time*.03)*.13;
    vec3 horizon=mix(vec3(.27,.41,.51),vec3(.065,.118,.2),night);
    vec3 high=mix(vec3(.06,.13,.22),vec3(.004,.011,.036),night);
    vec3 c=mix(mix(horizon,vec3(1.67,.65,.23),dawn),high,pow(h,.54));
    c+=vec3(.44,.5,.55)*(cloud-.45)*smoothstep(0.,.36,h)*(1.-.69*night);
    float glare=max(dot(n,normalize(vec3(.17,-.025+.11*dawn,-1.))),0.);
    c+=dawn*vec3(1.,.55,.26)*(pow(glare,44.)+2.*pow(glare,1350.)+5.*smoothstep(.99926,.99943,glare));
    gl_FragColor=vec4(max(c,vec3(0.)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -10
  scene.add(sky)
  return (t, dawn) => {
    uniforms.time.value = t
    uniforms.dawn.value = dawn
  }
}
