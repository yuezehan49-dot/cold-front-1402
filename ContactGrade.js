import * as T from 'three'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'

// Reconstruct camera-space positions from the main depth attachment. Keep the
// radii in metres so a narrow box seam and a chair leg both stay grounded.
export function contactGrade() {
  return new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      zBuffer: { value: null },
      time: { value: 0 },
      invScale: { value: new T.Vector2() },
      pixel: { value: new T.Vector2() },
      clip: { value: new T.Vector2() },
      night: { value: 0 },
    },
    vertexShader: `varying vec2 vUv;
      void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vUv;
      uniform sampler2D tDiffuse,zBuffer;
      uniform vec2 invScale,pixel,clip;
      uniform float time,night;

      vec3 eye(vec2 uv){
        float z=texture2D(zBuffer,uv).x;
        float d=clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
        return vec3((uv*2.-1.)*invScale,-1.)*d;
      }
      float gradientNoise(vec2 p){
        return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
      }
      float occlusion(vec3 p){
        vec3 a=eye(vUv+vec2(pixel.x,0.))-p,b=p-eye(vUv-vec2(pixel.x,0.));
        vec3 d=eye(vUv+vec2(0.,pixel.y))-p,e=p-eye(vUv-vec2(0.,pixel.y));
        vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(d.z)<abs(e.z)?d:e));
        float spin=gradientNoise(gl_FragCoord.xy)*6.283185;
        vec2 dir=vec2(cos(spin),sin(spin));
        float radius=clamp(-p.z*.084,.105,.29);
        vec2 screenRadius=radius/(-2.*p.z*invScale);
        float ao=0.;
        for(int i=0;i<14;i++){
          float r=(float(i)+.7)/14.;
          vec2 delta=dir*(screenRadius*r*r+pixel*1.5);
          vec3 v=eye(vUv+delta)-p;
          float dist2=max(1e-8,dot(v,v));
          float att=max(0.,1.-dist2/(radius*radius));
          float ndv=(dot(v,n)-.00092)*inversesqrt(dist2);
          ao+=max(0.,ndv-.067)*att;
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
        }
        return exp(-ao*.341);
      }
      void main(){
        vec3 pos=eye(vUv);
        vec3 c=texture2D(tDiffuse,vUv).rgb;
        float l=dot(c,vec3(.2126,.7152,.0722));
        if(pos.z>-10. && l<1.99)c*=mix(1.,occlusion(pos),1.-smoothstep(6.,10.,-pos.z));
        // Soft lens response to distant detail; leave products and HUD sharp.
        float farBlur=smoothstep(4.,13.,-pos.z);
        if(farBlur>.01){
          vec2 d=pixel*farBlur*mix(0.93,1.02,night);
          vec3 low=texture2D(tDiffuse,vUv+d).rgb+texture2D(tDiffuse,vUv-d).rgb;
          d.y=-d.y;
          low+=texture2D(tDiffuse,vUv+d).rgb+texture2D(tDiffuse,vUv-d).rgb;
          c=mix(c,low*.25,farBlur*.36);
        }
        vec2 p=(vUv-.5)*1.5;
        float vig=1.-.33*pow(dot(p,p),1.35);
        l=dot(c,vec3(.2126,.7152,.0722));
        c=mix(vec3(l),c,mix(.964,.953,night));
        // Split-tone only the bottom two stops, let warm practicals keep their color.
        c*=mix(mix(vec3(.88,.975,1.036),vec3(.88,.982,1.035),night),vec3(1.018,1.,.975),smoothstep(.01,.42,l));
        c=pow(max(c,vec3(.0001)),vec3(1.039));
        float grain=gradientNoise(gl_FragCoord.xy+time)-.5;
        gl_FragColor=vec4(max(vec3(.0003),c*vig+grain*(.022*min(l,.7)+.0016)),1.);
      }`,
  })
}
