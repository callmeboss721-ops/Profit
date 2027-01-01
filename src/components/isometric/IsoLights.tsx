import { ContactShadows } from '@react-three/drei';
import { ISO_COLORS } from './theme';

export type IsoLightsProps = {
  /** Soft contact shadow under the island. Turn off on low-power devices. */
  shadows?: boolean;
};

/** Low navy ambient + gold key light + cyan rim/point light. */
export default function IsoLights({ shadows = true }: IsoLightsProps) {
  return (
    <>
      <ambientLight color="#8fa6cc" intensity={0.45} />
      <hemisphereLight color={ISO_COLORS.cyan} groundColor={ISO_COLORS.navy} intensity={0.25} />
      <directionalLight color={ISO_COLORS.goldLight} intensity={2.2} position={[6, 9, 4]} />
      <directionalLight color={ISO_COLORS.cyan} intensity={0.9} position={[-6, 4, -5]} />
      <pointLight color={ISO_COLORS.cyan} intensity={12} distance={16} decay={2} position={[-3, 2.5, 4]} />
      {shadows ? (
        <ContactShadows position={[0, -0.72, 0]} opacity={0.55} scale={12} blur={2.6} far={4} color="#000814" frames={1} />
      ) : null}
    </>
  );
}
