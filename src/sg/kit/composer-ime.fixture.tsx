// IME composition fixture for the composer inputs. `composer-ime.test.tsx`
// drives nsh 0.11.0's `app.compose` against the kit `Composer` and
// `PromptInput`, reading the submitted value and the boolean
// `onCompositionChange` signal the components report. It is a test fixture,
// not an export.

import { mount, signal, Text, token, View } from "nsh";
import { PromptInput } from "./ai";
import { Composer } from "./solid-ai";

const composerText = signal("");
const composerSubmitted = signal("none");
const composerComposing = signal(false);

const promptText = signal("");
const promptSubmitted = signal("none");
const promptComposing = signal(false);

function Gallery() {
  return (
    <View style={{ width: 780, padding: 16, gap: 14, backgroundColor: token("background") }}>
      <Text testID="ime-composer-state">{`composer submitted=${composerSubmitted()} composing=${String(composerComposing())}`}</Text>
      <Composer
        testID="ime-composer"
        value={composerText()}
        onValueChange={composerText.set}
        onCompositionChange={composerComposing.set}
        onSubmit={(value) => {
          composerSubmitted.set(value);
          composerText.set("");
        }}
        placeholder="Compose a message"
        textareaProps={{ id: "ime-composer-input", accessibilityLabel: "Compose a message" }}
        sendLabel="Send message"
        stopLabel="Stop message"
      />
      <Text testID="ime-prompt-state">{`prompt submitted=${promptSubmitted()} composing=${String(promptComposing())}`}</Text>
      <PromptInput
        testID="ime-prompt"
        inputTestID="ime-prompt-input"
        value={promptText()}
        onChange={promptText.set}
        onCompositionChange={promptComposing.set}
        onSubmit={(payload) => {
          promptSubmitted.set(payload.text);
          promptText.set("");
        }}
        placeholder="Send a prompt"
        submitLabel="Send prompt"
        stopLabel="Stop prompt"
      />
    </View>
  );
}

mount(() => <Gallery />);
