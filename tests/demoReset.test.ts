import { isResetOverdue } from "../src/libs/utils/demoReset";

const kst = (time: string) => new Date(`${time}+09:00`);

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
