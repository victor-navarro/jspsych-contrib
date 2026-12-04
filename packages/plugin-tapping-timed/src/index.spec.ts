import { dispatchEvent, startTimeline } from "@jspsych/test-utils";

import jsPsychTappingTimed from ".";

jest.useFakeTimers();

// A key press helper function.
const keyHelper = async (key: string) => {
  const event = new KeyboardEvent("keydown", {
    key: key,
    bubbles: true,
  });
  Object.defineProperty(event, "timeStamp", { value: performance.now() });

  await dispatchEvent(event);
};

// A click helper function.
const clickHelper = async (id: string) => {
  const event = new MouseEvent("pointerdown", {
    bubbles: true,
  });
  Object.defineProperty(event, "timeStamp", { value: performance.now() });

  const element = document.getElementById(id);
  if (element) {
    await dispatchEvent(event, element);
  }
};

describe("tapping-timed", () => {
  describe("basic functionality", () => {
    it("should run when no sync is required", async () => {
      const { expectFinished, getHTML, getData, displayElement, jsPsych } = await startTimeline([
        {
          type: jsPsychTappingTimed,
          wait_for_sync: false,
        },
      ]);

      await jest.advanceTimersByTimeAsync(10000);

      await expectFinished();
      const data = getData().values()[0];
      expect(data.avg_cued_async).toBeNull(); // returns null if no taps made
    });

    it("should handle keyboard responses", async () => {
      const { expectFinished, getHTML, getData, displayElement, jsPsych } = await startTimeline([
        {
          type: jsPsychTappingTimed,
          cued_duration: 1000,
          uncued_duration: 1000,
          wait_for_sync: false,
        },
      ]);

      for (let i = 0; i < 10; i++) {
        await jest.advanceTimersByTimeAsync(1000);
        await keyHelper(" ");
      }
      await expectFinished();

      const data = getData().values()[0];
      expect(data.cue_onsets.cued.length).toBeGreaterThan(0);
      expect(data.tap_onsets.cued.length).toBeGreaterThan(0);
      expect(data.tap_asyncs.cued.length).toBeGreaterThan(0);
      expect(data.avg_cued_async).not.toBeNull(); // returns number if taps made
      expect(data.cue_onsets.uncued.length).toBeGreaterThan(0);
      expect(data.tap_onsets.uncued.length).toBeGreaterThan(0);
      expect(data.tap_asyncs.uncued.length).toBeGreaterThan(0);
      expect(data.avg_uncued_async).not.toBeNull(); // returns number if taps made
    });

    it("should handle mouse responses", async () => {
      const { expectFinished, getHTML, getData, displayElement, jsPsych } = await startTimeline([
        {
          type: jsPsychTappingTimed,
          cued_duration: 1000,
          uncued_duration: 1000,
          response_mode: "button",
          wait_for_sync: false,
        },
      ]);

      for (let i = 0; i < 10; i++) {
        await jest.advanceTimersByTimeAsync(1000);
        await clickHelper("tap-button");
      }
      await expectFinished();

      const data = getData().values()[0];
      expect(data.cue_onsets.cued.length).toBeGreaterThan(0);
      expect(data.tap_onsets.cued.length).toBeGreaterThan(0);
      expect(data.tap_asyncs.cued.length).toBeGreaterThan(0);
      expect(data.avg_cued_async).not.toBeNull(); // returns number if taps made
      expect(data.cue_onsets.uncued.length).toBeGreaterThan(0);
      expect(data.tap_onsets.uncued.length).toBeGreaterThan(0);
      expect(data.tap_asyncs.uncued.length).toBeGreaterThan(0);
      expect(data.avg_uncued_async).not.toBeNull(); // returns number if taps made
    });
  });

  describe("sync behavior", () => {
    it("should timeout if no responses are made", async () => {
      const { expectFinished, getHTML, getData, displayElement, jsPsych } = await startTimeline([
        {
          type: jsPsychTappingTimed,
          wait_for_sync: true,
          sync_timeout: 5000,
        },
      ]);

      await jest.advanceTimersByTimeAsync(10000);
      await expectFinished();
      const data = getData().values()[0];
      expect(data.sync_failed).toBe(true);
    });

    it("should timeout if no responses are in sync", async () => {
      const { expectFinished, getHTML, getData, displayElement, jsPsych } = await startTimeline([
        {
          type: jsPsychTappingTimed,
          wait_for_sync: true,
          sync_timeout: 5000,
          intercue_interval: 1000,
          sync_tolerance: 200,
        },
      ]);
      // offset
      await jest.advanceTimersByTimeAsync(500);
      for (let i = 0; i < 10; i++) {
        await jest.advanceTimersByTimeAsync(1000);
        await keyHelper(" ");
      }

      await expectFinished();
      const data = getData().values()[0];
      expect(data.sync_failed).toBe(true);
      expect(data.tap_onsets.cued.length).toBeGreaterThan(0);
    });

    it("should pass if responses are in sync", async () => {
      const { expectFinished, getHTML, getData, displayElement, jsPsych } = await startTimeline([
        {
          type: jsPsychTappingTimed,
          wait_for_sync: true,
          sync_timeout: 5000,
          intercue_interval: 750,
          sync_tolerance: 150,
          num_taps_for_sync: 3,
          cued_duration: 10,
        },
      ]);
      for (let i = 0; i < 10; i++) {
        await jest.advanceTimersByTimeAsync(750);
        await keyHelper(" ");
      }
      await jest.advanceTimersByTimeAsync(2000);
      await expectFinished();
      const data = getData().values()[0];
      expect(data.sync_failed).toBe(false);
      expect(data.tap_onsets.cued.length).toBeGreaterThan(2); // only three taps for a pass
    });
  });

  describe("data logging", () => {
    it("should produce positive asyncs", async () => {
      const { expectFinished, getHTML, getData, displayElement, jsPsych } = await startTimeline([
        {
          type: jsPsychTappingTimed,
          cued_duration: 1000,
          uncued_duration: 10000,
          wait_for_sync: false,
        },
      ]);
      await jest.advanceTimersByTimeAsync(1100);
      for (let i = 0; i < 10; i++) {
        await jest.advanceTimersByTimeAsync(1000);
        await keyHelper(" ");
      }
      await expectFinished();

      const data = getData().values()[0];
      expect(data.avg_uncued_async).toBeGreaterThan(0);
    });

    it("should produce negative asyncs", async () => {
      const { expectFinished, getHTML, getData, displayElement, jsPsych } = await startTimeline([
        {
          type: jsPsychTappingTimed,
          cued_duration: 1000,
          uncued_duration: 10000,
          wait_for_sync: false,
        },
      ]);
      await jest.advanceTimersByTimeAsync(1900);
      for (let i = 0; i < 10; i++) {
        await jest.advanceTimersByTimeAsync(1000);
        await keyHelper(" ");
      }
      await expectFinished();

      const data = getData().values()[0];
      expect(data.avg_uncued_async).toBeLessThan(0);
    });
  });
});
