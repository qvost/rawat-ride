import * as T from 'three'
import {createSky} from './sky'

// Keep the snow and the hand-drawn clouds visible as the lighting changes.
export function daylight(scene:T.Scene, sun:T.DirectionalLight, fog:T.FogExp2) {
  const sky=new T.CanvasTexture(createSky())
  sky.colorSpace=T.SRGBColorSpace
  const dusk={value:0}, hazeAt={value:.43}
  const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false,
    uniforms:{dusk,hazeAt,panorama:{value:sky},crop:{value:sky.repeat},haze:{value:fog.color}},
    vertexShader:`varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`uniform sampler2D panorama;
      uniform vec2 crop;
      uniform vec3 haze;
      uniform float dusk,hazeAt;
      varying vec2 vUv;
      void main() {
        vec2 uv=(vUv-vec2(.5,1.))*crop+vec2(.5,1.);
        vec3 base=texture2D(panorama,uv).rgb;
        float y=(1.-vUv.y)/hazeAt;
        float sunGlow=smoothstep(.04,.77,y);
        vec3 peach=mix(vec3(.16,.065,.38),vec3(1.,.28,.075),sunGlow);
        vec3 evening=peach*base.b+base.r*vec3(.67,.55,.29)+base.g*.06;
        vec3 sky=mix(base,evening,dusk);
        sky=mix(sky,haze,smoothstep(.69,1.02,y));
        gl_FragColor=vec4(sky,1.);
        #include <colorspace_fragment>
      }`
  }))
  // Render at the far plane after opaque objects so they mask the sky shader.
  backdrop.renderOrder=999
  backdrop.frustumCulled=false
  const hemi=new T.HemisphereLight(0xe3f5ff,0xf9cfcb,1.74)
  scene.add(backdrop,hemi)
  const warm=new T.Color(0xff9452), amber=new T.Color(0xffc999), lavender=new T.Color(0x959cee)
  function update(distance:number,menu:boolean,aspect:number) {
    const phase=distance%1950
    const level=menu?0:T.MathUtils.smoothstep(phase,380,850)*(1-T.MathUtils.smoothstep(phase,1350,1870))
    dusk.value=level
    hazeAt.value=menu?.447:.31
    sky.repeat.set(Math.min(1,aspect*.52),menu?1.51:1.94)
    sun.color.setHex(0xffecd2).lerp(warm,level)
    hemi.color.setHex(0xe3f5ff).lerp(lavender,level)
    hemi.intensity=1.74-.55*level
    fog.color.setHex(menu?0xd7eaf6:0xcbdfe6).lerp(amber,level)
    fog.density=menu?.021:.0147
  }
  return {update,dusk}
}
