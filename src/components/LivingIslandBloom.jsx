import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { HalfFloatType } from 'three';

export default function LivingIslandBloom() {
  return (
    <EffectComposer multisampling={0} frameBufferType={HalfFloatType} depthBuffer={false} enableNormalPass={false}>
      <Bloom intensity={0.4} luminanceThreshold={0.6} luminanceSmoothing={0.1} mipmapBlur radius={0.5} />
    </EffectComposer>
  );
}
