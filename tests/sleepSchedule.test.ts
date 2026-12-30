import { isAwakeTime } from "../src/libs/utils/keepAlive";
import { isResetOverdue } from "../src/libs/utils/demoReset";

const kst = (time: string) => new Date(`${time}+09:00`);

describe("Night sleep (free Render hours)", () => {
  it.each([
    ["2027-01-05T00:00:00", false],
    ["2027-01-05T06:59:59", false],
    ["2027-01-05T07:00:00", true],
    ["2027-01-05T12:00:00", true],
    ["2027-01-05T23:59:59", true],
  ])("%s KST -> awake: %s", (time, awake) => {
    expect(isAwakeTime(kst(time))).toBe(awake);
  });
});

describe("Demo reset after sleeping through 05:00 KST", () => {
  it("runs on waking, even less than 24 hours after the last reset", () => {
    expect(isResetOverdue(kst("2027-01-04T09:30:00"), kst("2027-01-05T07:00:00"))).toBe(true);
  });

  it("does not run twice on one day", () => {
    expect(isResetOverdue(kst("2027-01-05T07:00:00"), kst("2027-01-05T18:00:00"))).toBe(false);
  });

  it("does not run when a visitor wakes the server before 05:00", () => {
    expect(isResetOverdue(kst("2027-01-04T07:00:00"), kst("2027-01-05T03:00:00"))).toBe(false);
  });

  it("runs when there was no reset yet", () => {
    expect(isResetOverdue(undefined)).toBe(true);
  });
});
