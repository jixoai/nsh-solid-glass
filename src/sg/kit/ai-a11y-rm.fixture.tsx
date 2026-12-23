// Reduced-motion fixture for the effect canvas owners and the AI running
// states: unpaused Aurora, Particles and BorderBeam (the gallery fixture parks
// them), a SpotlightCard, plus running Tool / Attachment / Terminal / TurnStatus
// parts, so `ai-a11y.test.tsx` can compare a still frame against a live one.

import { mount, signal, Text, token, View } from "nsh";
import { Attachment, AttachmentContent, AttachmentMedia, AttachmentTitle, Terminal, Tool } from "./ai";
import { Aurora, BorderBeam, BlurText, CountUp, Particles, SpotlightCard } from "./effects";
import { TurnStatus } from "./solid-ai";

const count = signal(120);
const replay = signal(0);

function Gallery() {
  return (
    <View style={{ width: 760, padding: 16, gap: 12, backgroundColor: token("background") }}>
      <Aurora testID="rm-aurora" style={{ height: 110 }} />
      <Particles count={16} linkDistance={64} testID="rm-particles" style={{ height: 110 }} />
      <BorderBeam radius={14} style={{ padding: 12, backgroundColor: token("card") }} testID="rm-beam">
        <Text style={{ fontSize: 12, color: token("card-foreground") }}>Beam frame</Text>
      </BorderBeam>
      <SpotlightCard testID="rm-spotlight">
        <Text style={{ fontSize: 12, color: token("card-foreground") }}>Spotlight frame</Text>
      </SpotlightCard>
      <CountUp value={count()} from={120} duration={300} suffix=" units" testID="rm-count" />
      <View role="button" accessibilityLabel="Set rm count" onPress={() => count.set(1240)} style={{ padding: 4 }}>
        <Text style={{ fontSize: 11, color: token("foreground") }}>Set count</Text>
      </View>
      <BlurText text="Glass resolves steadily" replayKey={replay()} delay={20} step={10} duration={100} testID="rm-blur" />
      <View role="button" accessibilityLabel="Replay rm blur" onPress={() => replay.set(replay() + 1)} style={{ padding: 4 }}>
        <Text style={{ fontSize: 11, color: token("foreground") }}>Replay blur</Text>
      </View>
      <Tool testID="rm-tool" title="run_tests" status="running" input="suite: ai" output="12 passed" defaultOpen />
      <Attachment testID="rm-attachment" state="uploading">
        <AttachmentMedia icon="file-text" state="uploading" />
        <AttachmentContent><AttachmentTitle>uploading.bin</AttachmentTitle></AttachmentContent>
      </Attachment>
      <Terminal testID="rm-terminal" status="running" lines={[{ text: "nsh test" }]} />
      <TurnStatus activity="thinking" label="Thinking" tokens={10} tokensLabel="tokens" testID="rm-turn" />
    </View>
  );
}

mount(Gallery);
