import * as T from 'three'
import { assets } from './AssetRegistry.js'
import { group, rod, glow, ellipsoid } from './World.js'

// Architectural assets sit beyond the pool of light cast by the room. Bake a
// cold sky lobe and a thin snow line into their material, using the actual
// transformed normals of each cornice, fire escape, roof and balcony.
function overcast(source, dawn) {
  const name = source.name
  const glass = /Dark_Window|Glass_Shard|win_glass/.test(name)
  const tower = /high-rise-apartment/.test(name)
  const steel = /Steel|Iron|rail|metal/.test(name)
  const material = new T.MeshBasicMaterial({
    color: glass ? 0x101f2c : source.color,
    map: source.map,
    vertexColors: source.vertexColors,
    side: source.side,
    transparent: source.transparent,
    opacity: source.opacity,
    fog: false,
  })
  material.name = name
  material.onBeforeCompile = (shader) => {
    shader.uniforms.dawn = dawn
    shader.uniforms.win = { value: glass ? 1 : 0 }
    shader.uniforms.wallGain = { value: tower ? 0.37 : steel ? 0.69 : 0.94 }
    const header = 'varying vec3 vBlock;varying vec3 vUp;varying vec3 vFace;\n'
    shader.vertexShader =
      header +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      mat4 block=modelMatrix;
      #ifdef USE_INSTANCING
        block=block*instanceMatrix;
      #endif
      vUp=normalize(mat3(block)*normal);
      vBlock=(block*vec4(position,1.)).xyz;
      vFace=position;
    `,
      )
    shader.fragmentShader =
      header +
      `
      uniform float win; uniform float dawn;
      uniform float wallGain;
      float cell(vec2 p){return fract(sin(dot(p,vec2(27.43,77.19)))*4181.41);}
      float stain(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(cell(i),cell(i+vec2(1.,0.)),f.x),
          mix(cell(i+vec2(0.,1.)),cell(i+1.),f.x),f.y);
      }
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float h=dot(outgoingLight,vec3(.23,.66,.11));
      float lobe=max(0.,dot(normalize(vUp),normalize(vec3(.5,1.,.28))));
      float grain=cell(floor(vBlock.xz*5.7))*.32+cell(floor(vBlock.xz*22.))*.17;
      float shelf=smoothstep(.68,1.12,vUp.y+grain*.38);
      vec2 uvWall=vec2(vBlock.x+.56*vBlock.z,vBlock.y);
      float grime=stain(uvWall*vec2(1.6,.71))*.084+stain(uvWall*vec2(8.,1.7))*.034-.064;
      vec3 c=mix(vec3(h),outgoingLight,.18)*wallGain*vec3(.32,.51,.68);
      c*=.146+.723*lobe+grime;
      float cold=smoothstep(0.,1.,stain(uvWall*.65));
      c+=vec3(.015,.031,.043)*cold*cold;
      c+=shelf*vec3(.076,.114,.161);
      if(win>.5){
        vec2 pane=floor(vec2(vFace.x+vFace.z,vFace.y)*6.+.5);
        float lamp=cell(pane+floor(vBlock.xz*.07));
        c=mix(vec3(.002,.006,.011)+vec3(.003,.008,.015)*lobe,
          vec3(.37,.164,.053)*(.85+.15*sin(vBlock.x*38.)),step(.928,lamp));
      }
      float haze=1.-exp(-.00091*dot(vBlock-cameraPosition,vBlock-cameraPosition));
      vec3 mist=vec3(.05,.103,.145)*(1.+.17*clamp(vBlock.y*.2,-1.,1.));
      float sun=max(0.,dot(normalize(vUp),normalize(vec3(-.72,.56,.33))));
      c+=dawn*(c*1.3+vec3(.43,.23,.09)*sun+vec3(.032,.045,.06));
      mist+=dawn*vec3(.58,.342,.227);
      outgoingLight=mix(c,mist,haze*(1.-.21*dawn));
      #include <opaque_fragment>
    `,
      )
  }
  return material
}
export function district(root) {
  const blocks = {}
  for (const name of ['apartment', 'tower', 'hospital']) {
    const model = assets.instance(name)
    if (!model) return false
    const block = model.scene,
      omit = []
    block.traverse((m) => {
      if (!m.isMesh) return
      if (/plant_/.test(m.material.name)) {
        omit.push(m)
        return
      }
      m.material = overcast(m.material, root.parent.userData.dawn)
      m.castShadow = m.receiveShadow = false
    })
    omit.forEach((m) => m.removeFromParent())
    blocks[name] = block
  }
  const beacon = glow(0xdc421c, 1.84)
  // Forced perspective preserves parallax on the short stage. Keep the
  // centre valley open to silhouette the bent crane and hanging power lines.
  for (const [key, x, base, z, s, yaw] of [
    ['apartment', -7.07, -3.315, -13.97, 0.531, 0.592],
    ['hospital', 9.451, -3.438, -15.076, 0.479, -0.613],
    ['tower', -13.24, -5.7, -16.02, 0.299, 0.29],
    ['tower', -6.35, -5.74, -23.13, 0.278, 0.613],
    ['tower', 6.56, -7.28, -23.95, 0.309, -0.632],
    ['apartment', 1.132, -3.67, -18.426, 0.349, -0.519],
    ['tower', -0.932, -9.015, -30.92, 0.258, 0.134],
    ['tower', 15.08, -6.15, -18.97, 0.309, -0.21],
    ['apartment', -16.4, -2.35, -10.491, 0.56, 1.1],
    ['hospital', 17.2, -3.641, -10.504, 0.499, -1.04],
  ]) {
    const building = group(root, x, base, z, yaw)
    building.scale.setScalar(s)
    building.add(blocks[key].clone(true))
    const roof = { apartment: 14.22, hospital: 11.45, tower: 50.62 }[key]
    const mast = key === 'tower' ? 5 : 2.4
    const steel = new T.MeshBasicMaterial({ color: 0x111b25 })
    rod(building, steel, 0.047, [0, roof - 1, 0], [0, roof + mast, 0])
    rod(building, steel, 0.02, [0, roof + mast - 0.21, 0], [mast * 0.47, roof - 0.48, 0])
    if (key !== 'apartment') ellipsoid(building, beacon, 0.094, 0.118, 0.094, 0, roof + mast, 0)
  }
  return true
}
