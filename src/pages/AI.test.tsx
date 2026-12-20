import { expect, open, test } from "nsh/test";

const APP = "../../App.tsx";
const VIEWPORT = { width: 1280, height: 900 };

test("the AI Elements page runs a scripted turn, confirms, prompts and restores", async () => {
  const app = await open(APP, VIEWPORT);
  await app.press("id:sg-shell-rail >> label:AI Elements");
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("AI Elements");

  const texts = app.texts();
  for (const heading of ["Reasoning", "Plan", "Task", "Queue", "Sources", "Test results", "Terminal", "Build error", "Checkpoint saved", "Run artifacts"]) {
    expect(texts).toContain(heading);
  }
  expect(texts).toContain("Assistant is streaming");
  expect(app.shows("id:ai-chat")).toBe(true);
  expect(app.shows("id:ai-code")).toBe(true);

  // Finish the scripted turn: statuses settle, the plan completes and the
  // reasoning trace closes.
  await app.press("id:ai-turn-button");
  expect(app.texts()).toContain("Stream complete");
  expect(app.texts()).toContain("Decision: Pending");

  // Approve the confirmation; the readout follows the controlled state.
  await app.press("label:Approve");
  expect(app.texts()).toContain("Decision: Approved");

  // A suggestion fills the composer; sending reports the submitted prompt.
  await app.press("label:Explain the edge recipe");
  await app.press("id:ai-prompt-send");
  expect(app.texts()).toContain("Sent: Explain the edge recipe");

  // File tree selection and checkpoint restore update their readouts.
  await app.press("label:src/sg/index.ts");
  expect(app.texts()).toContain("Selected file: src/sg/index.ts");
  // The changed-file sample includes a renamed row: it shows its path and the
  // "R" status mark the kit draws with the brand ink.
  expect(app.shows("text:settings.tsx")).toBe(true);
  expect(app.shows("text:R")).toBe(true);
  await app.press("label:Restore");
  expect(app.texts()).toContain("Restored");
});

test("the AI Elements page follows zh-CN", async () => {
  const app = await open(APP, { ...VIEWPORT, locale: "zh-CN" });
  await app.press("id:sg-shell-rail >> label:AI 元素");
  expect(app.accessibility("id:sg-shell-title")?.name).toBe("AI 元素");
  const texts = app.texts();
  for (const heading of ["推理", "计划", "任务", "队列", "来源", "测试结果", "终端", "构建错误", "已保存检查点", "运行产物"]) {
    expect(texts).toContain(heading);
  }
  expect(texts).toContain("助手正在流式输出");
  expect(texts).toContain("正在梳理回答");
  expect(texts).toContain("流式输出");
  expect(texts).toContain("运行中");
  expect(texts).toContain("1 / 3 步");
  expect(texts).toContain("1 / 3 已完成");
  expect(texts).toContain("1 通过，1 失败，1 跳过");
  expect(texts).toContain("2 帧");
  expect(texts).toContain("高");
  expect(texts).not.toContain("Running");
  expect(texts).not.toContain("Done");
  expect(texts).not.toContain("Idle");
  expect(texts).not.toContain("Passed");
  expect(texts).not.toContain("Failed");
  expect(texts).not.toContain("1 of 3 steps");
  expect(texts).not.toContain("tokens used");
  expect(texts).not.toContain("frames");
  expect(texts).not.toContain("Open source");
  expect(texts).not.toContain("Jump to latest");
  expect(texts).not.toContain("Conversation");
  expect(texts).not.toContain("Remove tokens.json");
  expect(texts).not.toContain("Copy");
  expect(app.shows("label:移除 tokens.json")).toBe(true);

  await app.press("id:ai-turn-button");
  expect(app.texts()).toContain("思考了 4 秒");
  expect(app.texts()).toContain("完成");
});
