// The live Solid Glass carousel specimens: one controlled non-looping
// carousel with four slides and custom labels, and one looping carousel with
// three slides and default labels. Readouts hold the controlled index so the
// tests can assert every press through the real native controls.

import { mount, signal, Text, token, View } from "nsh";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPagination,
  CarouselPaginationItem,
  CarouselPrevious,
} from "./carousel";

type Slide = { id: string; title: string; body: string };

const mainSlides: Slide[] = [
  { id: "harbor", title: "Harbor at dawn", body: "The first light catches the glass edge." },
  { id: "studio", title: "Studio table", body: "Warm neutral panes hold the morning." },
  { id: "terrace", title: "Terrace rain", body: "Every pane softens what is behind it." },
  { id: "garden", title: "Garden gate", body: "Depth is thickness, never a gradient." },
];

const loopSlides: Slide[] = [
  { id: "north", title: "North ridge", body: "Looping wraps from here to the last slide." },
  { id: "east", title: "East pier", body: "The middle slide of the loop." },
  { id: "south", title: "South bay", body: "The last slide before the first again." },
];

const mainIndex = signal(0);
const loopIndex = signal(0);

function SlideBody(props: { slide: Slide }) {
  return (
    <View style={{ flex: 1, padding: 16, gap: 6, justifyContent: "center" }}>
      <Text style={{ fontSize: 15, fontWeight: "600", color: token("foreground") }}>{props.slide.title}</Text>
      <Text style={{ fontSize: 12.5, lineHeight: 18, color: token("muted-foreground") }}>{props.slide.body}</Text>
    </View>
  );
}

function MainCarousel() {
  return (
    <View style={{ width: 440, gap: 10 }}>
      <Text testID="main-readout" style={{ fontSize: 13, color: token("foreground") }}>
        Main index: {mainIndex()}
      </Text>
      <Text testID="main-slide-title" style={{ fontSize: 12, color: token("muted-foreground") }}>
        Showing: {mainSlides[mainIndex()]?.title ?? "none"}
      </Text>
      <Carousel
        index={mainIndex()}
        onChange={({ index }) => mainIndex.set(index)}
        accessibilityLabel="Featured slides"
        testID="carousel-main"
        style={{ width: 440 }}
      >
        <CarouselContent testID="content-main" style={{ height: 150 }}>
          <Each of={mainSlides}>
            {(slide, i) => (
              <CarouselItem
                testID={`slide-main-${i()}`}
                accessibilityLabel={`Feature ${i() + 1} of ${mainSlides.length}: ${slide().title}`}
                style={{ width: "100%", height: "100%" }}
              >
                <SlideBody slide={slide()} />
              </CarouselItem>
            )}
          </Each>
        </CarouselContent>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <CarouselPrevious testID="prev-main" accessibilityLabel="Previous featured" />
          <CarouselPagination testID="dots-main" accessibilityLabel="Choose featured slide">
            <Each of={mainSlides}>
              {(slide, i) => (
                <CarouselPaginationItem
                  index={i()}
                  testID={`dot-main-${i()}`}
                  accessibilityLabel={`Show ${slide().title}`}
                />
              )}
            </Each>
          </CarouselPagination>
          <CarouselNext testID="next-main" accessibilityLabel="Next featured" />
        </View>
      </Carousel>
    </View>
  );
}

function LoopCarousel() {
  return (
    <View style={{ width: 440, gap: 10 }}>
      <Text testID="loop-readout" style={{ fontSize: 13, color: token("foreground") }}>
        Loop index: {loopIndex()}
      </Text>
      <Text testID="loop-slide-title" style={{ fontSize: 12, color: token("muted-foreground") }}>
        Showing: {loopSlides[loopIndex()]?.title ?? "none"}
      </Text>
      <Carousel
        index={loopIndex()}
        onChange={({ index }) => loopIndex.set(index)}
        looping
        accessibilityLabel="Looping slides"
        testID="carousel-loop"
        style={{ width: 440 }}
      >
        <CarouselContent testID="content-loop" style={{ height: 130 }}>
          <Each of={loopSlides}>
            {(slide, i) => (
              <CarouselItem
                testID={`slide-loop-${i()}`}
                accessibilityLabel={`Loop slide ${i() + 1}: ${slide().title}`}
                style={{ width: "100%", height: "100%" }}
              >
                <SlideBody slide={slide()} />
              </CarouselItem>
            )}
          </Each>
        </CarouselContent>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <CarouselPrevious testID="prev-loop" />
          <CarouselPagination testID="dots-loop">
            <Each of={loopSlides}>
              {(_, i) => <CarouselPaginationItem index={i()} testID={`dot-loop-${i()}`} />}
            </Each>
          </CarouselPagination>
          <CarouselNext testID="next-loop" />
        </View>
      </Carousel>
    </View>
  );
}

function Harness() {
  return (
    <View style={{ padding: 20, gap: 24, backgroundColor: token("background"), alignItems: "flex-start" }}>
      <MainCarousel />
      <LoopCarousel />
    </View>
  );
}

mount(Harness);
