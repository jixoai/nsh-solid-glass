// Covers: Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext, CarouselPagination, CarouselPaginationItem.
import { expect, open, test } from "nsh/test";

// The carousel kit contract, driven through the live fixture: the native
// carousel owns the index, looping, disabled controls and focus; the kit owns
// labels, test ids and the Solid Glass surfaces. Every assertion reads the app
// (accessibility tree, viewStyle, visible readouts), never a screenshot.

const fixture = "./carousel.fixture.tsx";

test("next and previous buttons move the controlled index and disable at the ends", async () => {
  const app = await open(fixture, { width: 1000, height: 900 });

  expect(app.shows("text:Main index: 0")).toBe(true);
  expect(app.shows("text:Showing: Harbor at dawn")).toBe(true);
  expect(app.layout("id:slide-main-0")?.clipped).toBe(false);
  expect(app.layout("id:slide-main-1")?.clipped).toBe(true);
  expect(app.accessibility("id:prev-main")?.disabled).toBe(true);
  expect(app.accessibility("id:next-main")?.disabled).toBe(false);

  // A disabled previous refuses the press and keeps the controlled index.
  await expect(app.press("id:prev-main")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
  expect(app.shows("text:Main index: 0")).toBe(true);

  await app.press("id:next-main");
  expect(app.shows("text:Main index: 1")).toBe(true);
  expect(app.shows("text:Showing: Studio table")).toBe(true);
  expect(app.layout("id:slide-main-1")?.clipped).toBe(false);
  expect(app.layout("id:slide-main-0")?.clipped).toBe(true);
  expect(app.accessibility("id:prev-main")?.disabled).toBe(false);

  await app.press("id:next-main");
  await app.press("id:next-main");
  expect(app.shows("text:Main index: 3")).toBe(true);
  expect(app.shows("text:Showing: Garden gate")).toBe(true);
  expect(app.accessibility("id:next-main")?.disabled).toBe(true);

  // Pressing the disabled next at the last slide is refused; previous returns.
  await expect(app.press("id:next-main")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
  expect(app.shows("text:Main index: 3")).toBe(true);
  await app.press("id:prev-main");
  expect(app.shows("text:Main index: 2")).toBe(true);
});

test("pagination items select their slide and report the selected item", async () => {
  const app = await open(fixture, { width: 1000, height: 900 });

  expect(app.accessibility("id:dot-main-0")?.selected).toBe(true);
  expect(app.accessibility("id:dot-main-2")?.selected).toBe(false);

  await app.press("id:dot-main-2");
  expect(app.shows("text:Main index: 2")).toBe(true);
  expect(app.shows("text:Showing: Terrace rain")).toBe(true);
  expect(app.accessibility("id:dot-main-2")?.selected).toBe(true);
  expect(app.accessibility("id:dot-main-0")?.selected).toBe(false);
  // The previous control leaves its disabled state as soon as the index moves.
  expect(app.accessibility("id:prev-main")?.disabled).toBe(false);

  await app.press("id:dot-main-0");
  expect(app.shows("text:Main index: 0")).toBe(true);
  expect(app.accessibility("id:dot-main-0")?.selected).toBe(true);
});

test("a looping carousel wraps with previous and next and never disables them", async () => {
  const app = await open(fixture, { width: 1000, height: 900 });

  expect(app.shows("text:Loop index: 0")).toBe(true);
  expect(app.accessibility("id:prev-loop")?.disabled).toBe(false);
  expect(app.accessibility("id:next-loop")?.disabled).toBe(false);

  await app.press("id:prev-loop");
  expect(app.shows("text:Loop index: 2")).toBe(true);
  expect(app.shows("text:Showing: South bay")).toBe(true);
  expect(app.accessibility("id:prev-loop")?.disabled).toBe(false);

  await app.press("id:next-loop");
  expect(app.shows("text:Loop index: 0")).toBe(true);
  expect(app.shows("text:Showing: North ridge")).toBe(true);
  expect(app.accessibility("id:next-loop")?.disabled).toBe(false);

  await app.press("id:dot-loop-1");
  expect(app.shows("text:Loop index: 1")).toBe(true);
  expect(app.accessibility("id:dot-loop-1")?.selected).toBe(true);
});

test("accessible labels exist and are overridable with defaults on the looping carousel", async () => {
  const app = await open(fixture, { width: 1000, height: 900 });

  // Main carousel overrides every label.
  expect(app.accessibility("id:carousel-main")?.label).toBe("Featured slides");
  expect(app.accessibility("id:prev-main")?.label).toBe("Previous featured");
  expect(app.accessibility("id:next-main")?.label).toBe("Next featured");
  expect(app.accessibility("id:dots-main")?.label).toBe("Choose featured slide");
  expect(app.accessibility("id:dot-main-0")?.label).toBe("Show Harbor at dawn");
  expect(app.accessibility("id:slide-main-0")?.label).toBe("Feature 1 of 4: Harbor at dawn");
  expect(app.accessibility("id:slide-main-2")?.label).toBe("Feature 3 of 4: Terrace rain");

  // Looping carousel keeps the kit's technical defaults.
  expect(app.accessibility("id:carousel-loop")?.label).toBe("Looping slides");
  expect(app.accessibility("id:prev-loop")?.label).toBe("Previous slide");
  expect(app.accessibility("id:next-loop")?.label).toBe("Next slide");
  expect(app.accessibility("id:dots-loop")?.label).toBe("Choose a slide");
  expect(app.accessibility("id:dot-loop-0")?.label).toBe("Slide 1");
  expect(app.accessibility("id:dot-loop-2")?.label).toBe("Slide 3");
  expect(app.accessibility("id:slide-loop-1")?.label).toBe("Loop slide 2: East pier");
});

test("viewStyle reflects selected pagination, disabled controls and slide panes", async () => {
  const app = await open(fixture, { width: 1000, height: 900 });

  const selectedDot = app.viewStyle("id:dot-main-0");
  const idleDot = app.viewStyle("id:dot-main-1");
  expect(selectedDot).not.toBeNull();
  expect(idleDot).not.toBeNull();
  expect(selectedDot?.backgroundColor).toBeDefined();
  expect(selectedDot?.backgroundColor).not.toBe(idleDot?.backgroundColor);
  expect(selectedDot?.cornerRadii).toEqual([8, 8, 8, 8]);
  expect(idleDot?.cornerRadii).toEqual([8, 8, 8, 8]);
  expect(Boolean(selectedDot?.boxShadow?.length)).toBe(true);

  // The disabled previous dims; once the index moves, the control returns to full opacity.
  const disabledPrev = app.viewStyle("id:prev-main");
  expect(disabledPrev?.opacity).toBeLessThan(1);
  expect(disabledPrev?.cornerRadii?.length).toBe(4);
  expect(Boolean(disabledPrev?.backgroundColor)).toBe(true);

  // Pressing another dot moves the selected pane and restores the old dot.
  await app.press("id:dot-main-1");
  const nextSelected = app.viewStyle("id:dot-main-1");
  const oldDot = app.viewStyle("id:dot-main-0");
  expect(nextSelected?.backgroundColor).toBe(selectedDot?.backgroundColor);
  expect(oldDot?.backgroundColor).toBe(idleDot?.backgroundColor);
  expect(app.accessibility("id:dot-main-1")?.selected).toBe(true);
  const activePrev = app.viewStyle("id:prev-main");
  expect(activePrev?.opacity).toBe(1);

  // The slide itself wears the Solid Glass panel surface.
  const slide = app.viewStyle("id:slide-main-0");
  expect(Boolean(slide?.backgroundColor)).toBe(true);
  expect(slide?.cornerRadii).toEqual([14, 14, 14, 14]);

  // The pagination group is a continuous-corner rounded track.
  const track = app.viewStyle("id:dots-main");
  expect(track?.cornerRadii).toEqual([11, 11, 11, 11]);
});
